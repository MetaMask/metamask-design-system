import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, TouchableOpacity } from 'react-native';

import { DEFAULT_OVERLAY_ANIMATION_DURATION } from './BottomSheetOverlay.constants';
import { BottomSheetOverlayProps } from './BottomSheetOverlay.types';

/**
 * @deprecated `BottomSheet` renders its overlay natively and no longer uses
 * this component. Use `BottomSheet` instead.
 *
 * @param props - Component props.
 * @param props.style - Style overrides applied to the overlay.
 * @param props.twClassName - Deprecated Tailwind override classes for the overlay; use `className`.
 * @param props.className - Tailwind classes for the overlay, applied after the component's own classes and `twClassName`.
 * @param props.onPress - Called when the overlay is pressed. The overlay is only touchable when provided.
 * @param props.touchableOpacityProps - Props forwarded to the internal touchable.
 * @returns The rendered overlay element.
 */
export const BottomSheetOverlay: React.FC<BottomSheetOverlayProps> = ({
  style,
  twClassName,
  className,
  onPress,
  touchableOpacityProps,
  ...props
}) => {
  const tw = useTailwind();
  const opacityVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacityVal, {
      toValue: 1,
      duration: DEFAULT_OVERLAY_ANIMATION_DURATION,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [opacityVal]);

  return (
    <Animated.View
      style={[
        tw.style('absolute inset-0 bg-overlay-default', twClassName, className),
        style,
        { opacity: opacityVal },
      ]}
      {...props}
    >
      {onPress && (
        <TouchableOpacity
          onPress={onPress}
          {...touchableOpacityProps}
          style={tw.style('flex-1')}
        />
      )}
    </Animated.View>
  );
};
