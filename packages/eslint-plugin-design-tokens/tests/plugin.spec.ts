import { createRequire } from 'node:module';

import plugin, { meta, rules } from '../src';

const packageJson = createRequire(__filename)('../package.json') as {
  version: string;
};

describe('plugin', () => {
  it('exposes the rules under their configured names', () => {
    expect(Object.keys(rules).sort()).toStrictEqual([
      'color-no-hex',
      'no-deprecated-classnames',
      'prefer-theme-color-classnames',
      'spacing-grid',
      'spacing-grid-disable-reason',
    ]);
  });

  it('carries the meta that flat config and Oxlint jsPlugins read', () => {
    // Oxlint loads the default export as a `jsPlugin` and reads `meta.name`
    // to name the plugin; ESLint's flat config reads `meta` for caching and
    // `--print-config`. A missing `meta` fails both loaders. The version is
    // what busts ESLint's config cache, so the comparison against
    // `package.json` makes a release that bumps one without the other fail
    // here.
    // eslint-disable-next-line import-x/no-named-as-default-member -- the default export itself must carry the meta; asserting its member is the point
    expect(plugin.meta).toStrictEqual({
      name: '@metamask/eslint-plugin-design-tokens',
      version: packageJson.version,
    });
    // eslint-disable-next-line import-x/no-named-as-default-member -- the identity of the default export's meta with the named export is exactly what this assertion locks in
    expect(meta).toBe(plugin.meta);
  });

  it('exposes meta and rules at the top level for require() callers', () => {
    // The CJS build emits `export const meta` and `export const rules` as
    // `exports.meta` and `exports.rules` next to `exports.default`, so
    // consumers that load the package with `require()` - which is how
    // MetaMask mobile and extension register it - get the meta on the object
    // they hand to ESLint. This asserts the CJS export shape that such a
    // require() produces, so it has to use require() itself.
    // eslint-disable-next-line n/global-require, @typescript-eslint/no-require-imports -- asserting the CJS export shape requires a require() view of the module
    const cjsExports = require('../src') as typeof import('../src');
    expect(cjsExports.meta).toBe(meta);
    expect(cjsExports.rules).toBe(rules);
    expect(cjsExports.default).toBe(plugin);
  });
});
