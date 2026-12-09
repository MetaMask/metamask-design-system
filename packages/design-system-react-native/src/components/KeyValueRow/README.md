# KeyValueRow

KeyValueRow is used to show a key (label) on the left and a value on the right with optional accessories, for summaries, forms, and lists.

```tsx
import { KeyValueRow } from '@metamask/design-system-react-native';

<KeyValueRow keyLabel="Network" value="Ethereum Mainnet" />;
```

## Props

### `keyLabel`

The key content, as a string or custom `ReactNode`. Named `keyLabel` to avoid React's reserved `key` prop.

| TYPE                  | REQUIRED | DEFAULT |
| --------------------- | -------- | ------- |
| `string \| ReactNode` | Yes      | —       |

```tsx
import { KeyValueRow } from '@metamask/design-system-react-native';
import { Text } from 'react-native';

<KeyValueRow keyLabel="Amount" value="1.5 ETH" />
<KeyValueRow keyLabel={<Text>Custom key</Text>} value="1.5 ETH" />
```

Two-column layout example:

```tsx
import {
  Box,
  BoxFlexDirection,
  KeyValueRow,
} from '@metamask/design-system-react-native';

<Box flexDirection={BoxFlexDirection.Row} gap={4} className="w-full">
  <Box flexDirection={BoxFlexDirection.Column} gap={6} className="flex-1">
    <KeyValueRow keyLabel="24h high" value="$2,450.62" />
    <KeyValueRow keyLabel="Market cap" value="$1.23B" />
  </Box>
  <Box flexDirection={BoxFlexDirection.Column} gap={6} className="flex-1">
    <KeyValueRow keyLabel="24h volume" value="$892.1M" />
    <KeyValueRow keyLabel="Circulating supply" value="120.4M" />
  </Box>
</Box>;
```

### `value`

The value content, as a string or `ReactNode`.

| TYPE                  | REQUIRED | DEFAULT |
| --------------------- | -------- | ------- |
| `string \| ReactNode` | Yes      | —       |

```tsx
import { KeyValueRow } from '@metamask/design-system-react-native';
import { Text } from 'react-native';

<KeyValueRow keyLabel="Network" value="Ethereum Mainnet" />
<KeyValueRow keyLabel="Balance" value={<Text>1.23 ETH</Text>} />
```

### `variant`

Row height: compact summary (40px) or taller input context (48px).

| TYPE                 | REQUIRED | DEFAULT                      |
| -------------------- | -------- | ---------------------------- |
| `KeyValueRowVariant` | No       | `KeyValueRowVariant.Summary` |

- `KeyValueRowVariant.Summary` — outer row `h-10` (40px).
- `KeyValueRowVariant.Input` — outer row `h-12` (48px).

```tsx
import {
  KeyValueRow,
  KeyValueRowVariant,
} from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Label"
  value="Value"
  variant={KeyValueRowVariant.Input}
/>;
```

### `keyStartAccessory`

Optional node rendered before the key (for example an icon). Passed to the key row `BoxHorizontal` as `startAccessory`.

| TYPE        | REQUIRED | DEFAULT     |
| ----------- | -------- | ----------- |
| `ReactNode` | No       | `undefined` |

```tsx
import {
  KeyValueRow,
  Icon,
  IconName,
  IconSize,
} from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Fee"
  value="$2.59"
  keyStartAccessory={<Icon name={IconName.Info} size={IconSize.Sm} />}
/>;
```

### `keyEndAccessory`

Optional node rendered after the key. Passed to the key row `BoxHorizontal` as `endAccessory`. If `keyEndButtonIconProps` includes an `iconName`, that `ButtonIcon` is shown instead of this accessory.

| TYPE        | REQUIRED | DEFAULT     |
| ----------- | -------- | ----------- |
| `ReactNode` | No       | `undefined` |

### `valueStartAccessory`

Optional node rendered before the value. Passed to the value row `BoxHorizontal` as `startAccessory`.

| TYPE        | REQUIRED | DEFAULT     |
| ----------- | -------- | ----------- |
| `ReactNode` | No       | `undefined` |

```tsx
import {
  KeyValueRow,
  Icon,
  IconName,
  IconSize,
} from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Wallet"
  value="0x1234…abcd"
  valueStartAccessory={<Icon name={IconName.Wallet} size={IconSize.Sm} />}
/>;
```

### `valueEndAccessory`

Optional node rendered after the value. Passed to the value row `BoxHorizontal` as `endAccessory`. If `valueEndButtonIconProps` includes an `iconName`, that `ButtonIcon` is shown instead of this accessory.

| TYPE        | REQUIRED | DEFAULT     |
| ----------- | -------- | ----------- |
| `ReactNode` | No       | `undefined` |

### `keyEndButtonIconProps`

When this object includes an `iconName`, a `ButtonIcon` is rendered as the key’s end accessory (and takes precedence over `keyEndAccessory`). Typically pass `onPress` as well. Defaults: size Sm, icon color IconAlternative (aligned with key text).

| TYPE                       | REQUIRED | DEFAULT     |
| -------------------------- | -------- | ----------- |
| `Partial<ButtonIconProps>` | No       | `undefined` |

```tsx
import { KeyValueRow, IconName } from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Network"
  value="Mainnet"
  keyEndButtonIconProps={{
    iconName: IconName.Question,
    onPress: () => {},
  }}
/>;
```

### `valueEndButtonIconProps`

When this object includes an `iconName`, a `ButtonIcon` is rendered as the value’s end accessory (and takes precedence over `valueEndAccessory`). Typically pass `onPress` as well. Defaults: size Sm, icon color IconDefault (aligned with value text).

| TYPE                       | REQUIRED | DEFAULT     |
| -------------------------- | -------- | ----------- |
| `Partial<ButtonIconProps>` | No       | `undefined` |

```tsx
import { KeyValueRow, IconName } from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Address"
  value="0x1234…abcd"
  valueEndButtonIconProps={{
    iconName: IconName.Copy,
    onPress: () => {},
  }}
/>;
```

### `keyTextProps`

Optional props for `Text` when `keyLabel` is a string. Defaults: BodyMd, Medium, TextAlternative, single-line truncation (`numberOfLines: 1`, `ellipsizeMode: 'tail'`).

| TYPE                 | REQUIRED | DEFAULT     |
| -------------------- | -------- | ----------- |
| `Partial<TextProps>` | No       | `undefined` |

```tsx
import { KeyValueRow, TextVariant } from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Note"
  value="Details"
  keyTextProps={{ variant: TextVariant.BodySm }}
/>;
```

### `valueTextProps`

Optional props for `SensitiveText` when `value` is a string. Defaults: BodyMd, Medium, TextDefault, single-line truncation (`numberOfLines: 1`, `ellipsizeMode: 'tail'`). Supports `isHidden` and `length` to mask the value.

| TYPE                                            | REQUIRED | DEFAULT     |
| ----------------------------------------------- | -------- | ----------- |
| `Partial<Omit<SensitiveTextProps, 'children'>>` | No       | `undefined` |

```tsx
import {
  KeyValueRow,
  TextVariant,
} from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Amount"
  value="1.5 ETH"
  valueTextProps={{ variant: TextVariant.BodySm }}
/>
<KeyValueRow
  keyLabel="Balance"
  value="$1,234.56"
  valueTextProps={{ isHidden: true }}
/>
```

### `keyWrapperProps`

Optional props for the key column `Box`. `className` merges after the default `shrink-0`, so it can override the column layout. `children` is controlled by the component.

| TYPE                                                   | REQUIRED | DEFAULT     |
| ------------------------------------------------------ | -------- | ----------- |
| `Omit<Partial<BoxProps>, 'children' \| 'twClassName'>` | No       | `undefined` |

### `valueWrapperProps`

Optional props for the value column `Box`. `className` merges after the default `min-w-0 flex-1 justify-end`. `children` is controlled by the component.

| TYPE                                                   | REQUIRED | DEFAULT     |
| ------------------------------------------------------ | -------- | ----------- |
| `Omit<Partial<BoxProps>, 'children' \| 'twClassName'>` | No       | `undefined` |

Long key with a short value: let the key truncate and keep the value at its natural width.

```tsx
import { KeyValueRow } from '@metamask/design-system-react-native';

<KeyValueRow
  keyLabel="Fee for converting your payment to USDC on Solana"
  value="Free"
  keyWrapperProps={{ className: 'min-w-0 flex-1' }}
  valueWrapperProps={{ className: 'flex-none' }}
/>;
```

### `className`

Use the `className` prop to add Tailwind CSS classes to the component. These classes are applied after the component's default classes, allowing you to:

- Add new styles that don't exist in the default component
- Override the component's default styles when needed

The outer row always includes `px-4` (16px horizontal padding) and a height class from `variant` (`h-10` or `h-12`); your classes are merged with that base. Override horizontal padding with `className` when needed (for example `px-0` or `pl-4 pr-1`).

| TYPE     | REQUIRED | DEFAULT     |
| -------- | -------- | ----------- |
| `string` | No       | `undefined` |

```tsx
import { KeyValueRow } from '@metamask/design-system-react-native';

// Add additional styles
<KeyValueRow keyLabel="Amount" value="1 ETH" className="mt-4" />

// Override default styles
<KeyValueRow
  keyLabel="Network"
  value="Mainnet"
  className="bg-background-alternative"
/>
```

> **Migrating from `twClassName`:** `twClassName` still works but is deprecated. Rename it to `className`. If both are passed, classes merge in this order: the component's own classes, then `twClassName`, then `className`, so `className` wins on conflicts.

### `style`

Use the `style` prop to customize the component's appearance with React Native styles. For consistent styling, prefer using `className` with Tailwind classes when possible. Use `style` with `tw.style()` for conditionals or dynamic values.

| TYPE                   | REQUIRED | DEFAULT     |
| ---------------------- | -------- | ----------- |
| `StyleProp<ViewStyle>` | No       | `undefined` |

```tsx
import { useTailwind } from '@metamask/design-system-twrnc-preset';
import { KeyValueRow } from '@metamask/design-system-react-native';

export const ConditionalExample = ({ isActive }: { isActive: boolean }) => {
  const tw = useTailwind();

  return (
    <KeyValueRow
      keyLabel="Status"
      value="Connected"
      style={tw.style('opacity-100', !isActive && 'opacity-50')}
    />
  );
};
```

## Migration from MetaMask Mobile Component Library

Migrating from the legacy `KeyValueRow` in `app/component-library/components-temp/KeyValueRow`? See the [KeyValueRow migration guide](../../../MIGRATION.md#keyvaluerow-component) for import changes, tooltip rewiring via `useTooltipModal`, removed enums (`TooltipSizes`, `KeyValueRowFieldIconSides`, `KeyValueRowStubs`), and before/after examples. For the underlying `field`/`value` → flat props mapping, see [From version 0.15.0 to 0.16.0 › KeyValueRow API](../../../MIGRATION.md#keyvaluerow-api).

## References

[MetaMask Design System Guides](https://www.notion.so/MetaMask-Design-System-Guides-Design-f86ecc914d6b4eb6873a122b83c12940)

## Content guidelines

- `keyLabel` string: sentence case, no period
- `value` string: sentence case, no period
