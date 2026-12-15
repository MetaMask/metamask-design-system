import type { SwitchPropsShared } from '@metamask/design-system-shared';
import type { SwitchProps as RNSwitchProps, ViewProps } from 'react-native';

/**
 * Switch component props (React Native platform-specific)
 * Extends shared props from @metamask/design-system-shared with React Native specific platform concerns
 */
export type SwitchProps = SwitchPropsShared &
  ViewProps & {
    /**
     * Required callback for when the switch value changes.
     * Use this to update your state.
     */
    onValueChange: (value: boolean) => void;

    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;

    /**
     * Optional props to pass directly to the underlying React Native `Switch` component.
     */
    switchProps?: Omit<RNSwitchProps, 'value' | 'disabled' | 'onValueChange'>;
  };
