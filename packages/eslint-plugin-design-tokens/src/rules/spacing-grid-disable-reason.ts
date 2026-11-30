import type { Rule, SourceCode } from 'eslint';

/**
 * The id `spacing-grid-disable-reason` guards when the plugin is registered
 * under its package name: ESLint derives rule ids from the plugin key, so
 * `@metamask/design-tokens` registers this rule as
 * `@metamask/design-tokens/spacing-grid-disable-reason` and the spacing
 * rule as `@metamask/design-tokens/spacing-grid`.
 */
const DEFAULT_GUARDED_RULE_ID = '@metamask/design-tokens/spacing-grid';

/**
 * The options object accepted by `spacing-grid-disable-reason`.
 */
type SpacingGridDisableReasonOptions = {
  /**
   * The id of the rule this rule guards. Set it when the plugin is
   * registered under a name other than `@metamask/design-tokens`, because
   * disable comments must name the rule id exactly as it is configured.
   */
  ruleId?: string;
};

/**
 * One disable directive as `SourceCode#getDisableDirectives()` returns it.
 * The method exists at runtime in ESLint 9 - it is how ESLint itself
 * applies disable comments - but the published types do not declare it
 * yet, so the shapes this rule reads are declared here.
 */
type DisableDirective = {
  /** Which comment form produced the directive. */
  type: 'disable' | 'disable-line' | 'disable-next-line' | 'enable';
  /** The comma-separated rule list the directive names. */
  value: string;
  /** The text after `--`, or an empty string when there is none. */
  justification: string;
  /** The node the directive is attached to, used for reporting. */
  node: Rule.Node;
};

/**
 * The ESLint 9 runtime shape of `sourceCode.getDisableDirectives()`.
 */
type DisableDirectives = {
  directives: DisableDirective[];
};

/**
 * The rule that requires a reason on `eslint-disable` directives that name
 * the `spacing-grid` rule.
 *
 * A disable comment needs `-- <why>` so that every 2px half-step and every
 * optical offset is explained in the file itself, next to the value it
 * protects. The usual `eslint-comments/require-description` rule would ask
 * for a description on every directive in a file; this rule only fires on
 * directives that name the spacing-grid rule, so existing disables of other
 * rules are untouched.
 */
export const spacingGridDisableReason: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require a reason on eslint-disable directives for spacing-grid.',
      recommended: false,
      url: 'https://github.com/MetaMask/metamask-design-system/blob/main/packages/eslint-plugin-design-tokens/docs/rules/spacing-grid-disable-reason.md',
    },
    schema: [
      {
        type: 'object',
        properties: {
          ruleId: {
            type: 'string',
            minLength: 1,
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      missingReason:
        'An eslint-disable for {{ ruleId }} needs a reason. Add "-- <why>" after the rule name, or fix the spacing instead.',
    },
  },
  create(context) {
    const options = (context.options[0] ??
      {}) as SpacingGridDisableReasonOptions;
    const guardedRuleId = options.ruleId ?? DEFAULT_GUARDED_RULE_ID;

    return {
      /**
       * Inspects every disable directive in the file once the whole program
       * has been parsed.
       */
      Program() {
        // `getDisableDirectives()` parses comments the same way ESLint does
        // when it applies them, so the rule list and the reason always
        // match what ESLint itself reads.
        const { directives } = (
          context.sourceCode as SourceCode & {
            getDisableDirectives: () => DisableDirectives;
          }
        ).getDisableDirectives();
        for (const directive of directives) {
          // `eslint-enable` restores rules, it does not hide a violation,
          // so it never needs a reason.
          if (directive.type === 'enable') {
            continue;
          }
          // `value` is the comma-separated rule list. Splitting and
          // trimming keeps a disable like
          // `eslint-disable-next-line no-console, spacing-grid -- x` and a
          // rule list broken across lines working.
          const namesGuardedRule = directive.value
            .split(',')
            .some((entry: string) => entry.trim() === guardedRuleId);
          if (namesGuardedRule && directive.justification.trim() === '') {
            context.report({
              node: directive.node,
              messageId: 'missingReason',
              data: { ruleId: guardedRuleId },
            });
          }
        }
      },
    };
  },
};
