import React, { forwardRef } from 'react';
import type { ScrollView } from 'react-native';

import { PullToRefresh } from './PullToRefresh';
import type { PullToRefreshScrollViewProps } from './PullToRefresh.types';

/**
 * Convenience `ScrollView` wrapper around `PullToRefresh` for screens that
 * render a standard `ScrollView` rather than a virtualized list.
 */
export const PullToRefreshScrollView = forwardRef<
  ScrollView,
  PullToRefreshScrollViewProps
>(
  (
    {
      children,
      refreshing,
      onRefresh,
      riveSource,
      enableAnimation,
      indicatorTopInset,
      refreshControlTopInset,
      indicatorBottomInset,
      scrollY,
      topScrollOffset,
      isActive,
      refreshingAnnouncement,
      updatedAnnouncement,
      onThresholdReached,
      onRefreshStart,
      onError,
      tintColor,
      colors,
      scrollViewProps,
    },
    ref,
  ) => (
    <PullToRefresh
      refreshing={refreshing}
      onRefresh={onRefresh}
      riveSource={riveSource}
      enableAnimation={enableAnimation}
      indicatorTopInset={indicatorTopInset}
      refreshControlTopInset={refreshControlTopInset}
      indicatorBottomInset={indicatorBottomInset}
      scrollY={scrollY}
      topScrollOffset={topScrollOffset}
      isActive={isActive}
      onScroll={scrollViewProps.onScroll}
      bounces={scrollViewProps.bounces}
      overScrollMode={scrollViewProps.overScrollMode}
      accessibilityActions={scrollViewProps.accessibilityActions}
      accessibilityState={scrollViewProps.accessibilityState}
      onAccessibilityAction={scrollViewProps.onAccessibilityAction}
      refreshingAnnouncement={refreshingAnnouncement}
      updatedAnnouncement={updatedAnnouncement}
      onThresholdReached={onThresholdReached}
      onRefreshStart={onRefreshStart}
      onError={onError}
      tintColor={tintColor}
      colors={colors}
    >
      {({ scrollProps, refreshControl, renderScrollComponent }) =>
        renderScrollComponent({
          ...scrollViewProps,
          ...scrollProps,
          refreshControl,
          ref,
          children,
        })
      }
    </PullToRefresh>
  ),
);

PullToRefreshScrollView.displayName = 'PullToRefreshScrollView';
