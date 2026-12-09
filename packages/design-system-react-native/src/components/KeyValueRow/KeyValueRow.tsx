import {
  BoxAlignItems,
  BoxFlexDirection,
  ButtonIconSize,
  FontWeight,
  IconColor,
  KeyValueRowVariant,
  TextColor,
  TextVariant,
} from '@metamask/design-system-shared';
import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React from 'react';
import type { ReactNode } from 'react';

import { Box } from '../Box';
import { ButtonIcon } from '../ButtonIcon';
import { TextOrChildren } from '../temp-components/TextOrChildren';

import type { KeyValueRowProps } from './KeyValueRow.types';

const centerAlignedAccessory = (accessory: ReactNode) =>
  accessory ? <Box className="self-center">{accessory}</Box> : null;

export const KeyValueRow = ({
  keyStartAccessory,
  keyEndAccessory,
  keyEndButtonIconProps,
  keyLabel: keyContent,
  keyTextProps,
  valueStartAccessory,
  valueEndAccessory,
  valueEndButtonIconProps,
  value: valueContent,
  valueTextProps,
  variant = KeyValueRowVariant.Summary,
  twClassName,
  className,
  style,
  ...viewProps
}: KeyValueRowProps) => {
  const tw = useTailwind();

  const keyEndAccessoryNode =
    keyEndButtonIconProps?.iconName !== undefined &&
    keyEndButtonIconProps.iconName !== null ? (
      <ButtonIcon
        size={ButtonIconSize.Sm}
        {...keyEndButtonIconProps}
        iconName={keyEndButtonIconProps.iconName}
        iconProps={{
          color: IconColor.IconAlternative,
          ...keyEndButtonIconProps.iconProps,
        }}
      />
    ) : (
      keyEndAccessory
    );

  const valueEndAccessoryNode =
    valueEndButtonIconProps?.iconName !== undefined &&
    valueEndButtonIconProps.iconName !== null ? (
      <ButtonIcon
        size={ButtonIconSize.Sm}
        {...valueEndButtonIconProps}
        iconName={valueEndButtonIconProps.iconName}
        iconProps={{
          color: IconColor.IconDefault,
          ...valueEndButtonIconProps.iconProps,
        }}
      />
    ) : (
      valueEndAccessory
    );

  const keyBox = (
    <Box
      flexDirection={BoxFlexDirection.Row}
      alignItems={BoxAlignItems.Center}
      gap={1}
      className="min-w-0 flex-1"
    >
      {centerAlignedAccessory(keyStartAccessory)}
      <Box className="min-w-0 shrink self-center">
        <TextOrChildren
          textProps={{
            variant: TextVariant.BodyMd,
            fontWeight: FontWeight.Medium,
            color: TextColor.TextAlternative,
            numberOfLines: 1,
            ellipsizeMode: 'tail',
            ...keyTextProps,
          }}
        >
          {keyContent}
        </TextOrChildren>
      </Box>
      {centerAlignedAccessory(keyEndAccessoryNode)}
    </Box>
  );

  const valueBox = (
    <Box
      flexDirection={BoxFlexDirection.Row}
      alignItems={BoxAlignItems.Center}
      gap={1}
      className="min-w-0 max-w-[50%] shrink-0 justify-end"
    >
      {centerAlignedAccessory(valueStartAccessory)}
      <Box className="min-w-0 shrink self-center">
        <TextOrChildren
          textProps={{
            variant: TextVariant.BodyMd,
            fontWeight: FontWeight.Medium,
            color: TextColor.TextDefault,
            numberOfLines: 1,
            ellipsizeMode: 'tail',
            ...valueTextProps,
          }}
        >
          {valueContent}
        </TextOrChildren>
      </Box>
      {centerAlignedAccessory(valueEndAccessoryNode)}
    </Box>
  );

  return (
    <Box
      flexDirection={BoxFlexDirection.Row}
      alignItems={BoxAlignItems.Center}
      gap={4}
      style={[
        tw.style(
          'w-full overflow-hidden px-4',
          variant === KeyValueRowVariant.Input ? 'h-12' : 'h-10',
          twClassName,
          className,
        ),
        style,
      ]}
      {...viewProps}
    >
      {keyBox}
      {valueBox}
    </Box>
  );
};

KeyValueRow.displayName = 'KeyValueRow';
