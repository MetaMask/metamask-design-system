import {
  SelectButtonSize,
  SelectButtonVariant,
} from '@metamask/design-system-shared';
import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React, { forwardRef } from 'react';
import { Pressable } from 'react-native';
import type {
  PressableStateCallbackType,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';

import { resolveClassName } from '../../utils/resolve-class-name';
import { KeyValueRow } from '../KeyValueRow';
import { SelectButton } from '../SelectButton';

import type { KeyValueSelectProps } from './KeyValueSelect.types';

const ROOT_CLASS_NAME = 'w-full';

/** Overrides KeyValueRow `pr-4` so SelectButton's `pr-3` keeps a 16px trailing inset. */
const KEY_VALUE_ROW_CLASS_NAME = 'pr-1';

export const KeyValueSelect = forwardRef<View, KeyValueSelectProps>(
  (
    {
      keyLabel,
      keyStartAccessory,
      keyEndAccessory,
      keyTextProps,
      keyEndButtonIconProps,
      variant,
      value,
      valueStartAccessory,
      valueEndAccessory,
      valueTextProps,
      selectButtonProps,
      keyValueRowProps,
      isDisabled = false,
      className,
      style,
      accessibilityRole,
      ...pressableProps
    },
    ref,
  ) => {
    const tw = useTailwind();
    const rootClassName = resolveClassName(ROOT_CLASS_NAME, className);
    const { className: keyValueRowClassName, ...restKeyValueRowProps } =
      keyValueRowProps ?? {};
    const resolvedKeyValueRowClassName = resolveClassName(
      KEY_VALUE_ROW_CLASS_NAME,
      keyValueRowClassName,
    );

    const getPressableStyle = ({
      pressed,
    }: PressableStateCallbackType): StyleProp<ViewStyle> => {
      const baseStyle = tw.style(rootClassName, pressed && 'bg-pressed');

      if (!style) {
        return baseStyle;
      }

      const userStyle =
        typeof style === 'function' ? style({ pressed }) : style;

      return [baseStyle, userStyle];
    };

    const renderSelectValue = () => (
      <SelectButton
        {...selectButtonProps}
        value={value}
        startAccessory={valueStartAccessory}
        endAccessory={valueEndAccessory}
        textProps={valueTextProps}
        variant={SelectButtonVariant.Secondary}
        isDisabled={isDisabled}
        size={SelectButtonSize.Md}
        pointerEvents="none"
        accessible={false}
      />
    );

    return (
      <Pressable
        ref={ref}
        accessibilityRole={accessibilityRole ?? 'button'}
        disabled={isDisabled}
        style={getPressableStyle}
        {...pressableProps}
      >
        <KeyValueRow
          {...restKeyValueRowProps}
          className={resolvedKeyValueRowClassName}
          keyLabel={keyLabel}
          keyStartAccessory={keyStartAccessory}
          keyEndAccessory={keyEndAccessory}
          keyTextProps={keyTextProps}
          keyEndButtonIconProps={keyEndButtonIconProps}
          variant={variant}
          value={renderSelectValue()}
        />
      </Pressable>
    );
  },
);

KeyValueSelect.displayName = 'KeyValueSelect';
