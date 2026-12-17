import { Theme, useTheme } from '@metamask/design-system-twrnc-preset';
import { act, fireEvent, render } from '@testing-library/react-native';
import React, { createRef } from 'react';
import {
  AccessibilityInfo,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import {
  PULL_MOVE_ACTIVATION,
  PULL_REFRESH_THRESHOLD,
  REFRESH_OUTRO_DURATION_MS,
  REFRESH_OUTRO_LEAD_IN_DURATION_MS,
} from './PullToRefresh.constants';

import {
  PullToRefresh,
  PullToRefreshScrollView,
  PullToRefreshTestIds,
} from '.';

const mockUseReducedMotion = jest.fn(() => false);

jest.mock('react-native-reanimated', () => {
  const ReactActual = jest.requireActual('react');
  const Reanimated = jest.requireActual('react-native-reanimated/mock');

  const createSharedValue = (init: unknown) => {
    const ref = ReactActual.useRef(null);
    if (ref.current === null) {
      ref.current = Reanimated.useSharedValue(init);
    }
    return ref.current;
  };

  return {
    ...Reanimated,
    useSharedValue: createSharedValue,
    useReducedMotion: () => mockUseReducedMotion(),
  };
});

let mockRiveFileError: Error | null = null;
let mockInstanceError: Error | null = null;
let mockMissingProps = false;
let mockWriteThrows = false;
let mockRiveViewRef: object | null = {};
let capturedRiveViewOnError:
  | ((err: { message: string; type: number }) => void)
  | undefined;

const mockSetIsPulling = jest.fn((_v: boolean) => {
  if (mockWriteThrows) {
    throw new Error('isPulling write error');
  }
});
const mockSetIsRefreshing = jest.fn((_v: boolean) => {
  if (mockWriteThrows) {
    throw new Error('isRefreshing write error');
  }
});
const mockSetPullProgress = jest.fn((_v: number) => {
  if (mockWriteThrows) {
    throw new Error('pullProgress write error');
  }
});

const mockRiveFile = { id: 'mock-rive-file' };
const mockInstance = {
  booleanProperty: (name: string) => {
    if (mockMissingProps) {
      return null;
    }
    if (name === 'isPulling') {
      return { set: mockSetIsPulling };
    }
    if (name === 'isRefreshing') {
      return { set: mockSetIsRefreshing };
    }
    return null;
  },
  numberProperty: () =>
    mockMissingProps ? null : { set: mockSetPullProgress },
};

jest.mock('@rive-app/react-native', () => {
  const ReactActual = jest.requireActual('react');
  const { View: RNView } = jest.requireActual('react-native');

  return {
    Alignment: { Center: 'Center' },
    Fit: { Contain: 'Contain' },
    RiveView: (props: Record<string, unknown>) => {
      capturedRiveViewOnError = props.onError as typeof capturedRiveViewOnError;
      return ReactActual.createElement(RNView, { testID: props.testID });
    },
    useRiveFile: (input?: unknown) => {
      if (mockRiveFileError) {
        return { riveFile: null, isLoading: false, error: mockRiveFileError };
      }
      if (input === undefined) {
        return {
          riveFile: null,
          isLoading: false,
          error: new Error('No Rive file input provided.'),
        };
      }
      return {
        riveFile: mockRiveFile,
        isLoading: false,
        error: null,
      };
    },
    useViewModelInstance: (file: unknown) => {
      if (!file) {
        return {
          instance: null,
          error: new Error('No Rive file input provided.'),
        };
      }
      if (mockInstanceError) {
        return { instance: null, error: mockInstanceError };
      }
      return {
        instance: mockInstance,
        error: null,
      };
    },
    useRive: () => ({
      riveViewRef: mockRiveViewRef,
      setHybridRef: jest.fn(),
    }),
  };
});

type GestureHandlerMap = {
  onTouchesDown?: (e: unknown, sm: { fail: jest.Mock }) => void;
  onTouchesMove?: (
    e: unknown,
    sm: { fail: jest.Mock; activate: jest.Mock },
  ) => void;
  onUpdate?: (e: { translationY: number }) => void;
  onEnd?: (e: { translationY: number }) => void;
  onFinalize?: () => void;
};

let latestPanHandlers: GestureHandlerMap = {};

jest.mock('react-native-gesture-handler', () => {
  const ReactActual = jest.requireActual('react');
  return {
    GestureDetector: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement(ReactActual.Fragment, null, children),
    Gesture: {
      Native: () => ({}),
      Simultaneous: (a: unknown, b: unknown) => ({ a, b }),
      Pan: () => {
        const handlers: GestureHandlerMap = {};
        latestPanHandlers = handlers;
        const chain = {
          manualActivation: () => chain,
          simultaneousWithExternalGesture: () => chain,
          onTouchesDown: (fn: GestureHandlerMap['onTouchesDown']) => {
            handlers.onTouchesDown = fn;
            return chain;
          },
          onTouchesMove: (fn: GestureHandlerMap['onTouchesMove']) => {
            handlers.onTouchesMove = fn;
            return chain;
          },
          onUpdate: (fn: GestureHandlerMap['onUpdate']) => {
            handlers.onUpdate = fn;
            return chain;
          },
          onEnd: (fn: GestureHandlerMap['onEnd']) => {
            handlers.onEnd = fn;
            return chain;
          },
          onFinalize: (fn: GestureHandlerMap['onFinalize']) => {
            handlers.onFinalize = fn;
            return chain;
          },
        };
        return chain;
      },
    },
  };
});

jest.mock('@metamask/design-system-twrnc-preset', () => {
  const actual = jest.requireActual('@metamask/design-system-twrnc-preset');
  return {
    ...actual,
    useTheme: jest.fn(() => actual.Theme.Light),
  };
});

describe('PullToRefresh', () => {
  const mockRiveSource = 123;
  let screenReaderListener: ((enabled: boolean) => void) | undefined;

  const flushMicrotasks = async () => {
    await act(async () => {
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockSetIsPulling.mockImplementation((_v: boolean) => {
      if (mockWriteThrows) {
        throw new Error('isPulling write error');
      }
    });
    mockSetIsRefreshing.mockImplementation((_v: boolean) => {
      if (mockWriteThrows) {
        throw new Error('isRefreshing write error');
      }
    });
    mockSetPullProgress.mockImplementation((_v: number) => {
      if (mockWriteThrows) {
        throw new Error('pullProgress write error');
      }
    });
    mockRiveFileError = null;
    mockInstanceError = null;
    mockMissingProps = false;
    mockWriteThrows = false;
    mockRiveViewRef = {};
    capturedRiveViewOnError = undefined;
    screenReaderListener = undefined;
    mockUseReducedMotion.mockReturnValue(false);
    (useTheme as jest.Mock).mockReturnValue(Theme.Light);

    jest
      .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
      .mockResolvedValue(false);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((_event, handler) => {
        screenReaderListener = handler as (enabled: boolean) => void;
        return { remove: jest.fn() } as unknown as ReturnType<
          typeof AccessibilityInfo.addEventListener
        >;
      });
    jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(jest.fn());
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('renders the Rive indicator when riveSource and animation are enabled', async () => {
    const onRefresh = jest.fn();
    const fnRef = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={onRefresh}
        riveSource={mockRiveSource}
      >
        {({ scrollProps, refreshControl, renderScrollComponent }) =>
          renderScrollComponent({
            ...scrollProps,
            refreshControl,
            ref: fnRef,
            children: <View testID="child" />,
          })
        }
      </PullToRefresh>,
    );
    await flushMicrotasks();

    expect(getByTestId(PullToRefreshTestIds.INDICATOR)).toBeOnTheScreen();
    expect(getByTestId(PullToRefreshTestIds.RIVE)).toBeOnTheScreen();
    expect(queryByTestId(PullToRefreshTestIds.FALLBACK)).toBeNull();
    expect(getByTestId('child')).toBeOnTheScreen();
    expect(fnRef).toHaveBeenCalled();
  });

  it('falls back to native RefreshControl when enableAnimation is false', async () => {
    const onRefresh = jest.fn();
    const onRefreshStart = jest.fn();
    const { queryByTestId, UNSAFE_getByType } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={onRefresh}
        onRefreshStart={onRefreshStart}
        riveSource={mockRiveSource}
        enableAnimation={false}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl}>
            <View testID="child" />
          </ScrollView>
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    expect(queryByTestId(PullToRefreshTestIds.INDICATOR)).toBeNull();

    const rc = UNSAFE_getByType(RefreshControl);
    expect(rc.props.testID).toBe(PullToRefreshTestIds.FALLBACK);
    expect(rc.props.enabled).toBe(true);
    act(() => {
      rc.props.onRefresh();
    });

    expect(onRefreshStart).toHaveBeenCalledTimes(1);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('falls back to native RefreshControl when riveSource is omitted', async () => {
    const { queryByTestId, UNSAFE_getByType } = render(
      <PullToRefresh refreshing={false} onRefresh={jest.fn()}>
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    expect(queryByTestId(PullToRefreshTestIds.INDICATOR)).toBeNull();
    expect(UNSAFE_getByType(RefreshControl).props.testID).toBe(
      PullToRefreshTestIds.FALLBACK,
    );
  });

  it('uses dark theme colors when Theme.Dark is active', async () => {
    (useTheme as jest.Mock).mockReturnValue(Theme.Dark);
    const { UNSAFE_getByType } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        enableAnimation={false}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    const rc = UNSAFE_getByType(RefreshControl);
    expect(rc.props.tintColor).toBeDefined();
    expect(rc.props.colors).toHaveLength(1);
  });

  it('disables both Rive and native RefreshControl when isActive is false', async () => {
    const { queryByTestId, UNSAFE_getByType } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        isActive={false}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    expect(queryByTestId(PullToRefreshTestIds.INDICATOR)).toBeNull();
    const rc = UNSAFE_getByType(RefreshControl);
    expect(rc.props.testID).toBeUndefined();
    expect(rc.props.enabled).toBe(false);
    expect(rc.props.onRefresh).toBeUndefined();
  });

  it('falls back when reduced motion or screen reader is enabled', async () => {
    mockUseReducedMotion.mockReturnValue(true);
    const { queryByTestId, getByTestId, rerender, UNSAFE_getByType } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    expect(queryByTestId(PullToRefreshTestIds.INDICATOR)).toBeNull();
    expect(UNSAFE_getByType(RefreshControl).props.testID).toBe(
      PullToRefreshTestIds.FALLBACK,
    );

    mockUseReducedMotion.mockReturnValue(false);
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    expect(getByTestId(PullToRefreshTestIds.INDICATOR)).toBeOnTheScreen();

    act(() => {
      screenReaderListener?.(true);
    });
    expect(queryByTestId(PullToRefreshTestIds.INDICATOR)).toBeNull();
  });

  it('reports errors and falls back on Rive file, view model, missing property, or RiveView error', async () => {
    const onError = jest.fn();
    mockRiveFileError = new Error('load failed');

    const { rerender, queryByTestId, UNSAFE_getByType } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    expect(onError).toHaveBeenCalledWith(
      mockRiveFileError,
      'PullToRefresh: Rive file failed to load',
    );
    expect(UNSAFE_getByType(RefreshControl).props.testID).toBe(
      PullToRefreshTestIds.FALLBACK,
    );

    mockRiveFileError = null;
    mockInstanceError = new Error('vm failed');
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    expect(onError).toHaveBeenCalledWith(
      mockInstanceError,
      'PullToRefresh: Rive View Model failed to load',
    );

    mockInstanceError = null;
    mockMissingProps = true;
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
        isActive={false}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
        isActive
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      'PullToRefresh: Rive error (0)',
    );
    expect(queryByTestId(PullToRefreshTestIds.INDICATOR)).toBeNull();

    mockMissingProps = false;
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
        isActive={false}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
        isActive
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    act(() => {
      capturedRiveViewOnError?.({ message: 'runtime boom', type: 2 });
    });
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'runtime boom' }),
      'PullToRefresh: Rive error (2)',
    );
  });

  it('handles accessibility activate action, existing activate action, and async refresh lifecycle', async () => {
    let resolveRefresh!: () => void;
    const onRefresh = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveRefresh = resolve;
        }),
    );
    const callerAction = jest.fn();

    const { getByTestId, rerender } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={onRefresh}
        riveSource={mockRiveSource}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={callerAction}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    const scroll = getByTestId('scroll');
    act(() => {
      fireEvent(scroll, 'accessibilityAction', {
        nativeEvent: { actionName: 'activate' },
      });
    });

    expect(callerAction).toHaveBeenCalled();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Refreshing',
    );

    // Duplicate activate while refreshing is ignored
    act(() => {
      fireEvent(scroll, 'accessibilityAction', {
        nativeEvent: { actionName: 'activate' },
      });
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);

    rerender(
      <PullToRefresh
        refreshing
        onRefresh={onRefresh}
        riveSource={mockRiveSource}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={callerAction}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );

    await act(async () => {
      resolveRefresh();
    });

    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={onRefresh}
        riveSource={mockRiveSource}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={callerAction}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );

    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Updated',
    );

    act(() => {
      jest.advanceTimersByTime(
        REFRESH_OUTRO_LEAD_IN_DURATION_MS + REFRESH_OUTRO_DURATION_MS,
      );
    });
  });

  it('handles controlled refreshing prop transitions and synchronous errors', async () => {
    const onError = jest.fn();
    const throwingRefresh = jest.fn(() => {
      throw new Error('sync fail');
    });

    const { rerender, getByTestId } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={throwingRefresh}
        riveSource={mockRiveSource}
        onError={onError}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    act(() => {
      fireEvent(getByTestId('scroll'), 'accessibilityAction', {
        nativeEvent: { actionName: 'activate' },
      });
    });
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'sync fail' }),
      'PullToRefresh: refresh failed to start',
    );

    // Controlled refreshing=true -> false without gesture
    rerender(
      <PullToRefresh
        refreshing
        onRefresh={throwingRefresh}
        riveSource={mockRiveSource}
        onError={onError}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Refreshing',
    );

    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={throwingRefresh}
        riveSource={mockRiveSource}
        onError={onError}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Updated',
    );

    // Advance only lead-in timer so outro is active during render
    act(() => {
      jest.advanceTimersByTime(REFRESH_OUTRO_LEAD_IN_DURATION_MS);
    });
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={throwingRefresh}
        riveSource={mockRiveSource}
        onError={onError}
        topScrollOffset={-10}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );
    act(() => {
      jest.advanceTimersByTime(REFRESH_OUTRO_DURATION_MS);
    });
  });

  it('handles pan gesture pull, threshold, cancel, scroll-from-below, and commit', async () => {
    const onRefresh = jest.fn();
    const onThresholdReached = jest.fn();
    const onScroll = jest.fn();

    const { getByTestId } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={onRefresh}
        riveSource={mockRiveSource}
        onThresholdReached={onThresholdReached}
        onScroll={onScroll}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView
            testID="scroll"
            {...scrollProps}
            refreshControl={refreshControl}
          />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    act(() => {
      fireEvent.scroll(getByTestId('scroll'), {
        nativeEvent: { contentOffset: { y: 0 } },
      });
    });
    expect(onScroll).toHaveBeenCalled();

    const fail = jest.fn();
    const activate = jest.fn();

    // 1. Cancel below threshold
    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: PULL_MOVE_ACTIVATION + 5 }] },
        { fail, activate },
      );
      latestPanHandlers.onUpdate?.({ translationY: 20 });
      latestPanHandlers.onEnd?.({ translationY: 20 });
      latestPanHandlers.onFinalize?.();
    });
    expect(onRefresh).not.toHaveBeenCalled();

    // 2. Negative translationY cancels
    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: PULL_MOVE_ACTIVATION + 5 }] },
        { fail, activate },
      );
      latestPanHandlers.onUpdate?.({ translationY: -5 });
      latestPanHandlers.onFinalize?.();
    });

    // 3. Horizontal swipe fails gesture
    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: PULL_MOVE_ACTIVATION + 5, y: 0 }] },
        { fail, activate },
      );
    });
    expect(fail).toHaveBeenCalled();

    // 4. Empty touches fail gesture
    act(() => {
      latestPanHandlers.onTouchesDown?.({ allTouches: [] }, { fail });
      latestPanHandlers.onTouchesMove?.({ allTouches: [] }, { fail, activate });
    });

    // 5. Full pull past threshold commits
    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: PULL_MOVE_ACTIVATION + 5 }] },
        { fail, activate },
      );
      latestPanHandlers.onUpdate?.({
        translationY: PULL_REFRESH_THRESHOLD + 10,
      });
      latestPanHandlers.onEnd?.({ translationY: PULL_REFRESH_THRESHOLD + 10 });
      latestPanHandlers.onFinalize?.();
    });

    expect(activate).toHaveBeenCalled();
    expect(onThresholdReached).toHaveBeenCalledTimes(1);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(mockSetIsPulling).toHaveBeenCalledWith(true);
    expect(mockSetPullProgress).toHaveBeenCalledWith(100);
  });

  it('reports Rive property write errors when setters throw', async () => {
    const onError = jest.fn();
    mockWriteThrows = true;

    render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        onError={onError}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    const fail = jest.fn();
    const activate = jest.fn();

    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: PULL_MOVE_ACTIVATION + 5 }] },
        { fail, activate },
      );
      latestPanHandlers.onUpdate?.({ translationY: 30 });
      latestPanHandlers.onEnd?.({ translationY: PULL_REFRESH_THRESHOLD + 10 });
    });

    expect(onError).toHaveBeenCalled();
  });

  it('handles gesture guards when not at top, inactive, or not ready', async () => {
    const scrollY = { value: 100 } as unknown as ReturnType<
      typeof useSharedValue<number>
    >;
    const fail = jest.fn();
    const activate = jest.fn();

    const { rerender } = render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        scrollY={scrollY}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    // Not at top: onTouchesMove re-anchors, then fails on upward/horizontal swipe
    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: 5 }] },
        { fail, activate },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: -(PULL_MOVE_ACTIVATION + 10) }] },
        { fail, activate },
      );
      // Calling onUpdate / onEnd when gestureType !== 'active'
      latestPanHandlers.onUpdate?.({ translationY: 10 });
      latestPanHandlers.onEnd?.({ translationY: 10 });
    });
    expect(fail).toHaveBeenCalled();

    // When not ready (isActive=false), onTouchesDown fails immediately
    rerender(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
        scrollY={scrollY}
        isActive={false}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    act(() => {
      latestPanHandlers.onTouchesDown?.(
        { allTouches: [{ x: 0, y: 0 }] },
        { fail },
      );
      latestPanHandlers.onTouchesMove?.(
        { allTouches: [{ x: 0, y: 20 }] },
        { fail, activate },
      );
    });
    expect(activate).not.toHaveBeenCalled();
  });

  it('handles missing riveViewRef gracefully during writes', async () => {
    mockRiveViewRef = null;
    render(
      <PullToRefresh
        refreshing={false}
        onRefresh={jest.fn()}
        riveSource={mockRiveSource}
      >
        {({ scrollProps, refreshControl }) => (
          <ScrollView {...scrollProps} refreshControl={refreshControl} />
        )}
      </PullToRefresh>,
    );
    await flushMicrotasks();

    act(() => {
      latestPanHandlers.onUpdate?.({ translationY: 30 });
    });
    expect(mockSetPullProgress).not.toHaveBeenCalled();
  });

  it('renders PullToRefreshScrollView and forwards ref and scrollViewProps', async () => {
    const ref = createRef<ScrollView>();
    const onScroll = jest.fn();
    const Wrapper = () => {
      const scrollY = useSharedValue(0);
      return (
        <PullToRefreshScrollView
          ref={ref}
          refreshing={false}
          onRefresh={jest.fn()}
          riveSource={mockRiveSource}
          scrollY={scrollY}
          scrollViewProps={{ testID: 'ptr-scroll', onScroll }}
        >
          <View testID="scroll-child" />
        </PullToRefreshScrollView>
      );
    };

    const { getByTestId } = render(<Wrapper />);
    await flushMicrotasks();

    expect(getByTestId('ptr-scroll')).toBeOnTheScreen();
    expect(getByTestId('scroll-child')).toBeOnTheScreen();
    expect(ref.current).not.toBeNull();
  });

  it('handles Android gesture platform branch', async () => {
    const originalOS = Platform.OS;
    Platform.OS = 'android';
    try {
      const { getByTestId } = render(
        <PullToRefresh
          refreshing={false}
          onRefresh={jest.fn()}
          riveSource={mockRiveSource}
        >
          {({ scrollProps, refreshControl }) => (
            <ScrollView {...scrollProps} refreshControl={refreshControl} />
          )}
        </PullToRefresh>,
      );
      await flushMicrotasks();
      expect(getByTestId(PullToRefreshTestIds.INDICATOR)).toBeOnTheScreen();
    } finally {
      Platform.OS = originalOS;
    }
  });
});
