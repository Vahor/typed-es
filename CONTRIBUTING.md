# Contributing to Typed ES

## Development setup

Fork the repository and clone your fork. Install and activate
[mise](https://mise.jdx.dev/), then run these commands from the repository
root. The versions of Bun and Node are pinned in [mise.toml](mise.toml).

```bash
mise install
bun install --frozen-lockfile
bun check
bun test
```

If you don't activate mise in your shell, prefix each Bun command with
`mise exec --`, as in `mise exec -- bun check`.

## Making changes

Start a branch from `main`. For a bug, include a minimal reproduction and
a test covering the expected result. Discuss new features in an issue first.
Update the usage docs and add an [example](examples/) for complex queries.

`bun test` runs the suite. Run `bun check` too, since it verifies the inferred
types in `src/` and `tests/`. The examples have a separate TypeScript project.

### Adding an aggregation

1. Check the [Elasticsearch reference][aggregations]
   and the existing implementations in [src/aggregations](src/aggregations/).
   Use the [aggregation issue template][issue]
   to report a missing or incorrect result.
2. Use the Elasticsearch name in `snake_case` and put the implementation in
   `bucket/`, `metrics/` or `pipeline/`. Keep local helpers in the same file.
   Shared helpers go in `src/types/`.
3. Export the type from the corresponding `index.ts`. If the aggregation adds
   its own response entry, register it in `AggregationOutputMap` in
   [src/lib.ts](src/lib.ts). Pipelines such as `bucket_selector` only change
   their parent's buckets.
4. Mirror the path in `tests/`, for example `src/aggregations/bucket/terms.ts`
   and `tests/aggregations/bucket/terms.test.ts`. Start with an Elasticsearch
   documentation example and cover edge cases and errors.
5. Add the aggregation to the appropriate table in `README.md` in alphabetical
   order. Link its Elasticsearch reference and type tests.

### Measuring type instantiations

Compare the `Instantiations` line before and after the change. Use the same
TypeScript version, Elasticsearch client, lockfile, examples and tests.
The examples use the local source and need no running Elasticsearch server
for type checking.

```bash
bun run tsc -p examples --singleThreaded --extendedDiagnostics
bun run tsc -p . --singleThreaded --extendedDiagnostics
```

The second command measures the library and tests together. New assertions
can raise that count even when the examples improve. Omit `--singleThreaded`
with TypeScript 6.

## Pull requests

Give the PR a descriptive title and link related issues. In the body, use
**Before** and **After** to explain what was missing or failed and how the
change helps. Show the same case on both revisions and say how you verified
it. For type fixes, include the inferred types or diagnostics.

> **Before** — We used `flatMap` to build an `msearch` request with two
> searches, but TypeScript inferred `responses.length` as `1`.
>
> **After** — TypeScript infers `number` because the list can have any length.
> The regression test in `tests/override/msearch-response.test.ts` checks
> the inferred length for that same query.

For performance changes, include both measurements and the TypeScript and
Elasticsearch client versions.

For a fix or feature, run `bun run changeset` and write a short changelog
entry for users. Choose `patch` for fixes and `minor` for new features.
Discuss breaking changes with a maintainer before proposing a major release.
Maintainers handle publishing.

Run the checks below. Use `bun run format` to apply safe Biome fixes and
organize imports.

```bash
bun run format:check
bun check
bun test
bun run tsc -p examples
bun run build
```

Review automated feedback and request a maintainer review when the checks pass.

[aggregations]: https://www.elastic.co/docs/reference/aggregations/
[issue]: .github/ISSUE_TEMPLATE/aggregation-issue.yml

## Project structure

```text
src/
├── aggregations/
│   ├── bucket/          # terms, histogram
│   ├── metrics/         # stats, percentiles
│   └── pipeline/        # derivative, avg_bucket
├── override/            # Response type overrides
└── types/               # Shared types and helpers

tests/                   # Mirrors src/
examples/                # Standalone TypeScript queries
```
