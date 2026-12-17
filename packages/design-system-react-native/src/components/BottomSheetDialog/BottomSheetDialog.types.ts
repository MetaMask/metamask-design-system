// Third party dependencies.
import type { ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

/**
 * BottomSheetDialog component props.
 */
export type BottomSheetDialogProps = {
  /**
   * Receives the dialog's open progress (0 = closed, 1 = open), updated from
   * the sheet's position on the UI thread.
   * Wired by `BottomSheet`; not part of the public API.
   *
   * @internal
   */
  animatedOpenProgress?: SharedValue<number>;
  /**
   * Driven to 0 when a close starts and reset to 1 when the sheet opens, so
   * the backdrop can fade out faster than the sheet slides.
   * Wired by `BottomSheet`; not part of the public API.
   *
   * @internal
   */
  animatedBackdropFade?: SharedValue<number>;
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
   * Optional callback that gets triggered when the sheet has finished closing.
   * It fires when the close animation completes, and does not fire when the
   * close animation is interrupted, for example when the sheet is re-opened or
   * dragged back up before it finished closing. A drag that dismisses the
   * sheet still closes it, so the callback fires when that close animation
   * completes.
   */
  onClose?: (hasPendingAction?: boolean) => void;
  /**
   * Optional callback that gets triggered when the sheet has reached its open
   * position, exactly once per open. This is either when the open animation
   * completes, or when a drag that interrupted the opening ends with the sheet
   * settled at its open position. It does not fire when the sheet is dismissed
   * before it has opened.
   */
  onOpen?: (hasPendingAction?: boolean) => void;
  /**
   * Optional Tailwind classes. Merged after the component's own classes, so `className` wins on conflicts.
   */
  className?: string;
} & ViewProps;

/**
 * Ref handle for imperative control of the BottomSheetDialog.
 */
export type BottomSheetDialogRef = {
  /**
   * Imperatively close the dialog with an optional callback that runs once the
   * sheet finishes closing, even when an earlier close attempt was interrupted;
   * a newer close request with its own callback replaces the pending one. The
   * callback does not run while the sheet is open, so an interrupted close
   * (the sheet being re-opened or dragged back up) delays it until the sheet
   * actually closes.
   */
  onCloseDialog: (callback?: () => void) => void;
  /**
   * Imperatively open the dialog with an optional callback that runs the first
   * time the sheet reaches its open position, like `onOpen`. This is either
   * when the open animation completes, or when a drag that interrupted the
   * opening ends with the sheet settled at its open position. The callback does
   * not run when the sheet is dismissed before it has opened.
   */
  onOpenDialog: (callback?: () => void) => void;
};
