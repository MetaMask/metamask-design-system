import type { TextPropsShared } from '@metamask/design-system-shared';
import type { TextProps as RNTextProps } from 'react-native';

/**
 * Text component props.
 */
export type TextProps = TextPropsShared &
  RNTextProps & {
    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;
  };
