import { BoxFlexDirection, TextVariant } from '@metamask/design-system-shared';
import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { AvatarAccount, AvatarAccountSize } from '../AvatarAccount';
import { AvatarToken, AvatarTokenSize } from '../AvatarToken';
import { SAMPLE_AVATARTOKEN_URIS } from '../AvatarToken/AvatarToken.dev';
import { Box } from '../Box';
import { Icon, IconName, IconSize } from '../Icon';

import { KeyValueColumn } from './KeyValueColumn';
import type { KeyValueColumnProps } from './KeyValueColumn.types';
import README from './README.mdx';

const meta: Meta<KeyValueColumnProps> = {
  title: 'React Components/KeyValueColumn',
  component: KeyValueColumn,
  parameters: {
    docs: {
      page: README,
    },
  },
  argTypes: {
    keyLabel: { control: 'text' },
    value: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <Box className="w-full max-w-md">
        <Story />
      </Box>
    ),
  ],
};

export default meta;

type Story = StoryObj<KeyValueColumnProps>;

const SAMPLE_ADDRESS = '0x9Cbf7c41B7787F6c621115010D3B044029FE2Ce8';

export const Default: Story = {
  args: {
    keyLabel: 'Network',
    value: 'Ethereum Mainnet',
  },
};

export const KeyStartAccessory: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Network fee"
      value="$2.59"
      keyStartAccessory={<Icon name={IconName.Info} size={IconSize.Sm} />}
    />
  ),
};

export const KeyEndAccessory: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Limit"
      value="Unlimited"
      keyEndAccessory={<Icon name={IconName.Info} size={IconSize.Sm} />}
    />
  ),
};

export const ValueStartAccessory: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Wallet"
      value="0x1234…abcd"
      valueStartAccessory={<Icon name={IconName.Wallet} size={IconSize.Sm} />}
    />
  ),
};

export const ValueEndAccessory: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Status"
      value="Active"
      valueEndAccessory={<Icon name={IconName.Check} size={IconSize.Sm} />}
    />
  ),
};

export const KeyEndButtonIconProps: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Network"
      value="Mainnet"
      keyEndButtonIconProps={{
        iconName: IconName.Question,
        ariaLabel: 'Network help',
        onClick: () => undefined,
      }}
    />
  ),
};

export const ValueEndButtonIconProps: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Address"
      value="0x1234…abcd"
      valueEndButtonIconProps={{
        iconName: IconName.Copy,
        ariaLabel: 'Copy address',
        onClick: () => undefined,
      }}
    />
  ),
};

export const KeyTextProps: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Note"
      value="Details"
      keyTextProps={{ variant: TextVariant.BodySm }}
    />
  ),
};

export const ValueTextProps: Story = {
  render: () => (
    <KeyValueColumn
      keyLabel="Amount"
      value="1.5 ETH"
      valueTextProps={{ variant: TextVariant.BodySm }}
    />
  ),
};

/** Single column of pairs (e.g. receipt lines). For token/stats summaries, prefer TwoColumnGrid. */
export const SingleColumnStack: Story = {
  render: () => (
    <Box flexDirection={BoxFlexDirection.Column} gap={6} className="w-full">
      <KeyValueColumn
        keyLabel="Account"
        value={
          <AvatarAccount address={SAMPLE_ADDRESS} size={AvatarAccountSize.Xs} />
        }
      />
      <KeyValueColumn
        keyLabel="Pay with"
        value={
          <AvatarToken
            src={SAMPLE_AVATARTOKEN_URIS[0]}
            size={AvatarTokenSize.Xs}
          />
        }
      />
      <KeyValueColumn
        keyLabel="Transaction fees"
        value="$2.59"
        keyEndButtonIconProps={{
          iconName: IconName.Info,
          ariaLabel: 'Transaction fee details',
          onClick: () => undefined,
        }}
      />
      <KeyValueColumn keyLabel="Est. time" value="5 mins" />
      <KeyValueColumn keyLabel="Total" value="$102.59" />
    </Box>
  ),
};

/** Recommended stats layout: exactly two columns (left + right), each a vertical stack—no third column. */
export const TwoColumnGrid: Story = {
  render: () => (
    <Box flexDirection={BoxFlexDirection.Row} gap={4} className="w-full">
      <Box
        flexDirection={BoxFlexDirection.Column}
        gap={6}
        className="min-w-0 flex-1"
      >
        <KeyValueColumn keyLabel="24h high" value="$2,450.62" />
        <KeyValueColumn keyLabel="Market cap" value="$1.23B" />
        <KeyValueColumn keyLabel="Total liquidity" value="$450.2M" />
      </Box>
      <Box
        flexDirection={BoxFlexDirection.Column}
        gap={6}
        className="min-w-0 flex-1"
      >
        <KeyValueColumn keyLabel="24h volume" value="$892.1M" />
        <KeyValueColumn keyLabel="Circulating supply" value="120.4M" />
        <KeyValueColumn
          keyLabel="Contract address"
          value="0x1234…abcd"
          valueEndButtonIconProps={{
            iconName: IconName.Copy,
            ariaLabel: 'Copy contract address',
            onClick: () => undefined,
          }}
        />
      </Box>
    </Box>
  ),
};

const OVERFLOW_VALUE_TEXT =
  'Wrapped Ether (WETH) · 24,891,402.558291 ETH — Ethereum, Arbitrum, Optimism, Base';

/** Long values in a two-column row; each half gets single-line tail ellipsis. */
export const Overflow: Story = {
  render: () => (
    <Box flexDirection={BoxFlexDirection.Row} gap={4} className="w-full">
      <Box
        flexDirection={BoxFlexDirection.Column}
        gap={6}
        className="min-w-0 flex-1"
      >
        <KeyValueColumn keyLabel="Network" value={OVERFLOW_VALUE_TEXT} />
      </Box>
      <Box
        flexDirection={BoxFlexDirection.Column}
        gap={6}
        className="min-w-0 flex-1"
      >
        <KeyValueColumn keyLabel="Balance" value={OVERFLOW_VALUE_TEXT} />
      </Box>
    </Box>
  ),
};
