# tree-sitter-zmodel

[Tree-sitter](https://tree-sitter.github.io/) grammar for [ZenStack](https://zenstack.dev) `.zmodel` files.

Forked from [tree-sitter-prisma](https://github.com/victorhqc/tree-sitter-prisma) (commit `3556b2c`); ZModel is a near-superset of the Prisma schema language. Additions in this fork:

- `import "..."` statements at the top level
- `plugin <name> { ... }` blocks
- `abstract` modifier on `model`
- `extends <Base>` and `with <Mixin>, ...` clauses on models / typedefs
- `function <name>(params): RetType { expr }` declarations
- `attribute @<name>(params)` and `attribute @@<name>(...)` declarations
- `procedure` and `mutation procedure` declarations
- `///` triple-slash doc comments distinct from `//` line comments
- `/* ... */` block comments
- `this` keyword
- Negative numbers and floats in `number` literal

The reference for new constructs is the [Langium grammar in the ZenStack monorepo](https://github.com/zenstackhq/zenstack/blob/main/packages/language/src/zmodel.langium).

## Building

```bash
pnpm install
pnpm exec tree-sitter generate    # produces src/parser.c, src/node-types.json, etc.
pnpm exec tree-sitter test        # runs the corpus in test/corpus/
pnpm test                         # node bindings smoke test (requires native build)
```

### Gotcha: `tree-sitter generate` rewrites `package.json`

Each time you run `tree-sitter generate` it auto-rewrites the `scripts`, `files`, `peerDependencies`, and `devDependencies` blocks in `package.json` to its own defaults. This will silently clobber any custom scripts. Workarounds:

- **Don't add custom scripts to `package.json`** — invoke the CLI directly via `pnpm exec tree-sitter <subcommand>`.
- If you must keep custom scripts, re-add them after every `generate`, or skip the auto-init by ensuring `bindings/`, `binding.gyp`, and the queries directory all already exist (the CLI only adds what's missing).

## Status

Phase 2 grammar is functional: 6/6 corpus tests pass, native Node bindings build, and the highlights/injections queries load cleanly. Constructs verified by the corpus:

- Empty `model { }`
- Model with field + attribute
- `import "..."` statement
- `plugin <name> { ... }` block
- `abstract model Base { }` + `model X extends Base with Mixin1, Mixin2 { }`
- Access policy `@@allow('read', auth() != null)` (binary expression with `!=`, function call, `null` literal)

The Zed extension at the root of this repository currently still references upstream `tree-sitter-prisma` in `extension.toml` for installability. To switch to this local grammar for development, change the `[grammars.zmodel]` block in `extension.toml` to:

```toml
[grammars.zmodel]
repository = "file:///home/seb/dev/personal/zenstack/grammar"
commit = "HEAD"
```

…then re-install the dev extension. Before publishing, push `grammar/` to its own GitHub repo (`tree-sitter-zmodel`) and pin a real commit SHA.

## License

Apache-2.0.
