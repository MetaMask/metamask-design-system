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
      twClassName,
      className,
      isInteractable = true,
      isFullscreen = false,
      keyboardAvoidingViewEnabled = true,
      animateBackdrop = false,
      ...props
    },
    ref,
  ) => {
    const tw = useTailwind();
    const { bottom: screenBottomPadding } = useSafeAreaInsets();
    const { y: frameY } = useSafeAreaFrame();
    const openProgress = useSharedValue(0);
    const animatedOpenProgress = animateBackdrop ? openProgress : undefined;
    const openCallback = useRef<BottomSheetPostCallback | undefined>(undefined);
    const closeCallback = useRef<BottomSheetPostCallback | undefined>(
      undefined,
    );
    const bottomSheetDialogRef = useRef<BottomSheetDialogRef>(null);
    const didNavigateBackRef = useRef(false);
    const closeRequestedRef = useRef(false);
    const didRunPostCallbackRef = useRef(false);

    const onOpenCB = useCallback(() => {
      // Reset when the sheet is opened again.
      didNavigateBackRef.current = false;
      closeRequestedRef.current = false;
      didRunPostCallbackRef.current = false;

      const callback = openCallback.current;
      openCallback.current = undefined;
      onOpen?.(Boolean(callback));
      callback?.();
    }, [onOpen]);

    const onCloseCB = useCallback(() => {
      openCallback.current = undefined;
      if (goBack && !didNavigateBackRef.current) {
        didNavigateBackRef.current = true;
        goBack?.();
      }

      const callback = closeCallback.current;
      const hasCallback = Boolean(callback);

      onClose?.(hasCallback);

      if (!didRunPostCallbackRef.current && hasCallback) {
        didRunPostCallbackRef.current = true;
        closeCallback.current = undefined;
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
        if (closeRequestedRef.current) {
          return;
        }
        closeRequestedRef.current = true;
        openCallback.current = undefined;
        closeCallback.current = callback;
        bottomSheetDialogRef.current?.onCloseDialog();
      },
      onOpenBottomSheet: (callback) => {
        didNavigateBackRef.current = false;
        closeRequestedRef.current = false;
        didRunPostCallbackRef.current = false;
        closeCallback.current = undefined;
        openCallback.current = callback;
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
          animatedOpenProgress={animatedOpenProgress}
          touchableOpacityProps={
            animateBackdrop ? { activeOpacity: 1 } : undefined
          }
          onPress={
            isInteractable
              ? () => bottomSheetDialogRef.current?.onCloseDialog()
              : undefined
          }
        />
        <BottomSheetDialog
          animatedOpenProgress={animatedOpenProgress}
          isInteractable={isInteractable}
          onClose={onCloseCB}
          onOpen={onOpenCB}
          ref={bottomSheetDialogRef}
          isFullscreen={isFullscreen}
          twClassName={twClassName}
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
