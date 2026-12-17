import type { InputPropsShared } from '@metamask/design-system-shared';
import type { TextInputProps } from 'react-native';

export type InputProps = Omit<
  TextInputProps,
  'editable' | 'value' | 'defaultValue'
> &
  InputPropsShared & {
    /**
     * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
     */
    className?: string;
  };
