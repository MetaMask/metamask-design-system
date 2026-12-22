import {
  BoxBackgroundColor,
  IconColor,
  IconSize,
  TextColor,
  TextVariant,
} from '@metamask/design-system-shared';
import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { Box } from '../Box';

import README from './README.mdx';
import { Spinner } from './Spinner';
import type { SpinnerProps } from './Spinner.types';

const meta: Meta<SpinnerProps> = {
  title: 'React Components/Spinner',
  component: Spinner,
  parameters: {
    docs: {
      page: README,
    },
  },
  argTypes: {
    color: {
      control: 'select',
      options: Object.keys(IconColor),
      mapping: IconColor,
    },
    loadingText: {
      control: 'text',
    },
  },
};

export default meta;

type Story = StoryObj<SpinnerProps>;

/**
 * Mirrors the React Native story wrapper: inverse icon colors are designed
 * for use on top of their matching default fill, all others use the default
 * background.
 *
 * @param options0 - Spinner props, with `color` determining the wrapper fill.
 * @param options0.color - Icon color used to pick a contrasting wrapper fill.
 * @returns The wrapped Spinner story.
 */
const SpinnerStory: React.FC<SpinnerProps> = ({ color, ...props }) => {
  const backgroundColorClass =
    color && color.endsWith('-inverse')
      ? color.replace('inverse', 'default').replace('text', 'bg')
      : BoxBackgroundColor.BackgroundDefault;

  return (
    <Box className="w-max p-4" backgroundColor={backgroundColorClass}>
      <Spinner color={color} {...props} />
    </Box>
  );
};

export const Default: Story = {
  args: {
    color: IconColor.IconDefault,
    loadingText: 'Loading',
  },
  render: (args) => <SpinnerStory {...args} />,
};

export const Color: Story = {
  render: () => (
    <Box className="flex-col gap-4">
      <SpinnerStory color={IconColor.IconDefault} loadingText="Loading" />
      <SpinnerStory color={IconColor.IconAlternative} loadingText="Loading" />
      <SpinnerStory color={IconColor.IconMuted} loadingText="Loading" />
      <SpinnerStory color={IconColor.PrimaryDefault} loadingText="Loading" />
      <SpinnerStory color={IconColor.ErrorDefault} loadingText="Loading" />
      <SpinnerStory color={IconColor.WarningDefault} loadingText="Loading" />
      <SpinnerStory color={IconColor.SuccessDefault} loadingText="Loading" />
      <SpinnerStory color={IconColor.InfoDefault} loadingText="Loading" />
      <SpinnerStory
        color={IconColor.IconInverse}
        loadingText="Loading"
        loadingTextProps={{ color: TextColor.OverlayInverse }}
      />
      <SpinnerStory
        color={IconColor.PrimaryInverse}
        loadingText="Loading"
        loadingTextProps={{ color: TextColor.PrimaryInverse }}
      />
    </Box>
  ),
};

export const LoadingText: Story = {
  render: () => (
    <SpinnerStory
      color={IconColor.IconDefault}
      loadingText="Fetching network status"
    />
  ),
};

export const LoadingTextProps: Story = {
  render: () => (
    <SpinnerStory
      color={IconColor.IconDefault}
      loadingText="Syncing accounts"
      loadingTextProps={{
        variant: TextVariant.BodySm,
        color: TextColor.TextAlternative,
      }}
    />
  ),
};

export const SpinnerIconProps: Story = {
  render: () => (
    <SpinnerStory
      color={IconColor.PrimaryDefault}
      spinnerIconProps={{ size: IconSize.Lg }}
      loadingText="Uploading"
    />
  ),
};
