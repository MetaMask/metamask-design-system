# Migration Guide

This guide provides detailed instructions for migrating your project from one version of `@metamask/design-system-shared` to another.

## Table of Contents

- [Version Updates](#version-updates)
  - [From version 0.48.0 to 0.49.0](#from-version-0480-to-0490)
  - [From version 0.46.0 to 0.47.0](#from-version-0460-to-0470)
  - [From version 0.43.0 to 0.44.0](#from-version-0430-to-0440)
  - [From version 0.34.0 to 0.35.0](#from-version-0340-to-0350)
  - [From version 0.29.0 to 0.30.0](#from-version-0290-to-0300)
  - [From version 0.24.0 to 0.25.0](#from-version-0240-to-0250)
  - [From version 0.22.0 to 0.23.0](#from-version-0220-to-0230)
  - [From version 0.12.0 to 0.13.0](#from-version-0120-to-0130)
  - [From version 0.11.0 to 0.12.0](#from-version-0110-to-0120)

## Version Updates

### From version 0.48.0 to 0.49.0

<a id="from-version-0480-to-0490"></a>

#### Removed `resolveClassName` and `mergeTwClassName`

`resolveClassName` and `mergeTwClassName` are no longer exported from `@metamask/design-system-shared`. They merged Tailwind classes for React Native components. `resolveClassName` is now an internal helper of `@metamask/design-system-react-native`, and `mergeTwClassName` is removed. Components take a `className` prop instead, so there is nothing to merge in consumer code.

**What changed:**

- Removed the `resolveClassName` export (added in 0.48.0)
- Removed the `mergeTwClassName` export
- The `twClassName` prop that these helpers supported is also removed from `@metamask/design-system-react-native` (see its migration guide)

**Migration:**

Remove imports of these helpers and pass classes through `className`:

```tsx
// Before (0.48.0)
import { mergeTwClassName } from '@metamask/design-system-shared';

const classes = mergeTwClassName('mt-4 flex-1', className);

// After (0.49.0)
import { Box } from '@metamask/design-system-react-native';

<Box className="mt-4 flex-1" />;
```

**Impact:**

- Any import of `resolveClassName` or `mergeTwClassName` from `@metamask/design-system-shared` fails to compile
- `@metamask/design-system-react` (web) does not use these helpers and is unaffected

### From version 0.46.0 to 0.47.0

<a id="from-version-0460-to-0470"></a>

#### Removed `ButtonHeroSize`

`ButtonHeroSize` is removed. It was the scoped size alias of the deprecated `ButtonHero` component, which has been removed from `@metamask/design-system-react` and `@metamask/design-system-react-native` (see their migration guides). Use `Button` with the primary variant instead.

**What changed:**

- Removed the `ButtonHeroSize` const object and its type (it aliased `ButtonBaseSize`)
- `ButtonBaseSize`, `ButtonSize`, and `ButtonSemanticSize` are unchanged

**Migration:**

Replace `ButtonHeroSize` with `ButtonSize` (or `ButtonBaseSize` for button primitives). The values (`'sm'`, `'md'`, `'lg'`) are identical:

```tsx
// Before (0.46.0)
import { ButtonHeroSize } from '@metamask/design-system-shared';

size={ButtonHeroSize.Lg}

// After (0.47.0)
import { ButtonSize } from '@metamask/design-system-shared';

size={ButtonSize.Lg}
```

**Impact:**

- Any import of `ButtonHeroSize` fails to compile
- The `ButtonHero` component and `ButtonHeroProps` no longer exist in the platform packages

#### Removed `BoxRowPropsShared` and `BoxColumnPropsShared`

`BoxRowPropsShared` and `BoxColumnPropsShared` are removed. They were the shared prop types of the deprecated `BoxRow` and `BoxColumn` components, which have been removed from `@metamask/design-system-react-native` (see its migration guide). Use `Box` and `BoxPropsShared` instead.

**Impact:**

- Any import of `BoxRowPropsShared` or `BoxColumnPropsShared` fails to compile

### From version 0.43.0 to 0.44.0

<a id="from-version-0430-to-0440"></a>

#### `FontFamily.Accent` removed

`FontFamily.Accent` (MM Sans) is removed. `FontFamily.Default` and `FontFamily.Hero` remain. `FontFamily.Hero` still has the value `'hero'` and represents Grotzec Cond Bold.

**What changed:**

- Removed `FontFamily.Accent` (`'accent'`)
- The `FontFamily` type is now `'default' | 'hero'`, so the string literal `'accent'` no longer type-checks either
- `FontFamily.Default` (`'default'`) and `FontFamily.Hero` (`'hero'`) are unchanged

**Migration:**

Replace `FontFamily.Accent` with `FontFamily.Hero`. Any `Record<FontFamily, ...>` map must drop its `accent` key.

```tsx
// Before (0.43.0)
import { FontFamily } from '@metamask/design-system-shared';

const FONT_FAMILY_CLASS: Record<FontFamily, string> = {
  [FontFamily.Default]: 'font-default',
  [FontFamily.Accent]: 'font-accent',
  [FontFamily.Hero]: 'font-hero',
};

const rewardsTitleProps = { fontFamily: FontFamily.Accent };

// After (0.44.0)
import { FontFamily } from '@metamask/design-system-shared';

const FONT_FAMILY_CLASS: Record<FontFamily, string> = {
  [FontFamily.Default]: 'font-default',
  [FontFamily.Hero]: 'font-hero',
};

const rewardsTitleProps = { fontFamily: FontFamily.Hero };
```

**Impact:**

TypeScript fails on `FontFamily.Accent` and on `Record<FontFamily, ...>` objects that still list `accent`. `@metamask/design-system-react@0.50.0` and `@metamask/design-system-react-native@0.55.0` re-export the same `FontFamily` object, so upgrade them together. See the [React](../design-system-react/MIGRATION.md#from-version-0490-to-0500) and [React Native](../design-system-react-native/MIGRATION.md#from-version-0540-to-0550) guides.

### From version 0.34.0 to 0.35.0

<a id="from-version-0340-to-0350"></a>

<a id="iconname-unused-icons-removed"></a>

#### `IconName`: unused icons removed

111 unused icon names are removed from **`IconName`** so the shared SVG assets and generated React / React Native icon outputs are smaller. Icons that were not used in MetaMask extension or mobile product UI were dropped.

**What changed:**

- Removed 111 `IconName` members (list below)
- Regenerated shared SVG assets and platform icon outputs without those glyphs

**Removed names:**

`AddCard`, `AlternateEmail`, `ArrowCircleDown`, `ArrowCircleUp`, `ArrowDoubleLeft`, `ArrowDropDownCircle`, `Attachment`, `BankAssured`, `Bold`, `Briefcase`, `Bulb`, `Cake`, `CardPos`, `Clear`, `Cloud`, `CloudDownload`, `CloudUpload`, `CodeCircle`, `CorporateFare`, `CreditCheck`, `CurrencyFranc`, `CurrencyLira`, `CurrencyPound`, `CurrencyYuan`, `Dark`, `DarkFilled`, `Description`, `Draft`, `EcoLeaf`, `EditSquare`, `EncryptedAdd`, `Eraser`, `ExpandVertical`, `ExploreFilled`, `FirstPage`, `FlashSlash`, `Flower`, `Folder`, `Graph`, `Group`, `HardDrive`, `HashTag`, `Heart`, `HeartFilled`, `Inventory`, `Joystick`, `KeepFilled`, `LastPage`, `Light`, `LightFilled`, `LockedFilled`, `Login`, `Map`, `Mic`, `MinusSquare`, `Money`, `MountainFlag`, `MusicNote`, `PageInfo`, `Palette`, `PasswordCheck`, `Pending`, `PersonCancel`, `PieChart`, `PlusAndMinus`, `PolicyAlert`, `Print`, `PriorityHigh`, `PrivacyTip`, `Publish`, `Report`, `SaveFilled`, `Saving`, `ScanFocus`, `SecurityAlert`, `SecurityCross`, `SecurityUser`, `SentimentDissatisfied`, `SentimentNeutral`, `SentimentSatisfied`, `SentimentVerySatisfied`, `SettingFilled`, `ShoppingBag`, `ShoppingCart`, `SignalCellular`, `Slash`, `SnapsPlus`, `SnapsRound`, `Sort`, `SortByAlpha`, `Square`, `Start`, `Storefront`, `Student`, `TabClose`, `TableRow`, `Tablet`, `Tooltip`, `Translate`, `Undo`, `Unfold`, `UnlockedFilled`, `UploadFile`, `User`, `Verified`, `ViewColumn`, `ViewInAr`, `VolumeOff`, `VolumeUp`, `WalletFilled`, `Widgets`

**Migration:**

Replace any usage of a removed name with a remaining `IconName` that matches the product intent. Common substitutions:

| Removed                  | Suggested replacement |
| ------------------------ | --------------------- |
| `IconName.User`          | `IconName.UserCircle` |
| `IconName.SecurityAlert` | `IconName.Warning`    |

```tsx
// Before (0.34.0)
import { IconName } from '@metamask/design-system-shared';

iconName={IconName.User}

// After (0.35.0)
import { IconName } from '@metamask/design-system-shared';

iconName={IconName.UserCircle}
```

**Impact:**

- TypeScript will fail on any remaining references to the removed `IconName` members.
- `@metamask/design-system-react` and `@metamask/design-system-react-native` consumers must update in the same release that bumps `@metamask/design-system-shared`.

### From version 0.29.0 to 0.30.0

<a id="from-version-0290-to-0300"></a>

<a id="content-verticalalignment-replaced-by-variant"></a>

#### `ContentPropsShared`: `verticalAlignment` removed, `variant` added

**`ContentVerticalAlignment`** and **`verticalAlignment`** are removed from **`ContentPropsShared`**. Use **`ContentVariant`** and **`variant`** instead.

**What changed:**

| Before (0.29.0)                                       | After (0.30.0)                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| `ContentVerticalAlignment`                            | `ContentVariant`                                                |
| `verticalAlignment` prop                              | `variant` prop                                                  |
| `verticalAlignment={ContentVerticalAlignment.Center}` | `variant={ContentVariant.TwoLines}` or `ContentVariant.OneLine` |
| `verticalAlignment={ContentVerticalAlignment.Top}`    | `variant={ContentVariant.MultiLine}`                            |

**Migration:**

```tsx
// Before (0.29.0)
import { ContentVerticalAlignment } from '@metamask/design-system-shared';

<Content
  verticalAlignment={ContentVerticalAlignment.Top}
  title="Label"
  description="Secondary"
/>;

// After (0.30.0)
import { ContentVariant } from '@metamask/design-system-shared';

<Content
  variant={ContentVariant.MultiLine}
  title="Label"
  description="Secondary"
/>;
```

When using **`ListItem`** from **`@metamask/design-system-react-native`**, import **`ListItemVariant`** (alias of **`ContentVariant`**) and pass **`variant`** on the row. See the [design-system-react-native migration guide](../design-system-react-native/MIGRATION.md#content-and-listitem-verticalalignment-replaced-by-variant).

**Impact:**

- Any import of **`ContentVerticalAlignment`** or usage of **`verticalAlignment`** on **`ContentPropsShared`** must be updated.
- **`ContentVariant.OneLine`** omits **`description`** and **`subvalue`** even when passed.
- Row min-heights (including **`ListItem`** **`py-3`** padding): **`OneLine`** 48px, **`TwoLines`** 72px, **`MultiLine`** 88px.

<a id="slider-mark-api-consolidation"></a>

#### `SliderPropsShared`: mark props consolidated into `marks`

**`rangeLabelSteps`**, **`formatStepLabel`**, **`stepToValue`**, and **`tickThresholds`** are removed from **`SliderPropsShared`**. Use the unified **`marks`** array instead. **`SliderMarkColor`** and **`SliderMark`** are added.

**What changed:**

| Before (0.29.0)   | After (0.30.0)                                            |
| ----------------- | --------------------------------------------------------- |
| `rangeLabelSteps` | `marks[].step`                                            |
| `formatStepLabel` | `marks[].label`                                           |
| `stepToValue`     | `marks[].value`                                           |
| `tickThresholds`  | `marks[].haptic` (defaults to `true` when `label` is set) |
| —                 | `marks`, `SliderMarkColor`, `SliderMark`                  |

**Migration:**

```tsx
// Before (0.29.0)
import type { SliderPropsShared } from '@metamask/design-system-shared';

const props: SliderPropsShared = {
  value: leverage,
  onValueChange: setLeverage,
  rangeLabelSteps: [0, 50, 100],
  formatStepLabel: (step) => ({ 0: '1x', 50: '20x', 100: '40x' })[step] ?? '',
  stepToValue: (step) => ({ 0: 1, 50: 20, 100: 40 })[step] ?? leverage,
  tickThresholds: [50],
};

// After (0.30.0)
import {
  SliderMarkColor,
  type SliderPropsShared,
} from '@metamask/design-system-shared';

const props: SliderPropsShared = {
  value: leverage,
  onValueChange: setLeverage,
  marks: [
    { step: 0, label: '1x', value: 1, color: SliderMarkColor.SuccessDefault },
    { step: 50, label: '20x', value: 20, haptic: true },
    { step: 100, label: '40x', value: 40, color: SliderMarkColor.ErrorDefault },
  ],
};
```

See the [design-system-react-native migration guide](../design-system-react-native/MIGRATION.md#slider-mark-api-consolidation) for component usage examples.

**Impact:**

- Any type or wrapper that extends **`SliderPropsShared`** and references the removed props must be updated.
- Use **`SliderMarkColor`** tokens for **`marks[].color`**. App code must not pass raw hex/rgb (enforced by `@metamask/design-tokens/color-no-hex`). Tokens resolve to hex internally for Reanimated. The Perps leverage ramp currently uses temporary hardcoded colors behind an eslint-disable; tokenize that ramp rather than treating hex as a supported Slider API.

### From version 0.24.0 to 0.25.0

<a id="titlealert-title-accessories-removed"></a>

#### `TitleAlertPropsShared`: title row accessories removed

**`titleStartAccessory`** and **`titleEndAccessory`** are removed from **`TitleAlertPropsShared`** to match the React Native **`TitleAlert`** API and Figma component.

**What changed:**

| Before (0.24.0)       | After (0.25.0) |
| --------------------- | -------------- |
| `titleStartAccessory` | removed        |
| `titleEndAccessory`   | removed        |

**Migration:**

Remove the props from shared type consumers and from **`TitleAlert`** call sites. See the [design-system-react-native migration guide](../design-system-react-native/MIGRATION.md#titlealert-title-accessories-removed) for a before/after example.

**Impact:**

- Any type or wrapper that extends **`TitleAlertPropsShared`** and references the removed props must be updated

### From version 0.22.0 to 0.23.0

<a id="filterbutton-shared-rename"></a>

#### `SegmentButton` and `SegmentGroup` shared exports renamed to `FilterButton` and `FilterButtonGroup`

Shared types and context for the segmented filter control are renamed to match the React Native component names. Prop shapes and runtime behavior are unchanged.

**What changed:**

| Before (0.22.0)            | After (0.23.0)                  |
| -------------------------- | ------------------------------- |
| `SegmentButtonVariant`     | `FilterButtonVariant`           |
| `SegmentButtonPropsShared` | `FilterButtonPropsShared`       |
| `SegmentGroupPropsShared`  | `FilterButtonGroupPropsShared`  |
| `SegmentGroupContext`      | `FilterButtonGroupContext`      |
| `SegmentGroupContextValue` | `FilterButtonGroupContextValue` |

**Migration:**

```tsx
// Before (0.22.0)
import {
  SegmentButtonVariant,
  SegmentGroupContext,
  type SegmentButtonPropsShared,
  type SegmentGroupPropsShared,
  type SegmentGroupContextValue,
} from '@metamask/design-system-shared';

// After (0.23.0)
import {
  FilterButtonVariant,
  FilterButtonGroupContext,
  type FilterButtonPropsShared,
  type FilterButtonGroupPropsShared,
  type FilterButtonGroupContextValue,
} from '@metamask/design-system-shared';
```

**Impact:**

- Any direct import from `@metamask/design-system-shared` using the old `Segment*` names must be renamed.
- `@metamask/design-system-react-native` re-exports the renamed components and types; see the [design-system-react-native migration guide](../design-system-react-native/MIGRATION.md#segmentbutton-and-segmentgroup-renamed-to-filterbutton-and-filterbuttongroup) for component usage.

### From version 0.12.0 to 0.13.0

#### Icon: Shared exports now use const objects and string unions

**What Changed:**

`IconName`, `IconColor`, `IconSize`, and `IconPropsShared` are now defined in `@metamask/design-system-shared` as const objects with derived string-union types rather than TypeScript enums. The shared package is also now the single source of truth for icon names and generated assets used by both React and React Native.

**Migration:**

Typical usage does not need a code change. Continue using the same members as before:

```tsx
// Before (0.12.0)
import { IconColor, IconName, IconSize } from '@metamask/design-system-shared';

const iconName: IconName = IconName.Add;
const iconColor: IconColor = IconColor.IconDefault;
const iconSize: IconSize = IconSize.Md;

// After (0.13.0)
import { IconColor, IconName, IconSize } from '@metamask/design-system-shared';

const iconName: IconName = IconName.Add;
const iconColor: IconColor = IconColor.IconDefault;
const iconSize: IconSize = IconSize.Md;
```

**Impact:**

- Any code that depended on these exports being TypeScript `enum`s rather than const objects may need to update its typing assumptions.
- Typical usage with `IconName.Add`, `IconColor.IconDefault`, and `IconSize.Md` continues to work unchanged.

#### Box: Shared exports now use const objects and string unions

**What Changed:**

`BoxFlexDirection`, `BoxFlexWrap`, `BoxAlignItems`, `BoxJustifyContent`, `BoxBackgroundColor`, `BoxBorderColor`, `BoxSpacing`, `BoxBorderWidth`, and `BoxPropsShared` are now defined in `@metamask/design-system-shared` using the ADR-0003 const-object + string-union pattern rather than TypeScript enums.

**Migration:**

Typical usage does not need an import-path change. Continue importing the same names from `@metamask/design-system-shared`.

#### Removed: Stale `BoxBackgroundColor` and `BoxBorderColor` `-alternative` tokens

**What Changed:**

The following `BoxBackgroundColor` and `BoxBorderColor` entries have been removed. These tokens were removed from `@metamask/design-tokens` in v4.0.0 but were incorrectly carried over into the Box const objects:

| Removed Entry                           | Reason                                          |
| --------------------------------------- | ----------------------------------------------- |
| `BoxBackgroundColor.WarningAlternative` | `--color-warning-alternative` removed in v4.0.0 |
| `BoxBackgroundColor.SuccessAlternative` | `--color-success-alternative` removed in v4.0.0 |
| `BoxBorderColor.WarningAlternative`     | `--color-warning-alternative` removed in v4.0.0 |
| `BoxBorderColor.SuccessAlternative`     | `--color-success-alternative` removed in v4.0.0 |
| `BoxBorderColor.InfoAlternative`        | `--color-info-alternative` removed in v4.0.0    |

**Migration:**

These tokens had no backing CSS custom property, so any usage was already producing no visible style. Remove references and use the corresponding `-default` or `-muted` token instead:

```tsx
// Before (0.12.0)
<Box backgroundColor={BoxBackgroundColor.WarningAlternative} />
<Box backgroundColor={BoxBackgroundColor.SuccessAlternative} />
<Box borderColor={BoxBorderColor.WarningAlternative} />
<Box borderColor={BoxBorderColor.SuccessAlternative} />
<Box borderColor={BoxBorderColor.InfoAlternative} />

// After (0.13.0) — use -default or -muted as appropriate
<Box backgroundColor={BoxBackgroundColor.WarningDefault} />
<Box backgroundColor={BoxBackgroundColor.SuccessDefault} />
<Box borderColor={BoxBorderColor.WarningDefault} />
<Box borderColor={BoxBorderColor.SuccessDefault} />
<Box borderColor={BoxBorderColor.InfoDefault} />
```

**Impact:**

- Any reference to the removed entries will produce a TypeScript error after upgrading.
- No visual regression — the removed tokens had no backing design token since `@metamask/design-tokens` v4.0.0.

### From version 0.11.0 to 0.12.0

#### Removed: `isReactNodeRenderable` utility

**What Changed:**

`isReactNodeRenderable` has been removed from the public API. The utility was introduced to guard conditional slot props (`children`, `title`, `titleAccessory`) against falsy values, but it solves a problem React already handles natively — `null`, `undefined`, `false`, and `''` all render as nothing in JSX without any guard.

The utility also introduced a subtle inconsistency: `isReactNodeRenderable('')` returned `true` (it only excluded `null`, `undefined`, and booleans), which required immediate workarounds like `&& title !== ''` at every callsite.

**Migration:**

Replace any `isReactNodeRenderable(prop)` call with a plain truthy check:

```tsx
// Before (0.11.0)
import { isReactNodeRenderable } from '@metamask/design-system-shared';

if (isReactNodeRenderable(title)) {
  // render title
}

if (isReactNodeRenderable(children)) {
  // render children
}

// After (0.12.0)
if (title) {
  // render title
}

if (children) {
  // render children
}
```

**Impact:**

- Any import of `isReactNodeRenderable` from `@metamask/design-system-shared` will fail to resolve after upgrading.
- A plain truthy check covers all realistic slot prop inputs — `string`, `ReactNode`, `null`, `undefined`, and `false` from `{condition && <Comp />}` patterns.
