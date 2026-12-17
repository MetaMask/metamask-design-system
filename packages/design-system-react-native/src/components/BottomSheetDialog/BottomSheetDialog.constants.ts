import { AnimationDuration } from '@metamask/design-tokens';

// Defaults
/**
 * The animation duration used for initial render.
 */
export const DEFAULT_BOTTOMSHEETDIALOG_DISPLAY_DURATION =
  AnimationDuration.Fast;
/**
 * The backdrop fade-out duration when the sheet starts closing. Runs
 * concurrently with the sheet slide so the dim is gone before the sheet is.
 */
export const DEFAULT_BOTTOMSHEETDIALOG_BACKDROPFADE_DURATION =
  AnimationDuration.Quickly;
/**
 * This number represents the swipe speed to meet the velocity threshold.
 */
export const DEFAULT_BOTTOMSHEETDIALOG_SWIPETHRESHOLD_DURATION =
  AnimationDuration.Regularly;
/**
 * This indicates that 60% of the sheet needs to be offscreen to meet the distance threshold.
 */
export const DEFAULT_BOTTOMSHEETDIALOG_DISMISSTHRESHOLD = 0.6;
