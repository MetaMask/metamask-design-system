import {
  BoxAlignItems,
  BoxFlexDirection,
  IconColor,
  IconName,
  IconSize,
  TextColor,
  TextVariant,
} from '@metamask/design-system-shared';
import React, { forwardRef } from 'react';

import { twMerge } from '../../utils/tw-merge';
import { Box } from '../Box';
import { Icon } from '../Icon';
import { Text } from '../Text';

import type { SpinnerProps } from './Spinner.types';

/**
 * Displays a rotating loading icon with optional loading text. Layout,
 * spacing, and label default to the React Native `Spinner` so both platforms
 * stay visually consistent.
 *
 * Implemented with direct `Box` / `Icon` / `Text`.
 */
export const Spinner = forwardRef<HTMLDivElement, SpinnerProps>(
  (
    {
      color = IconColor.IconDefault,
      spinnerIconProps,
      loadingText,
      loadingTextProps,
      className,
      style,
      ...props
    },
    ref,
  ) => (
    <Box
      ref={ref}
      flexDirection={BoxFlexDirection.Row}
      alignItems={BoxAlignItems.Center}
      gap={2}
      className={className}
      style={style}
      {...props}
    >
      <Icon
        name={IconName.Loading}
        size={IconSize.Md}
        color={color}
        {...spinnerIconProps}
        className={twMerge(
          'motion-safe:animate-spin',
          spinnerIconProps?.className,
        )}
      />
      {loadingText && (
        <Text
          variant={TextVariant.BodyMd}
          color={TextColor.TextDefault}
          {...loadingTextProps}
        >
          {loadingText}
        </Text>
      )}
    </Box>
  ),
);

Spinner.displayName = 'Spinner';
