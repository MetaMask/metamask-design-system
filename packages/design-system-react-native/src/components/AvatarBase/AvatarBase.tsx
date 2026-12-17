import {
  AvatarBaseShape,
  AvatarBaseSize,
} from '@metamask/design-system-shared';
import { useTailwind } from '@metamask/design-system-twrnc-preset';
import React from 'react';
import { View } from 'react-native';

import { resolveClassName } from '../../utils/resolve-class-name';
import { Text, TextColor, TextVariant, FontWeight } from '../Text';

import {
  TWCLASSMAP_AVATARBASE_SIZE_DIMENSION,
  TWCLASSMAP_AVATARBASE_HASBORDER_SIZE_DIMENSION,
  TWCLASSMAP_AVATARBASE_SIZE_BORDERRADIUSS_SQUARE,
  TWCLASSMAP_AVATARBASE_SIZE_BORDER,
} from './AvatarBase.constants';
import type { AvatarBaseProps } from './AvatarBase.types';

export const AvatarBase = ({
  children,
  size = AvatarBaseSize.Md,
  shape = AvatarBaseShape.Circle,
  fallbackText,
  fallbackTextProps,
  hasBorder = false,
  className,
  style,
  ...props
}: AvatarBaseProps) => {
  const tw = useTailwind();
  const { className: fallbackClassName, ...fallbackTextRest } =
    fallbackTextProps ?? {};

  return (
    <View
      {...props}
      style={[
        tw.style(
          'items-center justify-center overflow-hidden bg-alternative',
          shape === AvatarBaseShape.Circle
            ? 'rounded-full'
            : TWCLASSMAP_AVATARBASE_SIZE_BORDERRADIUSS_SQUARE[size],
          hasBorder
            ? TWCLASSMAP_AVATARBASE_HASBORDER_SIZE_DIMENSION[size]
            : TWCLASSMAP_AVATARBASE_SIZE_DIMENSION[size],
          hasBorder && TWCLASSMAP_AVATARBASE_SIZE_BORDER[size],
          className,
        ),
        style,
      ]}
    >
      {fallbackText ? (
        <Text
          color={TextColor.TextMuted}
          variant={TextVariant.BodySm}
          fontWeight={FontWeight.Medium}
          {...fallbackTextRest}
          className={resolveClassName('uppercase', fallbackClassName)}
        >
          {fallbackText}
        </Text>
      ) : (
        children
      )}
    </View>
  );
};
