import {
  BoxAlignItems,
  BoxFlexDirection,
  ButtonIconSize,
  FontWeight,
  IconColor,
  TextColor,
  TextVariant,
} from '@metamask/design-system-shared';
import React, { forwardRef } from 'react';
import type { ReactNode } from 'react';

import { Box } from '../Box';
import { ButtonIcon } from '../ButtonIcon';
import { Text } from '../Text';

import type { KeyValueColumnProps } from './KeyValueColumn.types';

type TextSlotProps = Partial<
  Omit<React.ComponentProps<typeof Text>, 'children'>
>;

const renderText = (
  content: ReactNode,
  defaults: TextSlotProps,
  textProps?: TextSlotProps,
): ReactNode => {
  if (typeof content === 'string') {
    return (
      <Text {...defaults} {...textProps}>
        {content}
      </Text>
    );
  }
  return content;
};

/**
 * Vertical key above value with optional accessories. String `keyLabel` /
 * `value` use `Text` with BodyMd Medium defaults and ellipsis. Implemented
 * with direct `Box` + leaf text (no TextOrChildren / BoxRow / BoxColumn).
 */
export const KeyValueColumn = forwardRef<HTMLDivElement, KeyValueColumnProps>(
  (
    {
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
      className,
      style,
      ...props
    },
    ref,
  ) => {
    let keyEndAccessoryNode = keyEndAccessory;
    if (
      keyEndButtonIconProps &&
      keyEndButtonIconProps.iconName !== undefined &&
      keyEndButtonIconProps.iconName !== null
    ) {
      keyEndAccessoryNode = (
        <ButtonIcon
          size={ButtonIconSize.Sm}
          {...keyEndButtonIconProps}
          iconName={keyEndButtonIconProps.iconName}
          ariaLabel={keyEndButtonIconProps.ariaLabel ?? 'More information'}
          iconProps={{
            color: IconColor.IconAlternative,
            ...keyEndButtonIconProps.iconProps,
          }}
        />
      );
    }

    let valueEndAccessoryNode = valueEndAccessory;
    if (
      valueEndButtonIconProps &&
      valueEndButtonIconProps.iconName !== undefined &&
      valueEndButtonIconProps.iconName !== null
    ) {
      valueEndAccessoryNode = (
        <ButtonIcon
          size={ButtonIconSize.Sm}
          {...valueEndButtonIconProps}
          iconName={valueEndButtonIconProps.iconName}
          ariaLabel={valueEndButtonIconProps.ariaLabel ?? 'Action'}
          iconProps={{
            color: IconColor.IconDefault,
            ...valueEndButtonIconProps.iconProps,
          }}
        />
      );
    }

    return (
      <Box
        ref={ref}
        flexDirection={BoxFlexDirection.Column}
        className={className}
        style={style}
        {...props}
      >
        <Box
          flexDirection={BoxFlexDirection.Row}
          alignItems={BoxAlignItems.Center}
          gap={1}
          className="w-full min-w-0"
        >
          {keyStartAccessory}
          {renderText(
            keyContent,
            {
              variant: TextVariant.BodyMd,
              fontWeight: FontWeight.Medium,
              color: TextColor.TextAlternative,
              ellipsis: true,
            },
            keyTextProps,
          )}
          {keyEndAccessoryNode}
        </Box>
        <Box
          flexDirection={BoxFlexDirection.Row}
          alignItems={BoxAlignItems.Center}
          gap={1}
          className="w-full min-w-0"
        >
          {valueStartAccessory}
          {renderText(
            valueContent,
            {
              variant: TextVariant.BodyMd,
              fontWeight: FontWeight.Medium,
              color: TextColor.TextDefault,
              ellipsis: true,
            },
            valueTextProps,
          )}
          {valueEndAccessoryNode}
        </Box>
      </Box>
    );
  },
);

KeyValueColumn.displayName = 'KeyValueColumn';
