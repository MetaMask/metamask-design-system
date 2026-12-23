import {
  BoxFlexDirection,
  IconName,
  TextVariant,
} from '@metamask/design-system-shared';
import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { Box } from '../Box';
import { Text, FontWeight } from '../Text';

import { MainActionButton } from './MainActionButton';
import type { MainActionButtonProps } from './MainActionButton.types';
import README from './README.mdx';

const meta: Meta<MainActionButtonProps> = {
  title: 'React Components/MainActionButton',
  component: MainActionButton,
  parameters: {
    docs: {
      page: README,
    },
  },
  argTypes: {
    iconName: {
      control: 'select',
      options: Object.keys(IconName),
      mapping: IconName,
      description: 'Icon displayed above the action label.',
    },
    label: {
      control: 'text',
      description: 'Single-line label displayed below the icon.',
    },
    isDisabled: {
      control: 'boolean',
      description:
        'Disables the button interaction and applies disabled styling.',
    },
  },
};

export default meta;

type Story = StoryObj<MainActionButtonProps>;

export const Default: Story = {
  args: {
    iconName: IconName.Add,
    label: 'Add',
  },
  render: (args) => (
    <Box className="w-24 p-4">
      <MainActionButton {...args} />
    </Box>
  ),
};

export const IsDisabled: Story = {
  args: {
    iconName: IconName.Add,
    label: 'Add',
    isDisabled: true,
  },
  render: (args) => (
    <Box className="w-24 p-4">
      <MainActionButton {...args} />
    </Box>
  ),
};

export const IconNameAndLabel: Story = {
  render: () => (
    <Box
      flexDirection={BoxFlexDirection.Row}
      gap={2}
      marginTop={4}
      paddingHorizontal={4}
    >
      <MainActionButton
        iconName={IconName.AttachMoney}
        label="Buy"
        className="flex-1"
      />
      <MainActionButton
        iconName={IconName.SwapVertical}
        label="Swap"
        className="flex-1"
      />
      <MainActionButton
        iconName={IconName.Send}
        label="Send"
        className="flex-1"
      />
      <MainActionButton
        iconName={IconName.Received}
        label="Receive"
        className="flex-1"
      />
    </Box>
  ),
};

export const Children: Story = {
  render: () => (
    <Box className="w-24 p-4">
      <MainActionButton iconName={IconName.Received} label="Receive">
        <Text variant={TextVariant.BodyXs} fontWeight={FontWeight.Medium}>
          1.5 ETH
        </Text>
      </MainActionButton>
    </Box>
  ),
};
