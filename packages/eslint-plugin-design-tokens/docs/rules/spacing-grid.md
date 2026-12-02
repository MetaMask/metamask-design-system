# Require spacing to sit on the 4px grid (`@metamask/design-tokens/spacing-grid`)

This rule flags spacing that does not sit on the 4px grid: raw style values that are not multiples of 4, and arbitrary Tailwind or twrnc spacing classes. The MetaMask spacing scale is a 4px scale, where one spacing unit equals 4px and `Box` exposes the units 0-12 as spacing tokens (Design Brain SP-S5). Scale classes cover every step of that scale, including the 2px half steps (`p-0.5` = 2px), so there is nothing an arbitrary spacing value or class can express that the scale cannot.

The rule works for both consumers of the design system:

- **MetaMask Mobile (React Native)** - it replaces the local `design-system/spacing-grid` rule from [metamask-mobile#40344](https://github.com/MetaMask/metamask-mobile/pull/40344).
- **MetaMask Extension (React web)** - it replaces the local `design-system/spacing-grid` rule proposed in [metamask-extension#48293](https://github.com/MetaMask/metamask-extension/pull/48293).

## Rule Details

The rule flags three kinds of findings.

### Off-grid numbers on spacing keys

Numbers on `margin*`, `padding*` and `gap*` keys in style objects must be multiples of 4 (0 included). The check runs on the value, so `4.0` is on the grid and `4.5` is not. React Native treats bare numbers as dp and React treats them as px, so the same check serves both platforms. The spacing keys are the `margin` and `padding` families - including React Native's `marginHorizontal`, `marginStart`, ... and the web logical keys `marginInline*`, `paddingBlock*`, ... - plus `gap`, `rowGap` and `columnGap`.

Values built at runtime (identifiers, arithmetic, function calls, template literals) are not judged, because the rule only sees source text.

Examples of **incorrect** code:

```js
<div style={{ padding: 15, marginTop: 6, gap: 1.5, columnGap: 98 }} />;
<div style={{ marginLeft: -10 }} />;
<div style={{ paddingInline: 10, marginBlockEnd: 3 }} />;
const styles = StyleSheet.create({ row: { padding: 15 } });
const s = { marginTop: 6, marginBottom: 1 };
```

Examples of **correct** code:

```js
<div style={{ padding: 16, marginTop: 0, rowGap: 104, marginLeft: -8 }} />;
const styles = StyleSheet.create({
  row: { paddingHorizontal: 12, columnGap: 8 },
});
<Box marginBottom={1} />; // component attributes are tokens (1 = 4px), not raw values
```

### Off-grid px strings on spacing keys

String values on spacing keys are checked for px tokens; any off-grid px token flags the value. `-8px` is on the grid, `6px` and `16.5px` are not, and `'1px 4px'` is flagged for the `1px`. Other units (`0.5rem`, `50%`, `var(--spacing-4)`) are not flagged.

Examples of **incorrect** code:

```js
<div style={{ margin: '1px 4px', padding: '6px', gap: '-2px' }} />;
<div style={{ margin: expanded ? '6px' : '8px' }} />;
```

Examples of **correct** code:

```js
<div style={{ margin: '4px 8px', padding: '0px', gap: '-8px' }} />;
<div style={{ gap: '0.5rem' }} />;
```

### Ternary and fallback branches, but not conditions

Both result branches of a ternary are checked, at any nesting depth, so `paddingTop: expanded ? 22 : 0` is flagged on the `22` and `a ? (b ? 22 : 0) : 8` is flagged on the `22`. The test expression is never checked, so `count > 3 ? 8 : 0` cannot flag the `3`. The right operand of `||`, `&&` and `??` is the fallback that applies when the left side is empty, so it is checked too: `padding: custom ?? 14` is flagged on the `14`. Negative values keep their sign in the report, including through the branches of a negated ternary like `-(cond ? 6 : 8)`.

```js
// incorrect
<div style={{ paddingTop: expanded ? 22 : 0 }} />;
const s = { padding: custom ?? 14 };
// correct
<div style={{ paddingTop: expanded ? 24 : 0 }} />;
```

### Arbitrary spacing classes

A Tailwind or twrnc spacing utility written with a bracketed raw value - `mx-[10px]`, `pt-[22px]`, `gap-x-[14px]`, `space-y-[10px]` - skips the spacing scale and is flagged, whether or not the number inside happens to be a multiple of 4. The utility is recognized in:

- `className` and `twClassName` attributes, as plain strings or inside template literals;
- arguments to `twMerge`, `clsx`, `classnames` and `classNames`, including ternary branches and object keys;
- `tw.style(...)` calls and `tw` tagged templates.

Variants (`hover:`, `active:`, `md:`) and the important modifier (`!`) are handled, and a string is reported once even when it is both a `className` attribute value and an argument to a class helper (`className={classnames('p-[6px]')}`).

Values that do not start with a digit - `p-[var(--x)]`, `p-[calc(16px+env(safe-area-inset-bottom))]`, interpolated `` `mb-[${inset}px]` `` - and non-spacing arbitrary values (`h-[15px]`, `w-[200px]`) are not flagged.

```js
// incorrect
<div className="pt-[22px] mx-4" />;
<Box twClassName="hover:p-[3px]" />;
<div className={`mb-[10px] ${extra}`} />;
const a = classnames('mt-[6px]', cond ? 'p-[10px]' : 'p-2');
const b = tw`gap-x-[14px]`;
// correct
<div className="p-4 mt-0.5 mx-4" />;
<Box twClassName="p-3" />;
```

## Options

The rule takes one optional object.

### `styleObjectScope`

Where numeric and px-string style values are checked.

- `all-objects` (default): every object-literal property is checked. This matches the Mobile rule, where style objects live in `StyleSheet.create` calls, in plain objects inside `styles.ts` files, and in inline `style={{ ... }}` attributes.
- `style-attributes`: only objects inside a `style` JSX attribute are checked. This matches the Extension rule, where other objects hold design-system component props whose numbers are spacing tokens rather than px values, e.g. `labelProps={{ marginBottom: 1 }}`.

Web consumers swapping from the #48293 rule should start with `style-attributes`, which reproduces its results exactly. The default `all-objects` scope is the stricter opt-in: it also covers style objects kept in variables and `StyleSheet.create` calls, but design-system token props built outside a JSX attribute (for example `const inputCardProps = { padding: 3 }`) are read as px there, so those need an eslint-disable comment with a reason or a move onto a JSX attribute covered by `tokenScaleAttributes` below.

### `tokenScaleAttributes`

A list of JSX attribute names whose object values hold design-system spacing tokens instead of raw lengths. Inside a matching attribute, integer values 0-12 on spacing keys are tokens where 1 unit = 4px, so `marginBottom: 1` means 4px and is allowed; every other value - fractional values, negatives, and integers above 12 - is still checked as px. The whole object subtree of the attribute is treated as token scale, so keep raw px styles out of these props objects.

A `*` in an entry is a wildcard: `*Props` matches every attribute name ending in `Props`, `label*` matches every name starting with `label`, and `*box*` matches every name containing `box`. Without a `*`, the entry must match exactly.

```js
'@metamask/design-tokens/spacing-grid': [
  'error',
  { tokenScaleAttributes: ['*Props'] },
],
```

The token scale applies to objects inside the matching JSX attributes only. Token props assembled outside an attribute, like a `props` object literal in a template helper, are still read as px values under the default scope; under `style-attributes` they are skipped along with every other non-`style` object.

## Known limits

- Values built from constants, arithmetic or function calls are not evaluated: `padding: 16 + inset` and `padding: SPACING_MD` pass. Only literals are judged.
- Template-literal style values (`` marginTop: `${6}px` ``) are not checked.
- Helper aliases are not tracked: `const cn = clsx` bindings are not recognized, only the helper names as written.
- Class strings kept in variables and passed to `className` are not tracked (`const cls = 'p-[6px]'`).
- Stylesheets (`.scss`) are not checked; the rule only reads JS and TS.
- Swapping one off-grid value for another under a blanket `/* eslint-disable */` is not caught.

## When not to use it

Projects that have not adopted the 4px spacing scale yet can scope the rule to the directories that have (`files` in flat config), or set it to `warn` while cleaning up, and baseline existing violations with ESLint suppressions.
