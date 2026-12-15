import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React from 'react';
import { Switch as RNSwitch, Platform, View } from 'react-native';

import { Text, TextVariant, TextColor } from '../Text';

import type { SwitchProps } from './Switch.types';

const IOS_SWITCH_MARGIN_FIX = 4;

export const Switch = ({
  isOn,
  isDisabled = false,
  onValueChange,
  label,
  className,
  style,
  accessibilityLabel,
  switchProps,
  ...props
}: SwitchProps) => {
  const tw = useTailwind();
  // Blank accessibilityLabel is omitted so the visible label can name the switch.
  const resolvedLabel =
    accessibilityLabel || label || switchProps?.accessibilityLabel || undefined;

  return (
    <View
      {...props}
      style={[
        tw.style(
          'flex-row items-center',
          isDisabled && 'opacity-50',
          className,
        ),
        style,
      ]}
    >
      {label ? (
        <Text
          variant={TextVariant.BodyMd}
          color={TextColor.TextDefault}
          style={tw`mr-2 flex-1`}
        >
          {label}
        </Text>
      ) : null}
      <RNSwitch
        {...switchProps}
        value={isOn}
        disabled={isDisabled}
        onValueChange={onValueChange}
        accessibilityRole="switch"
        accessibilityState={{
          checked: isOn,
          disabled: isDisabled,
        }}
        accessibilityLabel={resolvedLabel}
        style={[
          Platform.OS === 'ios' && { marginRight: IOS_SWITCH_MARGIN_FIX },
          switchProps?.style,
        ]}
      />
    </View>
  );
};
