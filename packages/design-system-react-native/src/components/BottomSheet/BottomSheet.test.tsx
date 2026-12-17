import { act, fireEvent, render } from '@testing-library/react-native';
import React, { useEffect, useRef } from 'react';
import { BackHandler, Platform, TouchableOpacity, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { BottomSheetOverlay } from '../BottomSheetOverlay/BottomSheetOverlay';

import { BottomSheet } from './BottomSheet';
import type { BottomSheetRef } from './BottomSheet.types';

jest.mock('@metamask/design-system-twrnc-preset', () => ({
  useTailwind: () => ({
    style: () => ({}),
  }),
}));

// Capture callbacks wired by BottomSheet to BottomSheetDialog
let capturedDialogOnClose: ((hasPendingAction?: boolean) => void) | undefined;
let capturedDialogOnOpen: ((hasPendingAction?: boolean) => void) | undefined;
const mockCloseDialog = jest.fn();
const mockOpenDialog = jest.fn();
let capturedDialogClassName: string | undefined;
let capturedDialogAnimatedOpenProgress: SharedValue<number> | undefined;
let capturedDialogAnimatedBackdropFade: SharedValue<number> | undefined;
// When set, the mocked dialog records the completion trigger instead of
// signalling completion synchronously, so tests can simulate a close or open
// animation that is interrupted before it finishes.
let mockDeferDialogCompletion = false;
const mockDeferredDialogCompletions: (() => void)[] = [];

jest.mock('../BottomSheetDialog', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { forwardRef, useImperativeHandle } = require('react');
  return {
    BottomSheetDialog: forwardRef(
      (
        {
          children,
          onClose,
          onOpen,
          className,
          animatedOpenProgress,
          animatedBackdropFade,
        }: {
          children?: unknown;
          onClose?: (hasPendingAction?: boolean) => void;
          onOpen?: (hasPendingAction?: boolean) => void;
          className?: string;
          animatedOpenProgress?: SharedValue<number>;
          animatedBackdropFade?: SharedValue<number>;
        },
        ref: unknown,
      ) => {
        capturedDialogOnClose = onClose;
        capturedDialogOnOpen = onOpen;
        capturedDialogClassName = className;
        capturedDialogAnimatedOpenProgress = animatedOpenProgress;
        capturedDialogAnimatedBackdropFade = animatedBackdropFade;
        useImperativeHandle(ref, () => ({
          onCloseDialog: (callback?: () => void) => {
            mockCloseDialog();
            const completeDialogClose = () => {
              onClose?.();
              callback?.();
            };
            if (mockDeferDialogCompletion) {
              mockDeferredDialogCompletions.push(completeDialogClose);
              return;
            }
            completeDialogClose();
          },
          onOpenDialog: (callback?: () => void) => {
            mockOpenDialog();
            const completeDialogOpen = () => {
              onOpen?.();
              callback?.();
            };
            if (mockDeferDialogCompletion) {
              mockDeferredDialogCompletions.push(completeDialogOpen);
              return;
            }
            completeDialogOpen();
          },
        }));
        return children;
      },
    ),
  };
});

const noop = () => undefined;

describe('BottomSheet', () => {
  beforeEach(() => {
    mockCloseDialog.mockClear();
    mockOpenDialog.mockClear();
    capturedDialogOnClose = undefined;
    capturedDialogOnOpen = undefined;
    capturedDialogAnimatedOpenProgress = undefined;
    capturedDialogAnimatedBackdropFade = undefined;
    mockDeferDialogCompletion = false;
    mockDeferredDialogCompletions.length = 0;
  });

  it('renders with testID on root element', () => {
    const { getByTestId } = render(
      <BottomSheet testID="bottom-sheet" goBack={noop}>
        <View />
      </BottomSheet>,
    );
    expect(getByTestId('bottom-sheet')).toBeDefined();
  });

  it('renders children', () => {
    const { getByTestId } = render(
      <BottomSheet goBack={noop}>
        <View testID="child-content" />
      </BottomSheet>,
    );
    expect(getByTestId('child-content')).toBeDefined();
  });

  it('renders correctly on non-iOS platforms', () => {
    const originalOS = Platform.OS;
    Platform.OS = 'android';

    const { getByTestId } = render(
      <BottomSheet testID="bottom-sheet" goBack={noop}>
        <View />
      </BottomSheet>,
    );
    expect(getByTestId('bottom-sheet')).toBeDefined();

    Platform.OS = originalOS;
  });

  it('calls onClose when dialog signals close', () => {
    const onClose = jest.fn();
    render(
      <BottomSheet goBack={noop} onClose={onClose}>
        <View />
      </BottomSheet>,
    );

    act(() => {
      capturedDialogOnClose?.();
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('passes hasPendingAction=false to onClose when no post-callback is queued', () => {
    const onClose = jest.fn();
    render(
      <BottomSheet goBack={noop} onClose={onClose}>
        <View />
      </BottomSheet>,
    );

    act(() => {
      capturedDialogOnClose?.();
    });

    expect(onClose).toHaveBeenCalledWith(false);
  });

  it('calls onOpen when dialog signals open', () => {
    const onOpen = jest.fn();
    render(
      <BottomSheet goBack={noop} onOpen={onOpen}>
        <View />
      </BottomSheet>,
    );

    act(() => {
      capturedDialogOnOpen?.();
    });

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('calls goBack when dialog closes', () => {
    const goBack = jest.fn();
    render(
      <BottomSheet goBack={goBack}>
        <View />
      </BottomSheet>,
    );

    act(() => {
      capturedDialogOnClose?.();
    });

    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it('does not call goBack twice on duplicate close signals', () => {
    const goBack = jest.fn();
    render(
      <BottomSheet goBack={goBack}>
        <View />
      </BottomSheet>,
    );

    act(() => {
      capturedDialogOnClose?.();
      capturedDialogOnClose?.();
    });

    expect(goBack).toHaveBeenCalledTimes(1);
  });

  describe('overlay interaction', () => {
    it('renders overlay touchable when isInteractable is true', () => {
      const { UNSAFE_getAllByType } = render(
        <BottomSheet goBack={noop} isInteractable>
          <View />
        </BottomSheet>,
      );
      expect(UNSAFE_getAllByType(TouchableOpacity)).toHaveLength(1);
    });

    it('does not render overlay touchable when isInteractable is false', () => {
      const { UNSAFE_queryAllByType } = render(
        <BottomSheet goBack={noop} isInteractable={false}>
          <View />
        </BottomSheet>,
      );
      expect(UNSAFE_queryAllByType(TouchableOpacity)).toHaveLength(0);
    });

    it('calls onCloseDialog when overlay is pressed', () => {
      const { UNSAFE_getAllByType } = render(
        <BottomSheet goBack={noop} isInteractable>
          <View />
        </BottomSheet>,
      );

      fireEvent.press(UNSAFE_getAllByType(TouchableOpacity)[0]);

      expect(mockCloseDialog).toHaveBeenCalledTimes(1);
    });

    it('wires the same backdrop shared values to the overlay and the dialog', () => {
      const { UNSAFE_getByType } = render(
        <BottomSheet goBack={noop}>
          <View />
        </BottomSheet>,
      );

      const overlay = UNSAFE_getByType(BottomSheetOverlay);
      expect(overlay.props.animatedOpenProgress).toBe(
        capturedDialogAnimatedOpenProgress,
      );
      expect(overlay.props.animatedBackdropFade).toBe(
        capturedDialogAnimatedBackdropFade,
      );
      expect(overlay.props.animatedOpenProgress?.value).toBe(0);
      expect(overlay.props.animatedBackdropFade?.value).toBe(1);
    });
  });

  describe('Android back button', () => {
    let backHandlerCallback: (() => boolean) | null = null;
    let originalOS: typeof Platform.OS;

    beforeEach(() => {
      originalOS = Platform.OS;
      Platform.OS = 'android';
      jest
        .spyOn(BackHandler, 'addEventListener')
        .mockImplementation((_event, handler) => {
          backHandlerCallback = handler as () => boolean;
          return { remove: jest.fn() };
        });
    });

    afterEach(() => {
      Platform.OS = originalOS;
      jest.restoreAllMocks();
      backHandlerCallback = null;
    });

    it('closes the dialog on hardware back press when isInteractable', () => {
      render(
        <BottomSheet goBack={noop} isInteractable>
          <View />
        </BottomSheet>,
      );

      act(() => {
        backHandlerCallback?.();
      });

      expect(mockCloseDialog).toHaveBeenCalledTimes(1);
    });

    it('does not close the dialog on hardware back press when not isInteractable', () => {
      render(
        <BottomSheet goBack={noop} isInteractable={false}>
          <View />
        </BottomSheet>,
      );

      act(() => {
        backHandlerCallback?.();
      });

      expect(mockCloseDialog).not.toHaveBeenCalled();
    });

    it('returns true from BackHandler to prevent default back navigation', () => {
      render(
        <BottomSheet goBack={noop} isInteractable>
          <View />
        </BottomSheet>,
      );

      const result = backHandlerCallback?.();

      expect(result).toBe(true);
    });
  });

  describe('imperative ref', () => {
    it('exposes onCloseBottomSheet and onOpenBottomSheet', () => {
      const sheetRef: { current: BottomSheetRef | null } = { current: null };
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          sheetRef.current = innerRef.current;
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);

      expect(sheetRef.current).not.toBeNull();
      expect(typeof sheetRef.current?.onCloseBottomSheet).toBe('function');
      expect(typeof sheetRef.current?.onOpenBottomSheet).toBe('function');
    });

    it('onCloseBottomSheet delegates to dialog onCloseDialog', () => {
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          act(() => {
            innerRef.current?.onCloseBottomSheet();
          });
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);

      expect(mockCloseDialog).toHaveBeenCalledTimes(1);
    });

    it('onOpenBottomSheet delegates to dialog onOpenDialog', () => {
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          act(() => {
            innerRef.current?.onOpenBottomSheet();
          });
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);

      expect(mockOpenDialog).toHaveBeenCalledTimes(1);
    });

    it('onCloseBottomSheet fires postCallback after close animation', () => {
      const callback = jest.fn();
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          act(() => {
            innerRef.current?.onCloseBottomSheet(callback);
          });
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('onOpenBottomSheet fires postCallback after open animation', () => {
      const callback = jest.fn();
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          act(() => {
            innerRef.current?.onOpenBottomSheet(callback);
          });
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('delegates repeated onCloseBottomSheet requests so the latest post-callback wins', () => {
      const firstCallback = jest.fn();
      const secondCallback = jest.fn();
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          act(() => {
            innerRef.current?.onCloseBottomSheet(firstCallback);
            innerRef.current?.onCloseBottomSheet(secondCallback);
          });
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);

      // The wrapper does not latch close requests, so both delegate; with the
      // real dialog the second close animation cancels the first and only the
      // latest request completes.
      expect(mockCloseDialog).toHaveBeenCalledTimes(2);
      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledTimes(1);
    });
  });

  describe('interrupted transitions', () => {
    const renderSheetWithRef = (
      props: { onClose?: (hasPendingAction?: boolean) => void } = {},
    ) => {
      const sheetRef: { current: BottomSheetRef | null } = { current: null };
      const TestComponent = () => {
        const innerRef = useRef<BottomSheetRef>(null);
        useEffect(() => {
          sheetRef.current = innerRef.current;
        }, []);
        return (
          <BottomSheet ref={innerRef} goBack={noop} {...props}>
            <View />
          </BottomSheet>
        );
      };

      render(<TestComponent />);
      return sheetRef;
    };

    it('closes after an interrupted close left the sheet open', () => {
      const interruptedCallback = jest.fn();
      const laterCallback = jest.fn();
      const onClose = jest.fn();
      mockDeferDialogCompletion = true;
      const sheetRef = renderSheetWithRef({ onClose });

      // The close request is interrupted; the dialog never signals close.
      act(() => {
        sheetRef.current?.onCloseBottomSheet(interruptedCallback);
      });
      expect(mockCloseDialog).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();

      // A new close request is not blocked by the interrupted one.
      act(() => {
        sheetRef.current?.onCloseBottomSheet(laterCallback);
      });
      expect(mockCloseDialog).toHaveBeenCalledTimes(2);

      // The new close completes; only its own post-callback runs.
      act(() => {
        mockDeferredDialogCompletions.shift()?.();
      });

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith(true);
      expect(laterCallback).toHaveBeenCalledTimes(1);
      expect(interruptedCallback).not.toHaveBeenCalled();
    });

    it('runs the close post-callback when a later close completes after the close request was interrupted', () => {
      const interruptedCallback = jest.fn();
      const onClose = jest.fn();
      mockDeferDialogCompletion = true;
      const sheetRef = renderSheetWithRef({ onClose });

      act(() => {
        sheetRef.current?.onCloseBottomSheet(interruptedCallback);
      });
      // The close is interrupted; the user drags the sheet back open and no
      // close signal arrives.

      // A later user dismissal (overlay, back, or swipe) completes a close.
      act(() => {
        capturedDialogOnClose?.();
      });

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith(true);
      expect(interruptedCallback).toHaveBeenCalledTimes(1);
    });

    it('replaces the pending close post-callback when a newer request provides one', () => {
      const firstCallback = jest.fn();
      const secondCallback = jest.fn();
      mockDeferDialogCompletion = true;
      const sheetRef = renderSheetWithRef();

      act(() => {
        sheetRef.current?.onCloseBottomSheet(firstCallback);
        sheetRef.current?.onCloseBottomSheet(secondCallback);
      });
      act(() => {
        capturedDialogOnClose?.();
      });

      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(firstCallback).not.toHaveBeenCalled();
    });

    it('does not run an open post-callback from an abandoned open when the sheet closes', () => {
      const openCallback = jest.fn();
      const onClose = jest.fn();
      mockDeferDialogCompletion = true;
      const sheetRef = renderSheetWithRef({ onClose });

      act(() => {
        sheetRef.current?.onOpenBottomSheet(openCallback);
      });
      // The open never completes; the user dismisses the sheet instead and
      // the dialog signals the close.
      act(() => {
        capturedDialogOnClose?.();
      });

      expect(onClose).toHaveBeenCalledWith(false);
      expect(openCallback).not.toHaveBeenCalled();
    });
  });

  describe('when className is provided', () => {
    beforeEach(() => {
      capturedDialogClassName = undefined;
    });

    it('forwards className to the dialog', () => {
      render(
        <BottomSheet className="mt-2">
          <View />
        </BottomSheet>,
      );

      expect(capturedDialogClassName).toBe('mt-2');
    });
  });
});
