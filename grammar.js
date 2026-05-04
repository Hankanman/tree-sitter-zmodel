// tree-sitter-zmodel
//
// Forked from https://github.com/victorhqc/tree-sitter-prisma (commit
// 3556b2c1f20ec9ac91e92d32c43d9d2a0ca3cc49). ZenStack's ZModel is a near-
// superset of Prisma's schema language, so the prisma grammar is the right
// starting point. The additions in this file cover the constructs ZenStack
// adds on top:
//
//   - `import "path"` statements at the top level
//   - `plugin <name> { ... }` blocks
//   - `abstract` modifier on `model`
//   - `extends <Base>` and `with <Mixin>, ...` clauses on `model` / `type`
//   - `function <name>(params): RetType { expr }` declarations (stdlib only)
//   - `attribute @<name>(params)` declarations (stdlib only)
//   - `procedure` / `mutation procedure` declarations
//
// Reference grammar (Langium): https://github.com/zenstackhq/zenstack/blob/main/packages/language/src/zmodel.langium

const PREC = {
  COMMENT: 1,
  STRING: 2,

  ASSIGN: 0,
  TERNARY: 1,
  OR: 2,
  AND: 3,
  REL: 4,
  PLUS: 5,
  TIMES: 6,
  EXP: 7,
  CALL: 8,
  MEMBER: 9,
};

module.exports = grammar({
  name: 'zmodel',

  extras: $ => [
    $.comment,
    $.developer_comment,
    $.block_comment,
    /[\s﻿⁠​ ]/,
  ],

  inline: $ => [
    $._expression,
    $._attribute_expression,
    $._call_signature,
    $._formal_parameter,
    $._constructable_expression,
    $._declaration,
  ],

  supertypes: $ => [
    $._declaration,
  ],

  rules: {
    program: $ => repeat(choice(
      $.import_statement,
      $._declaration,
    )),

    // ZenStack addition: `import "./other.zmodel";`
    import_statement: $ => seq(
      'import',
      $.string,
      optional(';'),
    ),

    datasource_declaration: $ => prec(PREC.MEMBER, seq(
      'datasource',
      $.identifier,
      $.statement_block,
    )),

    // ZenStack addition: `abstract` modifier and `extends` / `with` clauses.
    model_declaration: $ => prec(PREC.MEMBER, seq(
      optional($.abstract_modifier),
      'model',
      $.identifier,
      optional($.extends_clause),
      optional($.with_clause),
      $.statement_block,
    )),

    abstract_modifier: $ => 'abstract',

    extends_clause: $ => seq(
      'extends',
      $.identifier,
    ),

    with_clause: $ => seq(
      'with',
      commaSep1($.identifier),
    ),

    view_declaration: $ => prec(PREC.MEMBER, seq(
      'view',
      $.identifier,
      $.statement_block,
    )),

    generator_declaration: $ => prec(PREC.MEMBER, seq(
      'generator',
      $.identifier,
      $.statement_block,
    )),

    // ZenStack addition: `plugin <name> { key = value }` blocks. The body shape
    // is the same as datasource/generator (key = value pairs).
    plugin_declaration: $ => prec(PREC.MEMBER, seq(
      'plugin',
      $.identifier,
      $.statement_block,
    )),

    type_declaration: $ => prec(PREC.MEMBER, seq(
      'type',
      choice(
        // ZenStack: `type Address with Mixin { ... }` — struct-like type.
        seq($.identifier, optional($.with_clause), $.statement_block),
        // Prisma-style composite type alias: `type Foo = String`.
        seq(
          $.identifier,
          alias($.identifier, $.type_declaration_type),
          optional(repeat($.attribute)),
        ),
        seq($.assignment_expression, optional(repeat($.attribute))),
      ),
    )),

    enum_declaration: $ => prec(PREC.MEMBER, seq(
      'enum',
      $.identifier,
      $.enum_block,
    )),

    // ZenStack additions: function / attribute / procedure declarations.
    // These appear in the ZenStack stdlib; end users rarely write them but the
    // grammar must accept them so that stdlib.zmodel parses cleanly.
    function_declaration: $ => seq(
      'function',
      $.identifier,
      $.formal_parameters,
      ':',
      $.column_type,
      $.statement_block,
      optional(repeat($.attribute)),
    ),

    attribute_declaration: $ => seq(
      'attribute',
      choice($.attribute_name, $.block_attribute_name),
      $.formal_parameters,
      optional(repeat($.attribute)),
    ),

    procedure_declaration: $ => seq(
      optional('mutation'),
      'procedure',
      $.identifier,
      $.formal_parameters,
      ':',
      $.column_type,
      optional(repeat($.attribute)),
    ),

    _declaration: $ => choice(
      $.datasource_declaration,
      $.model_declaration,
      $.view_declaration,
      $.generator_declaration,
      $.plugin_declaration,
      $.type_declaration,
      $.enum_declaration,
      $.function_declaration,
      $.attribute_declaration,
      $.procedure_declaration,
    ),

    declaration: $ => choice(
      $.datasource_declaration,
      $.model_declaration,
      $.view_declaration,
      $.generator_declaration,
      $.plugin_declaration,
      $.type_declaration,
      $.enum_declaration,
      $.function_declaration,
      $.attribute_declaration,
      $.procedure_declaration,
    ),

    // `// ...` line comment.
    developer_comment: $ => token(seq('//', /[^/].*/)),
    // `/// ...` triple-slash doc comment (rendered through to generated client).
    comment: $ => prec(PREC.COMMENT, token(seq('///', /.*/))),
    // `/* ... */` block comment.
    block_comment: $ => token(seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')),

    statement_block: $ => seq(
      '{',
      optional(repeat(choice(
        $.column_declaration,
        $.assignment_expression,
        $.block_attribute_declaration,
      ))),
      '}',
    ),

    enum_block: $ => seq(
      '{',
      optional(repeat(choice($.enumeral, $.block_attribute_declaration))),
      '}',
    ),

    column_declaration: $ => seq(
      $.identifier,
      $.column_type,
      optional(repeat($.attribute)),
    ),

    assignment_pattern: $ => seq(
      $.identifier,
      '=',
      $._constructable_expression,
    ),

    assignment_expression: $ => prec.right(PREC.ASSIGN, seq(
      alias($.identifier, $.variable),
      '=',
      $._expression,
    )),

    binary_expression: $ => choice(
      ...[
        ['&&', PREC.AND],
        ['||', PREC.OR],
        ['+', PREC.PLUS],
        ['-', PREC.PLUS],
        ['*', PREC.TIMES],
        ['/', PREC.TIMES],
        ['%', PREC.TIMES],
        ['<', PREC.REL],
        ['<=', PREC.REL],
        ['==', PREC.REL],
        ['!=', PREC.REL],
        ['>=', PREC.REL],
        ['>', PREC.REL],
        // ZenStack-specific: `x in array`, `coll ?[item, expr]`,
        // `coll ![item, expr]`, `coll ^[item, expr]`. Treated here as plain
        // binary operators; the collection-predicate brackets are parsed by
        // the existing `array` rule for now (refine later).
        ['in', PREC.REL],
      ].map(([operator, precedence]) =>
        prec.left(precedence, seq(
          $._expression,
          field('operator', operator),
          $._expression,
        )),
      ),
    ),

    member_expression: $ => prec(PREC.MEMBER, seq(
      choice($.identifier, $.member_expression),
      '.',
      alias($.identifier, $.property_identifier),
    )),

    column_type: $ => seq(
      choice($.identifier, $.call_expression),
      optional(choice($.maybe, $.array)),
    ),

    type_expression: $ => seq(
      $.identifier,
      ':',
      $._expression,
    ),

    call_expression: $ => prec(PREC.CALL, seq(
      $._constructable_expression,
      $.arguments,
    )),

    attribute: $ => seq(
      '@',
      $._attribute_expression,
    ),

    block_attribute_declaration: $ => seq(
      '@@',
      $._attribute_expression,
    ),

    // Used by `attribute` declarations only — names like `@id`, `@@map`,
    // `@@@policy`. Distinct from `attribute` (the use site) above.
    attribute_name: $ => /@[_a-zA-Z][a-zA-Z0-9_]*/,
    block_attribute_name: $ => /@@[_a-zA-Z][a-zA-Z0-9_]*/,

    arguments: $ => seq(
      '(',
      commaSep(optional($._expression)),
      ')',
    ),

    _call_signature: $ => seq(field('parameters', $.formal_parameters)),

    formal_parameters: $ => seq(
      '(',
      optional(commaSep1($._formal_parameter)),
      ')',
    ),

    _formal_parameter: $ => choice(
      $.identifier,
      $.string,
      $.array,
      $.assignment_pattern,
    ),

    _attribute_expression: $ => choice(
      $.identifier,
      $.call_expression,
      $.member_expression,
    ),

    _expression: $ => choice(
      $._constructable_expression,
      $.assignment_expression,
      $.call_expression,
      $.binary_expression,
    ),

    _constructable_expression: $ => choice(
      $.identifier,
      $.type_expression,
      $.member_expression,
      $.number,
      $.string,
      $.true,
      $.false,
      $.null,
      $.this,
      $.array,
    ),

    identifier: $ => {
      const alpha = /[^\x00-\x1F\s\p{Zs}0-9:;`"'@#.,|^&<=>+*/\\%?!~()\[\]{}﻿⁠​]|\\u[0-9a-fA-F]{4}|\\u\{[0-9a-fA-F]+\}/;
      const alphanumeric = /[^\x00-\x1F\s\p{Zs}:;`"'@#.,|^&<=>+*/\\%?!~()\[\]{}﻿⁠​]|\\u[0-9a-fA-F]{4}|\\u\{[0-9a-fA-F]+\}/;
      return token(seq(alpha, repeat(alphanumeric)));
    },

    string: $ => token(choice(
      seq("'", /([^'\n]|\\(.|\n))*/, "'"),
      seq('"', /([^"\n]|\\(.|\n))*/, '"'),
    )),

    enumeral: $ => seq($.identifier, optional(repeat($.attribute))),

    number: $ => /[+-]?\d+(\.\d+)?/,

    array: $ => seq(
      '[',
      commaSep(optional($._expression)),
      ']',
    ),

    maybe: $ => '?',

    true: $ => 'true',
    false: $ => 'false',
    null: $ => 'null',
    this: $ => 'this',
  },
});

function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)));
}

function commaSep(rule) {
  return optional(commaSep1(rule));
}
