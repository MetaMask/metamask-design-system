# Require a reason on spacing-grid disables (`@metamask/design-tokens/spacing-grid-disable-reason`)

This rule requires `-- <why>` on `eslint-disable` directives that name the `spacing-grid` rule. A 2px half-step or an optical offset, such as 1px border compensation, is allowed when someone can explain it next to the value it protects; an unexplained disable hides the decision instead of recording it.

The rule replaces the same local rule from [metamask-mobile#40344](https://github.com/MetaMask/metamask-mobile/pull/40344) and [metamask-extension#48293](https://github.com/MetaMask/metamask-extension/pull/48293).

## Rule Details

The rule inspects every `eslint-disable`, `eslint-disable-next-line` and `eslint-disable-line` directive in the file through `sourceCode.getDisableDirectives()`, which parses comments the same way ESLint does when it applies them, so the rule list and the reason always match what ESLint itself reads. Blanket disables (`/* eslint-disable */`) and `eslint-enable` directives are not covered: a blanket disable is not an exception to spacing specifically, and an enable restores a rule rather than hiding a violation.

Directives that name other rules are left alone, so enabling this rule does not ask existing, unrelated disables for descriptions.

Examples of **incorrect** code:

```js
// eslint-disable-next-line @metamask/design-tokens/spacing-grid
const s = { padding: 15 };

/* eslint-disable @metamask/design-tokens/spacing-grid */
const t = { padding: 6 };

const u = { padding: 15 }; // eslint-disable-line @metamask/design-tokens/spacing-grid
```

Examples of **correct** code:

```js
// eslint-disable-next-line @metamask/design-tokens/spacing-grid -- 2px half-step per design
const s = { padding: 2 };

/* eslint-disable @metamask/design-tokens/spacing-grid -- legacy optical offsets kept until the redesign */
const t = { padding: 6 };

const u = { padding: 15 }; // eslint-disable-line @metamask/design-tokens/spacing-grid -- 1px border compensation
```

## How the guarded rule is found

The rule derives the id it guards from its own configured id: everything up to the last `/` is the plugin prefix, and the guarded rule is `<prefix>spacing-grid`. That keeps the guard aligned with whatever name the plugin is registered under - registered as `@metamask/design-tokens/spacing-grid-disable-reason` it guards `@metamask/design-tokens/spacing-grid`, and registered as `design-system/spacing-grid-disable-reason` it guards `design-system/spacing-grid`, so a consumer that keeps a custom plugin key needs no configuration.

For unusual setups where the disable comments name an id the derivation cannot produce, pass it through the `ruleId` option:

```js
{
  plugins: {
    'design-system': { rules },
  },
  rules: {
    'design-system/spacing-grid': 'error',
    'design-system/spacing-grid-disable-reason': ['error', { ruleId: 'design-system/spacing-grid' }],
  },
}
```

## When not to use it

Projects that already enforce descriptions on every disable comment (for example through `eslint-comments/require-description`) can leave this rule off; it exists so that consumer projects do not need that broad rule just to keep spacing exceptions documented.
