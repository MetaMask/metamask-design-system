import type { MainActionButtonPropsShared } from '@metamask/design-system-shared';
import type { ComponentProps } from 'react';

import type { IconProps } from '../Icon';
import type { TextProps } from '../Text';

/**
 * MainActionButton component props.
 *
 * Extends {@link MainActionButtonPropsShared} (ADR-0004) with React `Icon` /
 * `Text` passthroughs and native button props.
 */
export type MainActionButtonProps = Omit<
  ComponentProps<'button'>,
  'children' | 'disabled'
> &
  MainActionButtonPropsShared & {
    /**
     * Optional props forwarded to the internal Icon element. Use for test IDs
     * and accessibility metadata; `name`, `size`, and `color` are controlled
     * by the component.
     */
    iconProps?: Omit<Partial<IconProps>, 'name' | 'size' | 'color'>;
    /**
     * Optional props forwarded to the internal Text element. Use for test IDs
     * and accessibility metadata without overriding typography defaults.
     */
    labelProps?: Omit<
      Partial<TextProps>,
      'children' | 'variant' | 'fontWeight' | 'color'
    >;
  };
