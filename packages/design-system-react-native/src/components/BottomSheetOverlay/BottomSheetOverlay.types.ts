// Third party dependencies.
import type { TouchableOpacityProps, ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

/**
 * Overlay component props.
 */
export type BottomSheetOverlayProps = {
  /** Drives opacity from 0 to 1 instead of fading in on mount. */
  animatedOpenProgress?: SharedValue<number>;
  /**
   * Tailwind CSS classes for the overlay container.
   *
   * @deprecated Use `className` instead.
   */
  twClassName?: string;
  /**
   * Optional Tailwind classes. Merged after the component's own classes and `twClassName`, so `className` wins on conflicts.
   */
  className?: string;
  /**
   * Callback function triggered when the overlay is pressed.
   */
  onPress?: () => void;
  /**
   * Props spread to the TouchableOpacity component (e.g., testID for the button).
   * Note: onPress should be passed as a top-level prop, not through this object.
   */
  touchableOpacityProps?: Omit<TouchableOpacityProps, 'onPress' | 'style'>;
} & ViewProps;
