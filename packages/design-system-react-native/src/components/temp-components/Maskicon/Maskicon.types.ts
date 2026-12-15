import type { SvgProps } from 'react-native-svg';

/**
 * Maskicon component props.
 */
export type MaskiconProps = {
  /**
   * Required address used as a unique identifier to generate the Maskicon.
   */
  address: string;
  /**
   * Optional prop to control the size of the Maskicon.
   */
  size?: number;
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
   */
  className?: string;
} & Omit<SvgProps, 'width' | 'height'>;
