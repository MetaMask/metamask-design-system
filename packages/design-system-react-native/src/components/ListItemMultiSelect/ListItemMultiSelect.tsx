import { mergeTwClassName } from '@metamask/design-system-shared';
import React from 'react';

import { Checkbox } from '../Checkbox';
import { ListItem } from '../ListItem';

import type { ListItemMultiSelectProps } from './ListItemMultiSelect.types';

const noopChange = () => undefined;

export const ListItemMultiSelect = ({
  isSelected,
  accessoryGap = 3,
  className,
  ...props
}: ListItemMultiSelectProps) => {
  const resolvedClassName = isSelected
    ? mergeTwClassName('bg-background-muted', className)
    : className;

  return (
    <ListItem
      isInteractive
      className={resolvedClassName}
      endAccessory={
        <Checkbox
          isSelected={isSelected}
          onChange={noopChange}
          label=""
          pointerEvents="none"
        />
      }
      accessoryGap={accessoryGap}
      {...props}
    />
  );
};

ListItemMultiSelect.displayName = 'ListItemMultiSelect';
