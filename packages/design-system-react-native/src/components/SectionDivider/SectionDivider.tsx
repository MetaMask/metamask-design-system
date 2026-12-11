import { BoxBorderColor } from '@metamask/design-system-shared';
import React, { forwardRef } from 'react';
import type { View } from 'react-native';

import { resolveClassName } from '../../utils/resolve-class-name';
import { Box } from '../Box';

import type { SectionDividerProps } from './SectionDivider.types';

export const SectionDivider = forwardRef<View, SectionDividerProps>(
  (
    { borderWidth, borderColor, marginVertical, className, style, ...props },
    ref,
  ) => {
    const borderTopWidth = borderWidth ?? 1;
    let borderTopClass: string;
    if (borderTopWidth === 0) {
      borderTopClass = 'border-t-0';
    } else if (borderTopWidth === 1) {
      borderTopClass = 'border-t';
    } else {
      borderTopClass = `border-t-${borderTopWidth}`;
    }

    return (
      <Box
        {...props}
        ref={ref}
        borderColor={borderColor ?? BoxBorderColor.BorderMuted}
        marginVertical={marginVertical ?? 5}
        className={resolveClassName(
          `self-stretch ${borderTopClass}`,
          className,
        )}
        style={style}
      />
    );
  },
);

SectionDivider.displayName = 'SectionDivider';
