; This file is the canonical highlights for tree-sitter-zmodel and is what
; ships with the grammar. Editors that use the grammar but want their own
; queries (such as the Zed extension at the root of this repo) ship their own
; copies under `languages/<lang>/highlights.scm`.

[
  "datasource"
  "enum"
  "generator"
  "model"
  "view"
  "type"
  "plugin"
  "import"
  "extends"
  "with"
  "function"
  "attribute"
  "procedure"
  "mutation"
] @keyword

; `abstract` lives inside the abstract_modifier rule, so the literal token
; isn't directly queryable — match the named node instead.
(abstract_modifier) @keyword

(developer_comment) @comment
(comment) @comment.doc
(block_comment) @comment

(number) @number
(string) @string
(true) @boolean
(false) @boolean
(null) @constant.builtin
(this) @variable.builtin

(call_expression (identifier) @function)
(enumeral) @constant
(identifier) @variable

(column_type (identifier) @type)
(column_type (call_expression (identifier) @type))
(type_declaration_type) @type
(type_declaration (identifier) @type.definition)

(attribute (identifier) @attribute)
(attribute (call_expression (identifier) @attribute))
(attribute_name) @attribute
(block_attribute_name) @attribute
(block_attribute_declaration (identifier) @attribute)
(block_attribute_declaration (call_expression (identifier) @attribute))

"(" @punctuation.bracket
")" @punctuation.bracket
"[" @punctuation.bracket
"]" @punctuation.bracket
"{" @punctuation.bracket
"}" @punctuation.bracket

"=" @operator
"@" @operator
"@@" @operator
