import { mergeTwClassName } from '@metamask/design-system-shared';
import React from 'react';

import { Icon, IconColor, IconName, IconSize } from '../Icon';
import { ListItem } from '../ListItem';

import type { ListItemSelectProps } from './ListItemSelect.types';

export const ListItemSelect = ({
  isSelected,
  showSelectedIcon = false,
  endAccessory,
  accessoryGap = 3,
  className,
  ...props
}: ListItemSelectProps) => {
  const showCheck = isSelected && showSelectedIcon;
  const resolvedEndAccessory = showCheck ? (
    <Icon
      name={IconName.Check}
      size={IconSize.Lg}
      color={IconColor.IconDefault}
    />
  ) : (
    endAccessory
  );

  const resolvedClassName = isSelected
    ? mergeTwClassName('bg-background-muted', className)
    : className;

  return (
    <ListItem
      isInteractive
      className={resolvedClassName}
      endAccessory={resolvedEndAccessory}
      accessoryGap={accessoryGap}
      {...props}
    />
  );
};

ListItemSelect.displayName = 'ListItemSelect';
