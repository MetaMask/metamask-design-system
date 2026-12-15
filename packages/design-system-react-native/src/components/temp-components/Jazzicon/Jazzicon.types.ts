import type { IJazziconProps } from 'react-native-jazzicon';

/**
 * Jazzicon component props.
 */
export type JazziconProps = {
  /**
   * Optional prop used to locate this view in end-to-end tests.
   */
  testID?: string | undefined;
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
   */
  className?: string;
} & IJazziconProps;
