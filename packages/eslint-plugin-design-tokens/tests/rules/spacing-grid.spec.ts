import * as typescriptParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';

import { spacingGrid } from '../../src/rules/spacing-grid';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: typescriptParser,
    ecmaVersion: 2020,
    sourceType: 'module',
    parserOptions: {
      ecmaFeatures: { jsx: true },
    },
  },
});

const offGrid = (value: string) => ({
  messageId: 'offGridValue' as const,
  data: { value },
});

const arbitrary = (className: string) => ({
  messageId: 'arbitrarySpacingClass' as const,
  data: { className },
});

ruleTester.run('spacing-grid', spacingGrid, {
  valid: [
    // Off-grid checks: style objects
    {
      name: 'allows inline style values on the 4px grid',
      code: `<div style={{ padding: 16, marginTop: 0, rowGap: 104, marginLeft: -8, paddingBottom: 100 }} />;`,
    },
    {
      name: 'allows on-grid values in a StyleSheet and a plain style object',
      code: `const styles = StyleSheet.create({ row: { paddingHorizontal: 12, marginVertical: 4, columnGap: 8 } });\nconst s = { padding: 8, gap: 0 };`,
    },
    {
      name: 'allows logical spacing keys on the grid',
      code: `const s = { marginInline: 4, paddingBlock: 8, marginInlineStart: 12, paddingBlockEnd: 0 };`,
    },
    {
      name: 'allows a decimal that equals a grid step',
      code: `const s = { padding: 4.0 };`,
    },
    {
      name: 'allows a non-finite number',
      code: `const s = { marginBottom: 1e999 };`,
    },
    {
      name: 'allows values built at runtime',
      code: `const s = { marginBottom: SPACING_MD, marginTop: \`\${6}px\`, paddingBottom: getSize() };`,
    },
    {
      name: 'allows a negation, which is not a spacing value',
      code: `const s = { marginBottom: !0 };`,
    },
    {
      name: 'allows computed and non-string keys',
      code: `const s = { ['marginBottom']: 6, 0: 6 };`,
    },
    {
      name: 'allows keys that are not spacing',
      code: `<div style={{ width: 15, borderRadius: 6, top: 3, paddingSize: 5 }} />;`,
    },
    {
      name: 'ignores numbers and px strings in a ternary condition',
      code: `<div style={{ paddingTop: count > 3 ? 8 : 0, marginTop: offset === -6 ? 4 : 0, margin: size === '6px' ? '8px' : '4px' }} />;`,
    },
    {
      name: 'allows on-grid ternary branches',
      code: `<div style={{ padding: expanded ? 8 : 0, marginBottom: collapsed ? -4 : 0 }} />;`,
    },
    {
      name: 'allows px strings on the grid and other units',
      code: `const s = { margin: '4px 8px', padding: '0px', gap: '-8px', marginTop: '4.0px', marginBottom: '16.0px' };`,
    },
    {
      name: 'allows non-px units in spacing strings',
      code: `const s = { gap: '0.5rem', margin: '50%', padding: 'var(--spacing-4)' };`,
    },
    {
      name: 'allows px strings on keys that are not spacing',
      code: `const s = { width: '1px', borderWidth: '2px' };`,
    },
    {
      name: 'allows spacing tokens on component attributes',
      code: `<Box marginBottom={1} paddingLeft={2} />;`,
    },
    {
      name: 'allows token-scale values inside a wildcard-matched props attribute',
      code: `<Box labelProps={{ marginBottom: 1 }} paddingLeft={2} />;`,
      options: [{ tokenScaleAttributes: ['*Props'] }],
    },
    {
      name: 'allows token-scale values inside an exactly matched attribute',
      code: `<Box labelProps={{ marginBottom: 2 }} />;`,
      options: [{ tokenScaleAttributes: ['labelProps'] }],
    },
    {
      name: 'allows token-scale values inside a prefix-matched attribute',
      code: `<Box labelProps={{ marginBottom: 3 }} />;`,
      options: [{ tokenScaleAttributes: ['label*'] }],
    },
    {
      name: 'allows token-scale values inside an infix-matched attribute',
      code: `<Box flexboxProps={{ marginBottom: 4 }} />;`,
      options: [{ tokenScaleAttributes: ['*box*'] }],
    },
    {
      name: 'checks only style attributes when the scope is style-attributes',
      code: `const styles = { marginTop: 6 };\nconst other = { marginBottom: 1 };\n<Box labelProps={{ marginBottom: 1 }} />;`,
      options: [{ styleObjectScope: 'style-attributes' }],
    },
    {
      name: 'checks only style attributes with a namespaced attribute name',
      code: `<div xlink:style={{ marginBottom: 1 }} />;`,
      options: [{ styleObjectScope: 'style-attributes' }],
    },

    // Arbitrary class checks
    {
      name: 'allows scale classes and non-spacing arbitrary values',
      code: `<div className="p-4 mt-0.5 h-[15px] w-[200px]" />;`,
    },
    {
      name: 'allows calc, var and interpolated arbitrary values',
      code: `<div className="pb-[calc(16px+env(safe-area-inset-bottom))]" />;\n<div className="p-[var(--x)]" />;\n<div className={\`mb-[\${inset}px]\`} />;`,
    },
    {
      name: 'allows scale classes in class helpers',
      code: `const a = classnames('p-4', cond ? 'p-2' : 'p-3');\nconst b = clsx({ 'mt-2': isActive });\nconst c = twMerge('px-4');`,
    },
    {
      name: 'allows scale classes in tw helpers',
      code: `const a = tw.style('mt-3 p-2');\nconst b = tw\`gap-2\`;`,
    },
    {
      name: 'allows class-like strings outside class contexts',
      code: `const cls = 'p-[6px]';\n<Comp label="p-[6px]" />;`,
    },
    {
      name: 'allows class-like strings in a member call that is not tw',
      code: `const x = styles.merge('p-[6px]');`,
    },
    {
      name: 'allows scale classes on twClassName',
      code: `<Box twClassName="mt-2 p-0.5" />;`,
    },

    // Both checks together
    {
      name: 'allows a component that uses the scale everywhere',
      code: `<View style={{ padding: 16, margin: '8px' }} twClassName="gap-2 p-0.5" />;`,
    },
  ],
  invalid: [
    // Off-grid checks: style objects
    {
      name: 'flags off-grid numbers in a style object',
      code: `<div style={{ padding: 15, marginTop: 6, gap: 1.5, columnGap: 98 }} />;`,
      errors: [offGrid('15'), offGrid('6'), offGrid('1.5'), offGrid('98')],
    },
    {
      name: 'flags off-grid values inside style attributes when the scope is style-attributes',
      code: `<div style={{ marginTop: 6 }} />;`,
      options: [{ styleObjectScope: 'style-attributes' }],
      errors: [offGrid('6')],
    },
    {
      name: 'flags a negative off-grid margin',
      code: `<div style={{ marginLeft: -10 }} />;`,
      errors: [offGrid('-10')],
    },
    {
      name: 'flags a positive-sign off-grid margin',
      code: `const s = { marginTop: +6 };`,
      errors: [offGrid('+6')],
    },
    {
      name: 'flags off-grid literals in the branches of a negated ternary',
      code: `const s = { margin: -(cond ? 6 : 10) };`,
      errors: [offGrid('-6'), offGrid('-10')],
    },
    {
      name: 'flags logical spacing keys',
      code: `<div style={{ paddingInline: 10, marginBlockEnd: 3 }} />;`,
      errors: [offGrid('10'), offGrid('3')],
    },
    {
      name: 'flags off-grid literals in ternary branches, including a negative',
      code: `<div style={{ paddingTop: expanded ? 22 : 0, marginTop: collapsed ? -10 : 6 }} />;`,
      errors: [offGrid('22'), offGrid('-10'), offGrid('6')],
    },
    {
      name: 'flags off-grid literals in nested ternary branches',
      code: `<div style={{ paddingTop: a ? (b ? 22 : 0) : 8, marginTop: a ? (b ? -10 : 0) : 8 }} />;`,
      errors: [offGrid('22'), offGrid('-10')],
    },
    {
      name: 'flags off-grid values in fallback branches',
      code: `const s = { padding: custom ?? 14, margin: fallback || 10, paddingBottom: size && 6 };`,
      errors: [offGrid('14'), offGrid('10'), offGrid('6')],
    },
    {
      name: 'flags off-grid numbers in a StyleSheet and a plain style object',
      code: `const styles = StyleSheet.create({ row: { padding: 15 } });\nconst s = { marginTop: 6, marginBottom: 1 };`,
      errors: [offGrid('15'), offGrid('6'), offGrid('1')],
    },
    {
      name: 'flags off-grid numbers behind quoted camelCase and kebab-case keys',
      code: `const s = { 'marginTop': 6, 'margin-bottom': '6px' };`,
      errors: [offGrid('6'), offGrid('6px')],
    },
    {
      name: 'flags off-grid px strings in a style object',
      code: `<div style={{ margin: '1px 4px', padding: '6px', gap: '-2px' }} />;`,
      errors: [offGrid('1px'), offGrid('6px'), offGrid('-2px')],
    },
    {
      name: 'flags px strings in ternary branches',
      code: `<div style={{ margin: expanded ? '6px' : '8px' }} />;`,
      errors: [offGrid('6px')],
    },
    {
      name: 'flags a decimal px string that is off the grid',
      code: `const s = { marginBottom: '16.5px' };`,
      errors: [offGrid('16.5px')],
    },
    {
      name: 'flags a decimal number that is off the grid',
      code: `const s = { padding: 15.0 };`,
      errors: [offGrid('15.0')],
    },
    {
      name: 'flags off-grid values in an RN style array',
      code: `<View style={[styles.row, { marginBottom: 6 }]} />;`,
      errors: [offGrid('6')],
    },
    {
      name: 'flags off-grid values inside a wildcard-matched props attribute when they are not tokens',
      code: `<Box labelProps={{ marginBottom: 15 }} />;`,
      options: [{ tokenScaleAttributes: ['*Props'] }],
      errors: [offGrid('15')],
    },
    {
      name: 'flags token-scale attributes that are not matched by the option',
      code: `<Box foo={{ marginBottom: 1 }} />;`,
      options: [{ tokenScaleAttributes: ['*Props'] }],
      errors: [offGrid('1')],
    },
    {
      name: 'flags a fractional value inside a token-scale attribute',
      code: `<Box labelProps={{ marginBottom: 1.5 }} />;`,
      options: [{ tokenScaleAttributes: ['*Props'] }],
      errors: [offGrid('1.5')],
    },
    {
      name: 'flags a negative value inside a token-scale attribute',
      code: `<Box labelProps={{ marginBottom: -1 }} />;`,
      options: [{ tokenScaleAttributes: ['*Props'] }],
      errors: [offGrid('-1')],
    },

    // Arbitrary class checks
    {
      name: 'flags arbitrary spacing classes in className',
      code: `<div className="pt-[22px] mx-4" />;`,
      errors: [arbitrary('pt-[22px]')],
    },
    {
      name: 'flags arbitrary spacing classes in a className template',
      code: `<div className={\`mb-[10px] \${extra}\`} />;`,
      errors: [arbitrary('mb-[10px]')],
    },
    {
      name: 'flags arbitrary spacing classes behind variants and the important modifier',
      code: `<div className="hover:p-[3px]" />;\n<div className="md:gap-[6px]" />;\n<div className="!-mt-[2px]" />;\n<div className="space-y-[10px]" />;`,
      errors: [
        arbitrary('p-[3px]'),
        arbitrary('gap-[6px]'),
        arbitrary('-mt-[2px]'),
        arbitrary('space-y-[10px]'),
      ],
    },
    {
      name: 'flags a negative arbitrary spacing value',
      code: `<div className="p-[-2px]" />;`,
      errors: [arbitrary('p-[-2px]')],
    },
    {
      name: 'flags arbitrary spacing classes in classnames, clsx and twMerge arguments',
      code: `const a = classnames('mt-[6px]', cond ? 'p-[10px]' : 'p-2');\nconst b = clsx('gap-x-[14px]');\nconst c = twMerge('mb-[3px] px-4');\nconst d = classnames({ 'space-x-[9px]': isActive });`,
      errors: [
        arbitrary('mt-[6px]'),
        arbitrary('p-[10px]'),
        arbitrary('gap-x-[14px]'),
        arbitrary('mb-[3px]'),
        arbitrary('space-x-[9px]'),
      ],
    },
    {
      name: 'reports a className wrapping a classnames call once',
      code: `<div className={classnames('p-[6px]')} />;`,
      errors: [arbitrary('p-[6px]')],
    },
    {
      name: 'flags arbitrary spacing classes in tw.style and tw templates',
      code: `const a = tw.style('mt-[3px] p-2');\nconst b = tw\`gap-x-[14px]\`;`,
      errors: [arbitrary('mt-[3px]'), arbitrary('gap-x-[14px]')],
    },
    {
      name: 'flags arbitrary spacing classes in a tw.style template',
      code: `const a = tw.style(\`pt-[22px]\`);\nconst b = tw.style(\`px-4 \${active ? 'mb-2' : ''} mt-[3px]\`);`,
      errors: [arbitrary('pt-[22px]'), arbitrary('mt-[3px]')],
    },
    {
      name: 'flags arbitrary spacing classes on twClassName',
      code: `<Box twClassName="pt-[22px] mx-4" />;`,
      errors: [arbitrary('pt-[22px]')],
    },
    {
      name: 'flags an arbitrary class inside an unknown helper called from className',
      code: `<div className={wrapper('p-[6px]')} />;`,
      errors: [arbitrary('p-[6px]')],
    },
  ],
});
