import { resolveClassName } from '@metamask/design-system-shared';
import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React from 'react';

import { ButtonBase } from '../ButtonBase';

import type { ButtonFilterProps } from './ButtonFilter.types';

/**
 * @deprecated Use `FilterButton` instead. This component will be removed
 * in a future major version of the design system.
 *
 * @param props - Component props.
 * @param props.isActive - Whether the filter is in the active state.
 * @param props.className - Tailwind classes for the container, applied after the component's own classes.
 * @param props.textProps - Props forwarded to the internal text element.
 * @param props.style - Style overrides applied to the container.
 * @returns The rendered filter button element.
 */
export const ButtonFilter: React.FC<ButtonFilterProps> = (props) => {
  const { isActive = false, className, textProps, style, ...restProps } = props;
  const tw = useTailwind();

  const mergedStyle = [
    tw.style(isActive ? 'bg-icon-default' : 'bg-background-muted', className),
    style,
  ];

  const mergedTextProps = {
    ...textProps,
    className: resolveClassName(
      isActive ? 'text-icon-inverse' : 'text-default',
      textProps?.className,
    ),
  };

  return (
    <ButtonBase
      textProps={mergedTextProps}
      style={mergedStyle}
      {...restProps}
    />
  );
};
