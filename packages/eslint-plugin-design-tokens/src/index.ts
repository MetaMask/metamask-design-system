import type { ESLint } from 'eslint';

import {
  noDeprecatedClassnames,
  colorNoHex,
  preferThemeColorClassnames,
  spacingGrid,
  spacingGridDisableReason,
} from './rules';

/**
 * The plugin's name and version. The version is kept in sync with
 * `package.json` by hand, and `tests/plugin.spec.ts` compares the two so a
 * release that bumps one without the other fails CI.
 *
 * The CJS build emits this as `exports.meta` next to `exports.rules`, so
 * consumers that load the package with `require()` - which is how MetaMask
 * mobile and extension register it - get the meta at the top level of the
 * object they hand to ESLint. ESLint reads `meta` for its config hash, so
 * without it a plugin upgrade would not invalidate their `--cache` results.
 */
export const meta = {
  name: '@metamask/eslint-plugin-design-tokens',
  version: '2.1.0',
};

export const rules = {
  'no-deprecated-classnames': noDeprecatedClassnames,
  'color-no-hex': colorNoHex,
  'prefer-theme-color-classnames': preferThemeColorClassnames,
  'spacing-grid': spacingGrid,
  'spacing-grid-disable-reason': spacingGridDisableReason,
};

/**
 * The default export is the whole plugin object, which Oxlint's `jsPlugins`
 * loader requires: it reads `meta.name` to name the plugin, shortened to the
 * `@metamask/design-tokens/` prefix for rule ids, so rule ids and disable
 * comments stay the same in Oxlint and ESLint. ESLint's flat config reads
 * `meta` for caching and `--print-config` too.
 */
const plugin: ESLint.Plugin = {
  meta,
  rules,
};

export default plugin;
