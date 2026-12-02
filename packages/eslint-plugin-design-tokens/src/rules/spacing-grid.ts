import type { Rule } from 'eslint';

/**
 * The options object accepted by `spacing-grid`.
 */
type SpacingGridOptions = {
  /**
   * Where numeric and px-string style values are checked.
   *
   * - `all-objects` (default): every object-literal property in the linted
   *   files is checked. This matches the React Native rule, where style
   *   objects live in `StyleSheet.create` calls, in plain objects inside
   *   `styles.ts` files, and in inline `style={{ ... }}` attributes.
   * - `style-attributes`: only objects inside a `style` JSX attribute are
   *   checked. This matches the web rule, where other objects hold
   *   design-system component props (`labelProps={{ marginBottom: 1 }}`)
   *   whose numbers are spacing tokens (1 = 4px) rather than px values.
   */
  styleObjectScope?: 'all-objects' | 'style-attributes';

  /**
   * JSX attribute names whose object values hold design-system spacing
   * tokens instead of raw lengths. Inside a matching attribute, integer
   * values 0-12 on spacing keys are design tokens (1 = 4px, so
   * `marginBottom: 1` means 4px) and are allowed; every other value is
   * still checked as px. The whole object subtree of the attribute is
   * treated as token scale.
   *
   * A `*` in an entry is a wildcard: `*Props` matches every attribute name
   * that ends in `Props`, `label*` matches every name that starts with
   * `label`, and `*box*` matches every name that contains `box`. Without a
   * `*`, the entry must equal the attribute name exactly.
   */
  tokenScaleAttributes?: string[];
};

/**
 * Matches spacing property names, after the key has been normalized from
 * camelCase (`marginTop`) to kebab-case (`margin-top`) by `toKebabCase`, so
 * that one pattern covers both spellings.
 *
 * First alternative - the `margin` and `padding` families:
 *
 * - Bare shorthands: `margin`, `padding`.
 * - Physical sides and React Native aliases: `top`, `right`, `bottom`,
 *   `left`, `horizontal`, `vertical`, `start`, `end`, giving `marginTop`,
 *   `paddingHorizontal`, `marginStart`, `paddingEnd`, ...
 * - Web logical properties: `inline`, `block`, and their optional `start` /
 *   `end` suffixes, giving `marginInline`, `paddingBlock`,
 *   `marginInlineStart`, `paddingBlockEnd`, ...
 *
 * Second alternative - the `gap` family: `gap`, `row-gap` (`rowGap`),
 * `column-gap` (`columnGap`).
 *
 * Matches: `margin`, `marginBottom`, `paddingHorizontal`,
 * `marginInlineStart`, `paddingBlockEnd`, `gap`, `rowGap`, `columnGap`,
 * `margin-bottom`.
 * Does not match: `width`, `top`, `borderRadius`, `paddingSize`,
 * `gridGap`, `myPadding`, `marginTopOffset`.
 */
const SPACING_KEY_PATTERN =
  /^(?:margin|padding)(?:-(?:top|right|bottom|left|horizontal|vertical|start|end|inline|block|inline-start|inline-end|block-start|block-end))?$|^(?:(?:row|column)-)?gap$/u;

/**
 * Converts a property key from camelCase to kebab-case so that
 * `SPACING_KEY_PATTERN` can match both `marginTop` and `margin-top`. Keys
 * that are already kebab-case pass through unchanged.
 *
 * `marginBlockEnd` -> `margin-block-end`, `rowGap` -> `row-gap`,
 * `gap` -> `gap`, `margin-bottom` -> `margin-bottom`.
 *
 * A leading capital folds in as well, so `MarginTop` normalizes to
 * `margin-top` and is treated as spacing.
 *
 * @param name - The property key as written in the source.
 * @returns The key in kebab-case.
 */
const toKebabCase = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/gu, '$1-$2')
    .toLowerCase();

/**
 * Whether a number sits off the 4px grid. Spacing must be a multiple of 4
 * (0 included); the 2px half-step and other odd values need an
 * eslint-disable comment with a reason.
 *
 * The comparison runs on the literal's numeric value, not on its source
 * text, so `4.0` (which is 4) is on the grid even though the old
 * source-text based rule flagged it.
 *
 * Non-finite numbers (`Infinity`) are left alone: they are not lengths a
 * human chose off the grid, and the old rule never flagged them either.
 *
 * @param value - The numeric literal value.
 * @returns Whether the value is off the 4px grid.
 */
const isOffGridNumber = (value: number): boolean =>
  Number.isFinite(value) && value % 4 !== 0;

/**
 * Finds px lengths inside a string style value such as `'1px 4px'`. The
 * value is reported when any px token in it is off the grid, so every
 * candidate token is tested with `isOffGridNumber`.
 *
 * - `(?<![\w.])` - the token must not sit inside a longer token: the
 *   character before the digits may not be a word character or a dot. This
 *   keeps `5px` from being read out of `16.5px` and `0px` out of `10px`.
 * - `-?` - an optional sign, so negative offsets like `-2px` and on-grid
 *   negative multiples like `-8px` are parsed with their sign.
 * - `\d+(?:\.\d+)?` - an integer or decimal length: `4px`, `4.0px`,
 *   `16.5px`.
 * - `px` - the unit, lowercase only, matching how React and React Native
 *   style strings are written. Other units (`0.5rem`, `50%`, `1em`) are not
 *   flagged by this rule.
 *
 * Matches in `'1px 4px'`: `1px`, `4px` (the first is off-grid).
 * Matches in `'16.5px'`: `16.5px` (off-grid), and never the inner `5px`.
 * Does not match in `'0.5rem'`: nothing (no px unit).
 */
const PX_TOKEN_PATTERN = /(?<![\w.])-?\d+(?:\.\d+)?px/gu;

/**
 * Matches arbitrary (bracketed) Tailwind and twrnc spacing utilities inside
 * a class string, e.g. the `mx-[10px]` in `className="mx-[10px]"`. Scale
 * classes (`p-4`, `mt-0.5`) cover every 4px step and the 2px half step, so
 * any arbitrary spacing value - on the grid or not - skips the scale and is
 * flagged.
 *
 * - `(^|[\s:!])` - the utility must start at the beginning of the string or
 *   follow a space, a variant separator (`hover:`), or an important modifier
 *   (`!mt-2`). This keeps `mt-[6px]` from matching inside `format-[6px]`.
 * - `-?` - negative utilities such as `-mt-[2px]`.
 * - `(?:m|p)[trblxyse]?` - the margin and padding families with their
 *   one-letter side/axis suffixes: `m`, `mt`, `mx`, `my`, `ms`, `me`, `mb`,
 *   `ml`, `mr`, and the matching `p*` forms.
 * - `gap(?:-[xy])?` - `gap`, `gap-x`, `gap-y`.
 * - `space(?:-[xy])?` - `space-x`, `space-y`.
 * - `-\[` - the opening bracket of an arbitrary value, e.g. `p-[`.
 * - `-?\d` - an arbitrary value that starts with (an optional minus and) a
 *   digit, i.e. a raw length. Values that start with anything else are not
 *   flagged.
 * - `[^\]]*\]?` - the rest of the bracketed value, so the match covers the
 *   whole utility and the reported message can show it in full. It cannot
 *   turn a non-match into a match: the utility prefix and the digit still
 *   have to match first.
 *
 * Matches: `mx-[10px]`, `pt-[22px]`, `active:p-[3px]`, `md:gap-[6px]`,
 * `!-mt-[2px]`, `gap-x-[14px]`, `space-y-[10px]`, `p-[-2px]`.
 * Does not match: `p-4`, `mt-0.5` (scale classes), `mx-4` (no bracket),
 * `h-[15px]`, `w-[200px]` (not spacing utilities),
 * `pb-[calc(16px+env(safe-area-inset-bottom))]`, `p-[var(--x)]`,
 * `` `mb-[${inset}px]` `` (interpolated, no digit after the bracket).
 */
const ARBITRARY_SPACING_CLASS_PATTERN =
  /(^|[\s:!])-?(?:(?:m|p)[trblxyse]?|gap(?:-[xy])?|space(?:-[xy])?)-\[-?\d[^\]]*\]?/u;

/**
 * Call helpers that compose Tailwind and twrnc class strings. Arbitrary
 * spacing utilities passed through these helpers are flagged, whether the
 * string is a direct argument, a ternary branch, or an object key
 * (`classnames({ 'space-x-[9px]': isActive })`).
 *
 * `tw.style` and the `tw` tagged template are handled separately because
 * they appear as a member call (`tw.style('mt-[3px]')`) and as a tagged
 * template (`` tw`gap-x-[14px]` ``).
 *
 * Aliases are not tracked: `const cn = clsx` bindings are not recognized.
 */
const CLASS_HELPER_NAMES = new Set([
  'twMerge',
  'clsx',
  'classnames',
  'classNames',
]);

/**
 * JSX attributes whose value is a class string.
 *
 * `className` is the React web attribute; `twClassName` is the React Native
 * shorthand for Tailwind classes used across MetaMask mobile.
 */
const CLASS_ATTRIBUTE_NAMES = new Set(['className', 'twClassName']);

/**
 * The name of the `style` JSX attribute, which holds raw CSS and React
 * Native style objects when `styleObjectScope` is `style-attributes`.
 */
const STYLE_ATTRIBUTE_NAME = 'style';

/**
 * The inclusive range of design-system spacing tokens. Inside a token-scale
 * attribute (`tokenScaleAttributes`), an integer in this range is a token
 * where 1 unit = 4px, so `marginBottom: 1` means 4px and sits on the grid.
 */
const TOKEN_SCALE_MIN = 0;
const TOKEN_SCALE_MAX = 12;

/**
 * Extracts a string key from an object-literal property so it can be tested
 * against `SPACING_KEY_PATTERN`.
 *
 * Identifier keys (`marginBottom`) and non-computed string-literal keys,
 * both camelCase (`'marginTop'`) and kebab-case (`'margin-bottom'`), are
 * supported. The old source-text rules only saw identifier keys, so quoted
 * keys were invisible to them.
 *
 * Computed keys (`{ ['marginTop']: 6 }`) and non-string keys (`{ 0: 6 }`)
 * return null and are skipped: a computed key may be built at runtime.
 *
 * @param node - The object-literal property whose key is read.
 * @returns The key text, or null when the key is not a plain name.
 */
const getKeyText = (
  node: Extract<Rule.Node, { type: 'Property' }>,
): string | null => {
  const { key } = node;
  if (!node.computed && key.type === 'Identifier') {
    return key.name;
  }
  if (
    !node.computed &&
    key.type === 'Literal' &&
    typeof key.value === 'string'
  ) {
    return key.value;
  }
  return null;
};

/**
 * The JSX nodes the rule walks through. ESLint's `Rule.Node` type covers
 * the ESTree nodes only, so the two JSX shapes the ancestor walk needs are
 * declared here, structurally.
 */
type JsxAttributeName =
  | { type: 'JSXIdentifier'; name: string }
  | { type: 'JSXNamespacedName' | 'JSXMemberExpression' };

/**
 * The shape of an ancestor on the way up from a node. Every ESTree node
 * satisfies it, and JSX nodes (an attribute's own element chain) fit too.
 */
type AncestorNode = {
  type: string;
  parent: AncestorNode | null;
};

/**
 * Walks up from a node to the first enclosing JSX attribute and returns its
 * name, or null when the node is not inside one.
 *
 * The first attribute wins: the nearest attribute names the role of the
 * object it belongs to. For `style={{ marginTop: 6 }}` the name is `style`;
 * for `labelProps={{ marginBottom: 1 }}` it is `labelProps`; for
 * `const styles = { marginTop: 6 }` there is no attribute and the walk
 * returns null.
 *
 * Attribute names that are not simple identifiers (`xlink:href`) also
 * return null: they are never class or style attributes.
 *
 * @param node - The node to walk up from.
 * @returns The enclosing JSX attribute name, or null.
 */
const findOwningAttributeName = (node: Rule.Node): string | null => {
  let current: AncestorNode | null = node.parent;
  while (current) {
    if (current.type === 'JSXAttribute') {
      const { name } = current as AncestorNode & {
        name: JsxAttributeName;
      };
      return name.type === 'JSXIdentifier' ? name.name : null;
    }
    current = current.parent;
  }
  return null;
};

/**
 * Whether an attribute name matches one entry of `tokenScaleAttributes`.
 * See the option documentation for the wildcard rules.
 *
 * @param name - The JSX attribute name found in the AST.
 * @param pattern - One entry of the `tokenScaleAttributes` option.
 * @returns Whether the name matches the pattern.
 */
const matchesAttributePattern = (name: string, pattern: string): boolean => {
  const leading = pattern.startsWith('*');
  const trailing = pattern.endsWith('*');
  const core = pattern.slice(leading ? 1 : 0, trailing ? -1 : undefined);
  if (leading && trailing) {
    return name.includes(core);
  }
  if (leading) {
    return name.endsWith(core);
  }
  if (trailing) {
    return name.startsWith(core);
  }
  return name === core;
};

/**
 * Where a class string was found, used to decide whether the arbitrary
 * spacing pattern applies to it.
 *
 * - `helper-call`: an argument or template segment of a class helper
 *   (`twMerge`, `clsx`, `classnames`, `classNames`, `tw.style`, `` tw`...` ``).
 * - `class-attribute`: the value of a `className` or `twClassName` JSX
 *   attribute.
 */
type ClassStringContext = 'helper-call' | 'class-attribute';

/**
 * Classifies a string node by walking up to the nearest container that
 * gives the string a class-string meaning. Stopping at the first container
 * keeps every string reported once: `className={classnames('p-[6px]')}` is
 * a helper-call string, not a second class-attribute string.
 *
 * Containers that are not class containers are walked past, so
 * `<div className={wrapper('p-[6px]')}>` (an unknown helper) is still a
 * class-attribute string, while `label="p-[6px]"` is not a class string at
 * all.
 *
 * @param node - The string literal or template segment to classify.
 * @returns Where the string was found, or null when it is not a class
 * string.
 */
const classifyClassString = (node: Rule.Node): ClassStringContext | null => {
  let current: AncestorNode | null = node.parent;
  while (current) {
    if (current.type === 'CallExpression') {
      const { callee } = current as Extract<
        Rule.Node,
        { type: 'CallExpression' }
      >;
      const isHelper =
        (callee.type === 'Identifier' && CLASS_HELPER_NAMES.has(callee.name)) ||
        (callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier' &&
          callee.object.name === 'tw');
      if (isHelper) {
        return 'helper-call';
      }
    } else if (current.type === 'TaggedTemplateExpression') {
      const { tag } = current as Extract<
        Rule.Node,
        { type: 'TaggedTemplateExpression' }
      >;
      if (tag.type === 'Identifier' && tag.name === 'tw') {
        return 'helper-call';
      }
    } else if (current.type === 'JSXAttribute') {
      const { name } = current as AncestorNode & {
        name: JsxAttributeName;
      };
      const isClassAttribute =
        name.type === 'JSXIdentifier' && CLASS_ATTRIBUTE_NAMES.has(name.name);
      return isClassAttribute ? 'class-attribute' : null;
    }
    current = current.parent;
  }
  return null;
};

/**
 * The rule that flags spacing values off the 4px grid: raw numbers and
 * px-string values on spacing keys in style objects, and arbitrary
 * Tailwind/twrnc spacing classes in class strings. This unifies the local
 * `design-system/spacing-grid` rules of metamask-extension and
 * metamask-mobile as a real rule instead of a `no-restricted-syntax`
 * re-export.
 */
export const spacingGrid: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require spacing to sit on the 4px grid: no off-grid style values and no arbitrary spacing classes.',
      recommended: false,
      url: 'https://github.com/MetaMask/metamask-design-system/blob/main/packages/eslint-plugin-design-tokens/docs/rules/spacing-grid.md',
    },
    schema: [
      {
        type: 'object',
        properties: {
          styleObjectScope: {
            type: 'string',
            enum: ['all-objects', 'style-attributes'],
          },
          tokenScaleAttributes: {
            type: 'array',
            items: { type: 'string', minLength: 1 },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      offGridValue:
        'Spacing value `{{ value }}` is off the 4px grid. Use a multiple of 4, or a Tailwind or twrnc spacing class (p-4 = 16px, p-0.5 = 2px). A 2px half-step or an optical offset needs an eslint-disable comment with a reason.',
      arbitrarySpacingClass:
        'Arbitrary spacing value `{{ className }}` skips the 4px spacing scale. Use a Tailwind or twrnc spacing class (p-4 = 16px, p-0.5 = 2px). An optical offset needs an eslint-disable comment with a reason.',
    },
  },
  create(context) {
    const options = (context.options[0] ?? {}) as SpacingGridOptions;
    const styleObjectScope = options.styleObjectScope ?? 'all-objects';
    const tokenScaleAttributes = options.tokenScaleAttributes ?? [];

    /**
     * Whether a number is an allowed design-system token. Only consulted
     * inside a token-scale attribute: integers 0-12 there are token units
     * (1 = 4px), so `marginBottom: 1` means 4px and is on the grid.
     *
     * @param value - The numeric literal value.
     * @returns Whether the value is a spacing token.
     */
    const isSpacingToken = (value: number): boolean =>
      Number.isInteger(value) &&
      value >= TOKEN_SCALE_MIN &&
      value <= TOKEN_SCALE_MAX;

    /**
     * Checks one expression that is a spacing value or a branch of one, and
     * recurses through the shapes styles are written in.
     *
     * - Literal: a number is checked against the 4px grid (or the token
     *   scale); a string is checked for off-grid px tokens.
     * - UnaryExpression: only the sign operators are unwrapped, so
     *   `marginLeft: -10` checks the `10`. `!` and friends are not spacing.
     *   The sign stays part of the reported value.
     * - ConditionalExpression: both result branches are checked. The test
     *   is never checked, so `count > 3 ? 8 : 0` cannot flag the `3`, and
     *   the recursion makes nested ternaries work: `a ? (b ? 22 : 0) : 8`
     *   still flags the `22`.
     * - LogicalExpression: the right operand is the fallback that applies
     *   when the left one is empty (`padding: custom ?? 14`), so it is
     *   checked. The left operand is a value that was chosen elsewhere and
     *   is not checked here.
     *
     * Any other expression - identifiers, arithmetic, function calls,
     * template literals - is left alone: the value is built at runtime and
     * cannot be judged from its source.
     *
     * @param node - The expression to check.
     * @param isTokenScale - Whether the value sits inside a token-scale
     * attribute, in which case integers 0-12 are allowed.
     * @param sign - The unary signs collected on the way down, so the
     * reported value reads as it was written (`-10`).
     */
    const checkValue = (
      node: Rule.Node,
      isTokenScale: boolean,
      sign = '',
    ): void => {
      if (node.type === 'Literal') {
        if (typeof node.value === 'number') {
          // The token scale only holds non-negative tokens, so the collected
          // sign decides whether the value can be one.
          const signedValue = sign.includes('-') ? -node.value : node.value;
          if (isTokenScale && isSpacingToken(signedValue)) {
            return;
          }
          if (isOffGridNumber(node.value)) {
            context.report({
              node,
              messageId: 'offGridValue',
              // The literal is always parsed from source, so its raw text is
              // present; the type allows undefined for synthesized nodes.
              data: { value: `${sign}${node.raw as string}` },
            });
          }
        } else if (typeof node.value === 'string') {
          for (const match of node.value.matchAll(PX_TOKEN_PATTERN)) {
            // The pattern always captures a full token, but its type is
            // `string | undefined` under `noUncheckedIndexedAccess`.
            const token = match[0] as string;
            if (isOffGridNumber(Number.parseFloat(token))) {
              context.report({
                node,
                messageId: 'offGridValue',
                data: { value: token },
              });
              return;
            }
          }
        }
        return;
      }
      if (node.type === 'UnaryExpression') {
        if (node.operator === '-' || node.operator === '+') {
          checkValue(
            node.argument as Rule.Node,
            isTokenScale,
            node.operator === '-' ? `-${sign}` : `+${sign}`,
          );
        }
        return;
      }
      if (node.type === 'ConditionalExpression') {
        checkValue(node.consequent as Rule.Node, isTokenScale, sign);
        checkValue(node.alternate as Rule.Node, isTokenScale, sign);
        return;
      }
      if (node.type === 'LogicalExpression') {
        checkValue(node.right as Rule.Node, isTokenScale, sign);
      }
    };

    return {
      /**
       * Checks object-literal properties for off-grid spacing values.
       *
       * @param node - The object-literal property being visited.
       */
      Property(node) {
        const keyText = getKeyText(node);
        if (!keyText) {
          return;
        }
        if (!SPACING_KEY_PATTERN.test(toKebabCase(keyText))) {
          return;
        }
        const owningAttribute = findOwningAttributeName(node as Rule.Node);
        if (styleObjectScope === 'style-attributes') {
          if (owningAttribute !== STYLE_ATTRIBUTE_NAME) {
            return;
          }
          checkValue(node.value as Rule.Node, false);
          return;
        }
        const isTokenScale =
          owningAttribute !== null &&
          tokenScaleAttributes.some((pattern) =>
            matchesAttributePattern(owningAttribute, pattern),
          );
        checkValue(node.value as Rule.Node, isTokenScale);
      },

      /**
       * Checks string literals for arbitrary spacing classes.
       *
       * @param node - The literal being visited.
       */
      Literal(node) {
        if (typeof node.value !== 'string') {
          return;
        }
        if (classifyClassString(node) === null) {
          return;
        }
        const match = node.value.match(ARBITRARY_SPACING_CLASS_PATTERN);
        if (!match) {
          return;
        }
        // The match starts with the boundary character when the utility
        // follows a space, `:` or `!`; strip it so the message shows the
        // utility itself.
        const className = match[0].replace(/^[\s:!]/u, '');
        context.report({
          node,
          messageId: 'arbitrarySpacingClass',
          data: { className },
        });
      },

      /**
       * Checks the static segments of template literals for arbitrary
       * spacing classes, e.g. `` className={`mb-[10px] ${extra}`} ``.
       *
       * @param node - The template segment being visited.
       */
      TemplateElement(node) {
        if (classifyClassString(node as Rule.Node) === null) {
          return;
        }
        const match = node.value.raw.match(ARBITRARY_SPACING_CLASS_PATTERN);
        if (!match) {
          return;
        }
        const className = match[0].replace(/^[\s:!]/u, '');
        context.report({
          node,
          messageId: 'arbitrarySpacingClass',
          data: { className },
        });
      },
    };
  },
};
