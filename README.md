# Typed ES — type-safe Elasticsearch responses for TypeScript

[![Code quality](https://github.com/vahor/typed-es/actions/workflows/quality.yml/badge.svg)](https://github.com/vahor/typed-es/actions/workflows/quality.yml)
[![npm version](https://img.shields.io/npm/v/%40vahor%2Ftyped-es)](https://www.npmjs.com/package/@vahor/typed-es)
[![npm downloads](https://img.shields.io/npm/dm/%40vahor%2Ftyped-es)](https://www.npmjs.com/package/@vahor/typed-es)
[![license](https://img.shields.io/npm/l/%40vahor%2Ftyped-es)](https://github.com/Vahor/typed-es/blob/main/LICENSE)

`@vahor/typed-es` infers the TypeScript response from your Elasticsearch
query. Change `_source` or add an aggregation and your editor shows the
updated types. You keep using the official Elasticsearch client.

## Install

Add Typed ES to a project using `@elastic/elasticsearch` 8 or 9.

```sh
npm install @vahor/typed-es
```

For a new project, also install the client version matching your cluster,
for example `npm install @elastic/elasticsearch@9` for Elasticsearch 9.

## Run a search

Describe the documents stored in each index, then type your client once.
This example assumes a local cluster with a `products` index.

```ts
import { Client } from "@elastic/elasticsearch";
import { type TypedClient, typedEs } from "@vahor/typed-es";

type Indexes = {
	products: { id: string; name: string; price: number };
};

const client = new Client({
	node: "http://localhost:9200",
}) as unknown as TypedClient<Indexes>;

const query = typedEs(client, {
	index: "products",
	_source: ["id", "name"],
	aggs: { prices: { stats: { field: "price" } } },
});

const result = await client.search(query);
const first = result.hits.hits[0]?._source;
//    ^? { id: string; name: string } | undefined

const average = result.aggregations.prices.avg;
//    ^? number | null
```

The query can aggregate `price` even though the hits contain only `id` and
`name`. Add `"price"` to `_source` and hover over `first` to see it appear.

`typedEs` returns the request unchanged. The client cast relies on your index
types and performs no runtime validation.

[Watch the demo](https://github.com/user-attachments/assets/d4bb7e79-a65b-4f0e-801a-f43fa92731e2)

## Explore

- [Usage guide](https://github.com/Vahor/typed-es/blob/main/docs/usage.md)
  covers wildcards, requested fields, `msearch` and `asyncSearch`.
- [Supported aggregations](https://github.com/Vahor/typed-es/blob/main/docs/aggregations.md)
  lists each aggregation with examples of its inferred types.
- [Search example](https://github.com/Vahor/typed-es/blob/main/examples/search-and-aggregations.ts)
  combines field selection and nested aggregations.
- [Aggregation errors](https://github.com/Vahor/typed-es/blob/main/examples/aggregation-errors.ts)
  shows the diagnostics you can inspect on hover.

## Limitations

Use a concrete index name, a list of names or `_all`. Index wildcards are
unsupported. TypeScript checks literal `_source` paths, but some query clauses
and aggregation parameters still require Elasticsearch to validate them.

[Contributing](https://github.com/Vahor/typed-es/blob/main/CONTRIBUTING.md) ·
[MIT license](https://github.com/Vahor/typed-es/blob/main/LICENSE)
