// Third party dependencies.
import type { TouchableOpacityProps, ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

/**
 * Overlay component props.
 */
export type BottomSheetOverlayProps = {
  /**
   * Drives the backdrop opacity from the sheet's open progress.
   * Wired by `BottomSheet`; not part of the public API.
   *
   * @internal
   */
  animatedOpenProgress?: SharedValue<number>;
  /**
   * Multiplier applied to the progress-driven opacity. Driven to 0 while the
   * sheet dismisses so the dim is gone before the sheet finishes sliding.
   * Wired by `BottomSheet`; not part of the public API.
   *
   * @internal
   */
  animatedBackdropFade?: SharedValue<number>;
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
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
