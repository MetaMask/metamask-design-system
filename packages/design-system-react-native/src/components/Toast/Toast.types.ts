import type { ToastPropsShared } from '@metamask/design-system-shared';
import { ToastSeverity } from '@metamask/design-system-shared';
import type { ComponentType, ReactNode } from 'react';
import type { ViewProps } from 'react-native';

import type { BannerBaseProps } from '../BannerBase';
import type { IconProps } from '../Icon/Icon.types';

export { ToastSeverity };
export type { ToastPropsShared };

/**
 * Optional props for the leading severity `Icon`.
 */
export type ToastIconProps = Omit<IconProps, 'name' | 'size' | 'color'>;

/**
 * Shared toast props aligned with BannerBase, plus optional severity/icon props.
 */
export type ToastSharedProps = Omit<BannerBaseProps, 'closeButtonProps'> & {
  closeButtonProps?: Omit<
    NonNullable<BannerBaseProps['closeButtonProps']>,
    'onPress'
  >;
  severity?: ToastSeverity;
  iconAlertProps?: ToastIconProps;
};

/**
 * Toast options used by the imperative `toast(...)` API.
 */
export type ToastOptions = ToastSharedProps & {
  hasNoTimeout?: boolean;
  topOffset?: number;
  /**
   * When `false`, hides the close button on the imperative toast.
   * Swipe-to-dismiss, auto-dismiss, and `toast.dismiss()` still work.
   * Defaults to `true`.
   */
  showCloseButton?: boolean;
};

/**
 * Toaster component reference.
 */
export type ToasterRef = {
  showToast: (toastOptions: ToastOptions) => void;
  closeToast: () => void;
};

/**
 * Toast component props intended for direct rendering of a single toast surface.
 */
export type ToastProps = ToastSharedProps;

/**
 * Toaster component props.
 * Extends ViewProps to inherit standard React Native props such as testID and accessibilityLabel.
 */
export type ToasterProps = {
  /**
   * Optional Tailwind CSS classes for the toast container.
   *
   * @deprecated Use `className` instead.
   */
  twClassName?: string;
  /**
   * Optional Tailwind classes. Merged after the component's own classes and `twClassName`, so `className` wins on conflicts.
   */
  className?: string;
  /**
   * Optional custom wrapper component rendered around the toast overlay.
   * Defaults to `FullWindowOverlay` on iOS and renders directly on other platforms.
   * Pass `React.Fragment` to opt out of `FullWindowOverlay` on iOS, or supply a custom overlay container.
   */
  OverlayComponent?: ComponentType<{ children: ReactNode }>;
} & Omit<ViewProps, 'style'>;
