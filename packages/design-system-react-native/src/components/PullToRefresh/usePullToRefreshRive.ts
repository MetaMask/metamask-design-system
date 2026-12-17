import {
  useRive,
  useRiveFile,
  useViewModelInstance,
} from '@rive-app/react-native';
import type {
  RiveView,
  RiveError,
  ViewModelBooleanProperty,
  ViewModelNumberProperty,
} from '@rive-app/react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import {
  RIVE_ARTBOARD_NAME,
  RIVE_IS_PULLING_PATH,
  RIVE_IS_REFRESHING_PATH,
  RIVE_PULL_PROGRESS_PATH,
  clamp,
} from './PullToRefresh.constants';
import type { PullToRefreshRiveSource } from './PullToRefresh.types';

export type UsePullToRefreshRiveOptions = {
  enabled: boolean;
  pullDistance: SharedValue<number>;
  riveSource?: PullToRefreshRiveSource;
  onError?: (error: Error, context: string) => void;
};

type RiveHookResult = ReturnType<typeof useRive>;
type RiveFileHookResult = ReturnType<typeof useRiveFile>;
type RiveViewProps = ComponentProps<typeof RiveView>;

const isMissingRiveFileError = (error: Error | null | undefined): boolean =>
  error?.message === 'No Rive file input provided.';

export type UsePullToRefreshRiveResult = {
  canRenderRive: boolean;
  bindingReady: boolean;
  hasRiveError: boolean;
  instance: RiveViewProps['dataBind'] | null;
  riveFile: RiveFileHookResult['riveFile'];
  riveReadyShared: SharedValue<boolean>;
  riveViewRef: RiveHookResult['riveViewRef'];
  setHybridRef: RiveHookResult['setHybridRef'];
  handleRiveError: (riveError: RiveError) => void;
  writeRivePulling: (value: boolean) => void;
  writeRiveProgress: (value: number) => void;
  writeRiveRefreshing: (value: boolean) => void;
};

export const usePullToRefreshRive = ({
  enabled,
  pullDistance,
  riveSource,
  onError,
}: UsePullToRefreshRiveOptions): UsePullToRefreshRiveResult => {
  const pullDistanceShared = pullDistance;
  const [hasRiveError, setHasRiveError] = useState(false);
  const [bindingReady, setBindingReady] = useState(false);
  // The file and view-model instance load unconditionally so toggling `enabled`
  // never has to await an async re-parse. Only the RiveView below is gated.
  const { riveFile, error: riveFileError } = useRiveFile(
    riveSource as Parameters<typeof useRiveFile>[0],
  );
  const { instance, error: instanceError } = useViewModelInstance(riveFile, {
    artboardName: RIVE_ARTBOARD_NAME,
    async: true,
  });
  const { riveViewRef, setHybridRef } = useRive();

  const riveReadyShared = useSharedValue(false);
  const isPullingPropertyRef = useRef<ViewModelBooleanProperty | null>(null);
  const isRefreshingPropertyRef = useRef<ViewModelBooleanProperty | null>(null);
  const pullProgressPropertyRef = useRef<ViewModelNumberProperty | null>(null);
  const lastProgressRef = useRef<number | null>(null);

  const handleRiveError = useCallback(
    (riveError: RiveError) => {
      onError?.(
        new Error(riveError.message),
        `PullToRefresh: Rive error (${riveError.type})`,
      );
      pullDistanceShared.value = 0;
      riveReadyShared.value = false;
      setBindingReady(false);
      setHasRiveError(true);
    },
    [onError, pullDistanceShared, riveReadyShared],
  );

  useEffect(() => {
    if (riveFileError && !isMissingRiveFileError(riveFileError)) {
      onError?.(riveFileError, 'PullToRefresh: Rive file failed to load');
      pullDistanceShared.value = 0;
      riveReadyShared.value = false;
      setBindingReady(false);
      setHasRiveError(true);
    }

    if (riveFile && instanceError && !isMissingRiveFileError(instanceError)) {
      onError?.(instanceError, 'PullToRefresh: Rive View Model failed to load');
      pullDistanceShared.value = 0;
      riveReadyShared.value = false;
      setBindingReady(false);
      setHasRiveError(true);
    }
  }, [
    instanceError,
    onError,
    pullDistanceShared,
    riveFile,
    riveFileError,
    riveReadyShared,
    enabled,
  ]);

  useEffect(() => {
    if (!enabled) {
      pullDistanceShared.value = 0;
      riveReadyShared.value = false;
      setBindingReady(false);
      setHasRiveError(false);
    }
  }, [enabled, pullDistanceShared, riveReadyShared]);

  const canRenderRive =
    enabled &&
    !hasRiveError &&
    (!riveFileError || isMissingRiveFileError(riveFileError)) &&
    (!riveFile || !instanceError || isMissingRiveFileError(instanceError)) &&
    Boolean(riveFile && instance);

  useEffect(() => {
    lastProgressRef.current = null;
    isPullingPropertyRef.current = null;
    isRefreshingPropertyRef.current = null;
    pullProgressPropertyRef.current = null;
    riveReadyShared.value = false;
    setBindingReady(false);

    if (!enabled || !instance || !riveViewRef) {
      return undefined;
    }

    try {
      const isPullingProperty = instance.booleanProperty(RIVE_IS_PULLING_PATH);
      const isRefreshingProperty = instance.booleanProperty(
        RIVE_IS_REFRESHING_PATH,
      );
      const pullProgressProperty = instance.numberProperty(
        RIVE_PULL_PROGRESS_PATH,
      );

      if (
        !isPullingProperty ||
        !isRefreshingProperty ||
        !pullProgressProperty
      ) {
        throw new Error('Required PullToRefresh View Model property missing');
      }

      isPullingPropertyRef.current = isPullingProperty;
      isRefreshingPropertyRef.current = isRefreshingProperty;
      pullProgressPropertyRef.current = pullProgressProperty;
      riveReadyShared.value = true;
      setBindingReady(true);

      return (): void => {
        isPullingPropertyRef.current = null;
        isRefreshingPropertyRef.current = null;
        pullProgressPropertyRef.current = null;
        riveReadyShared.value = false;
        setBindingReady(false);
      };
    } catch (error) {
      handleRiveError({
        message:
          error instanceof Error
            ? error.message
            : 'PullToRefresh View Model binding failed',
        type: 0,
      });
      return undefined;
    }
  }, [enabled, handleRiveError, instance, riveReadyShared, riveViewRef]);

  const writeRivePulling = useCallback(
    (value: boolean) => {
      if (!riveViewRef) {
        return;
      }

      try {
        isPullingPropertyRef.current?.set(value);
      } catch (error) {
        handleRiveError({
          message:
            error instanceof Error
              ? error.message
              : 'PullToRefresh isPulling write failed',
          type: 0,
        });
      }
    },
    [handleRiveError, riveViewRef],
  );

  const writeRiveRefreshing = useCallback(
    (value: boolean) => {
      if (!riveViewRef) {
        return;
      }

      try {
        isRefreshingPropertyRef.current?.set(value);
      } catch (error) {
        handleRiveError({
          message:
            error instanceof Error
              ? error.message
              : 'PullToRefresh isRefreshing write failed',
          type: 0,
        });
      }
    },
    [handleRiveError, riveViewRef],
  );

  const writeRiveProgress = useCallback(
    (value: number) => {
      if (!riveViewRef || lastProgressRef.current === value) {
        return;
      }

      lastProgressRef.current = value;
      try {
        pullProgressPropertyRef.current?.set(clamp(value, 0, 100));
      } catch (error) {
        handleRiveError({
          message:
            error instanceof Error
              ? error.message
              : 'PullToRefresh pullProgress write failed',
          type: 0,
        });
      }
    },
    [handleRiveError, riveViewRef],
  );

  return {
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
  };
};
