import { TrueSheet } from '@lodev09/react-native-true-sheet';
import {
  Theme,
  useTailwind,
  useTheme,
} from '@metamask/design-system-twrnc-preset';
import { darkTheme, lightTheme } from '@metamask/design-tokens';
import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { Platform, View } from 'react-native';

import {
  BOTTOMSHEET_CORNER_RADIUS,
  BOTTOMSHEET_GRABBER_OPTIONS,
} from './BottomSheet.constants';
import type {
  BottomSheetPostCallback,
  BottomSheetProps,
  BottomSheetRef,
} from './BottomSheet.types';

// The native sheet dismisses itself on back press when dismissible; consuming
// the event also keeps a non-interactable sheet open instead of letting
// navigation pop the screen underneath it.
const consumeBackPress = () => true;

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
      keyboardAvoidingViewEnabled: _keyboardAvoidingViewEnabled,
      ...props
    },
    ref,
  ) => {
    const tw = useTailwind();
    const theme = useTheme();
    const themeColors =
      theme === Theme.Dark ? darkTheme.colors : lightTheme.colors;
    const sheetRef = useRef<TrueSheet>(null);
    const postCallback = useRef<BottomSheetPostCallback | undefined>(undefined);
    const didNavigateBackRef = useRef(false);
    const closeRequestedRef = useRef(false);
    const didRunPostCallbackRef = useRef(false);

    const onDidPresent = useCallback(() => {
      didNavigateBackRef.current = false;
      closeRequestedRef.current = false;
      didRunPostCallbackRef.current = false;

      onOpen?.(Boolean(postCallback.current));
      const callback = postCallback.current;
      postCallback.current = undefined;
      callback?.();
    }, [onOpen]);

    const onDidDismiss = useCallback(() => {
      if (goBack && !didNavigateBackRef.current) {
        didNavigateBackRef.current = true;
        goBack();
      }

      const callback = postCallback.current;
      const hasCallback = Boolean(callback);

      onClose?.(hasCallback);

      if (!didRunPostCallbackRef.current && hasCallback) {
        didRunPostCallbackRef.current = true;
        postCallback.current = undefined;
        callback?.();
      }
    }, [goBack, onClose]);

    useImperativeHandle(ref, () => ({
      onCloseBottomSheet: (callback) => {
        if (closeRequestedRef.current) {
          return;
        }
        closeRequestedRef.current = true;
        postCallback.current = callback;
        sheetRef.current?.dismiss().catch(() => {
          closeRequestedRef.current = false;
          postCallback.current = undefined;
        });
      },
      onOpenBottomSheet: (callback) => {
        didNavigateBackRef.current = false;
        closeRequestedRef.current = false;
        didRunPostCallbackRef.current = false;
        postCallback.current = callback;
        sheetRef.current?.present().catch(() => {
          postCallback.current = undefined;
        });
      },
    }));

    const grabberOptions = useMemo(
      () => ({
        ...BOTTOMSHEET_GRABBER_OPTIONS,
        color: themeColors.border.muted,
      }),
      [themeColors],
    );

    // The native sheet has no border support, so the edge is drawn by a
    // background view that fills the sheet behind the content.
    const background = useMemo(
      () => (
        <View
          style={tw.style(
            'absolute inset-0 rounded-t-[32px] border border-b-0 border-muted bg-elevated1',
          )}
        />
      ),
      [tw],
    );

    const contentStyle = useMemo(
      () => [
        tw.style('pt-3', twClassName, className),
        Platform.OS !== 'ios' && tw.style('pb-4'),
        style,
      ],
      [tw, twClassName, className, style],
    );

    return (
      <TrueSheet
        ref={sheetRef}
        initialDetentIndex={0}
        detents={[isFullscreen ? 1 : 'auto']}
        dismissible={isInteractable}
        draggable={isInteractable}
        grabber={isInteractable}
        grabberOptions={grabberOptions}
        cornerRadius={BOTTOMSHEET_CORNER_RADIUS}
        backgroundColor={themeColors.background.elevated1}
        background={background}
        dimColor={themeColors.overlay.default}
        dimOpacity={1}
        onDidPresent={onDidPresent}
        onDidDismiss={onDidDismiss}
        onBackPress={consumeBackPress}
        style={contentStyle}
        {...props}
      >
        {children}
      </TrueSheet>
    );
  },
);

BottomSheet.displayName = 'BottomSheet';
