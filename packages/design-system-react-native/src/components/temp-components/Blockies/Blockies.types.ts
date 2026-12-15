import type { ImageProps } from 'react-native';

/**
 * Blockies component props.
 */
export type BlockiesProps = {
  /**
   * Required address used as a unique identifier to generate the Blockies.
   */
  address: string;
  /**
   * Optional prop to control the size of the Blockies.
   */
  size?: number;
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
   */
  className?: string;
} & Omit<ImageProps, 'source' | 'width' | 'height'>;
