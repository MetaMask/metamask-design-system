import type { IconColor } from '../Icon';

/**
 * Spinner shared props (ADR-0004).
 * Platform-independent properties shared across React and React Native.
 */
export type SpinnerPropsShared = {
  /**
   * Optional prop that sets the color of the spinner icon using predefined theme colors.
   *
   * @default IconColor.IconDefault
   */
  color?: IconColor;
  /**
   * Optional text to display next to the spinner, providing additional
   * context or information about the loading state.
   */
  loadingText?: string;
};
