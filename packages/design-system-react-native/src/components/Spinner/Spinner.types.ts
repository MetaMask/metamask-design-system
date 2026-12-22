import type { SpinnerPropsShared } from '@metamask/design-system-shared';
import type { ViewProps } from 'react-native';

import type { IconProps } from '../Icon';
import type { TextProps } from '../Text';

/**
 * Spinner component props.
 *
 * Extends {@link SpinnerPropsShared} (ADR-0004) with React Native `Icon` /
 * `Text` passthroughs.
 */
export type SpinnerProps = SpinnerPropsShared & {
  /**
   * Optional props to be passed to the spinner icon element.
   */
  spinnerIconProps?: Partial<IconProps>;
  /**
   * Optional props to be passed to the loadingText element.
   */
  loadingTextProps?: Omit<Partial<TextProps>, 'children'>;
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
   */
  className?: string;
} & ViewProps;
