import type { KeyValueRowPropsShared } from '@metamask/design-system-shared';
import type { ViewProps } from 'react-native';

import type { BoxProps } from '../Box/Box.types';
import type { ButtonIconProps } from '../ButtonIcon/ButtonIcon.types';
import type { SensitiveTextProps } from '../SensitiveText';
import type { TextProps } from '../Text/Text.types';

export type KeyValueRowProps = KeyValueRowPropsShared &
  Omit<ViewProps, 'children'> & {
    /** Optional props for the key Text when key is a string. */
    keyTextProps?: Partial<Omit<TextProps, 'children'>>;
    /** Optional props for the key column Box. `className` merges after the default `shrink-0`. */
    keyWrapperProps?: Omit<Partial<BoxProps>, 'children' | 'twClassName'>;
    /**
     * Optional props for the value SensitiveText when value is a string.
     * Supports Text props plus `isHidden` / `length`.
     */
    valueTextProps?: Partial<Omit<SensitiveTextProps, 'children'>>;
    /** Optional props for the value column Box. `className` merges after the default `min-w-0 flex-1 justify-end`. */
    valueWrapperProps?: Omit<Partial<BoxProps>, 'children' | 'twClassName'>;
    /**
     * Optional Tailwind class names applied to the outer BoxHorizontal. Merged with base styles.
     *
     * @deprecated Use `className` instead.
     */
    twClassName?: string;
    /**
     * Optional Tailwind classes. Merged after the component's own classes and `twClassName`, so `className` wins on conflicts.
     */
    className?: string;
    /** When set, renders a ButtonIcon as the key endAccessory (takes precedence over keyEndAccessory). */
    keyEndButtonIconProps?: Partial<ButtonIconProps>;
    /** When set, renders a ButtonIcon as the value endAccessory (takes precedence over valueEndAccessory). */
    valueEndButtonIconProps?: Partial<ButtonIconProps>;
  };
