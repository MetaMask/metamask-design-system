// Third party dependencies
import {
  render,
  renderHook,
  act,
  fireEvent,
} from '@testing-library/react-native';
import React, { createRef, useRef, useEffect } from 'react';
import { Platform } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

// External dependencies.
import { Text } from '../Text';

// Internal dependencies
import { BottomSheetDialog } from './BottomSheetDialog';
import type { BottomSheetDialogRef } from './BottomSheetDialog.types';

jest.mock('lodash/debounce', () => jest.fn());

const getDebounceMock = () => jest.requireMock<jest.Mock>('lodash/debounce');

const mockThemeRef = { current: 'light' };
const mockStyle = jest.fn((...args: string[]) => args);
let mockReportOpenProgress: () => void;
let mockStartDrag: () => void;
let mockUpdateDrag: (event: { translationY: number }) => void;
let mockEndDrag: (event: { translationY: number; velocityY: number }) => void;

jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: React.ReactNode }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { View } = require('react-native');
    return <View>{children}</View>;
  },
  Gesture: {
    Pan: () => {
      const gesture: Record<string, unknown> = {};
      const noop = () => gesture;
      gesture.enabled = noop;
      gesture.onStart = (callback: typeof mockStartDrag) => {
        mockStartDrag = callback;
        return gesture;
      };
      gesture.onUpdate = (callback: typeof mockUpdateDrag) => {
        mockUpdateDrag = callback;
        return gesture;
      };
      gesture.onEnd = (callback: typeof mockEndDrag) => {
        mockEndDrag = callback;
        return gesture;
      };
      return gesture;
    },
  },
  GestureHandlerRootView: 'View',
  State: {},
  Directions: {},
}));

jest.mock('@metamask/design-system-twrnc-preset', () => ({
  Theme: { Light: 'light', Dark: 'dark' },
  useTailwind: () => ({
    style: mockStyle,
  }),
  useTheme: () => mockThemeRef.current,
}));

jest.mock('react-native-reanimated', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {
    // no-op
  };
  return {
    ...Reanimated,
    withTiming: jest.fn(),
    useAnimatedReaction: (
      prepare: () => number,
      react: (progress: number) => void,
    ) => {
      mockReportOpenProgress = () => react(prepare());
    },
  };
});

describe('BottomSheetDialog', () => {
  beforeEach(() => {
    const reanimatedMock = jest.requireActual<
      typeof import('react-native-reanimated')
    >('react-native-reanimated/mock');
    jest.mocked(withTiming).mockImplementation(reanimatedMock.withTiming);
    const actualDebounce =
      jest.requireActual<typeof import('lodash/debounce')>('lodash/debounce');
    getDebounceMock().mockImplementation(
      (...args: Parameters<typeof actualDebounce>) => actualDebounce(...args),
    );
  });

  afterEach(() => {
    mockThemeRef.current = 'light';
    mockStyle.mockClear();
    getDebounceMock().mockClear();
  });

  it('renders correctly with children', () => {
    const { getByText } = render(
      <BottomSheetDialog>
        <Text>Test Child</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Test Child')).toBeDefined();
  });

  it('reports the open progress throughout an interactive dismissal', () => {
    jest.mocked(useSafeAreaFrame).mockReturnValue({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });
    const ref = createRef<BottomSheetDialogRef>();
    const { result } = renderHook(() => useSharedValue(0));
    const progress = result.current;
    render(<BottomSheetDialog ref={ref} animatedOpenProgress={progress} />);

    mockReportOpenProgress();
    const closed = progress.value;
    act(() => ref.current?.onOpenDialog());
    mockReportOpenProgress();
    const open = progress.value;
    mockStartDrag();
    mockUpdateDrag({ translationY: 40 });
    mockReportOpenProgress();
    const dragging = progress.value;
    act(() => ref.current?.onCloseDialog());
    mockReportOpenProgress();

    expect([closed, open, dragging, progress.value]).toStrictEqual([
      0, 1, 0.6, 0,
    ]);
  });

  it.each(['dismisses', 'snaps back open'] as const)(
    'completes only the correct callback when an interrupted open %s',
    (outcome) => {
      jest.mocked(useSafeAreaFrame).mockReturnValue({
        x: 0,
        y: 0,
        width: 100,
        height: 100,
      });
      const ref = createRef<BottomSheetDialogRef>();
      const onOpen = jest.fn();
      const onClose = jest.fn();
      const callback = jest.fn();
      render(<BottomSheetDialog ref={ref} onOpen={onOpen} onClose={onClose} />);
      let finishInterruptedAnimation: ((finished: boolean) => void) | undefined;
      jest
        .mocked(withTiming)
        .mockImplementationOnce((_target, _config, finish) => {
          finishInterruptedAnimation = finish;
          return 20;
        });

      act(() => {
        ref.current?.onOpenDialog(callback);
        finishInterruptedAnimation?.(false);
        if (outcome === 'dismisses') {
          ref.current?.onCloseDialog();
        } else {
          mockStartDrag();
          mockUpdateDrag({ translationY: 10 });
          mockEndDrag({ translationY: 10, velocityY: 0 });
        }
      });

      const didOpen = outcome === 'snaps back open';
      expect(onOpen).toHaveBeenCalledTimes(didOpen ? 1 : 0);
      expect(callback).toHaveBeenCalledTimes(didOpen ? 1 : 0);
      expect(onClose).toHaveBeenCalledTimes(didOpen ? 0 : 1);
    },
  );

  it('renders with a custom testID on the root element', () => {
    const { getByTestId } = render(
      <BottomSheetDialog testID="bottom-sheet-dialog">
        <Text>Test Child</Text>
      </BottomSheetDialog>,
    );
    expect(getByTestId('bottom-sheet-dialog')).toBeDefined();
  });

  it('calls onOpen when onOpenDialog ref is called', () => {
    const onOpenMock = jest.fn();
    const TestComponent = () => {
      const ref = useRef<BottomSheetDialogRef>(null);

      useEffect(() => {
        if (ref.current) {
          act(() => {
            ref.current?.onOpenDialog();
          });
        }
      }, []);

      return (
        <BottomSheetDialog ref={ref} onOpen={onOpenMock}>
          <Text>Test Child</Text>
        </BottomSheetDialog>
      );
    };

    render(<TestComponent />);

    expect(onOpenMock).toHaveBeenCalled();
  });

  it('calls onOpen callback when onOpenDialog ref is called with callback', () => {
    const onOpenMock = jest.fn();
    const callbackMock = jest.fn();
    const TestComponent = () => {
      const ref = useRef<BottomSheetDialogRef>(null);

      useEffect(() => {
        if (ref.current) {
          act(() => {
            ref.current?.onOpenDialog(callbackMock);
          });
        }
      }, []);

      return (
        <BottomSheetDialog ref={ref} onOpen={onOpenMock}>
          <Text>Test Child</Text>
        </BottomSheetDialog>
      );
    };

    render(<TestComponent />);

    expect(onOpenMock).toHaveBeenCalled();
    expect(callbackMock).toHaveBeenCalled();
  });

  it('calls onClose when onCloseDialog ref is called', () => {
    const onCloseMock = jest.fn();
    const TestComponent = () => {
      const ref = useRef<BottomSheetDialogRef>(null);

      useEffect(() => {
        if (ref.current) {
          act(() => {
            ref.current?.onCloseDialog();
          });
        }
      }, []);

      return (
        <BottomSheetDialog ref={ref} onClose={onCloseMock}>
          <Text>Test Child</Text>
        </BottomSheetDialog>
      );
    };

    render(<TestComponent />);

    expect(onCloseMock).toHaveBeenCalled();
  });

  it('calls onClose callback when onCloseDialog ref is called with callback', () => {
    const onCloseMock = jest.fn();
    const callbackMock = jest.fn();
    const TestComponent = () => {
      const ref = useRef<BottomSheetDialogRef>(null);

      useEffect(() => {
        if (ref.current) {
          act(() => {
            ref.current?.onCloseDialog(callbackMock);
          });
        }
      }, []);

      return (
        <BottomSheetDialog ref={ref} onClose={onCloseMock}>
          <Text>Test Child</Text>
        </BottomSheetDialog>
      );
    };

    render(<TestComponent />);

    expect(onCloseMock).toHaveBeenCalled();
    expect(callbackMock).toHaveBeenCalled();
  });

  it('renders visible drag handle indicator when isInteractable is true', () => {
    const { getByTestId } = render(
      <BottomSheetDialog isInteractable>
        <Text>Content</Text>
      </BottomSheetDialog>,
    );
    expect(getByTestId('bottom-sheet-dialog-drag-handle')).toBeDefined();
    expect(mockStyle).toHaveBeenCalledWith(
      'self-stretch items-center p-1',
      false,
    );
  });

  it('renders transparent drag handle indicator when isInteractable is false', () => {
    const { getByTestId } = render(
      <BottomSheetDialog isInteractable={false}>
        <Text>Content</Text>
      </BottomSheetDialog>,
    );
    expect(getByTestId('bottom-sheet-dialog-drag-handle')).toBeDefined();
    expect(mockStyle).toHaveBeenCalledWith(
      'self-stretch items-center p-1',
      'opacity-0',
    );
  });

  it('renders in fullscreen mode', () => {
    const { getByText } = render(
      <BottomSheetDialog isFullscreen>
        <Text>Fullscreen Content</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Fullscreen Content')).toBeDefined();
  });

  it('renders with keyboard avoiding view disabled', () => {
    const { getByText } = render(
      <BottomSheetDialog keyboardAvoidingViewEnabled={false}>
        <Text>No Keyboard Avoidance</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('No Keyboard Avoidance')).toBeDefined();
  });

  it('renders with custom twClassName', () => {
    const { getByText } = render(
      <BottomSheetDialog twClassName="rounded-t-xl">
        <Text>Styled Content</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Styled Content')).toBeDefined();
  });

  it('renders with custom style prop', () => {
    const { getByText } = render(
      <BottomSheetDialog style={{ marginHorizontal: 16 }}>
        <Text>Custom Style</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Custom Style')).toBeDefined();
  });

  it('triggers onOpenDialog on first layout event', () => {
    const onOpenMock = jest.fn();
    const { getByText } = render(
      <BottomSheetDialog onOpen={onOpenMock}>
        <Text>Layout Content</Text>
      </BottomSheetDialog>,
    );

    // Find the Animated.View parent that has onLayout
    const content = getByText('Layout Content');
    const findLayoutNode = (
      current: typeof content | null,
    ): typeof content | null => {
      if (!current) {
        return null;
      }
      if (current.props.onLayout) {
        return current;
      }
      return findLayoutNode(current.parent);
    };
    const layoutNode = findLayoutNode(content.parent);
    expect(layoutNode).toBeDefined();
    if (layoutNode) {
      act(() => {
        fireEvent(layoutNode, 'layout', {
          nativeEvent: { layout: { height: 400, width: 300, x: 0, y: 0 } },
        });
      });
    }

    expect(onOpenMock).toHaveBeenCalled();
  });

  it('does not re-trigger onOpenDialog on subsequent layout events', () => {
    const onOpenMock = jest.fn();
    const { getByText } = render(
      <BottomSheetDialog onOpen={onOpenMock}>
        <Text>Layout Content</Text>
      </BottomSheetDialog>,
    );

    const content = getByText('Layout Content');
    const findLayoutNode = (
      current: typeof content | null,
    ): typeof content | null => {
      if (!current) {
        return null;
      }
      if (current.props.onLayout) {
        return current;
      }
      return findLayoutNode(current.parent);
    };
    const layoutNode = findLayoutNode(content.parent);
    expect(layoutNode).toBeDefined();
    if (layoutNode) {
      act(() => {
        fireEvent(layoutNode, 'layout', {
          nativeEvent: { layout: { height: 400, width: 300, x: 0, y: 0 } },
        });
      });
      act(() => {
        fireEvent(layoutNode, 'layout', {
          nativeEvent: { layout: { height: 500, width: 300, x: 0, y: 0 } },
        });
      });
    }

    // onOpen should only be called once (on first mount layout)
    expect(onOpenMock).toHaveBeenCalledTimes(1);
  });

  it('renders without onOpen and onClose callbacks', () => {
    const { getByText } = render(
      <BottomSheetDialog>
        <Text>No Callbacks</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('No Callbacks')).toBeDefined();
  });

  it('exposes onOpenDialog and onCloseDialog via ref', () => {
    const dialogRef: { current: BottomSheetDialogRef | null } = {
      current: null,
    };
    const TestComponent = () => {
      const ref = useRef<BottomSheetDialogRef>(null);

      useEffect(() => {
        dialogRef.current = ref.current;
      }, []);

      return (
        <BottomSheetDialog ref={ref}>
          <Text>Ref Test</Text>
        </BottomSheetDialog>
      );
    };

    render(<TestComponent />);

    expect(dialogRef.current).not.toBeNull();
    expect(typeof dialogRef.current?.onOpenDialog).toBe('function');
    expect(typeof dialogRef.current?.onCloseDialog).toBe('function');
  });

  it('uses dark theme shadow when theme is dark', () => {
    mockThemeRef.current = 'dark';
    const { getByText } = render(
      <BottomSheetDialog>
        <Text>Dark Theme</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Dark Theme')).toBeDefined();
  });

  it('uses elevated1 background class', () => {
    render(
      <BottomSheetDialog>
        <Text>Elevated Sheet</Text>
      </BottomSheetDialog>,
    );

    expect(mockStyle).toHaveBeenCalledWith(
      'bg-elevated1',
      'rounded-t-[32px] overflow-hidden border border-muted border-b-0',
      undefined,
      undefined,
    );
  });

  it('renders without a bottom border', () => {
    render(
      <BottomSheetDialog>
        <Text>Default Sheet</Text>
      </BottomSheetDialog>,
    );

    expect(mockStyle).toHaveBeenCalledWith(
      'bg-elevated1',
      'rounded-t-[32px] overflow-hidden border border-muted border-b-0',
      undefined,
      undefined,
    );
  });

  it('renders on Android platform', () => {
    const originalOS = Platform.OS;
    Platform.OS = 'android';
    const { getByText } = render(
      <BottomSheetDialog>
        <Text>Android Content</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Android Content')).toBeDefined();
    Platform.OS = originalOS;
  });

  describe('when className is provided', () => {
    it('applies className after twClassName on the sheet container', () => {
      render(
        <BottomSheetDialog
          testID="bottom-sheet-dialog"
          twClassName="mt-8"
          className="mt-2"
        >
          <Text>Child</Text>
        </BottomSheetDialog>,
      );

      expect(mockStyle).toHaveBeenCalledWith(
        'bg-elevated1',
        'rounded-t-[32px] overflow-hidden border border-muted border-b-0',
        'mt-8',
        'mt-2',
      );
    });

    it('applies deprecated twClassName on the sheet container', () => {
      render(
        <BottomSheetDialog testID="bottom-sheet-dialog" twClassName="mt-8">
          <Text>Child</Text>
        </BottomSheetDialog>,
      );

      expect(mockStyle).toHaveBeenCalledWith(
        'bg-elevated1',
        'rounded-t-[32px] overflow-hidden border border-muted border-b-0',
        'mt-8',
        undefined,
      );
    });
  });

  it('imports and configures debounce from lodash/debounce', () => {
    const debounceMock = getDebounceMock();
    const actualDebounce =
      jest.requireActual<typeof import('lodash/debounce')>('lodash/debounce');
    let cancelSpy: jest.SpyInstance | undefined;

    debounceMock.mockImplementationOnce(
      (...args: Parameters<typeof actualDebounce>) => {
        const debounced = actualDebounce(...args);
        cancelSpy = jest.spyOn(debounced, 'cancel');
        return debounced;
      },
    );

    render(
      <BottomSheetDialog>
        <Text>Debounce Content</Text>
      </BottomSheetDialog>,
    );

    expect(debounceMock).toHaveBeenCalledTimes(1);
    expect(debounceMock).toHaveBeenCalledWith(expect.any(Function), 2000, {
      leading: true,
    });
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });
});
