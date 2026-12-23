import {
  IconColor,
  IconSize,
  TextColor,
  TextVariant,
} from '@metamask/design-system-shared';
import React, { forwardRef } from 'react';

import { twMerge } from '../../utils/tw-merge';
import { Icon } from '../Icon';
import { Text, FontWeight } from '../Text';

import type { MainActionButtonProps } from './MainActionButton.types';

/**
 * MainActionButton is a compact vertical action button that renders an icon
 * above a single-line label, with an optional `children` slot between them.
 * Use it for primary quick actions such as `Buy`, `Send`, `Receive`, or
 * `Swap`.
 *
 * Implemented with direct `Icon` / `Text` and design tokens so layout,
 * spacing, and label behavior stay aligned with the React Native component.
 */
export const MainActionButton = forwardRef<
  HTMLButtonElement,
  MainActionButtonProps
>(
  (
    {
      iconName,
      label,
      children,
      iconProps,
      labelProps,
      isDisabled = false,
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const mergedClassName = twMerge(
      'flex min-w-[68px] flex-col items-center justify-center rounded-2xl px-1 py-3',
      'bg-muted',
      !isDisabled && ['hover:bg-muted-hover', 'active:bg-muted-pressed'],
      isDisabled && 'cursor-not-allowed opacity-50',
      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-default focus-visible:ring-0',
      className,
    );

    return (
      <button
        ref={ref}
        className={mergedClassName}
        disabled={isDisabled}
        style={style}
        {...props}
      >
        <Icon
          name={iconName}
          size={IconSize.Lg}
          color={IconColor.IconAlternative}
          aria-hidden="true"
          {...iconProps}
          className={twMerge('shrink-0', iconProps?.className)}
        />
        {children && (
          <span className="mt-0.5 flex w-full flex-col items-center">
            {children}
          </span>
        )}
        <Text
          variant={TextVariant.BodySm}
          fontWeight={FontWeight.Medium}
          color={TextColor.TextDefault}
          ellipsis
          {...labelProps}
          className={twMerge(
            'mt-0.5 w-full text-center',
            labelProps?.className,
          )}
        >
          {label}
        </Text>
      </button>
    );
  },
);

MainActionButton.displayName = 'MainActionButton';
