import React from 'react';

// External dependencies.
import { resolveClassName } from '../../utils/resolve-class-name';
import { ButtonIcon, ButtonIconSize } from '../ButtonIcon';
import { HeaderBase } from '../HeaderBase';
import { IconName } from '../Icon';

import type { BottomSheetHeaderProps } from './BottomSheetHeader.types';

export const BottomSheetHeader: React.FC<BottomSheetHeaderProps> = ({
  style,
  className,
  children,
  onBack,
  backButtonProps,
  onClose,
  closeButtonProps,
  ...props
}) => {
  const startAccessory = onBack ? (
    <ButtonIcon
      iconName={IconName.ArrowLeft}
      onPress={onBack}
      size={ButtonIconSize.Md}
      accessibilityLabel="Back"
      {...backButtonProps}
    />
  ) : undefined;

  const endAccessory = onClose ? (
    <ButtonIcon
      iconName={IconName.Close}
      onPress={onClose}
      size={ButtonIconSize.Md}
      accessibilityLabel="Close"
      {...closeButtonProps}
    />
  ) : undefined;
  return (
    <HeaderBase
      {...props}
      className={resolveClassName('px-2', className)}
      style={style}
      startAccessory={startAccessory}
      endAccessory={endAccessory}
    >
      {children}
    </HeaderBase>
  );
};
