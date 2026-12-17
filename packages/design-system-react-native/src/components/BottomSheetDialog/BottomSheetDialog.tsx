import {
  Theme,
  useTailwind,
  useTheme,
} from '@metamask/design-system-twrnc-preset';
import { darkTheme, lightTheme } from '@metamask/design-tokens';
import React, {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useImperativeHandle,
} from 'react';
import {
  LayoutChangeEvent,
  View,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

// Internal dependencies.
import {
  DEFAULT_BOTTOMSHEETDIALOG_BACKDROPFADE_DURATION,
  DEFAULT_BOTTOMSHEETDIALOG_DISPLAY_DURATION,
  DEFAULT_BOTTOMSHEETDIALOG_DISMISSTHRESHOLD,
  DEFAULT_BOTTOMSHEETDIALOG_SWIPETHRESHOLD_DURATION,
} from './BottomSheetDialog.constants';
import type {
  BottomSheetDialogRef,
  BottomSheetDialogProps,
} from './BottomSheetDialog.types';

export const BottomSheetDialog = forwardRef<
  BottomSheetDialogRef,
  BottomSheetDialogProps
>(
  (
    {
      children,
      isFullscreen = false,
      isInteractable = true,
      keyboardAvoidingViewEnabled = true,
      onClose,
      onOpen,
      style,
      className,
      animatedOpenProgress,
      animatedBackdropFade,
      ...props
    },
    ref,
  ) => {
    const tw = useTailwind();
    const currentTheme = useTheme();
    const shadowLg =
      currentTheme === Theme.Light
        ? lightTheme.shadows.size.lg
        : darkTheme.shadows.size.lg;

    const { top: screenTopPadding, bottom: screenBottomPadding } =
      useSafeAreaInsets();
    const { y: frameY, height: screenHeight } = useSafeAreaFrame();

    const maxSheetHeight = screenHeight - screenTopPadding;
    // X and Y values start on top left of the DIALOG
    // currentYOffset will be used to animate the Y position of the Dialog
    const currentYOffset = useSharedValue(screenHeight);
    const topOfDialogYValue = useSharedValue(0);
    const bottomOfDialogYValue = useSharedValue(screenHeight);
    const gestureStartYOffset = useSharedValue(0);
    // Tracks whether the current open cycle has reached the open position, so
    // onOpen fires exactly once even when the opening animation is cancelled
    // by a drag that later settles the sheet at the open position.
    const hasOpened = useSharedValue(false);
    const isMounted = useRef(false);
    // The optional callback passed to onOpenDialog, fired the first time the
    // sheet reaches its open position in the current open cycle.
    const pendingOpenCallbackRef = useRef<(() => void) | undefined>(undefined);

    // Reports the sheet's open progress (0 = closed, 1 = open) to the shared
    // value that drives the backdrop opacity, so the dim tracks the sheet
    // while it opens, is dragged, and snaps back.
    useAnimatedReaction(
      () => {
        'worklet';

        if (!animatedOpenProgress || bottomOfDialogYValue.value <= 0) {
          return 0;
        }

        return Math.max(
          0,
          Math.min(1, 1 - currentYOffset.value / bottomOfDialogYValue.value),
        );
      },
      (progress) => {
        'worklet';

        if (animatedOpenProgress) {
          animatedOpenProgress.value = progress;
        }
      },
    );

    const onOpenCB = useCallback(() => {
      onOpen?.();
    }, [onOpen]);
    const onCloseCB = useCallback(() => {
      onClose?.();
    }, [onClose]);

    const firePendingOpenCallback = useCallback(() => {
      const pendingCallback = pendingOpenCallbackRef.current;
      pendingOpenCallbackRef.current = undefined;
      pendingCallback?.();
    }, []);

    // The optional callback passed to onCloseDialog, fired the first time the
    // sheet actually finishes closing, whichever close animation completes it.
    // Unlike the open callback, callback-less close invocations (the overlay,
    // the back button, and the pan's dismissal) do not clear it, because only
    // a callback-carrying close request expresses intent about the callback.
    const pendingCloseCallbackRef = useRef<(() => void) | undefined>(undefined);

    const firePendingCloseCallback = useCallback(() => {
      const pendingCallback = pendingCloseCallbackRef.current;
      pendingCloseCallbackRef.current = undefined;
      pendingCallback?.();
    }, []);

    const markOpened = useCallback(() => {
      'worklet';

      // The explicit worklet directive is required for the same reason as the
      // gesture callbacks below: the pre-built dist is not auto-workletized.
      if (hasOpened.value) {
        return;
      }
      hasOpened.value = true;
      scheduleOnRN(onOpenCB);
      scheduleOnRN(firePendingOpenCallback);
    }, [onOpenCB, firePendingOpenCallback, hasOpened]);

    const onCloseDialog = useCallback(
      (callback?: () => void) => {
        if (callback) {
          pendingCloseCallbackRef.current = callback;
        }
        // Every close funnels through this callback (the overlay, the back
        // button, a programmatic close, and a swipe past the dismiss
        // threshold), so fading the backdrop here makes the dim disappear
        // concurrently with the sheet slide, before the sheet is gone.
        if (animatedBackdropFade) {
          animatedBackdropFade.value = withTiming(0, {
            duration: DEFAULT_BOTTOMSHEETDIALOG_BACKDROPFADE_DURATION,
            easing: Easing.inOut(Easing.quad),
          });
        }
        currentYOffset.value = withTiming(
          bottomOfDialogYValue.value,
          { duration: DEFAULT_BOTTOMSHEETDIALOG_DISPLAY_DURATION },
          (finished) => {
            // An interrupted close (a re-open, or a drag that carries the
            // sheet back up) does not close the sheet, so onClose and the
            // close callback must not fire; the pending callback survives
            // until a close animation actually completes.
            if (finished) {
              scheduleOnRN(onCloseCB);
              scheduleOnRN(firePendingCloseCallback);
            }
          },
        );
        // Ref values do not affect deps.
      },
      [onCloseCB, firePendingCloseCallback, animatedBackdropFade],
    );

    const gestureHandler = useMemo(() => {
      // These gesture callbacks need explicit 'worklet' directives because this
      // package ships a pre-built dist compiled by ts-bridge (tsc), which emits the
      // gesture chain as a namespaced call (react_native_gesture_handler_1.Gesture).
      // The consumer's Reanimated/Worklets Babel plugin does run over dist (that's
      // why useAnimatedStyle below works), but its gesture auto-detection doesn't
      // recognize that compiled namespaced form, so without these directives the
      // callbacks run on the JS thread and slow drags lag behind the finger.
      const gesture = Gesture.Pan()
        .enabled(isInteractable)
        .onStart(() => {
          'worklet';

          // Starts tracking vertical position of gesture.
          gestureStartYOffset.value = currentYOffset.value;
          // Grabbing the sheet interrupts any close in progress; bring the
          // dim back so it tracks the sheet again while the drag decides
          // between dismissing and snapping back open.
          if (animatedBackdropFade) {
            animatedBackdropFade.value = withTiming(1, {
              duration: DEFAULT_BOTTOMSHEETDIALOG_BACKDROPFADE_DURATION,
              easing: Easing.inOut(Easing.quad),
            });
          }
        })
        .onUpdate((event) => {
          'worklet';

          const { translationY } = event;
          currentYOffset.value = gestureStartYOffset.value + translationY;
          // If gesture Y value goes above the bottom of Dialog Y value(bottom of dialog),
          // which means the gesture is currently below the bottom of the dialog,
          // sets it to bottom of Dialog Y value
          if (currentYOffset.value >= bottomOfDialogYValue.value) {
            currentYOffset.value = bottomOfDialogYValue.value;
          }
          // If gesture Y value goes below the top of Dialog Y value(top of dialog),
          // which means the gesture is currently above the top of the dialog,
          // sets it to top of Dialog Y value
          if (currentYOffset.value <= topOfDialogYValue.value) {
            currentYOffset.value = topOfDialogYValue.value;
          }
        })
        .onEnd((event) => {
          'worklet';

          const { translationY, velocityY } = event;
          // finalYOffset is used to animate the Y position of the Dialog after the gesture event
          let finalYOffset: number;
          // Measuring dismissing swipe action
          const latestOffset = gestureStartYOffset.value + translationY;
          // Check if the swipe distance reach the dismiss offset threshold,
          // which is currently 60% of sheet height
          const hasReachedDismissOffset =
            latestOffset >
            bottomOfDialogYValue.value *
              DEFAULT_BOTTOMSHEETDIALOG_DISMISSTHRESHOLD;
          // Check if the gesture's vertical speed has reached the threshold to determine a swipe action
          const hasReachedSwipeThreshold =
            Math.abs(velocityY) >
            DEFAULT_BOTTOMSHEETDIALOG_SWIPETHRESHOLD_DURATION;
          const isQuickDismissing = velocityY > 0;

          // If user is swiping
          if (hasReachedSwipeThreshold) {
            // Quick swipe takes priority
            if (isQuickDismissing) {
              finalYOffset = bottomOfDialogYValue.value;
            } else {
              finalYOffset = topOfDialogYValue.value;
            }
          } else if (hasReachedDismissOffset) {
            finalYOffset = bottomOfDialogYValue.value;
          } else {
            finalYOffset = topOfDialogYValue.value;
          }

          const isDismissed = finalYOffset === bottomOfDialogYValue.value;

          if (isDismissed) {
            scheduleOnRN(onCloseDialog);
          } else {
            // Only animate dialog to a certain Y position instead
            currentYOffset.value = withTiming(
              finalYOffset,
              {
                duration: DEFAULT_BOTTOMSHEETDIALOG_DISPLAY_DURATION,
              },
              (finished) => {
                // A drag that interrupted the opening can be what settles the
                // sheet at its open position, so reaching the open position
                // here also marks the sheet as opened.
                if (finished && finalYOffset === topOfDialogYValue.value) {
                  markOpened();
                }
              },
            );
          }
        });

      return gesture;
    }, [
      isInteractable,
      currentYOffset,
      gestureStartYOffset,
      bottomOfDialogYValue,
      topOfDialogYValue,
      onCloseDialog,
      markOpened,
      animatedBackdropFade,
    ]);

    // Animate in sheet on initial render.
    const onOpenDialog = (callback?: () => void) => {
      // Every open cycle fires onOpen at most once, when the sheet reaches its
      // open position; a dismissal before that must not fire it. Storing the
      // callback in a ref lets the settle callback of a drag that interrupted
      // the opening fire it too.
      pendingOpenCallbackRef.current = callback;
      hasOpened.value = false;
      // Reset the backdrop fade so the dim tracks the sheet from the first
      // frame of the open, even when the previous close was cut short.
      if (animatedBackdropFade) {
        animatedBackdropFade.value = 1;
      }
      // Starts setting the Y position of the dialog to the bottom of the dialog
      currentYOffset.value = bottomOfDialogYValue.value;
      // Animate the Y position to the top of the dialog, then call onOpenCB
      currentYOffset.value = withTiming(
        topOfDialogYValue.value,
        {
          duration: DEFAULT_BOTTOMSHEETDIALOG_DISPLAY_DURATION,
        },
        (finished) => {
          // An interrupted opening (a drag) did not open the sheet; the drag's
          // settle callback marks the sheet opened if it settles at the top.
          if (finished) {
            markOpened();
          }
        },
      );
    };

    const updateSheetHeight = (e: LayoutChangeEvent) => {
      const { height } = e.nativeEvent.layout;
      bottomOfDialogYValue.value = height;

      if (!isMounted.current) {
        isMounted.current = true;
        onOpenDialog();
      }
    };

    const animatedSheetStyle = useAnimatedStyle(
      () => ({
        transform: [
          {
            translateY: currentYOffset.value,
          },
        ],
      }),
      [],
    );

    const sheetStyle = useMemo(
      () => [
        tw.style(
          'bg-elevated1',
          'rounded-t-[32px] overflow-hidden border border-muted border-b-0',
          className,
        ),
        {
          maxHeight: maxSheetHeight,
          paddingBottom: Platform.select({
            ios: screenBottomPadding,
            macos: screenBottomPadding,
            default: screenBottomPadding + 16,
          }),
          ...(isFullscreen && { height: maxSheetHeight }),
          ...shadowLg,
        },
        style,
      ],

      [
        tw,
        maxSheetHeight,
        screenBottomPadding,
        isFullscreen,
        shadowLg,
        style,
        className,
      ],
    );

    const combinedSheetStyle = useMemo(
      () => [...sheetStyle, animatedSheetStyle],

      [sheetStyle],
    );

    useImperativeHandle(ref, () => ({
      onOpenDialog,
      onCloseDialog,
    }));

    return (
      <KeyboardAvoidingView
        style={tw.style('absolute bottom-0 inset-x-0')}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={
          Platform.OS === 'ios' ? -screenBottomPadding : frameY
        }
        enabled={keyboardAvoidingViewEnabled}
        {...props}
      >
        <GestureDetector gesture={gestureHandler}>
          <Animated.View
            onLayout={updateSheetHeight}
            style={combinedSheetStyle}
          >
            <View
              style={tw.style(
                'self-stretch items-center p-1',
                !isInteractable && 'opacity-0',
              )}
              testID="bottom-sheet-dialog-drag-handle"
            >
              <View style={tw.style('h-1 w-10 rounded-sm bg-border-muted')} />
            </View>
            {children}
          </Animated.View>
        </GestureDetector>
      </KeyboardAvoidingView>
    );
  },
);
