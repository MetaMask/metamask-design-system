import type { SpinnerPropsShared } from '@metamask/design-system-shared';

import type { BoxProps } from '../Box';
import type { IconProps } from '../Icon';
import type { TextProps } from '../Text';

/**
 * Spinner component props (React platform-specific).
 *
 * Extends {@link SpinnerPropsShared} (ADR-0004) with React `Icon` / `Text`
 * passthroughs and `className` / `style` via {@link BoxProps}.
 */
export type SpinnerProps = Omit<BoxProps, 'children'> &
  SpinnerPropsShared & {
    /**
     * Optional props to be passed to the spinner icon element.
     */
    spinnerIconProps?: Partial<IconProps>;
    /**
     * Optional props to be passed to the loading text element.
     */
    loadingTextProps?: Omit<Partial<TextProps>, 'children'>;
  };
