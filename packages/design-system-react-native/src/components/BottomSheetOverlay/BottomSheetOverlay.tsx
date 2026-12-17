import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, TouchableOpacity } from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { DEFAULT_OVERLAY_ANIMATION_DURATION } from './BottomSheetOverlay.constants';
import { BottomSheetOverlayProps } from './BottomSheetOverlay.types';

export const BottomSheetOverlay: React.FC<BottomSheetOverlayProps> = ({
  style,
  className,
  onPress,
  touchableOpacityProps,
  animatedOpenProgress,
  animatedBackdropFade,
  ...props
}) => {
  const tw = useTailwind();
  const opacityVal = useRef(new Animated.Value(0)).current;

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';

    return {
      opacity:
        ReanimatedEasing.out(ReanimatedEasing.cubic)(
          animatedOpenProgress?.value ?? 0,
        ) * (animatedBackdropFade?.value ?? 1),
    };
  });

  useEffect(() => {
    if (animatedOpenProgress) {
      return;
    }
    Animated.timing(opacityVal, {
      toValue: 1,
      duration: DEFAULT_OVERLAY_ANIMATION_DURATION,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [animatedOpenProgress, opacityVal]);

  const overlayStyle = [
    tw.style('absolute inset-0 bg-overlay-default', className),
    style,
  ];
  const touchTarget = onPress && (
    <TouchableOpacity
      onPress={onPress}
      {...touchableOpacityProps}
      style={tw.style('flex-1')}
    />
  );

  if (animatedOpenProgress) {
    return (
      <Reanimated.View style={[...overlayStyle, animatedStyle]} {...props}>
        {touchTarget}
      </Reanimated.View>
    );
  }

  return (
    <Animated.View
      style={[...overlayStyle, { opacity: opacityVal }]}
      {...props}
    >
      {touchTarget}
    </Animated.View>
  );
};
