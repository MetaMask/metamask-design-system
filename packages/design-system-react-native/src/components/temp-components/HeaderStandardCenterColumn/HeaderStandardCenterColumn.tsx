// Third party dependencies.
import React from 'react';

// External dependencies.
import { resolveClassName } from '../../../utils/resolve-class-name';
import { Box, BoxAlignItems, BoxFlexDirection } from '../../Box';
import type { TextProps } from '../../Text';
import { FontWeight, TextColor, TextVariant } from '../../Text';
import { TextOrChildren } from '../TextOrChildren';

// Internal dependencies.
import type { HeaderStandardCenterColumnProps } from './HeaderStandardCenterColumn.types';

export function HeaderStandardCenterColumn({
  title,
  titleProps,
  subtitle,
  subtitleProps,
  className,
}: HeaderStandardCenterColumnProps) {
  let subtitleTextProps: Omit<Partial<TextProps>, 'children'> | undefined;
  if (subtitle && typeof subtitle === 'string') {
    const { className: subtitleClassName, ...subtitleTextRest } =
      subtitleProps ?? {};
    subtitleTextProps = {
      variant: TextVariant.BodySm,
      color: TextColor.TextAlternative,
      ...subtitleTextRest,
      className: resolveClassName('-mt-0.5', subtitleClassName),
    };
  }

  return (
    <Box
      flexDirection={BoxFlexDirection.Column}
      alignItems={BoxAlignItems.Center}
      className={className}
    >
      <TextOrChildren
        textProps={{
          variant: TextVariant.BodyMd,
          fontWeight: FontWeight.Bold,
          ...titleProps,
        }}
      >
        {title}
      </TextOrChildren>
      {subtitle ? (
        <TextOrChildren textProps={subtitleTextProps}>
          {subtitle}
        </TextOrChildren>
      ) : null}
    </Box>
  );
}
