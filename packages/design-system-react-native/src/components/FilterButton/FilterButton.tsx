import {
  ButtonVariant,
  FilterButtonSize,
  FilterButtonVariant,
  FilterButtonGroupContext,
} from '@metamask/design-system-shared';
import React, { useContext } from 'react';
import type { GestureResponderEvent } from 'react-native';

import { resolveClassName } from '../../utils/resolve-class-name';
import { Button } from '../Button';
import { IconColor } from '../Icon';
import { TextColor } from '../Text';

import type { FilterButtonProps } from './FilterButton.types';

const SELECTED_BUTTON_VARIANT_BY_FILTER_VARIANT: Record<
  FilterButtonVariant,
  ButtonVariant
> = {
  [FilterButtonVariant.Primary]: ButtonVariant.Primary,
  [FilterButtonVariant.Secondary]: ButtonVariant.Secondary,
};

export const FilterButton = ({
  children,
  textProps,
  startIconProps,
  endIconProps,
  value,
  isSelected = false,
  variant,
  isLoading = false,
  size,
  isFullWidth,
  className,
  style,
  onPress,
  ...buttonBaseRest
}: FilterButtonProps) => {
  const filterButtonGroup = useContext(FilterButtonGroupContext);
  const usesGroupSelection = filterButtonGroup !== null && value !== undefined;

  const effectiveVariant =
    variant ?? filterButtonGroup?.variant ?? FilterButtonVariant.Primary;

  const effectiveSize = size ?? filterButtonGroup?.size ?? FilterButtonSize.Sm;

  const effectiveIsFullWidth =
    isFullWidth ?? filterButtonGroup?.isEqualWidth ?? false;

  const effectiveIsSelected = usesGroupSelection
    ? filterButtonGroup.value === value
    : isSelected;

  const handlePress = (event: GestureResponderEvent) => {
    if (
      usesGroupSelection &&
      filterButtonGroup !== null &&
      value !== undefined &&
      filterButtonGroup.value !== value
    ) {
      filterButtonGroup.onChange(value);
    }
    onPress?.(event);
  };

  const buttonVariant = effectiveIsSelected
    ? SELECTED_BUTTON_VARIANT_BY_FILTER_VARIANT[effectiveVariant]
    : ButtonVariant.Tertiary;

  return (
    <Button
      {...buttonBaseRest}
      variant={buttonVariant}
      size={effectiveSize}
      isFullWidth={effectiveIsFullWidth}
      isLoading={isLoading}
      children={children}
      onPress={handlePress}
      style={style}
      className={className}
      textProps={
        effectiveIsSelected
          ? textProps
          : {
              ...textProps,
              className: resolveClassName(
                TextColor.TextAlternative,
                textProps?.className,
              ),
            }
      }
      startIconProps={
        effectiveIsSelected
          ? startIconProps
          : {
              ...startIconProps,
              className: resolveClassName(
                IconColor.IconAlternative,
                startIconProps?.className,
              ),
            }
      }
      endIconProps={
        effectiveIsSelected
          ? endIconProps
          : {
              ...endIconProps,
              className: resolveClassName(
                IconColor.IconAlternative,
                endIconProps?.className,
              ),
            }
      }
    />
  );
};

FilterButton.displayName = 'FilterButton';
