import { useTailwind } from '@metamask/design-system-twrnc-preset';
import {
  render,
  screen,
  act,
  fireEvent,
  renderHook,
} from '@testing-library/react-native';
import React, { Fragment, createRef, useEffect } from 'react';
import { Platform, Text as RNText, View } from 'react-native';
import * as Worklets from 'react-native-worklets';

// Internal dependencies.
import {
  TOAST_DISMISS_VELOCITY_THRESHOLD,
  TOAST_VISIBILITY_DURATION,
} from './Toast.constants';
import type { ToastOptions, ToasterRef } from './Toast.types';
import { ToastSeverity } from './Toast.types';
import { Toaster, toast } from './Toaster';

// Mock cancelAnimation as a jest.fn so we can assert on calls.
const mockCancelAnimation = jest.fn();
jest.mock('react-native-reanimated', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Reanimated = require('react-native-reanimated/mock');
  return {
    ...Reanimated,
    cancelAnimation: (...args: unknown[]) => mockCancelAnimation(...args),
  };
});

const mockPanGestureHandlers: {
  onStart?: () => void;
  onUpdate?: (event: { translationY: number }) => void;
  onEnd?: (event: { translationY: number; velocityY: number }) => void;
  onFinalize?: () => void;
} = {};

jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
  Gesture: {
    Pan: () => ({
      activeOffsetY() {
        return this;
      },
      failOffsetX() {
        return this;
      },
      onStart(handler: () => void) {
        mockPanGestureHandlers.onStart = handler;
        return this;
      },
      onUpdate(handler: (event: { translationY: number }) => void) {
        mockPanGestureHandlers.onUpdate = handler;
        return this;
      },
      onEnd(
        handler: (event: { translationY: number; velocityY: number }) => void,
      ) {
        mockPanGestureHandlers.onEnd = handler;
        return this;
      },
      onFinalize(handler: () => void) {
        mockPanGestureHandlers.onFinalize = handler;
        return this;
      },
    }),
  },
}));

const mockFullWindowOverlayTestId = 'full-window-overlay';

jest.mock('react-native-screens', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactMock = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View: MockView } = require('react-native');

  return {
    FullWindowOverlay: (props: {
      children: React.ReactNode;
      unstable_accessibilityContainerViewIsModal?: boolean;
    }) => {
      const {
        unstable_accessibilityContainerViewIsModal: accessibilityViewIsModal,
      } = props;
      return ReactMock.createElement(
        MockView,
        {
          accessibilityViewIsModal,
          testID: mockFullWindowOverlayTestId,
        },
        props.children,
      );
    },
  };
});

jest.mock('../Icon', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReactMock = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Text } = require('react-native');
  return {
    ...jest.requireActual('../Icon'),
    Icon: ({ name, testID }: { name: string; testID?: string }) =>
      ReactMock.createElement(Text, { testID: testID ?? `icon-${name}` }, name),
  };
});

const showToastAndWait = async (
  toasterRef: React.RefObject<ToasterRef>,
  options: ToastOptions,
) => {
  await act(async () => {
    toasterRef.current?.showToast(options);
    jest.runAllTimers();
  });
};

const triggerToastLayout = (
  toastElement: ReturnType<typeof screen.getByTestId>,
  height = 100,
) => {
  fireEvent(toastElement, 'layout', {
    nativeEvent: { layout: { height, width: 300, x: 0, y: 0 } },
  });
};

const swipeToast = async ({
  translationY,
  velocityY = 0,
}: {
  translationY: number;
  velocityY?: number;
}) => {
  await act(async () => {
    mockPanGestureHandlers.onStart?.();
    mockPanGestureHandlers.onUpdate?.({ translationY });
    mockPanGestureHandlers.onEnd?.({ translationY, velocityY });
    mockPanGestureHandlers.onFinalize?.();
    jest.runAllTimers();
  });
};

describe('Toaster', () => {
  let toasterRef: React.RefObject<ToasterRef>;

  beforeEach(() => {
    toasterRef = createRef<ToasterRef>();
    jest.clearAllMocks();
    mockPanGestureHandlers.onStart = undefined;
    mockPanGestureHandlers.onUpdate = undefined;
    mockPanGestureHandlers.onEnd = undefined;
    mockPanGestureHandlers.onFinalize = undefined;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.useRealTimers();
  });

  it('renders null with default state', () => {
    const { toJSON } = render(<Toaster ref={toasterRef} />);
    expect(toJSON()).toBeNull();
  });

  describe('native-stack overlay', () => {
    const originalPlatform = Platform.OS;

    afterEach(() => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => originalPlatform,
      });
    });

    it('mounts FullWindowOverlay while a toast is active on iOS', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      render(<Toaster ref={toasterRef} />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'iOS toast',
      });

      expect(screen.getByTestId(mockFullWindowOverlayTestId)).toBeOnTheScreen();
    });

    it('keeps the app accessibility tree available on iOS', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      render(<Toaster ref={toasterRef} />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Accessible toast',
      });

      expect(screen.getByTestId(mockFullWindowOverlayTestId)).toHaveProp(
        'accessibilityViewIsModal',
        false,
      );
    });

    it('unmounts FullWindowOverlay after the toast exits on iOS', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      render(<Toaster ref={toasterRef} />);
      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Dismissible toast',
      });

      await act(async () => {
        toasterRef.current?.closeToast();
        jest.runAllTimers();
      });

      expect(screen.queryByTestId(mockFullWindowOverlayTestId)).toBeNull();
    });

    it('keeps FullWindowOverlay mounted while replacing a toast on iOS', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      render(<Toaster ref={toasterRef} />);
      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'First toast',
      });

      await act(async () => {
        toasterRef.current?.showToast({
          hasNoTimeout: true,
          title: 'Second toast',
        });
      });

      expect(screen.getByTestId(mockFullWindowOverlayTestId)).toBeOnTheScreen();

      await act(async () => {
        jest.advanceTimersByTime(100);
      });

      expect(screen.getByText('Second toast')).toBeOnTheScreen();
    });

    it('renders the toast without FullWindowOverlay on Android', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'android',
      });
      render(<Toaster ref={toasterRef} />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Android toast',
      });

      expect(screen.getByText('Android toast')).toBeOnTheScreen();
      expect(screen.queryByTestId(mockFullWindowOverlayTestId)).toBeNull();
    });

    it('allows opting out of FullWindowOverlay on iOS via OverlayComponent', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      render(<Toaster ref={toasterRef} OverlayComponent={Fragment} />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Fragment overlay toast',
      });

      expect(screen.getByText('Fragment overlay toast')).toBeOnTheScreen();
      expect(screen.queryByTestId(mockFullWindowOverlayTestId)).toBeNull();
    });

    it('renders a custom OverlayComponent around the toast', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      const CustomOverlay = ({ children }: { children: React.ReactNode }) => (
        <View testID="custom-overlay">{children}</View>
      );
      render(<Toaster ref={toasterRef} OverlayComponent={CustomOverlay} />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Custom overlay toast',
      });

      expect(screen.getByTestId('custom-overlay')).toBeOnTheScreen();
      expect(screen.getByText('Custom overlay toast')).toBeOnTheScreen();
      expect(screen.queryByTestId(mockFullWindowOverlayTestId)).toBeNull();
    });

    it('ignores stale dismiss resetState after a new toast is shown on iOS', async () => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => 'ios',
      });
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Reanimated = require('react-native-reanimated');
      const springCallbacks: ((finished: boolean) => void)[] = [];
      const withSpringSpy = jest
        .spyOn(Reanimated, 'withSpring')
        .mockImplementation(
          (
            toValue: number,
            _config?: unknown,
            callback?: (finished: boolean) => void,
          ) => {
            if (callback) {
              springCallbacks.push(callback);
            }
            return toValue;
          },
        );

      try {
        render(<Toaster ref={toasterRef} />);
        await showToastAndWait(toasterRef, {
          hasNoTimeout: true,
          title: 'First toast',
        });

        // Start dismissing; defer the spring completion callback so it races
        // with a subsequent showToast.
        await act(async () => {
          toasterRef.current?.closeToast();
        });
        const dismissCallback = springCallbacks.shift();

        // Replace with a new toast while the dismiss callback is still queued.
        await act(async () => {
          toasterRef.current?.showToast({
            hasNoTimeout: true,
            title: 'Second toast',
          });
        });

        // Stale dismiss callback runs during the replacement gap.
        await act(async () => {
          dismissCallback?.(true);
        });

        expect(
          screen.getByTestId(mockFullWindowOverlayTestId),
        ).toBeOnTheScreen();

        await act(async () => {
          jest.advanceTimersByTime(100);
        });

        expect(screen.getByText('Second toast')).toBeOnTheScreen();
      } finally {
        withSpringSpy.mockRestore();
      }
    });
  });

  it('accepts testID on the root element via ViewProps', async () => {
    render(<Toaster ref={toasterRef} testID="custom-toast" />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Test Label',
    });
    expect(screen.getByTestId('custom-toast')).toBeDefined();
  });

  it('displays toast text when showToast is called', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Test Label',
    });
    expect(screen.getByText('Test Label')).toBeDefined();
  });

  it('displays toast with description when provided', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      description: 'Test description',
      hasNoTimeout: true,
      title: 'Test Label',
    });
    expect(screen.getByText('Test Label')).toBeDefined();
    expect(screen.getByText('Test description')).toBeDefined();
  });

  it('hides toast when closeToast is called', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Test Label',
    });
    expect(screen.getByText('Test Label')).toBeDefined();

    await act(async () => {
      toasterRef.current?.closeToast();
    });
    expect(screen.queryByText('Test Label')).toBeNull();
  });

  it('accepts topOffset option and hides on close', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Offset toast',
      topOffset: 24,
    });
    expect(screen.getByText('Offset toast')).toBeDefined();

    await act(async () => {
      toasterRef.current?.closeToast();
    });
    expect(screen.queryByText('Offset toast')).toBeNull();
  });

  it('does not render a severity icon by default', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Default toast',
    });
    expect(screen.queryByTestId('icon-Info')).toBeNull();
  });

  it('does not render a severity icon when severity is default', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      severity: ToastSeverity.Default,
      title: 'Default severity toast',
    });
    expect(screen.queryByTestId('icon-Info')).toBeNull();
  });

  it('renders the configured severity icon when provided', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      severity: ToastSeverity.Success,
      title: 'Success toast',
    });
    expect(screen.getByTestId('icon-Confirmation')).toBeDefined();
  });

  it('renders startAccessory instead of the severity icon when provided', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      startAccessory: <RNText testID="custom-accessory">Custom</RNText>,
      title: 'Custom accessory',
    });
    expect(screen.getByTestId('custom-accessory')).toBeDefined();
    expect(screen.queryByTestId('icon-Info')).toBeNull();
  });

  it('renders an action button when actionButtonLabel and actionButtonOnPress are provided', async () => {
    const onActionPress = jest.fn();
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      actionButtonLabel: 'View details',
      hasNoTimeout: true,
      actionButtonOnPress: onActionPress,
      title: 'With action',
    });
    const actionButton = screen.getByText('View details');
    expect(actionButton).toBeDefined();

    await act(async () => {
      fireEvent.press(actionButton);
    });
    expect(onActionPress).toHaveBeenCalled();
  });

  it('calls onClose and hides the toast when the close button is pressed on an action toast', async () => {
    const onClose = jest.fn();
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      actionButtonLabel: 'Retry',
      actionButtonOnPress: jest.fn(),
      hasNoTimeout: true,
      onClose,
      title: 'Action toast',
    });

    const closeBtn = screen.getByTestId('button-icon');
    await act(async () => {
      fireEvent.press(closeBtn);
    });

    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByText('Action toast')).toBeNull();
  });

  it('replaces existing toast when showToast called rapidly', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'First toast',
    });
    expect(screen.getByText('First toast')).toBeDefined();

    await act(async () => {
      toasterRef.current?.showToast({
        hasNoTimeout: false,
        title: 'Second toast',
      });
      jest.runAllTimers();
    });
    expect(screen.getByText('Second toast')).toBeDefined();
    expect(screen.queryByText('First toast')).toBeNull();
  });

  it.each(['entrance', 'dismissal'] as const)(
    'keeps the replacement toast visible after a queued %s completion',
    async (phase) => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);
      await showToastAndWait(toasterRef, { title: 'Original toast' });

      const completions: (() => void)[] = [];
      const scheduleOnRN = jest
        .spyOn(Worklets, 'scheduleOnRN')
        .mockImplementationOnce((callback, ...args) => {
          completions.push(() => callback(...args));
        });

      try {
        await act(async () => {
          if (phase === 'entrance') {
            triggerToastLayout(screen.getByTestId('toast-root'));
          } else {
            toasterRef.current?.closeToast();
          }
        });
        expect(completions).toHaveLength(1);

        await showToastAndWait(toasterRef, {
          hasNoTimeout: true,
          title: 'Replacement toast',
        });

        await act(async () => {
          completions[0]();
          jest.runAllTimers();
        });

        expect(screen.getByText('Replacement toast')).toBeOnTheScreen();
      } finally {
        scheduleOnRN.mockRestore();
      }
    },
  );

  it('triggers onLayout and animates with hasNoTimeout true', async () => {
    render(<Toaster ref={toasterRef} testID="toast-root" />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Layout toast',
    });
    const toastElement = screen.getByTestId('toast-root');
    await act(async () => {
      fireEvent(toastElement, 'layout', {
        nativeEvent: { layout: { height: 100, width: 300, x: 0, y: 0 } },
      });
    });
    expect(screen.getByText('Layout toast')).toBeDefined();
  });

  it('triggers onLayout and animates with hasNoTimeout false', async () => {
    render(<Toaster ref={toasterRef} testID="toast-root" />);
    await showToastAndWait(toasterRef, {
      hasNoTimeout: false,
      title: 'Auto-dismiss toast',
    });
    const toastElement = screen.getByTestId('toast-root');
    expect(toastElement).toBeDefined();
    await act(async () => {
      fireEvent(toastElement, 'layout', {
        nativeEvent: { layout: { height: 100, width: 300, x: 0, y: 0 } },
      });
    });
    await act(async () => {
      jest.runAllTimers();
    });
  });

  it('defaults hasNoTimeout to false when omitted', async () => {
    render(<Toaster ref={toasterRef} testID="toast-root" />);
    await showToastAndWait(toasterRef, {
      title: 'Default auto-dismiss toast',
    });
    const toastElement = screen.getByTestId('toast-root');
    expect(toastElement).toBeDefined();
    await act(async () => {
      fireEvent(toastElement, 'layout', {
        nativeEvent: { layout: { height: 100, width: 300, x: 0, y: 0 } },
      });
    });
    await act(async () => {
      jest.runAllTimers();
    });

    expect(screen.queryByText('Default auto-dismiss toast')).toBeNull();
  });

  it('preserves per-toast className while applying Toaster className', async () => {
    const tw = renderHook(() => useTailwind()).result.current;

    render(<Toaster ref={toasterRef} className="mx-4" />);
    await showToastAndWait(toasterRef, {
      testID: 'toast-surface-classes',
      title: 'Styled toast',
      className: 'my-2',
    });

    expect(screen.getByTestId('toast-surface-classes')).toHaveStyle(
      tw.style('mx-4'),
    );
    expect(screen.getByTestId('toast-surface-classes')).toHaveStyle(
      tw.style('my-2'),
    );
  });

  it('calls onClose and hides the toast when the close button is pressed', async () => {
    const onClose = jest.fn();
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      closeButtonProps: {
        accessibilityLabel: 'Dismiss toast',
        testID: 'dismiss-toast-button',
      },
      hasNoTimeout: true,
      onClose,
      title: 'Close button test',
    });

    const closeBtn = screen.getByTestId('dismiss-toast-button');
    await act(async () => {
      fireEvent.press(closeBtn);
    });

    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByText('Close button test')).toBeNull();
  });

  it('hides the close button when showCloseButton is false', async () => {
    render(<Toaster ref={toasterRef} />);
    await showToastAndWait(toasterRef, {
      closeButtonProps: {
        testID: 'dismiss-toast-button',
      },
      hasNoTimeout: true,
      showCloseButton: false,
      title: 'No close button',
    });

    expect(screen.getByText('No close button')).toBeDefined();
    expect(screen.queryByTestId('dismiss-toast-button')).toBeNull();
    expect(screen.queryByLabelText('Close toast')).toBeNull();
  });

  it('cancels animation when replacing toast with hasNoTimeout false', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Persistent toast',
    });

    await act(async () => {
      toasterRef.current?.showToast({
        hasNoTimeout: false,
        title: 'Replacement',
      });
      jest.runAllTimers();
    });
    expect(mockCancelAnimation).toHaveBeenCalled();
  });

  it('cancels animation when replacing toast even with hasNoTimeout true', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'First',
    });

    await act(async () => {
      toasterRef.current?.showToast({
        hasNoTimeout: true,
        title: 'Second',
      });
      jest.runAllTimers();
    });
    expect(mockCancelAnimation).toHaveBeenCalled();
    expect(screen.getByText('Second')).toBeDefined();
  });

  it('clears pending replacement timer when showToast is called again rapidly', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'First',
    });

    await act(async () => {
      toasterRef.current?.showToast({
        hasNoTimeout: true,
        title: 'Second',
      });
      toasterRef.current?.showToast({
        hasNoTimeout: true,
        title: 'Third',
      });
      jest.runAllTimers();
    });
    expect(screen.getByText('Third')).toBeDefined();
    expect(screen.queryByText('Second')).toBeNull();
  });

  it('clears pending replacement timer when closeToast is called', async () => {
    render(<Toaster ref={toasterRef} />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'First',
    });

    await act(async () => {
      toasterRef.current?.showToast({
        hasNoTimeout: true,
        title: 'Replacement',
      });
      toasterRef.current?.closeToast();
      jest.runAllTimers();
    });
    expect(screen.queryByText('Replacement')).toBeNull();
  });

  it('keeps persistent toast after replacing a timed toast', async () => {
    render(<Toaster ref={toasterRef} testID="toast-root" />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: false,
      title: 'Timed toast',
    });

    await act(async () => {
      triggerToastLayout(screen.getByTestId('toast-root'));
    });

    await act(async () => {
      toasterRef.current?.showToast({
        hasNoTimeout: true,
        title: 'Persistent toast',
      });
      jest.advanceTimersByTime(100);
    });

    await act(async () => {
      triggerToastLayout(screen.getByTestId('toast-root'));
      jest.runAllTimers();
    });

    expect(screen.queryByText('Timed toast')).toBeNull();
    expect(screen.getByText('Persistent toast')).toBeOnTheScreen();
  });

  it('ignores subsequent layout events after entrance has started', async () => {
    render(<Toaster ref={toasterRef} testID="toast-root" />);

    await showToastAndWait(toasterRef, {
      hasNoTimeout: true,
      title: 'Layout once toast',
    });

    await act(async () => {
      triggerToastLayout(screen.getByTestId('toast-root'), 100);
      triggerToastLayout(screen.getByTestId('toast-root'), 120);
      jest.runAllTimers();
    });

    expect(screen.getByText('Layout once toast')).toBeOnTheScreen();
  });

  describe('swipe to dismiss', () => {
    it('dismisses toast when swiped up past the distance threshold', async () => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Swipe dismiss toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
        jest.runAllTimers();
      });

      expect(screen.getByText('Swipe dismiss toast')).toBeOnTheScreen();

      await swipeToast({ translationY: -500 });

      expect(screen.queryByText('Swipe dismiss toast')).toBeNull();
    });

    it('dismisses toast when swiped up with sufficient velocity', async () => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Quick swipe toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
        jest.runAllTimers();
      });

      await swipeToast({
        translationY: -10,
        velocityY: -(TOAST_DISMISS_VELOCITY_THRESHOLD + 1),
      });

      expect(screen.queryByText('Quick swipe toast')).toBeNull();
    });

    it('keeps toast visible when swipe does not meet dismiss thresholds', async () => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Incomplete swipe toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
        jest.runAllTimers();
      });

      await swipeToast({ translationY: -10, velocityY: -100 });

      expect(screen.getByText('Incomplete swipe toast')).toBeOnTheScreen();
    });

    it('springs back when pan fails after activation (e.g. failOffsetX)', async () => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Failed pan toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
        jest.runAllTimers();
      });

      // Simulate failOffsetX: onEnd is skipped, only onFinalize runs.
      await act(async () => {
        mockPanGestureHandlers.onStart?.();
        mockPanGestureHandlers.onUpdate?.({ translationY: -10 });
        mockPanGestureHandlers.onFinalize?.();
        jest.runAllTimers();
      });

      expect(screen.getByText('Failed pan toast')).toBeOnTheScreen();
    });

    it('still auto-dismisses after an incomplete swipe during entrance', async () => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: false,
        title: 'Entrance swipe toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
      });

      await act(async () => {
        mockPanGestureHandlers.onStart?.();
        mockPanGestureHandlers.onUpdate?.({ translationY: -10 });
        mockPanGestureHandlers.onEnd?.({ translationY: -10, velocityY: -100 });
      });

      expect(screen.getByText('Entrance swipe toast')).toBeOnTheScreen();

      await act(async () => {
        jest.runAllTimers();
      });

      expect(screen.queryByText('Entrance swipe toast')).toBeNull();
    });

    it('dismisses after incomplete swipe when visibility duration already elapsed', async () => {
      let now = 1_000_000;
      const dateNowSpy = jest.spyOn(Date, 'now').mockImplementation(() => now);

      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: false,
        title: 'Elapsed swipe toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
      });

      await act(async () => {
        mockPanGestureHandlers.onStart?.();
        now += TOAST_VISIBILITY_DURATION + 1;
        mockPanGestureHandlers.onUpdate?.({ translationY: -10 });
        mockPanGestureHandlers.onEnd?.({ translationY: -10, velocityY: -100 });
        jest.runAllTimers();
      });

      expect(screen.queryByText('Elapsed swipe toast')).toBeNull();
      dateNowSpy.mockRestore();
    });

    it('does not restore toast when panned after closeToast starts dismissing', async () => {
      render(<Toaster ref={toasterRef} testID="toast-root" />);

      await showToastAndWait(toasterRef, {
        hasNoTimeout: true,
        title: 'Closing toast',
      });

      await act(async () => {
        triggerToastLayout(screen.getByTestId('toast-root'));
        jest.runAllTimers();
      });

      await act(async () => {
        toasterRef.current?.closeToast();
      });

      await swipeToast({ translationY: -10, velocityY: -100 });

      expect(screen.queryByText('Closing toast')).toBeNull();
    });

    it('ignores stale spring-back resume after toast is replaced', async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Reanimated = require('react-native-reanimated');
      const springCallbacks: ((finished: boolean) => void)[] = [];
      const withSpringSpy = jest
        .spyOn(Reanimated, 'withSpring')
        .mockImplementation(
          (
            toValue: number,
            _config?: unknown,
            callback?: (finished: boolean) => void,
          ) => {
            if (callback) {
              springCallbacks.push(callback);
            }
            return toValue;
          },
        );

      try {
        render(<Toaster ref={toasterRef} testID="toast-root" />);

        await showToastAndWait(toasterRef, {
          hasNoTimeout: false,
          title: 'Timed toast',
        });

        await act(async () => {
          triggerToastLayout(screen.getByTestId('toast-root'));
        });

        // Entrance withSpring deferred — finish it so the toast is visible.
        await act(async () => {
          const entranceCallback = springCallbacks.shift();
          entranceCallback?.(true);
        });

        await act(async () => {
          mockPanGestureHandlers.onStart?.();
          mockPanGestureHandlers.onUpdate?.({ translationY: -10 });
          mockPanGestureHandlers.onEnd?.({
            translationY: -10,
            velocityY: -100,
          });
        });

        // Spring-back is deferred; replace with a persistent toast first.
        await act(async () => {
          toasterRef.current?.showToast({
            hasNoTimeout: true,
            title: 'Persistent toast',
          });
          jest.advanceTimersByTime(100);
        });

        await act(async () => {
          triggerToastLayout(screen.getByTestId('toast-root'));
        });

        // Stale spring-back resume from the replaced toast.
        await act(async () => {
          const springBackCallback = springCallbacks.shift();
          springBackCallback?.(true);
          jest.runAllTimers();
        });

        expect(screen.queryByText('Timed toast')).toBeNull();
        expect(screen.getByText('Persistent toast')).toBeOnTheScreen();
      } finally {
        withSpringSpy.mockRestore();
      }
    });
  });
});

describe('specs for `toast` API', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('calling `toast(...)` displays a toast once <Toaster /> is mounted', async () => {
    render(<Toaster />);

    await act(async () => {
      toast({
        hasNoTimeout: true,
        title: 'Static show',
      });
      jest.runAllTimers();
    });

    expect(screen.getByText('Static show')).toBeDefined();
  });

  it('method `toast.dismiss` also dismisses the current toast', async () => {
    render(<Toaster />);

    await act(async () => {
      toast({
        hasNoTimeout: true,
        title: 'Will be dismissed',
      });
      jest.runAllTimers();
    });
    expect(screen.getByText('Will be dismissed')).toBeDefined();

    await act(async () => {
      toast.dismiss();
    });
    expect(screen.queryByText('Will be dismissed')).toBeNull();
  });

  it('calling `toast(...)` throws a helpful error when <Toaster /> is not mounted', () => {
    expect(() =>
      toast({
        hasNoTimeout: true,
        title: 'No mount',
      }),
    ).toThrow(/toast\(\) called before <Toaster \/> mounted/u);
  });

  it('method `toast.dismiss` throws a helpful error when <Toaster /> is not mounted', () => {
    expect(() => toast.dismiss()).toThrow(
      /toast.dismiss\(\) called before <Toaster \/> mounted/u,
    );
  });

  it('unregisters the global ref when <Toaster /> unmounts', () => {
    const { unmount } = render(<Toaster />);
    unmount();

    expect(() =>
      toast({
        hasNoTimeout: true,
        title: 'After unmount',
      }),
    ).toThrow(/toast\(\) called before <Toaster \/> mounted/u);
  });

  it('clears a pending replacement timer when <Toaster /> unmounts', () => {
    const { unmount } = render(<Toaster />);

    act(() => {
      toast({
        hasNoTimeout: true,
        title: 'Pending replacement',
      });
    });
    expect(jest.getTimerCount()).toBe(1);

    unmount();

    expect(jest.getTimerCount()).toBe(0);
  });

  it('calling `toast(...)` replaces the existing toast on rapid successive calls', async () => {
    render(<Toaster />);

    await act(async () => {
      toast({
        hasNoTimeout: true,
        title: 'First static',
      });
      jest.runAllTimers();
    });
    expect(screen.getByText('First static')).toBeDefined();

    await act(async () => {
      toast({
        hasNoTimeout: true,
        title: 'Second static',
      });
      jest.runAllTimers();
    });

    expect(screen.getByText('Second static')).toBeDefined();
    expect(screen.queryByText('First static')).toBeNull();
    expect(mockCancelAnimation).toHaveBeenCalled();
  });

  it('last mounted <Toaster /> wins and earlier unmount does not clear it', async () => {
    const first = render(<Toaster />);
    render(<Toaster />);

    first.unmount();

    await act(async () => {
      toast({
        hasNoTimeout: true,
        title: 'Second instance still registered',
      });
      jest.runAllTimers();
    });

    expect(screen.getByText('Second instance still registered')).toBeDefined();
  });

  it('forwarded ref and imperative toast API both drive the same instance', async () => {
    const ref = createRef<ToasterRef>();
    render(<Toaster ref={ref} />);

    await act(async () => {
      toast({
        hasNoTimeout: true,
        title: 'From static',
      });
      jest.runAllTimers();
    });
    expect(screen.getByText('From static')).toBeDefined();

    await act(async () => {
      ref.current?.closeToast();
    });
    expect(screen.queryByText('From static')).toBeNull();
  });

  it('registers the toast API before sibling passive effects run', async () => {
    const MountEffectCaller = () => {
      useEffect(() => {
        toast({
          hasNoTimeout: true,
          title: 'Shown from sibling effect',
        });
      }, []);

      return null;
    };

    render(
      <>
        <MountEffectCaller />
        <Toaster />
      </>,
    );

    await act(async () => {
      jest.runAllTimers();
    });

    expect(screen.getByText('Shown from sibling effect')).toBeDefined();
  });
});
