import type { ButtonFilterPropsShared } from '@metamask/design-system-shared';

import type { ButtonBaseProps } from '../ButtonBase';

export type ButtonFilterProps = Omit<
  ButtonBaseProps,
  'textClassName' | 'className'
> &
  ButtonFilterPropsShared & {
    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;
  };
