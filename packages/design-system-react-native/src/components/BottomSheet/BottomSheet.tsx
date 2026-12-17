import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { BackHandler, KeyboardAvoidingView, Platform } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { BottomSheetDialog } from '../BottomSheetDialog';
import type { BottomSheetDialogRef } from '../BottomSheetDialog';
import { BottomSheetOverlay } from '../BottomSheetOverlay/BottomSheetOverlay';

import type {
  BottomSheetPostCallback,
  BottomSheetProps,
  BottomSheetRef,
} from './BottomSheet.types';

export const BottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>(
  (
    {
      children,
      onClose,
      onOpen,
      goBack,
      style,
      className,
      isInteractable = true,
      isFullscreen = false,
      keyboardAvoidingViewEnabled = true,
      ...props
    },
    ref,
  ) => {
    const tw = useTailwind();
    const { bottom: screenBottomPadding } = useSafeAreaInsets();
    const { y: frameY } = useSafeAreaFrame();
    // The backdrop is always animated: the dialog reports the sheet's open
    // progress into `openProgress` on the UI thread, and drives `backdropFade`
    // to 0 when a close starts so the dim is gone before the sheet is. Both
    // shared values are passed to the overlay and the dialog so they share
    // one source of truth.
    const openProgress = useSharedValue(0);
    const backdropFade = useSharedValue(1);
    // Post-callbacks are kept per direction so an open callback from an
    // abandoned open can never run as a close callback and vice versa. Each
    // runs when the dialog reports its transition completed, whichever close
    // or open animation gets there.
    const pendingOpenPostCallbackRef = useRef<
      BottomSheetPostCallback | undefined
    >(undefined);
    const pendingClosePostCallbackRef = useRef<
      BottomSheetPostCallback | undefined
    >(undefined);
    const bottomSheetDialogRef = useRef<BottomSheetDialogRef>(null);
    const didNavigateBackRef = useRef(false);

    const onOpenCB = useCallback(() => {
      // Reset when the sheet is opened again.
      didNavigateBackRef.current = false;

      onOpen?.(Boolean(pendingOpenPostCallbackRef.current));
      const callback = pendingOpenPostCallbackRef.current;
      pendingOpenPostCallbackRef.current = undefined;
      callback?.();
    }, [onOpen]);

    const onCloseCB = useCallback(() => {
      if (goBack && !didNavigateBackRef.current) {
        didNavigateBackRef.current = true;
        goBack?.();
      }

      const callback = pendingClosePostCallbackRef.current;
      const hasCallback = Boolean(callback);

      onClose?.(hasCallback);

      if (hasCallback) {
        pendingClosePostCallbackRef.current = undefined;
        callback?.();
      }
    }, [goBack, onClose]);

    // Dismiss the sheet when Android back button is pressed.
    useEffect(() => {
      if (Platform.OS !== 'android') {
        return undefined;
      }

      const hardwareBackPress = () => {
        if (isInteractable) {
          bottomSheetDialogRef.current?.onCloseDialog();
        }
        return true;
      };
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        hardwareBackPress,
      );
      return () => {
        subscription.remove();
      };
    }, [isInteractable]);

    useImperativeHandle(ref, () => ({
      onCloseBottomSheet: (callback) => {
        // No latching: the dialog fires onClose at most once per completed
        // close, so an interrupted close can be re-requested safely and the
        // latest request wins.
        pendingClosePostCallbackRef.current = callback;
        bottomSheetDialogRef.current?.onCloseDialog();
      },
      onOpenBottomSheet: (callback) => {
        didNavigateBackRef.current = false;
        pendingOpenPostCallbackRef.current = callback;
        bottomSheetDialogRef.current?.onOpenDialog();
      },
    }));

    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={
          Platform.OS === 'ios' ? -screenBottomPadding : frameY
        }
        style={[tw.style('absolute inset-0 justify-end'), style]}
        enabled={keyboardAvoidingViewEnabled}
        {...props}
      >
        <BottomSheetOverlay
          animatedOpenProgress={openProgress}
          animatedBackdropFade={backdropFade}
          onPress={
            isInteractable
              ? () => bottomSheetDialogRef.current?.onCloseDialog()
              : undefined
          }
        />
        <BottomSheetDialog
          animatedOpenProgress={openProgress}
          animatedBackdropFade={backdropFade}
          isInteractable={isInteractable}
          onClose={onCloseCB}
          onOpen={onOpenCB}
          ref={bottomSheetDialogRef}
          isFullscreen={isFullscreen}
          className={className}
          keyboardAvoidingViewEnabled={keyboardAvoidingViewEnabled}
        >
          {children}
        </BottomSheetDialog>
      </KeyboardAvoidingView>
    );
  },
);

BottomSheet.displayName = 'BottomSheet';
