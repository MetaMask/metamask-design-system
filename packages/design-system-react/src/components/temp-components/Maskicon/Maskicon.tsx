import React, { useMemo } from 'react';

import type { MaskiconProps } from './Maskicon.types';
import { getMaskiconSVG } from './Maskicon.utilities';

export const Maskicon = ({
  address,
  size = 32,
  className,
  ...props
}: MaskiconProps) => {
  const dataUri = useMemo(() => {
    // Normalize whitespace and encode the SVG for safe data URI usage.
    const cleanedSvg = getMaskiconSVG(address, size)
      .replace(/\s+/gu, ' ')
      .trim();
    const encoded = encodeURIComponent(cleanedSvg);
    return `data:image/svg+xml,${encoded}`;
  }, [address, size]);

  return (
    <img
      alt="maskicon"
      width={size}
      height={size}
      className={className}
      src={dataUri}
      {...props}
    />
  );
};

Maskicon.displayName = 'Maskicon';
