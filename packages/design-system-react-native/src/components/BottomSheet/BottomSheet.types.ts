import type { TrueSheetProps } from '@lodev09/react-native-true-sheet';
import type { ViewProps } from 'react-native';

/**
 * BottomSheet component props.
 */
export type BottomSheetProps = {
  /**
   * Optional content to display inside the sheet.
   */
  children?: React.ReactNode;
  /**
   * Optional callback. Will be **always** invoked when provided.
   * This callback serves as a replacement for `shouldNavigateBack` prop.
   */
  goBack?: () => void;
  /**
   * Optional prop to expand the sheet to the full screen height.
   *
   * @default false
   */
  isFullscreen?: boolean;
  /**
   * Optional boolean that indicates if the sheet can be dismissed by the user.
   * When false, swiping, tapping the overlay, and the Android back button do
   * not dismiss the sheet, and the drag handle is not visible.
   *
   * @default true
   */
  isInteractable?: boolean;
  /**
   * The native sheet always moves above the keyboard, so this prop has no effect.
   *
   * @deprecated The sheet handles the keyboard natively. Remove this prop.
   */
  keyboardAvoidingViewEnabled?: boolean;
  /**
   * Optional callback that gets triggered when the sheet is closed.
   */
  onClose?: (hasPendingAction?: boolean) => void;
  /**
   * Optional callback that gets triggered when the sheet is opened.
   */
  onOpen?: (hasPendingAction?: boolean) => void;
  /**
   * Optional ref to a `ScrollView` or `FlatList` rendered inside the sheet.
   * Lets the native sheet coordinate scrolling with dragging, keyboard insets,
   * and content-based sizing.
   */
  scrollableRef?: TrueSheetProps['scrollableRef'];
  /**
   * Tailwind CSS classes for the sheet content container.
   *
   * @deprecated Use `className` instead.
   */
  twClassName?: string;
  /**
   * Optional Tailwind classes for the sheet content container. Merged after the component's own classes and `twClassName`, so `className` wins on conflicts.
   */
  className?: string;
} & ViewProps;

export type BottomSheetPostCallback = () => void;

export type BottomSheetRef = {
  onOpenBottomSheet: (callback?: BottomSheetPostCallback) => void;
  onCloseBottomSheet: (callback?: BottomSheetPostCallback) => void;
};
