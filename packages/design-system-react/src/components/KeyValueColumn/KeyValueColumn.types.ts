import type { KeyValueColumnPropsShared } from '@metamask/design-system-shared';

import type { BoxProps } from '../Box';
import type { ButtonIconProps } from '../ButtonIcon';
import type { TextProps } from '../Text';

/**
 * KeyValueColumn component props (React platform-specific).
 *
 * Extends {@link KeyValueColumnPropsShared} with React `Box`, `Text`, and
 * `ButtonIcon` passthroughs. Uses `className` / `style` via {@link BoxProps}.
 */
export type KeyValueColumnProps = Omit<BoxProps, 'children'> &
  KeyValueColumnPropsShared & {
    /**
     * Optional props for the key {@link Text} when `keyLabel` is a string.
     * Defaults: BodyMd, Medium, TextAlternative, `ellipsis`.
     */
    keyTextProps?: Partial<Omit<TextProps, 'children'>>;
    /**
     * Optional props for the value {@link Text} when `value` is a string.
     * Defaults: BodyMd, Medium, TextDefault, `ellipsis`.
     */
    valueTextProps?: Partial<Omit<TextProps, 'children'>>;
    /**
     * When set with an `iconName`, renders a {@link ButtonIcon} as the key
     * end accessory (takes precedence over `keyEndAccessory`). Pass
     * `ariaLabel` for accessibility. Defaults: size Sm, icon color
     * IconAlternative.
     */
    keyEndButtonIconProps?: Partial<ButtonIconProps>;
    /**
     * When set with an `iconName`, renders a {@link ButtonIcon} as the value
     * end accessory (takes precedence over `valueEndAccessory`). Pass
     * `ariaLabel` for accessibility. Defaults: size Sm, icon color
     * IconDefault.
     */
    valueEndButtonIconProps?: Partial<ButtonIconProps>;
  };
