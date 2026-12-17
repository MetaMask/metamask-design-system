import React from 'react';

import { resolveClassName } from '../../utils/resolve-class-name';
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
    ? resolveClassName('bg-background-muted', className)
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
