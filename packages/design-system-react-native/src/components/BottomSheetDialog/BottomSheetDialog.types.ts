// Third party dependencies.
import type { ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

/**
 * BottomSheetDialog component props.
 */
export type BottomSheetDialogProps = {
  /** Receives the dialog's open progress (0 = closed, 1 = open). */
  animatedOpenProgress?: SharedValue<number>;
  /**
   * Optional content to display inside the dialog.
   */
  children?: React.ReactNode;
  /**
   * Optional prop to toggle full screen state of BottomSheetDialog.
   *
   * @default false
   */
  isFullscreen?: boolean;
  /**
   * Optional boolean that indicates if the sheet is swippable.
   * This affects whether or not tapping on the overlay will dismiss
   * the sheet as well, and whether the drag handle indicator is visible.
   * When false, the drag handle is not visible.
   *
   * @default true
   */
  isInteractable?: boolean;
  /**
   * Optional boolean that indicates if the KeyboardAvoidingView is enabled.
   *
   * @default true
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
   * Tailwind CSS classes for the dialog container.
   *
   * @deprecated Use `className` instead.
   */
  twClassName?: string;
  /**
   * Optional Tailwind classes. Merged after the component's own classes and `twClassName`, so `className` wins on conflicts.
   */
  className?: string;
} & ViewProps;

/**
 * Ref handle for imperative control of the BottomSheetDialog.
 */
export type BottomSheetDialogRef = {
  /**
   * Imperatively close the dialog with an optional callback after animation completes.
   */
  onCloseDialog: (callback?: () => void) => void;
  /**
   * Imperatively open the dialog with an optional callback after animation completes.
   */
  onOpenDialog: (callback?: () => void) => void;
};
