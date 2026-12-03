import type { Meta, StoryObj } from '@storybook/react-native';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { BottomSheetFooter } from '../BottomSheetFooter';
import { BottomSheetHeader } from '../BottomSheetHeader';
import { Box } from '../Box';
import { Button, ButtonVariant } from '../Button';
import { Text } from '../Text';

import { BottomSheet } from './BottomSheet';
import type { BottomSheetProps, BottomSheetRef } from './BottomSheet.types';

const meta: Meta<BottomSheetProps> = {
  title: 'Components/BottomSheet',
  component: BottomSheet,
  argTypes: {
    isInteractable: { control: 'boolean' },
    isFullscreen: { control: 'boolean' },
    onClose: { action: 'closed' },
    onOpen: { action: 'opened' },
    style: { control: 'object' },
  },
};

export default meta;
type Story = StoryObj<BottomSheetProps>;

const DefaultTemplate = (args: BottomSheetProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const sheetRef = useRef<BottomSheetRef>(null);
  const closeSheet = () => sheetRef.current?.onCloseBottomSheet();

  return (
    <View style={{ flex: 1, width: '100%' }}>
      <Button
        variant={ButtonVariant.Primary}
        onPress={() => setIsVisible(true)}
        className="mb-4"
      >
        Open bottom sheet
      </Button>
      {isVisible && (
        <BottomSheet
          {...args}
          ref={sheetRef}
          goBack={() => setIsVisible(false)}
        >
          <BottomSheetHeader onClose={closeSheet}>
            Bottom sheet
          </BottomSheetHeader>
          <Box className="p-4">
            <Text>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
              eiusmod tempor incididunt ut labore et dolore magna aliqua.
            </Text>
          </Box>
          <BottomSheetFooter
            secondaryButtonProps={{ children: 'Cancel', onPress: closeSheet }}
            primaryButtonProps={{ children: 'Confirm', onPress: closeSheet }}
          />
        </BottomSheet>
      )}
    </View>
  );
};

export const Default: Story = {
  render: (args) => <DefaultTemplate {...args} />,
  args: {
    isInteractable: true,
    isFullscreen: false,
  },
};

export const IsInteractable: Story = {
  render: (args) => <DefaultTemplate {...args} />,
  args: {
    isInteractable: false,
    isFullscreen: false,
  },
};

export const IsFullscreen: Story = {
  render: (args) => <DefaultTemplate {...args} />,
  args: {
    isInteractable: true,
    isFullscreen: true,
  },
};

const ImperativeControlTemplate = (args: BottomSheetProps) => {
  const sheetRef = useRef<BottomSheetRef>(null);

  return (
    <View style={{ flex: 1, width: '100%' }}>
      <Box className="flex-row gap-2 p-4">
        <Pressable onPress={() => sheetRef.current?.onOpenBottomSheet()}>
          <Text>Open via ref</Text>
        </Pressable>
      </Box>
      <BottomSheet ref={sheetRef} {...args}>
        <Box className="gap-4 p-4">
          <Text>Controlled imperatively via ref</Text>
          <Button
            variant={ButtonVariant.Secondary}
            onPress={() => sheetRef.current?.onCloseBottomSheet()}
          >
            Close via ref
          </Button>
        </Box>
      </BottomSheet>
    </View>
  );
};

export const ImperativeControl: Story = {
  render: (args) => <ImperativeControlTemplate {...args} />,
  args: {
    isInteractable: true,
  },
};

const ScrollableListTemplate = (args: BottomSheetProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const sheetRef = useRef<BottomSheetRef>(null);
  const scrollableRef = useRef<ScrollView>(null);
  const closeSheet = () => sheetRef.current?.onCloseBottomSheet();

  return (
    <View style={{ flex: 1, width: '100%' }}>
      <Button
        variant={ButtonVariant.Primary}
        onPress={() => setIsVisible(true)}
        className="mb-4"
      >
        Open scrollable bottom sheet
      </Button>
      {isVisible && (
        <BottomSheet
          {...args}
          ref={sheetRef}
          scrollableRef={scrollableRef}
          goBack={() => setIsVisible(false)}
        >
          <BottomSheetHeader onClose={closeSheet}>
            Scrollable bottom sheet
          </BottomSheetHeader>
          <ScrollView
            ref={scrollableRef}
            style={{ maxHeight: 420 }}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
            {Array.from({ length: 20 }).map((_, index) => (
              <Box key={`bottom-sheet-item-${index}`} className="px-4 py-3">
                <Text>{`List item ${index + 1}`}</Text>
              </Box>
            ))}
          </ScrollView>
          <BottomSheetFooter
            secondaryButtonProps={{ children: 'Cancel', onPress: closeSheet }}
            primaryButtonProps={{ children: 'Done', onPress: closeSheet }}
          />
        </BottomSheet>
      )}
    </View>
  );
};

export const ScrollableList: Story = {
  render: (args) => <ScrollableListTemplate {...args} />,
  args: {
    isInteractable: true,
    isFullscreen: false,
  },
};
