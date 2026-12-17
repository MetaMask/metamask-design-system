import type { Meta, StoryObj } from '@storybook/react-native';
import React, { useCallback, useState } from 'react';
import { ScrollView } from 'react-native';

import { Box } from '../Box';
import { Button, ButtonVariant } from '../Button';
import { Text, TextColor, TextVariant } from '../Text';

import { PullToRefresh } from './PullToRefresh';
import type { PullToRefreshProps } from './PullToRefresh.types';
import { PullToRefreshScrollView } from './PullToRefreshScrollView';

type PullToRefreshStoryArgs = Omit<
  PullToRefreshProps,
  'children' | 'onRefresh' | 'scrollY'
>;

// `component` stays a direct reference so docgen can resolve PullToRefresh.
const meta = {
  title: 'Components/PullToRefresh',
  component: PullToRefresh,
  parameters: {
    docs: {
      description: {
        component:
          'Pull-to-refresh wrapper supporting an optional Rive animation (`riveSource`) with automatic fallback to the native `RefreshControl` when `enableAnimation` is `false`, reduced motion or a screen reader is enabled, or `riveSource` is omitted. Use `PullToRefreshScrollView` for standard `ScrollView` usage, or `PullToRefresh` directly for `FlatList` / `FlashList` / `SectionList`.',
      },
    },
  },
  argTypes: {
    refreshing: { control: 'boolean' },
    enableAnimation: { control: 'boolean' },
    isActive: { control: 'boolean' },
    indicatorTopInset: { control: 'number' },
    refreshControlTopInset: { control: 'number' },
    indicatorBottomInset: { control: 'number' },
    topScrollOffset: { control: 'number' },
    refreshingAnnouncement: { control: 'text' },
    updatedAnnouncement: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <Box className="w-full flex-1 bg-background-default">
        <Story />
      </Box>
    ),
  ],
} as Meta<PullToRefreshStoryArgs>;

export default meta;

type Story = StoryObj<PullToRefreshStoryArgs>;

const SampleList = ({ refreshCount }: { refreshCount: number }) => (
  <Box className="p-4">
    <Text variant={TextVariant.BodySm} color={TextColor.TextAlternative}>
      Refresh count: {refreshCount}
    </Text>
    {Array.from({ length: 12 }).map((_, index) => (
      <Box
        key={index}
        className="mt-2 rounded-lg bg-background-alternative p-4"
      >
        <Text variant={TextVariant.BodyMd}>Item {index + 1}</Text>
        <Text variant={TextVariant.BodySm} color={TextColor.TextAlternative}>
          Pull down or tap Trigger Refresh to simulate refreshing.
        </Text>
      </Box>
    ))}
  </Box>
);

const ScrollViewDemo = (args: PullToRefreshStoryArgs) => {
  const [refreshing, setRefreshing] = useState(args.refreshing);
  const [refreshCount, setRefreshCount] = useState(0);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setRefreshCount((count) => count + 1);
    setRefreshing(false);
  }, []);

  return (
    <Box className="flex-1 bg-background-default">
      <Box className="p-4 pb-0">
        <Button
          variant={ButtonVariant.Secondary}
          onPress={() => {
            handleRefresh().catch(() => undefined);
          }}
          isDisabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : 'Trigger Refresh'}
        </Button>
      </Box>
      <PullToRefreshScrollView
        {...args}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        scrollViewProps={{}}
      >
        <SampleList refreshCount={refreshCount} />
      </PullToRefreshScrollView>
    </Box>
  );
};

export const Default: Story = {
  args: {
    refreshing: false,
    enableAnimation: true,
    isActive: true,
    riveSource: './pull_refresh.riv',
  },
  render: (args) => <ScrollViewDemo {...args} />,
};

export const Refreshing: Story = {
  args: {
    refreshing: true,
    enableAnimation: true,
    isActive: true,
    riveSource: './pull_refresh.riv',
  },
  render: (args) => <ScrollViewDemo {...args} />,
};

export const NativeFallback: Story = {
  args: {
    refreshing: false,
    enableAnimation: false,
    isActive: true,
  },
  render: (args) => <ScrollViewDemo {...args} />,
};

const RenderPropDemo = (args: PullToRefreshStoryArgs) => {
  const [refreshing, setRefreshing] = useState(args.refreshing);
  const [refreshCount, setRefreshCount] = useState(0);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setRefreshCount((count) => count + 1);
    setRefreshing(false);
  }, []);

  return (
    <PullToRefresh {...args} refreshing={refreshing} onRefresh={handleRefresh}>
      {({ scrollProps, refreshControl, renderScrollComponent }) =>
        renderScrollComponent({
          ...scrollProps,
          refreshControl,
          children: <SampleList refreshCount={refreshCount} />,
        }) ?? (
          <ScrollView {...scrollProps} refreshControl={refreshControl}>
            <SampleList refreshCount={refreshCount} />
          </ScrollView>
        )
      }
    </PullToRefresh>
  );
};

export const RenderProp: Story = {
  args: {
    refreshing: false,
    enableAnimation: false,
    isActive: true,
  },
  render: (args) => <RenderPropDemo {...args} />,
};
