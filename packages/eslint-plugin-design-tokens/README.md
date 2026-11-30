# `@metamask/eslint-plugin-design-tokens`

An ESLint plugin designed to enforce best practices and consistency for using MetaMask [design tokens](https://github.com/MetaMask/metamask-design-system/tree/main/packages/design-tokens) across various projects

## Installation

You'll first need to install [ESLint](https://eslint.org) 9 or later. This package lists `eslint` as a peer dependency:

```shell
$ npm install --save-dev eslint
# or
$ yarn add --dev eslint
```

Next, install `@metamask/eslint-plugin-design-tokens`:

```shell
$ yarn add @metamask/eslint-plugin-design-tokens
# or
$ npm install @metamask/eslint-plugin-design-tokens
```

**Note:** If you installed ESLint globally (using the `-g` flag) then you must also install `@metamask/eslint-plugin-design-tokens` globally.

## Usage

### Legacy config

Add `@metamask/design-tokens` to the plugins section of your `.eslintrc` configuration file. You can omit the `eslint-plugin-` prefix:

```json
{
  "plugins": ["@metamask/design-tokens"]
}
```

Then configure the rules you want to use within `rules` property of your `.eslintrc`:

```json
{
  "rules": {
    "@metamask/design-tokens/no-deprecated-classnames": [
      "warn",
      {
        "bg-white": "Use 'bg-default' to align with the design system's color tokens.",
        "bg-surface-default": "Use 'bg-default' to align with the design system's color tokens.",
        "text-red-500": "Use 'text-error-default' to align with the design system's color tokens.",
        "text-critical": "Use 'text-error-default' to align with the design system's color tokens."
      }
    ]
  }
}
```

### Flat config

The package publishes a named `rules` export. Register that object under the plugin name in `eslint.config.js`:

```js
import { rules } from '@metamask/eslint-plugin-design-tokens';

export default [
  {
    plugins: {
      '@metamask/design-tokens': { rules },
    },
    rules: {
      '@metamask/design-tokens/no-deprecated-classnames': [
        'warn',
        {
          'bg-white':
            "Use 'bg-default' to align with the design system's color tokens.",
          'bg-surface-default':
            "Use 'bg-default' to align with the design system's color tokens.",
          'text-red-500':
            "Use 'text-error-default' to align with the design system's color tokens.",
          'text-critical':
            "Use 'text-error-default' to align with the design system's color tokens.",
        },
      ],
    },
  },
];
```

## Supported Rules

> Remember that all rules from this plugin are prefixed by `"@metamask/design-tokens/"`

| Name                                                                         | Description                                                                                        |
| :--------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| [no-deprecated-classnames](docs/rules/no-deprecated-classnames.md)           | Enforce usage of up-to-date TailwindCSS class names, disallowing deprecated ones.                  |
| [color-no-hex](docs/rules/color-no-hex.md)                                   | Prevent the use of hex color values.                                                               |
| [prefer-theme-color-classnames](docs/rules/prefer-theme-color-classnames.md) | Encourage the use of theme color class names instead of literal color class names.                 |
| [spacing-grid](docs/rules/spacing-grid.md)                                   | Require spacing to sit on the 4px grid: no off-grid style values and no arbitrary spacing classes. |
| [spacing-grid-disable-reason](docs/rules/spacing-grid-disable-reason.md)     | Require a reason on eslint-disable directives for `spacing-grid`.                                  |

### Enabling `spacing-grid` for MetaMask Extension and MetaMask Mobile

`spacing-grid` unifies the local `design-system/spacing-grid` rules that MetaMask extension ([#48293](https://github.com/MetaMask/metamask-extension/pull/48293)) and MetaMask mobile ([#40344](https://github.com/MetaMask/metamask-mobile/pull/40344)) shipped as `no-restricted-syntax` selectors. Once this package is published, both apps can replace their local plugin with this rule:

MetaMask mobile (React Native), flat config:

```js
import { rules } from '@metamask/eslint-plugin-design-tokens';

export default [
  // ...
  {
    files: ['app/**/*.{js,jsx,ts,tsx}'],
    plugins: {
      '@metamask/design-tokens': { rules },
    },
    rules: {
      '@metamask/design-tokens/spacing-grid': 'error',
      '@metamask/design-tokens/spacing-grid-disable-reason': 'error',
    },
  },
];
```

MetaMask extension (React web), flat config:

```js
import { rules } from '@metamask/eslint-plugin-design-tokens';

export default [
  // ...
  {
    files: ['ui/**/*.{js,jsx,ts,tsx}', 'shared/**/*.{js,jsx,ts,tsx}'],
    ignores: ['**/*.test.*', '**/*.stories.*', '**/__mocks__/**'],
    plugins: {
      '@metamask/design-tokens': { rules },
    },
    rules: {
      '@metamask/design-tokens/spacing-grid': [
        'error',
        // Spacing numbers inside design-system props objects are tokens
        // (1 = 4px), not raw px values.
        { tokenScaleAttributes: ['*Props'] },
      ],
      '@metamask/design-tokens/spacing-grid-disable-reason': 'error',
    },
  },
];
```

See the [rule documentation](docs/rules/spacing-grid.md) for the full option set and the behavior differences from the local rules.

## Contributing

This package is part of a monorepo. Instructions for contributing can be found in the [monorepo README](https://github.com/MetaMask/metamask-design-system#readme).
