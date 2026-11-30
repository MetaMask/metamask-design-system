import * as typescriptParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';

import { spacingGrid } from '../../src/rules/spacing-grid';
import { spacingGridDisableReason } from '../../src/rules/spacing-grid-disable-reason';

// The plugin is registered under its package name (the default the
// disable-reason rule guards) and under `test` (to cover the `ruleId`
// option, for consumers that register the plugin under another name).
const plugin = {
  rules: {
    'spacing-grid': spacingGrid,
    'spacing-grid-disable-reason': spacingGridDisableReason,
  },
};

const ruleTester = new RuleTester({
  languageOptions: {
    parser: typescriptParser,
    ecmaVersion: 2020,
    sourceType: 'module',
    parserOptions: {
      ecmaFeatures: { jsx: true },
    },
  },
  plugins: {
    '@metamask/design-tokens': plugin,
    test: plugin,
  },
  rules: {
    // The spacing-grid rule runs so that every disable directive below
    // suppresses a real violation. The `ruleId`-option cases name
    // `test/spacing-grid`, which is defined but not enabled: their
    // directives suppress nothing, which is enough to test the reason
    // requirement. `no-debugger` gives the blanket disable something to
    // suppress as well.
    '@metamask/design-tokens/spacing-grid': 'error',
    'no-debugger': 'error',
  },
});

const missingReason = (ruleId: string) => ({
  messageId: 'missingReason' as const,
  data: { ruleId },
});

ruleTester.run('spacing-grid-disable-reason', spacingGridDisableReason, {
  valid: [
    {
      name: 'a disable-next-line with a reason is allowed',
      code: `// eslint-disable-next-line @metamask/design-tokens/spacing-grid -- 2px optical offset for the border\nconst s = { padding: 2 };`,
    },
    {
      name: 'block, enable and line disables with reasons are allowed',
      code: `/* eslint-disable @metamask/design-tokens/spacing-grid -- file uses a non-grid layout */\nconst s = { padding: 15 };\n/* eslint-enable @metamask/design-tokens/spacing-grid */\nconst t = { padding: 15 }; // eslint-disable-line @metamask/design-tokens/spacing-grid -- legacy offset`,
    },
    {
      name: 'a disable for another rule needs no reason',
      code: `// eslint-disable-next-line no-debugger\ndebugger;`,
    },
    {
      name: 'a mixed disable with a reason is allowed',
      code: `const s = { padding: 15 }; // eslint-disable-line no-debugger, @metamask/design-tokens/spacing-grid -- 1px border compensation`,
    },
    {
      name: 'a disable whose other rules need no reason is still fine with a reason',
      code: `// eslint-disable-next-line no-debugger, @metamask/design-tokens/spacing-grid -- half-step\ndebugger;`,
    },
    {
      name: 'a regular comment naming the rule is not a directive',
      code: `// @metamask/design-tokens/spacing-grid flags off-grid spacing\nconst s = { padding: 16 };`,
    },
    {
      name: 'an eslint-enable for the rule needs no reason',
      code: `/* eslint-enable @metamask/design-tokens/spacing-grid */\nconst s = { padding: 16 };`,
    },
    {
      name: 'a blanket disable is not covered',
      code: `/* eslint-disable */\ndebugger;\nconst s = { padding: 15 };`,
    },
    {
      name: 'a rule list broken across lines with a reason is allowed',
      code: `/* eslint-disable @metamask/design-tokens/spacing-grid --\n   legacy optical offsets kept until the redesign */\nconst s = { padding: 15 };`,
    },
    {
      name: 'extra whitespace around the rule name is tolerated',
      code: `/* eslint-disable @metamask/design-tokens/spacing-grid , no-debugger -- why */\ndebugger;\nconst s = { padding: 15 };`,
    },
    {
      name: 'a guard configured through the ruleId option accepts its id',
      code: `// eslint-disable-next-line test/spacing-grid -- half-step`,
      options: [{ ruleId: 'test/spacing-grid' }],
    },
    {
      name: 'a guard configured through the ruleId option ignores other ids',
      code: `// eslint-disable-next-line @metamask/design-tokens/spacing-grid\nconst s = { padding: 15 };`,
      options: [{ ruleId: 'test/spacing-grid' }],
    },
  ],
  invalid: [
    {
      name: 'a disable-next-line without a reason is flagged',
      code: `// eslint-disable-next-line @metamask/design-tokens/spacing-grid\nconst s = { padding: 15 };`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a block disable without a reason is flagged',
      code: `/* eslint-disable @metamask/design-tokens/spacing-grid */\nconst s = { padding: 15 };`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a line disable without a reason is flagged',
      code: `const s = { padding: 15 }; // eslint-disable-line @metamask/design-tokens/spacing-grid`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a bare separator is not a reason',
      code: `/* eslint-disable @metamask/design-tokens/spacing-grid -- */\nconst s = { padding: 15 };`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a mixed disable is flagged when the spacing-grid entry has no reason',
      code: `const s = { padding: 15 }; // eslint-disable-line no-debugger, @metamask/design-tokens/spacing-grid`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a rule list broken across lines without a reason is flagged',
      code: `/* eslint-disable\n   @metamask/design-tokens/spacing-grid */\nconst s = { padding: 15 };`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a disable-next-line without a reason or violation is still flagged',
      code: `// eslint-disable-next-line @metamask/design-tokens/spacing-grid`,
      errors: [missingReason('@metamask/design-tokens/spacing-grid')],
    },
    {
      name: 'a guard configured through the ruleId option flags its own id',
      code: `// eslint-disable-next-line test/spacing-grid\nconst s = { padding: 15 };`,
      options: [{ ruleId: 'test/spacing-grid' }],
      errors: [
        missingReason('test/spacing-grid'),
        {
          // The spacing-grid rule is not the rule under test, so its error
          // is matched by message.
          message:
            'Spacing value `15` is off the 4px grid. Use a multiple of 4, or a Tailwind or twrnc spacing class (p-4 = 16px, p-0.5 = 2px). A 2px half-step or an optical offset needs an eslint-disable comment with a reason.',
        },
      ],
    },
  ],
});
