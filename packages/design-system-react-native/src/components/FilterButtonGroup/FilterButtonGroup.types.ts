import type { FilterButtonGroupPropsShared } from '@metamask/design-system-shared';
import type { ScrollViewProps } from 'react-native';

/**
 * FilterButtonGroup component props.
 */
export type FilterButtonGroupProps = FilterButtonGroupPropsShared &
  Omit<ScrollViewProps, 'horizontal' | 'showsHorizontalScrollIndicator'> & {
    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;
  };
