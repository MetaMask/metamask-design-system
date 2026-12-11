import type { BoxPropsShared } from '@metamask/design-system-shared';
import type { ViewProps } from 'react-native';

export type BoxProps = BoxPropsShared &
  ViewProps & {
    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;
  };
