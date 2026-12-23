import type { MainActionButtonPropsShared } from '@metamask/design-system-shared';
import type {
  PressableProps,
  PressableStateCallbackType,
  StyleProp,
  ViewStyle,
} from 'react-native';

import type { IconProps } from '../Icon';
import type { TextProps } from '../Text';

/**
 * MainActionButton component props.
 *
 * Extends {@link MainActionButtonPropsShared} (ADR-0004) with React Native
 * `Icon` / `Text` passthroughs and pressable props.
 */
export type MainActionButtonProps = MainActionButtonPropsShared &
  Omit<PressableProps, 'children' | 'disabled' | 'style'> & {
    /**
     * Optional props forwarded to the internal Icon component.
     * Useful for test IDs and accessibility metadata.
     */
    iconProps?: Omit<Partial<IconProps>, 'name' | 'size' | 'color'>;
    /**
     * Optional props forwarded to the internal Text component.
     * Useful for test IDs and accessibility metadata.
     */
    labelProps?: Omit<
      Partial<TextProps>,
      'children' | 'variant' | 'fontWeight' | 'color'
    >;
    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;
    /**
     * Optional React Native style for the button container.
     */
    style?:
      | StyleProp<ViewStyle>
      | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  };
