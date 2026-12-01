import type { ESLint } from 'eslint';

import {
  noDeprecatedClassnames,
  colorNoHex,
  preferThemeColorClassnames,
  spacingGrid,
  spacingGridDisableReason,
} from './rules';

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
 *
 * The version is kept in sync with `package.json` by hand; it is
 * informational and only used for cache busting.
 */
const plugin: ESLint.Plugin = {
  meta: {
    name: '@metamask/eslint-plugin-design-tokens',
    version: '2.0.1',
  },
  rules,
};

export default plugin;
