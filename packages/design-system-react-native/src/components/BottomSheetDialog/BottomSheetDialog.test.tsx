// Third party dependencies
import { AnimationDuration } from '@metamask/design-tokens';
import {
  render,
  renderHook,
  act,
  fireEvent,
} from '@testing-library/react-native';
import React, { useRef, useEffect } from 'react';
import { Platform } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import type { ReactTestInstance } from 'react-test-renderer';

// External dependencies.
import { Text } from '../Text';

// Internal dependencies
import { BottomSheetDialog } from './BottomSheetDialog';
import type {
  BottomSheetDialogProps,
  BottomSheetDialogRef,
} from './BottomSheetDialog.types';

const mockThemeRef = { current: 'light' };
const mockStyle = jest.fn((...args: string[]) => args);

// Captured reaction from the last rendered dialog, so tests can drive the
// open-progress reporting that runs on the UI thread in production.
let reportOpenProgress: (() => void) | undefined;

type PanCallbacks = {
  onStart?: () => void;
  onUpdate?: (event: { translationY: number }) => void;
  onEnd?: (event: { translationY: number; velocityY: number }) => void;
};

type TimingCallback = (finished?: boolean) => void;

const findSheetLayoutNode = (
  current: ReactTestInstance | null,
): ReactTestInstance | null => {
  if (!current) {
    return null;
  }
  if (current.props.onLayout) {
    return current;
  }
  return findSheetLayoutNode(current.parent);
};

jest.mock('react-native-gesture-handler', () => {
  const panCallbacks: PanCallbacks = {};

  return {
    GestureDetector: ({ children }: { children: React.ReactNode }) => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { View } = require('react-native');
      return <View>{children}</View>;
    },
    Gesture: {
      Pan: () => {
        const gesture: Record<string, unknown> = {};
        gesture.enabled = () => gesture;
        gesture.onStart = (callback: PanCallbacks['onStart']) => {
          panCallbacks.onStart = callback;
          return gesture;
        };
        gesture.onUpdate = (callback: PanCallbacks['onUpdate']) => {
          panCallbacks.onUpdate = callback;
          return gesture;
        };
        gesture.onEnd = (callback: PanCallbacks['onEnd']) => {
          panCallbacks.onEnd = callback;
          return gesture;
        };
        return gesture;
      },
    },
    GestureHandlerRootView: 'View',
    State: {},
    Directions: {},
    panCallbacks,
  };
});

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
    // The reaction runs on the UI thread in production; capture it so tests
    // can drive the progress reporting manually.
    useAnimatedReaction: (
      prepare: () => number,
      react: (progress: number) => void,
    ) => {
      reportOpenProgress = () => react(prepare());
    },
  };
});

describe('BottomSheetDialog', () => {
  afterEach(() => {
    mockThemeRef.current = 'light';
    mockStyle.mockClear();
    reportOpenProgress = undefined;
  });

  it('renders correctly with children', () => {
    const { getByText } = render(
      <BottomSheetDialog>
        <Text>Test Child</Text>
      </BottomSheetDialog>,
    );
    expect(getByText('Test Child')).toBeDefined();
  });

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

  it('renders with custom className', () => {
    const { getByText } = render(
      <BottomSheetDialog className="rounded-t-xl">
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

  it('closes the dialog when a downward swipe passes the dismiss threshold', () => {
    const onCloseDialog = jest.fn();
    const { getByText } = render(
      <BottomSheetDialog onClose={onCloseDialog}>
        <Text>Gesture Content</Text>
      </BottomSheetDialog>,
    );
    const { panCallbacks } = jest.requireMock<{
      panCallbacks: PanCallbacks;
    }>('react-native-gesture-handler');

    const content = getByText('Gesture Content');
    let layoutNode = content.parent;
    while (layoutNode && !layoutNode.props.onLayout) {
      layoutNode = layoutNode.parent;
    }
    expect(layoutNode).not.toBeNull();
    act(() => {
      fireEvent(layoutNode as NonNullable<typeof layoutNode>, 'layout', {
        nativeEvent: { layout: { height: 400, width: 300, x: 0, y: 0 } },
      });
      panCallbacks.onStart?.();
      panCallbacks.onUpdate?.({ translationY: 500 });
      panCallbacks.onEnd?.({ translationY: 500, velocityY: 5000 });
    });

    expect(onCloseDialog).toHaveBeenCalled();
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
    it('applies className on the sheet container', () => {
      render(
        <BottomSheetDialog testID="bottom-sheet-dialog" className="mt-2">
          <Text>Child</Text>
        </BottomSheetDialog>,
      );

      expect(mockStyle).toHaveBeenCalledWith(
        'bg-elevated1',
        'rounded-t-[32px] overflow-hidden border border-muted border-b-0',
        'mt-2',
      );
    });
  });

  describe('open and close callback timing', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Reanimated = require('react-native-reanimated');

    const getPanCallbacks = (): PanCallbacks =>
      jest.requireMock<{ panCallbacks: PanCallbacks }>(
        'react-native-gesture-handler',
      ).panCallbacks;

    const fireLayoutEvent = (layoutNode: ReactTestInstance) => {
      act(() => {
        fireEvent(layoutNode, 'layout', {
          nativeEvent: { layout: { height: 400, width: 300, x: 0, y: 0 } },
        });
      });
    };

    const dragPan = (translationY: number, velocityY = 0) => {
      const { panCallbacks } = {
        panCallbacks: getPanCallbacks(),
      };
      act(() => {
        panCallbacks.onStart?.();
        panCallbacks.onUpdate?.({ translationY });
        panCallbacks.onEnd?.({ translationY, velocityY });
      });
    };

    let timingCallbacks: TimingCallback[];
    let withTimingSpy: jest.SpyInstance;

    beforeEach(() => {
      timingCallbacks = [];
      // Defer every animation callback so each test decides when an animation
      // finishes and with which `finished` result.
      withTimingSpy = jest
        .spyOn(Reanimated, 'withTiming')
        .mockImplementation(
          (toValue: number, _config?: unknown, callback?: TimingCallback) => {
            if (callback) {
              timingCallbacks.push(callback);
            }
            return toValue;
          },
        );
    });

    afterEach(() => {
      withTimingSpy.mockRestore();
    });

    const shiftTimingCallback = () => timingCallbacks.shift();

    const renderSheet = (
      props: Omit<BottomSheetDialogProps, 'children'> = {},
    ): { ref: { current: BottomSheetDialogRef | null } } => {
      const ref: { current: BottomSheetDialogRef | null } = { current: null };

      const TestComponent = () => {
        const innerRef = useRef<BottomSheetDialogRef>(null);

        useEffect(() => {
          ref.current = innerRef.current;
        }, []);

        return (
          <BottomSheetDialog ref={innerRef} {...props}>
            <Text>Sheet content</Text>
          </BottomSheetDialog>
        );
      };

      const { getByText } = render(<TestComponent />);
      const layoutNode = findSheetLayoutNode(getByText('Sheet content').parent);
      expect(layoutNode).not.toBeNull();
      fireLayoutEvent(layoutNode as ReactTestInstance);

      return { ref };
    };

    describe('when the open animation completes', () => {
      it('calls onOpen once', () => {
        const onOpenMock = jest.fn();
        renderSheet({ onOpen: onOpenMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });

      it('does not call onOpen again when a later drag settles the sheet at the open position', () => {
        const onOpenMock = jest.fn();
        renderSheet({ onOpen: onOpenMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        dragPan(100);
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });
    });

    describe('when a drag interrupts the opening', () => {
      it('calls onOpen once when the drag settles the sheet at the open position', () => {
        const onOpenMock = jest.fn();
        renderSheet({ onOpen: onOpenMock });

        act(() => {
          shiftTimingCallback()?.(false);
        });
        expect(onOpenMock).not.toHaveBeenCalled();
        dragPan(100);
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });

      it('calls onOpen once when repeated drags settle the sheet at the open position', () => {
        const onOpenMock = jest.fn();
        renderSheet({ onOpen: onOpenMock });

        act(() => {
          shiftTimingCallback()?.(false);
        });
        expect(onOpenMock).not.toHaveBeenCalled();
        // The first drag settles the sheet at the open position, but its
        // settle animation is interrupted by a second drag.
        dragPan(100);
        act(() => {
          shiftTimingCallback()?.(false);
        });
        dragPan(-50);
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });

      it('calls onOpen once when a quick upward swipe settles the sheet at the open position', () => {
        const onOpenMock = jest.fn();
        renderSheet({ onOpen: onOpenMock });

        act(() => {
          shiftTimingCallback()?.(false);
        });
        expect(onOpenMock).not.toHaveBeenCalled();
        dragPan(-50, -5000);
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });

      it('does not call onOpen when the drag dismisses the sheet', () => {
        const onOpenMock = jest.fn();
        const onCloseMock = jest.fn();
        renderSheet({ onOpen: onOpenMock, onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(false);
        });
        dragPan(500, 5000);
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).not.toHaveBeenCalled();
        expect(onCloseMock).toHaveBeenCalledTimes(1);
      });

      it('does not call onOpen when a slow drag past the dismiss threshold dismisses the sheet', () => {
        const onOpenMock = jest.fn();
        const onCloseMock = jest.fn();
        renderSheet({ onOpen: onOpenMock, onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(false);
        });
        dragPan(300);
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).not.toHaveBeenCalled();
        expect(onCloseMock).toHaveBeenCalledTimes(1);
      });
    });

    describe('when the onOpenDialog callback is provided', () => {
      it('calls the callback when the open animation completes', () => {
        const onOpenMock = jest.fn();
        const openCallbackMock = jest.fn();
        const { ref } = renderSheet({ onOpen: onOpenMock });

        act(() => {
          ref.current?.onOpenDialog(openCallbackMock);
        });
        // The mount open is cancelled by the imperative re-open.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
        expect(openCallbackMock).toHaveBeenCalledTimes(1);
      });

      it('calls the callback when a drag interrupted the opening and settles the sheet at the open position', () => {
        const onOpenMock = jest.fn();
        const openCallbackMock = jest.fn();
        const { ref } = renderSheet({ onOpen: onOpenMock });

        act(() => {
          ref.current?.onOpenDialog(openCallbackMock);
        });
        // The mount open is cancelled by the imperative re-open.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        dragPan(100);
        expect(openCallbackMock).not.toHaveBeenCalled();
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
        expect(openCallbackMock).toHaveBeenCalledTimes(1);
      });

      it('does not call the callback when the sheet is dismissed before it opened', () => {
        const onOpenMock = jest.fn();
        const onCloseMock = jest.fn();
        const openCallbackMock = jest.fn();
        const { ref } = renderSheet({
          onOpen: onOpenMock,
          onClose: onCloseMock,
        });

        act(() => {
          ref.current?.onOpenDialog(openCallbackMock);
        });
        // The mount open is cancelled by the imperative re-open.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        // The pan cancels the imperative open and dismisses the sheet.
        dragPan(500, 5000);
        // The cancelled imperative open callback fires with finished=false.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        // The dismissal close animation completes.
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(openCallbackMock).not.toHaveBeenCalled();
        expect(onOpenMock).not.toHaveBeenCalled();
        expect(onCloseMock).toHaveBeenCalledTimes(1);
      });
    });

    describe('when the sheet closes', () => {
      it('calls onClose once when the close animation completes', () => {
        const onCloseMock = jest.fn();
        const { ref } = renderSheet({ onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog();
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
      });

      it('calls the onCloseDialog callback when the close animation completes', () => {
        const onCloseMock = jest.fn();
        const closeCallbackMock = jest.fn();
        const { ref } = renderSheet({ onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog(closeCallbackMock);
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
        expect(closeCallbackMock).toHaveBeenCalledTimes(1);
      });

      it('does not call onClose when the close animation is interrupted by re-opening the sheet', () => {
        const onOpenMock = jest.fn();
        const onCloseMock = jest.fn();
        const { ref } = renderSheet({
          onOpen: onOpenMock,
          onClose: onCloseMock,
        });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog();
        });
        act(() => {
          ref.current?.onOpenDialog();
        });
        // The interrupted close callback fires with finished=false.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).not.toHaveBeenCalled();
        expect(onOpenMock).toHaveBeenCalledTimes(2);
      });

      it('does not call onClose when a drag during the close settles the sheet back at the open position', () => {
        const onOpenMock = jest.fn();
        const onCloseMock = jest.fn();
        const closeCallbackMock = jest.fn();
        const { ref } = renderSheet({
          onOpen: onOpenMock,
          onClose: onCloseMock,
        });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog(closeCallbackMock);
        });
        // The pan cancels the close animation and the drag settles the sheet
        // back at the open position.
        dragPan(-200);
        // The cancelled close callback fires with finished=false.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).not.toHaveBeenCalled();
        expect(closeCallbackMock).not.toHaveBeenCalled();
        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });

      it('runs the onCloseDialog callback when the drag that interrupted the close dismisses the sheet', () => {
        const onCloseMock = jest.fn();
        const closeCallbackMock = jest.fn();
        const { ref } = renderSheet({ onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog(closeCallbackMock);
        });
        // The pan interrupts that close and drags the sheet past the dismiss
        // threshold, which starts a new close animation.
        dragPan(500, 5000);
        // The interrupted close callback fires with finished=false.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        // The dismissal close animation completes and runs the pending
        // callback.
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
        expect(closeCallbackMock).toHaveBeenCalledTimes(1);
      });

      it('runs the onCloseDialog callback when a later close completes after the sheet was dragged back open', () => {
        const onCloseMock = jest.fn();
        const closeCallbackMock = jest.fn();
        const { ref } = renderSheet({ onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog(closeCallbackMock);
        });
        // The drag cancels that close and settles the sheet back open.
        dragPan(-200);
        act(() => {
          shiftTimingCallback()?.(false);
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });
        expect(closeCallbackMock).not.toHaveBeenCalled();

        // A later close without a callback completes; the pending callback
        // from the interrupted request runs with it.
        act(() => {
          ref.current?.onCloseDialog();
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
        expect(closeCallbackMock).toHaveBeenCalledTimes(1);
      });

      it('calls onClose once when a second close request supersedes the first', () => {
        const onCloseMock = jest.fn();
        const firstCallbackMock = jest.fn();
        const secondCallbackMock = jest.fn();
        const { ref } = renderSheet({ onClose: onCloseMock });

        act(() => {
          shiftTimingCallback()?.(true);
        });
        act(() => {
          ref.current?.onCloseDialog(firstCallbackMock);
          ref.current?.onCloseDialog(secondCallbackMock);
        });
        // The first close animation is cancelled by the second.
        act(() => {
          shiftTimingCallback()?.(false);
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onCloseMock).toHaveBeenCalledTimes(1);
        expect(firstCallbackMock).not.toHaveBeenCalled();
        expect(secondCallbackMock).toHaveBeenCalledTimes(1);
      });
    });

    describe('when the dialog reports the open progress', () => {
      const renderDialogWithProgress = () => {
        const { result } = renderHook(() => useSharedValue(0));
        return {
          progress: result.current,
          ...renderSheet({ animatedOpenProgress: result.current }),
        };
      };

      it('reports the sheet position as open progress while opening, dragging, and closing', () => {
        const { progress, ref } = renderDialogWithProgress();

        act(() => {
          ref.current?.onOpenDialog();
        });
        act(() => {
          reportOpenProgress?.();
        });
        const open = progress.value;

        const panCallbacks = getPanCallbacks();
        act(() => {
          panCallbacks.onStart?.();
          panCallbacks.onUpdate?.({ translationY: 160 });
        });
        act(() => {
          reportOpenProgress?.();
        });
        const dragging = progress.value;

        act(() => {
          ref.current?.onCloseDialog();
        });
        act(() => {
          reportOpenProgress?.();
        });

        expect([open, dragging, progress.value]).toStrictEqual([1, 0.6, 0]);
      });

      it('reports 0 before the sheet height is measured', () => {
        const { result } = renderHook(() => useSharedValue(0));
        render(
          <BottomSheetDialog animatedOpenProgress={result.current}>
            <Text>Early report</Text>
          </BottomSheetDialog>,
        );

        // No layout has fired, so the sheet height is unknown and the
        // progress stays 0.
        act(() => {
          reportOpenProgress?.();
        });

        expect(result.current.value).toBe(0);
      });

      it('opens normally when no progress shared value is wired', () => {
        const onOpenMock = jest.fn();
        renderSheet({ onOpen: onOpenMock });

        act(() => {
          reportOpenProgress?.();
        });
        act(() => {
          shiftTimingCallback()?.(true);
        });

        expect(onOpenMock).toHaveBeenCalledTimes(1);
      });
    });

    describe('when the dialog drives the backdrop fade', () => {
      const renderSheetWithBackdropFade = () => {
        const { result } = renderHook(() => useSharedValue(1));
        return {
          fade: result.current,
          ...renderSheet({ animatedBackdropFade: result.current }),
        };
      };

      it('fades the backdrop to 0 when a close starts', () => {
        const { ref, fade } = renderSheetWithBackdropFade();

        act(() => {
          ref.current?.onCloseDialog();
        });

        expect(fade.value).toBe(0);
        expect(withTimingSpy).toHaveBeenCalledWith(
          0,
          expect.objectContaining({ duration: AnimationDuration.Quickly }),
        );
      });

      it('resets the backdrop fade to 1 when the sheet opens', () => {
        const { ref, fade } = renderSheetWithBackdropFade();

        act(() => {
          ref.current?.onCloseDialog();
        });
        expect(fade.value).toBe(0);

        act(() => {
          ref.current?.onOpenDialog();
        });

        expect(fade.value).toBe(1);
      });

      it('restores the backdrop fade when a drag interrupts the close', () => {
        const { ref, fade } = renderSheetWithBackdropFade();

        act(() => {
          ref.current?.onCloseDialog();
        });
        expect(fade.value).toBe(0);

        dragPan(-200);

        expect(fade.value).toBe(1);
      });
    });
  });
});
