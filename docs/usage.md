# Search guide

Start with the [quick example](../README.md#run-a-search) or follow the
examples below in order. All searches use the same client.

## Describe your indexes

Use the shape of the documents stored in `_source`. For example, a date
stored as an ISO string has type `string`, and a Cartesian point stored as
an object has type `{ x: number; y: number }`.

```ts
import { Client } from "@elastic/elasticsearch";
import { type TypedClient, typedEs } from "@vahor/typed-es";

type Indexes = {
	products: {
		id: string;
		name: string;
		category: string;
		price: number;
		created_at: string;
	};
	reviews: { title: string; rating: number };
};

const rawClient = new Client({ node: "http://localhost:9200" });
const client = rawClient as unknown as TypedClient<Indexes>;
```

If you only import types, install `@vahor/typed-es` as a dev dependency.
The examples here call `typedEs` at runtime, so use a regular dependency.

## Select fields and aggregate

`typedEs` preserves the literal field names and suggests fields from the
selected index. Here `"na*"` matches `name`. The `category` field must
support a `terms` aggregation, for example through a `keyword` mapping.

```ts
const query = typedEs(client, {
	index: "products",
	_source: ["id", "na*"],
	fields: [{ field: "created_at", format: "yyyy-MM-dd" }],
	track_total_hits: true,
	rest_total_hits_as_int: true,
	aggs: {
		categories: { terms: { field: "category" } },
	},
});

const result = await client.search(query);
const total = result.hits.total;
//    ^? number

const source = result.hits.hits[0]?._source;
//    ^? { id: string; name: string } | undefined

const created = result.hits.hits[0]?.fields.created_at;
//    ^? string[] | undefined

for (const bucket of result.aggregations.categories.buckets) {
	const key = bucket.key; // string | number
	const count = bucket.doc_count; // number
}
```

See [supported aggregations](aggregations.md) for how Typed ES infers
bucket keys, ordering and nullable metric values.

- Omit `_source` or use `[]` for the full document. Use `false` to disable
  it or a single field name to request just that field.
- `_source.excludes` removes matching nested fields even when you select
  their parent. A dynamic string can yield a partial document.
- `fields` and `docvalue_fields` appear under `hit.fields`. Request
  multi-fields such as `name.keyword` there. Script fields have `unknown`
  values.
- `hits.total` follows `track_total_hits` and `rest_total_hits_as_int`.
- For `has_child` searches, `inner_hits` uses the child type or the
  explicit `inner_hits.name` as its key.

## Find errors in your editor

Remove each `@ts-expect-error` comment to see the diagnostic in your editor.

```ts
// @ts-expect-error The index is missing from Indexes.
typedEs(client, { index: "orders" });

// @ts-expect-error The products index has no brand field.
typedEs(client, { index: "products", _source: ["brand"] });

// @ts-expect-error The query did not select price.
source?.price;
```

Some aggregation errors appear on the inferred result. Open
[aggregation-errors.ts](../examples/aggregation-errors.ts) and hover over
`UnknownField`, `WrongFieldType` or `InvalidPrecision`. Compare
`WrongFieldType` with `AveragePrice` to see how changing the `avg` field
from `name` to `price` affects the result. This example sends no requests.

## Async search

[Submit](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-async-search-submit)
infers the nested response from the query. A completed search may return
without an ID. If you receive one, pass the original query type to
[get](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-async-search-get)
to recover the same response type.

```ts
const submitted = await client.asyncSearch.submit(query);
let data = submitted.response;
if (submitted.id) {
	const updated = await client.asyncSearch.get<typeof query>({
		id: submitted.id,
	});
	data = updated.response;
}
const categories = data.aggregations.categories.buckets;
```

## Multi-search

In [msearch](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-msearch),
each header precedes its request body. An empty header uses the top-level
index. Each response can be an error and a successful search can have no
hits, so check both before reading the first document.

```ts
const batch = await client.msearch({
	index: "products",
	searches: [
		{},
		{ _source: ["id", "name"] },
		{ index: "reviews" },
		{ _source: ["title"] },
	],
});

const product = batch.responses[0].hits?.hits[0]?._source;
//    ^? { id: string; name: string } | undefined

const review = batch.responses[1].hits?.hits[0]?._source;
//    ^? { title: string } | undefined
```

For a dynamic list, keep each pair literal with `as const`. Iterate over
the results because the number of searches depends on the input.

```ts
const ids = ["p1", "p2"];
const searches = ids.flatMap(
	(id) => [{}, { query: { term: { id } }, _source: ["name"] }] as const,
);

const matches = await client.msearch({ index: "products", searches });
for (const match of matches.responses) {
	const name = match.hits?.hits[0]?._source.name;
	//    ^? string | undefined
}
```

## Use the native client

For a feature Typed ES does not cover, keep the original `Client` and
provide the document and aggregation types yourself. Without those types,
the native client treats `_source` as `unknown`.

```ts
const request = {
	index: "products",
	_source: ["id", "name"],
	aggs: { categories: { terms: { field: "category" } } },
};

const native = await rawClient.search(request);
const document = native.hits.hits[0]?._source;
//    ^? unknown

const manual = await rawClient.search<
	{ id: string; name: string },
	{ categories: { buckets: Array<{ key: string; doc_count: number }> } }
>(request);
const buckets = manual.aggregations?.categories.buckets;
//    ^? Array<{ key: string; doc_count: number }> | undefined
```

Keep the manual types in sync when the request changes. For missing
features, [open an issue](https://github.com/Vahor/typed-es/issues/new/choose)
or see the [contributing guide](../CONTRIBUTING.md).
