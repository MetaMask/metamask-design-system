import * as typescriptParser from '@typescript-eslint/parser';
import { Linter } from 'eslint';
import fs from 'node:fs';
import path from 'node:path';

import plugin from '../src';

const repoRoot = path.resolve(__dirname, '..', '..', '..');
const componentPackageSources = [
  'packages/design-system-react/src',
  'packages/design-system-react-native/src',
];

/**
 * Collects the component source files of the two component packages,
 * excluding tests and stories: the same scope a lint config for the
 * components would use.
 *
 * @returns Absolute paths of the component source files.
 */
const collectComponentSources = (): string[] => {
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (
        /\.(ts|tsx)$/u.test(entry.name) &&
        !/\.(test|stories)\./u.test(entry.name)
      ) {
        files.push(full);
      }
    }
  };
  for (const sourceRoot of componentPackageSources) {
    walk(path.join(repoRoot, sourceRoot));
  }
  return files;
};

describe('design system components', () => {
  const linter = new Linter({ cwd: repoRoot });
  const config = {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { '@metamask/design-tokens': plugin },
    linterOptions: { reportUnusedDisableDirectives: 'off' as const },
    rules: {
      '@metamask/design-tokens/spacing-grid': 'error' as const,
      '@metamask/design-tokens/spacing-grid-disable-reason': 'error' as const,
    },
  };

  it('stay on the 4px grid', () => {
    const files = collectComponentSources();

    // The walk must find the real component sources, or the assertion below
    // would pass vacuously after a path change.
    expect(files.length).toBeGreaterThan(100);

    const findings = files.flatMap((file) =>
      linter
        .verify(fs.readFileSync(file, 'utf8'), config, { filename: file })
        .filter((message) =>
          message.ruleId?.startsWith('@metamask/design-tokens/'),
        )
        .map((message) => `${file}:${message.line} ${message.message}`),
    );

    expect(findings).toStrictEqual([]);
  });
});
