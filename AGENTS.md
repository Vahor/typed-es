# Agent Guidelines for typed-es

This library is a TypeScript type-safe wrapper for Elasticsearch queries.
There won't be any runtime code in this library.

Always start by making a plan for your changes. Gather requirements, read issue and comments.

## Build/Test/Lint Commands

- **Build**: `bun run build` (uses tsdown)
- **Format**: `bun run format`
- **Lint**: `bun run format:check` (Biome)
- **Typecheck**: `bun check`
- **Test**: `bun test` (uses Bun test runner; also run `bun check` to verify types. Add `AGENT=1` env variable to reduce noise)
- **Test single file**: `bun test tests/index.test.ts`
- **Adding changesets**:
```bash
cat > .changeset/your-changeset.md <<'EOF'
---
"@vahor/typed-es": patch
---

message content
EOF
```

## Code Style Guidelines

- **Formatter**: Biome with tab indentation, double quotes for JS/TS
- **Imports**: Biome organizes imports. Use type imports (`import type`)
- **Types**: Strict TypeScript, use `const` assertions, prefer type-only imports
- **Naming**: camelCase for variables/functions, PascalCase for types/interfaces
- **Comments**: Explain non-obvious constraints with a short `// NOTE`.
  Skip comments that repeat the type or test name.
  Keep standalone `//` separators. Use them to separate groups of related
  type parameters in long generic declarations.
- **Documentation**: Wrap prose near 80 columns. Keep commands and URLs intact.
- **Error handling**: Use TypeScript's type system for compile-time safety
- **File structure**: Code in src/, tests in tests/ directory
- **Backticks**: Add backticks around any field name, aggregation name, or index name in comments.
- **Add issue name in branch name**: Never commit to main branch. Instead, create a branch with the issue number and name (can add agent name).

### Type helpers

Keep one implementation file per aggregation in `src/aggregations/bucket`,
`src/aggregations/metrics` and `src/aggregations/pipeline`.

- Keep helpers specific to one aggregation in its implementation file.
  For example, `ValidateProbability` belongs in `random_sampler.ts`.
- Keep named types when they make a default or a rule easier to read, even
  if used only once. In `adjacency_matrix.ts`, `DefaultSeparator` names the
  `"&"` default and `GetSeparator` handles the fallback.
- Check `src/types/` for an existing utility before extracting shared logic.
  Put small shared types in `src/types/helpers.ts` and more complex ones in
  their own files under `src/types/`.
- Import internal helpers directly. Keep them out of the public exports.

## Pull requests

When opening or updating a PR, include **Before** and **After** in the body.
Use the same example to show what was missing or failed, why it mattered,
and what works now. For type changes, show the inferred types or diagnostics
on both revisions. Mention the test or check that verifies the change.
See the [example in CONTRIBUTING.md](CONTRIBUTING.md#pull-requests).

## Project Specifics

- Uses Bun 1.4.5 as runtime and package manager (see `mise.toml`)
- Complex TypeScript utility types for Elasticsearch query typing
- Pre-commit hooks with Husky run `bun run biome check --staged --no-errors-on-unmatched`
- Export types and utilities for Elasticsearch type safety
- Write each changeset as a short, user-facing changelog entry. Use `patch`
  for fixes and `minor` for features. Confirm breaking changes with the
  maintainer before proposing a `major` release.
- Start the README with installation and one working search. Keep usage
  examples and the full list of supported aggregations in the README.
  Keep detailed usage notes with the examples they explain.
- When adding an aggregation, link its Elasticsearch reference and type
  tests in the appropriate README table. Keep each table alphabetical.
- Use the full Elasticsearch aggregation name in `snake_case`. Mirror the
  implementation path in tests, e.g. `src/aggregations/bucket/terms.ts`
  and `tests/aggregations/bucket/terms.test.ts`. Extend the existing suite
  for each aggregation when a change affects several of them.
- Register aggregations that return their own result in `AggregationOutputMap`
  in `src/lib.ts`. Keep unrelated implementations unchanged.
- When implementing tests, add a base case that uses the documentation example.
- Name tests so the subject and expected behavior are clear in test output.
  Use `describe` to group related cases by type or aggregation. Give each
  distinct behavior its own test.
- You don't need to update the CHANGELOG.md file.

## Guidelines 

Ignore formatting and linting rules while coding. Fix them at the end once all types are correct.

### Try to fetch markdown pages from the docs

Whenever possible, try to fetch markdown pages from the docs.
Elasticsearch documentation is available as markdown by appending `.md` to the URL.
For example: `https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-reverse-nested-aggregation` is available in markdown at `https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-reverse-nested-aggregation.md`.

If you need to fetch another page or website, try the same approach.

You can use github `gh` cli to fetch information about github issues, pull requests, and other resources. (ex: `gh issue view 231`)

### Check Existing Implementation

Always search the codebase for similar implementations. Identify patterns, reusable functions, or existing modules that may impact your solution.

You can also check previous pull requests for implementations (check CHANGELOG.md first).

### Verify Examples and References

Keep public JSDoc, parameter descriptions and `@example` blocks when cleaning
up comments. They appear in editor hovers.

Check `README.md`, example scripts and JSDoc when changing behavior. Correct
outdated examples in place and type-check the snippets. Show where TypeScript
reports a problem, whether on the request or in the inferred result.

### Never Assume File Contents or URL content

Never try to guess a file's content. Always read the actual file before using or modifying it.
Similarly, never assume a URL's content, fetch it before attempting to use it.

### Context Awareness

Consider surrounding code and project conventions when proposing changes. Maintain consistency with variable naming, formatting, and architecture.

### Remove Unused Code

Once a feature is implemented, remove any unused code or dependencies. Use The format command to detect them if necessary.
