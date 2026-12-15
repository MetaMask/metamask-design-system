import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React, { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { MaskiconProps } from './Maskicon.types';
import { getMaskiconSVG } from './Maskicon.utilities';

export const Maskicon = ({
  address,
  size = 32,
  className,
  style,
  ...props
}: MaskiconProps) => {
  const tw = useTailwind();
  const svgString = useMemo(
    () => getMaskiconSVG(address, size),
    [address, size],
  );

  return (
    <SvgXml
      xml={svgString}
      width={size}
      height={size}
      style={[tw.style(className), style]}
      {...props}
    />
  );
};
