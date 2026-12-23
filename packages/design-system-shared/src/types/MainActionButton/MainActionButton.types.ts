import type { ReactNode } from 'react';

import type { IconName } from '../Icon';

/**
 * MainActionButton shared props (ADR-0004).
 * Platform-independent properties shared across React and React Native.
 */
export type MainActionButtonPropsShared = {
  /**
   * Icon name rendered above the label.
   */
  iconName: IconName;
  /**
   * Label text rendered below the icon.
   */
  label: string;
  /**
   * Optional content rendered between the icon and the label.
   * Useful for supplementary content such as a balance or a badge.
   */
  children?: ReactNode;
  /**
   * Disables the button interaction and applies disabled styling.
   *
   * @default false
   */
  isDisabled?: boolean;
};
