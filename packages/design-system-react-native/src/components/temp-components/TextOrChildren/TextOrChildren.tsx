import React from 'react';

import { resolveClassName } from '../../../utils/resolve-class-name';
import { SensitiveText } from '../../SensitiveText';

import type { TextOrChildrenProps } from './TextOrChildren.types';

export const TextOrChildren = ({
  children,
  textProps,
  className,
}: TextOrChildrenProps) => {
  if (typeof children === 'string' || typeof children === 'number') {
    return (
      <SensitiveText
        {...textProps}
        className={resolveClassName(textProps?.className ?? '', className)}
      >
        {children}
      </SensitiveText>
    );
  }
  return <>{children}</>;
};
