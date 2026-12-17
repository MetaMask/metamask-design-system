import {
  Theme,
  useTailwind,
  useTheme,
} from '@metamask/design-system-twrnc-preset';
import { darkTheme, lightTheme } from '@metamask/design-tokens';
import React, {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  RefreshControl,
  ScrollView,
} from 'react-native';
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewProps,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import type { Gesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useScrollOffset,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import {
  getRefreshHoldDistance,
  PULL_REFRESH_OUTRO_SPRING,
  REFRESH_OUTRO_DURATION_MS,
  REFRESH_OUTRO_LEAD_IN_DURATION_MS,
} from './PullToRefresh.constants';
import { PullToRefreshTestIds } from './PullToRefresh.testIds';
import type {
  PullToRefreshProps,
  PullToRefreshScrollProps,
} from './PullToRefresh.types';
import { PullToRefreshIndicator } from './PullToRefreshIndicator';
import { usePullToRefreshGesture } from './usePullToRefreshGesture';
import type { PullToRefreshGestureState } from './usePullToRefreshGesture';
import { usePullToRefreshRive } from './usePullToRefreshRive';

type PullToRefreshScrollContextValue = {
  scrollViewNativeGesture: ReturnType<typeof Gesture.Native>;
  internalScrollY?: SharedValue<number>;
};

const PullToRefreshScrollContext =
  createContext<PullToRefreshScrollContextValue | null>(null);

const PullToRefreshScrollComponent = forwardRef<ScrollView, ScrollViewProps>(
  (props, ref) => {
    const scrollContext = useContext(PullToRefreshScrollContext);
    const animatedScrollRef = useAnimatedRef<ScrollView>();
    const ScrollComponent =
      scrollContext && !scrollContext.internalScrollY
        ? Animated.ScrollView
        : ScrollView;

    useScrollOffset(
      scrollContext?.internalScrollY ? animatedScrollRef : null,
      scrollContext?.internalScrollY,
    );

    const mergedRef = useCallback(
      (node: ScrollView | null) => {
        if (typeof animatedScrollRef === 'function') {
          animatedScrollRef(node);
        }

        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [animatedScrollRef, ref],
    );

    if (!scrollContext?.scrollViewNativeGesture) {
      return <ScrollComponent ref={mergedRef} {...props} />;
    }

    return (
      <GestureDetector gesture={scrollContext.scrollViewNativeGesture}>
        <ScrollComponent ref={mergedRef} {...props} />
      </GestureDetector>
    );
  },
);

PullToRefreshScrollComponent.displayName = 'PullToRefreshScrollComponent';

const renderPullToRefreshScrollComponent = (
  props: ScrollViewProps & { ref?: React.Ref<ScrollView> },
) => <PullToRefreshScrollComponent {...props} />;

type RefreshAttempt = {
  mode: 'rive' | 'native';
};

export const PullToRefresh = ({
  children,
  refreshing,
  onRefresh,
  riveSource,
  enableAnimation = true,
  indicatorTopInset = 0,
  refreshControlTopInset = indicatorTopInset,
  indicatorBottomInset = 0,
  scrollY: externalScrollY,
  topScrollOffset = 0,
  isActive = true,
  onScroll,
  bounces,
  overScrollMode,
  accessibilityActions: callerAccessibilityActions,
  accessibilityState: callerAccessibilityState,
  onAccessibilityAction: callerOnAccessibilityAction,
  refreshingAnnouncement = 'Refreshing',
  updatedAnnouncement = 'Updated',
  onThresholdReached,
  onRefreshStart,
  onError,
  tintColor,
  colors,
}: PullToRefreshProps): React.JSX.Element => {
  const tw = useTailwind();
  const theme = useTheme();
  const themeColors =
    theme === Theme.Dark ? darkTheme.colors : lightTheme.colors;
  const resolvedTintColor = tintColor ?? themeColors.icon.default;
  const resolvedColors = colors ?? [themeColors.primary.default];

  const refreshHoldDistance = getRefreshHoldDistance(indicatorBottomInset);
  const prefersReducedMotion = useReducedMotion();
  const [screenReaderEnabled, setScreenReaderEnabled] = useState(false);

  const isRiveEligible =
    enableAnimation &&
    Boolean(riveSource) &&
    !prefersReducedMotion &&
    !screenReaderEnabled;

  const shouldUseRive = isActive && isRiveEligible;

  const previousRefreshingRef = useRef(refreshing);
  const refreshAnnouncementStateRef = useRef<'idle' | 'refreshing'>(
    refreshing ? 'refreshing' : 'idle',
  );
  const screenReaderEnabledRef = useRef(false);
  const activeRefreshRef = useRef<RefreshAttempt | null>(null);
  const [controlledAttempt, setControlledAttempt] =
    useState<RefreshAttempt | null>(null);
  const outroTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousTopScrollOffsetRef = useRef(topScrollOffset);

  const internalScrollY = useSharedValue(topScrollOffset);
  const topScrollOffsetShared = useSharedValue(topScrollOffset);
  const activeScrollY = externalScrollY ?? internalScrollY;
  const pullDistance = useSharedValue(0);
  const pullProgress = useSharedValue(0);
  const initialTouchY = useSharedValue(0);
  const initialTouchX = useSharedValue(0);
  const activationTranslationY = useSharedValue<number | null>(null);
  const gestureType = useSharedValue<'pending' | 'active' | null>(null);
  const pullingStateSent = useSharedValue(false);
  const refreshingShared = useSharedValue(refreshing);
  const refreshLock = useSharedValue(false);
  const indicatorOutroActive = useSharedValue(false);
  const refreshCommitRequested = useSharedValue(false);
  const thresholdHapticSent = useSharedValue(false);

  useEffect(() => {
    topScrollOffsetShared.value = topScrollOffset;

    if (
      !externalScrollY &&
      internalScrollY.value === previousTopScrollOffsetRef.current
    ) {
      internalScrollY.value = topScrollOffset;
    }
    previousTopScrollOffsetRef.current = topScrollOffset;
  }, [
    externalScrollY,
    internalScrollY,
    previousTopScrollOffsetRef,
    topScrollOffset,
    topScrollOffsetShared,
  ]);

  const {
    canRenderRive,
    bindingReady,
    hasRiveError,
    instance,
    riveFile,
    riveReadyShared,
    riveViewRef,
    setHybridRef,
    handleRiveError,
    writeRivePulling,
    writeRiveProgress,
    writeRiveRefreshing,
  } = usePullToRefreshRive({
    enabled: shouldUseRive,
    pullDistance,
    riveSource,
    onError,
  });

  useEffect(() => {
    if (Platform.OS === 'web') {
      return undefined;
    }

    let isMounted = true;
    const handleScreenReaderChange = (enabled: boolean): void => {
      if (isMounted && screenReaderEnabledRef.current !== enabled) {
        screenReaderEnabledRef.current = enabled;
        setScreenReaderEnabled(enabled);
      }
    };

    AccessibilityInfo.isScreenReaderEnabled()
      .then(handleScreenReaderChange)
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      handleScreenReaderChange,
    );

    return (): void => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  const announceRefreshStart = useCallback(() => {
    if (refreshAnnouncementStateRef.current === 'refreshing') {
      return;
    }

    refreshAnnouncementStateRef.current = 'refreshing';
    AccessibilityInfo.announceForAccessibility(refreshingAnnouncement);
  }, [refreshingAnnouncement]);

  const announceRefreshComplete = useCallback(() => {
    if (refreshAnnouncementStateRef.current === 'idle') {
      return;
    }

    refreshAnnouncementStateRef.current = 'idle';
    AccessibilityInfo.announceForAccessibility(updatedAnnouncement);
  }, [updatedAnnouncement]);

  const cancelOutroTimer = useCallback(() => {
    if (outroTimerRef.current) {
      clearTimeout(outroTimerRef.current);
      outroTimerRef.current = null;
    }
  }, []);

  const startOutroLock = useCallback(() => {
    refreshLock.value = true;
    indicatorOutroActive.value = true;
    refreshCommitRequested.value = false;
    cancelOutroTimer();
    outroTimerRef.current = setTimeout(() => {
      pullDistance.value = withSpring(0, PULL_REFRESH_OUTRO_SPRING);
      outroTimerRef.current = setTimeout(() => {
        refreshLock.value = false;
        indicatorOutroActive.value = false;
        pullDistance.value = 0;
        outroTimerRef.current = null;
      }, REFRESH_OUTRO_DURATION_MS);
    }, REFRESH_OUTRO_LEAD_IN_DURATION_MS);
  }, [
    cancelOutroTimer,
    indicatorOutroActive,
    pullDistance,
    refreshCommitRequested,
    refreshLock,
  ]);

  useEffect(
    () => () => {
      activeRefreshRef.current = null;
      cancelOutroTimer();
    },
    [cancelOutroTimer],
  );

  const resetRivePull = useCallback(() => {
    writeRivePulling(false);
    writeRiveProgress(0);
  }, [writeRiveProgress, writeRivePulling]);

  const finishRiveRefresh = useCallback(() => {
    refreshingShared.value = false;
    writeRiveRefreshing(false);
    writeRiveProgress(0);
    if (riveViewRef || refreshCommitRequested.value) {
      startOutroLock();
    }
  }, [
    refreshCommitRequested,
    refreshingShared,
    riveViewRef,
    startOutroLock,
    writeRiveProgress,
    writeRiveRefreshing,
  ]);

  const finishAttempt = useCallback(
    (attempt: RefreshAttempt) => {
      if (activeRefreshRef.current !== attempt) {
        return;
      }

      activeRefreshRef.current = null;
      if (previousRefreshingRef.current) {
        return;
      }

      if (attempt.mode === 'rive') {
        finishRiveRefresh();
      } else {
        refreshingShared.value = false;
      }
      announceRefreshComplete();
    },
    [announceRefreshComplete, finishRiveRefresh, refreshingShared],
  );

  const startRefresh = useCallback(
    (mode: RefreshAttempt['mode']): void => {
      if (
        activeRefreshRef.current ||
        (mode === 'rive' && (refreshingShared.value || refreshLock.value))
      ) {
        return;
      }

      const attempt: RefreshAttempt = { mode };
      activeRefreshRef.current = attempt;
      refreshingShared.value = true;
      if (mode === 'rive') {
        pullDistance.value = withTiming(refreshHoldDistance, {
          duration: 200,
        });
        writeRiveRefreshing(true);
        writeRivePulling(false);
      }
      onRefreshStart?.();

      try {
        const result = onRefresh();
        if (result) {
          announceRefreshStart();
          const finish = () => {
            if (activeRefreshRef.current !== attempt) {
              return;
            }
            if (previousRefreshingRef.current) {
              finishAttempt(attempt);
            } else {
              setControlledAttempt(attempt);
            }
          };
          result.then(finish).catch(finish);
          return;
        }
        setControlledAttempt(attempt);
      } catch (error) {
        onError?.(error as Error, 'PullToRefresh: refresh failed to start');
        finishAttempt(attempt);
      }
    },
    [
      announceRefreshStart,
      finishAttempt,
      onError,
      onRefresh,
      onRefreshStart,
      pullDistance,
      refreshHoldDistance,
      refreshLock,
      refreshingShared,
      writeRivePulling,
      writeRiveRefreshing,
    ],
  );

  const commitRefresh = useCallback(() => {
    startRefresh('rive');
  }, [startRefresh]);

  useEffect(() => {
    const wasRefreshing = previousRefreshingRef.current;
    previousRefreshingRef.current = refreshing;
    const attempt = activeRefreshRef.current;

    if (attempt) {
      if (attempt === controlledAttempt) {
        if (refreshing) {
          announceRefreshStart();
        } else {
          finishAttempt(attempt);
        }
      }
      return;
    }

    refreshingShared.value = refreshing;
    if (refreshing && !wasRefreshing) {
      announceRefreshStart();
    }

    if (refreshing && riveViewRef) {
      cancelOutroTimer();
      refreshLock.value = false;
      indicatorOutroActive.value = false;
      refreshCommitRequested.value = false;
      pullDistance.value = withTiming(refreshHoldDistance, {
        duration: 200,
      });
      writeRivePulling(false);
      writeRiveRefreshing(true);
      writeRiveProgress(0);
    } else if (wasRefreshing && !refreshing) {
      finishRiveRefresh();
      announceRefreshComplete();
    }
  }, [
    refreshing,
    announceRefreshComplete,
    announceRefreshStart,
    cancelOutroTimer,
    controlledAttempt,
    finishAttempt,
    finishRiveRefresh,
    indicatorOutroActive,
    pullDistance,
    refreshCommitRequested,
    refreshHoldDistance,
    refreshingShared,
    riveViewRef,
    refreshLock,
    writeRiveProgress,
    writeRivePulling,
    writeRiveRefreshing,
  ]);

  const cancelPull = useCallback(() => {
    resetRivePull();
  }, [resetRivePull]);

  const triggerThreshold = useCallback(() => {
    onThresholdReached?.();
  }, [onThresholdReached]);

  const gestureState: PullToRefreshGestureState = {
    scrollY: activeScrollY,
    pullDistance,
    pullProgress,
    initialTouchY,
    initialTouchX,
    activationTranslationY,
    gestureType,
    pullingStateSent,
    riveReady: riveReadyShared,
    refreshing: refreshingShared,
    refreshLock,
    indicatorOutroActive,
    refreshCommitRequested,
    thresholdHapticSent,
    topScrollOffset: topScrollOffsetShared,
  };

  const { combinedGesture, scrollViewNativeGesture } = usePullToRefreshGesture({
    state: gestureState,
    refreshHoldDistance,
    onCancel: cancelPull,
    onCommit: commitRefresh,
    onThreshold: triggerThreshold,
    writeRivePulling,
    writeRiveProgress,
  });

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      internalScrollY.value = event.nativeEvent.contentOffset.y;
      onScroll?.(event);
    },
    [internalScrollY, onScroll],
  );

  const contentAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: Math.max(pullDistance.value, 0),
      },
    ],
  }));

  const useCustomGesture = canRenderRive && bindingReady;
  const accessibilityActions = useMemo(() => {
    if (!useCustomGesture) {
      return callerAccessibilityActions;
    }

    const actions = callerAccessibilityActions ?? [];
    if (actions.some(({ name }) => name === 'activate')) {
      return actions;
    }

    return [...actions, { name: 'activate' }];
  }, [callerAccessibilityActions, useCustomGesture]);

  const accessibilityState = useCustomGesture
    ? { ...callerAccessibilityState, busy: refreshing }
    : callerAccessibilityState;

  const handleAccessibilityAction = useCallback(
    (
      event: Parameters<
        NonNullable<ScrollViewProps['onAccessibilityAction']>
      >[0],
    ) => {
      callerOnAccessibilityAction?.(event);
      if (useCustomGesture && event.nativeEvent.actionName === 'activate') {
        commitRefresh();
      }
    },
    [callerOnAccessibilityAction, commitRefresh, useCustomGesture],
  );

  const nativeRefreshEnabled = isActive && (!isRiveEligible || hasRiveError);

  const fallbackRefreshControl = (
    <RefreshControl
      enabled={nativeRefreshEnabled}
      progressViewOffset={refreshControlTopInset}
      refreshing={nativeRefreshEnabled && refreshing}
      onRefresh={
        nativeRefreshEnabled ? () => startRefresh('native') : undefined
      }
      tintColor={nativeRefreshEnabled ? resolvedTintColor : 'transparent'}
      colors={resolvedColors}
      testID={nativeRefreshEnabled ? PullToRefreshTestIds.FALLBACK : undefined}
    />
  );

  const scrollProps: PullToRefreshScrollProps = {
    ...(externalScrollY
      ? {}
      : { onScroll: handleScroll, scrollEventThrottle: 16 }),
    bounces:
      useCustomGesture || (Platform.OS === 'ios' && !nativeRefreshEnabled)
        ? false
        : bounces,
    overScrollMode: useCustomGesture ? 'never' : overScrollMode,
    accessibilityActions,
    accessibilityState,
    onAccessibilityAction: handleAccessibilityAction,
  };

  const scrollComponentContextValue = useMemo<PullToRefreshScrollContextValue>(
    () => ({
      scrollViewNativeGesture,
      internalScrollY: externalScrollY ? undefined : internalScrollY,
    }),
    [externalScrollY, internalScrollY, scrollViewNativeGesture],
  );

  return (
    <PullToRefreshScrollContext.Provider value={scrollComponentContextValue}>
      <Animated.View style={tw.style('flex-1')}>
        <Animated.View style={[tw.style('flex-1'), contentAnimatedStyle]}>
          <GestureDetector gesture={combinedGesture}>
            {children({
              scrollProps,
              refreshControl: fallbackRefreshControl,
              isCustomGestureActive: useCustomGesture,
              renderScrollComponent: renderPullToRefreshScrollComponent,
            })}
          </GestureDetector>
        </Animated.View>
        {canRenderRive && riveFile && instance ? (
          <PullToRefreshIndicator
            riveFile={riveFile}
            instance={instance}
            setHybridRef={setHybridRef}
            onError={handleRiveError}
            pullDistance={pullDistance}
            pullProgress={pullProgress}
            refreshingShared={refreshingShared}
            indicatorOutroActive={indicatorOutroActive}
            refreshCommitRequested={refreshCommitRequested}
            indicatorTopInset={indicatorTopInset}
            indicatorBottomInset={indicatorBottomInset}
          />
        ) : null}
      </Animated.View>
    </PullToRefreshScrollContext.Provider>
  );
};

PullToRefresh.displayName = 'PullToRefresh';
