import plugin, { rules } from '../src';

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
    // `--print-config`. A missing `meta` fails both loaders.
    expect(plugin.meta).toStrictEqual({
      name: '@metamask/eslint-plugin-design-tokens',
      version: '2.0.1',
    });
    // eslint-disable-next-line import-x/no-named-as-default-member -- the identity of the default export's rules with the named `rules` export is exactly what this assertion locks in
    expect(plugin.rules).toBe(rules);
  });
});
