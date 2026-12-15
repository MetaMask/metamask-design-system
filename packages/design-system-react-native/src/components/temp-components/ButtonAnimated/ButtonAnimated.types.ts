import type { PressableProps } from 'react-native';

/**
 * ButtonAnimated component props.
 */
export type ButtonAnimatedProps = PressableProps & {
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
   */
  className?: string;
};
