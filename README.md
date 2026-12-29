# Typed ES — type-safe Elasticsearch responses for TypeScript

[![Code quality](https://github.com/vahor/typed-es/actions/workflows/quality.yml/badge.svg)](https://github.com/vahor/typed-es/actions/workflows/quality.yml)
[![npm version](https://img.shields.io/npm/v/%40vahor%2Ftyped-es)](https://www.npmjs.com/package/@vahor/typed-es)
[![npm downloads](https://img.shields.io/npm/dm/%40vahor%2Ftyped-es)](https://www.npmjs.com/package/@vahor/typed-es)
[![license](https://img.shields.io/npm/l/%40vahor%2Ftyped-es)](https://github.com/Vahor/typed-es/blob/main/LICENSE)

`@vahor/typed-es` infers the TypeScript response from your Elasticsearch
query. Change `_source` or add an aggregation and your editor shows the
updated types. You keep using the official Elasticsearch client.

[Install](#install) · [Usage](#usage) ·
[Supported aggregations](#supported-aggregations)

## Install

Add Typed ES to a project using `@elastic/elasticsearch` 8 or 9.

```sh
npm install @vahor/typed-es
```

If you only use `import type`, install with `npm install -D @vahor/typed-es`.
The examples below call `typedEs` at runtime, so they use a regular dependency.

For a new project, also install the client version matching your cluster,
for example `npm install @elastic/elasticsearch@9` for Elasticsearch 9.

## Run a search

Describe each document as it appears in `_source`. For example, use `string`
for dates stored as ISO strings and `{ x: number; y: number }` for points
stored as objects. The examples below share one client.

```ts
import { Client } from "@elastic/elasticsearch";
import { type TypedClient, typedEs } from "@vahor/typed-es";

type Indexes = {
	products: {
		id: string;
		name: string;
		price: number;
		category: string;
		created_at: string;
	};
	reviews: { title: string; rating: number };
};

const rawClient = new Client({ node: "http://localhost:9200" });
const client = rawClient as unknown as TypedClient<Indexes>;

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

![Source fields, diagnostics, percentiles and msearch](./assets/typed-es.webp)

## Usage

[Fields and aggregations](#fields-and-aggregations) ·
[Errors](#inspect-errors-on-hover) · [Async search](#async-search) ·
[Multi-search](#multi-search) · [Native client](#use-the-native-client)

### Fields and aggregations

`typedEs` suggests index and field names. Here `"na*"` matches `name`.
The query also requests a formatted date and groups products by category.
Use a `keyword` field for `category`.

```ts
const byCategory = typedEs(client, {
	index: "products",
	_source: ["id", "na*"],
	fields: [{ field: "created_at", format: "yyyy-MM-dd" }],
	track_total_hits: true,
	rest_total_hits_as_int: true,
	aggs: { categories: { terms: { field: "category" } } },
});

const products = await client.search(byCategory);
const total = products.hits.total;
//    ^? number

const hit = products.hits.hits[0];
const source = hit?._source;
//    ^? { id: string; name: string } | undefined
const created = hit?.fields.created_at;
//    ^? string[] | undefined

for (const bucket of products.aggregations.categories.buckets) {
	const key = bucket.key; // string | number
	const count = bucket.doc_count; // number
}
```

See [supported aggregations](#supported-aggregations) for how Typed ES infers
bucket keys, ordering and nullable metric values.

#### How the response changes

- By default, `_source` contains the full document. Set it to `false` to
  skip it, pass field names to select part of it, or use `[]` for all fields.
- `_source.excludes` removes matching nested fields even when you select
  their parent. A dynamic string can yield a partial document.
- The client sends `_source_includes` and `_source_excludes` as URL
  parameters. These replace the source selection in the request body.
- Requesting `stored_fields` or a nonempty `script_fields` disables
  implicit source loading. Set `_source: true` to fetch the document too.
  With `stored_fields: "_none_"`, Elasticsearch skips the source.
- `fields`, `docvalue_fields` and `stored_fields` return values under
  `hit.fields`. A stored field may be absent if the mapping does not
  store it. Script fields have `unknown` values.
- Use `fields` to request multi-fields such as `name.keyword`. For
  unmapped values, set `include_unmapped: true` on a field request.
  Typed ES infers the returned fields from your index type.
- `hits.total` follows `track_total_hits` and `rest_total_hits_as_int`.
- For `has_child` searches, `inner_hits` uses the child type or the
  explicit `inner_hits.name` as its key.

### Inspect errors on hover

Remove each `@ts-expect-error` comment to see the diagnostic in your editor.

```ts
// @ts-expect-error The index is missing from Indexes.
typedEs(client, { index: "orders" });

// @ts-expect-error The products index has no brand field.
typedEs(client, { index: "products", _source: ["brand"] });

// @ts-expect-error The query did not select price.
source?.price;
```

Some aggregation errors appear on the inferred result. In the
[aggregation error example][errors], hover over `UnknownField` to see
`"Unknown or non-leaf field 'brand' in 'products'."` without sending a query.
Hover over `InvalidPrecision` to see the allowed range. Compare `WrongFieldType`
with `AveragePrice` to see how changing the `avg` field affects the result.

### Async search

Async search does not support `scroll`. Use a regular search for scrolling.

[Submit](https://www.elastic.co/docs/api/elasticsearch/operation/operation-async-search-submit)
infers the nested response from the query. A completed search may return
without an ID. If you receive one, pass the original query type to
[get](https://www.elastic.co/docs/api/elasticsearch/operation/operation-async-search-get)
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
const avg = data.aggregations.prices.avg;
//    ^? number | null
```

### Multi-search

In [msearch](https://www.elastic.co/docs/api/elasticsearch/operation/operation-msearch),
each header precedes its request body. An empty header uses the top-level
index. Each response can be an error and a successful search can have no
hits, so check both before reading the first document. Successful items
also expose `status`, which is optional in client 8.

```ts
const batch = await client.msearch({
	index: "products",
	searches: [
		{},
		{ _source: ["name"] },
		{ index: "reviews" },
		{ _source: ["rating"] },
	],
});

const product = batch.responses[0].hits?.hits[0]?._source;
//    ^? { name: string } | undefined
const review = batch.responses[1].hits?.hits[0]?._source;
//    ^? { rating: number } | undefined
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

### Use the native client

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
or see the [contributing guide](https://github.com/Vahor/typed-es/blob/main/CONTRIBUTING.md).

The [search example][search] combines field selection with nested aggregations.

[errors]: https://github.com/Vahor/typed-es/blob/main/examples/aggregation-errors.ts
[search]: https://github.com/Vahor/typed-es/blob/main/examples/search-and-aggregations.ts

## Supported aggregations

Use the names below in `aggs` or `aggregations`. Each name links to the
Elasticsearch reference. The examples show the inferred response types in
the test suite.

[Bucket](#bucket-aggregations) · [Metrics](#metrics-aggregations) · [Pipeline](#pipeline-aggregations)

### How results are inferred

A string field can be mapped as a keyword or a date. In `terms` and
`composite`, a date can produce an epoch timestamp, so a `string` field
gives a `string | number` key. Literal string unions such as
`"pending" | "paid"` keep their exact keys.

- **Standalone metrics** — `avg`, `min` and `max` can return `null` when
  no values match, even for required fields. `sum`, `value_count` and
  `cardinality` stay numeric.
- **Statistics** — In `stats` and `extended_stats`, `min`, `max` and `avg` can
  be `null` for empty buckets. The same applies to `sum_of_squares` in
  `extended_stats` and `extended_stats_bucket`.
- **Percentile order** — With `keyed: false`, `percentiles` and `percentile_ranks`
  infer ascending keys for tuples of up to 16 fixed decimal literals. For
  example, `[99, 25, 90.5]` gives `[25, 90.5, 99]`. Larger or dynamic lists
  keep the possible keys at each position. `percentiles_bucket` keeps request
  order.
- **Range order** — With up to 16 fixed decimal ranges, `range` buckets are
  ordered by `from`, then `to`. An open lower bound comes first. Among equal
  lower bounds, an open upper bound comes last. For dynamic bounds or longer
  lists, each position keeps the possible bucket types.

`bucket_sort` and `bucket_selector` change the parent buckets without
adding their own entries to the response.

### Bucket aggregations

| Aggregation                                                                                                                                    | Type tests                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`adjacency_matrix`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-adjacency-matrix-aggregation)               | [Examples](./tests/aggregations/bucket/adjacency_matrix.test.ts)         |
| [`auto_date_histogram`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-autodatehistogram-aggregation)           | [Examples](./tests/aggregations/bucket/auto_date_histogram.test.ts)      |
| [`categorize_text`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-categorize-text-aggregation)                 | [Examples](./tests/aggregations/bucket/categorize_text.test.ts)          |
| [`children`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-children-aggregation)                               | [Examples](./tests/aggregations/bucket/children.test.ts)                 |
| [`composite`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-composite-aggregation)                             | [Examples](./tests/aggregations/bucket/composite.test.ts)                |
| [`date_histogram`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-datehistogram-aggregation)                    | [Examples](./tests/aggregations/bucket/date_histogram.test.ts)           |
| [`date_range`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-daterange-aggregation)                            | [Examples](./tests/aggregations/bucket/date_range.test.ts)               |
| [`diversified_sampler`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-diversified-sampler-aggregation)         | [Examples](./tests/aggregations/bucket/diversified_sampler.test.ts)      |
| [`filter`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-filter-aggregation)                                   | [Examples](./tests/aggregations/bucket/filter.test.ts)                   |
| [`filters`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-filters-aggregation)                                 | [Examples](./tests/aggregations/bucket/filters.test.ts)                  |
| [`frequent_item_sets`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-frequent-item-sets-aggregation)           | [Examples](./tests/aggregations/bucket/frequent_item_sets.test.ts)       |
| [`geohash_grid`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geohashgrid-aggregation)                        | [Examples](./tests/aggregations/bucket/geohash_grid.test.ts)             |
| [`geohex_grid`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geohexgrid-aggregation)                          | [Examples](./tests/aggregations/bucket/geohex_grid.test.ts)              |
| [`geotile_grid`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geotilegrid-aggregation)                        | [Examples](./tests/aggregations/bucket/geotile_grid.test.ts)             |
| [`global`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-global-aggregation)                                   | [Examples](./tests/aggregations/bucket/global.test.ts)                   |
| [`histogram`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-histogram-aggregation)                             | [Examples](./tests/aggregations/bucket/histogram.test.ts)                |
| [`ip_prefix`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-ipprefix-aggregation)                              | [Examples](./tests/aggregations/bucket/ip_prefix.test.ts)                |
| [`ip_range`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-iprange-aggregation)                                | [Examples](./tests/aggregations/bucket/ip_range.test.ts)                 |
| [`missing`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-missing-aggregation)                                 | [Examples](./tests/aggregations/bucket/missing.test.ts)                  |
| [`multi_terms`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-multi-terms-aggregation)                         | [Examples](./tests/aggregations/bucket/multi_terms.test.ts)              |
| [`nested`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-nested-aggregation)                                   | [Examples](./tests/aggregations/bucket/nested.test.ts)                   |
| [`parent`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-parent-aggregation)                                   | [Examples](./tests/aggregations/bucket/parent.test.ts)                   |
| [`random_sampler`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-random-sampler-aggregation)                          | [Examples](./tests/aggregations/bucket/random_sampler.test.ts)           |
| [`range`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-range-aggregation)                                     | [Examples](./tests/aggregations/bucket/range.test.ts)                    |
| [`rare_terms`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-rare-terms-aggregation)                           | [Examples](./tests/aggregations/bucket/rare_terms.test.ts)               |
| [`reverse_nested`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-reverse-nested-aggregation)                   | [Examples](./tests/aggregations/bucket/reverse_nested.test.ts)           |
| [`sampler`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-sampler-aggregation)                                 | [Examples](./tests/aggregations/bucket/sampler.test.ts)                  |
| [`significant_terms`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significantterms-aggregation)              | [Examples](./tests/aggregations/bucket/significant_terms.test.ts)        |
| [`significant_text`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significanttext-aggregation)                | [Examples](./tests/aggregations/bucket/significant_text.test.ts)         |
| [`terms`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-terms-aggregation)                                     | [Examples](./tests/aggregations/bucket/terms.test.ts)                    |
| [`time_series`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-time-series-aggregation)                         | [Examples](./tests/aggregations/bucket/time_series.test.ts)              |
| [`variable_width_histogram`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-variablewidthhistogram-aggregation) | [Examples](./tests/aggregations/bucket/variable_width_histogram.test.ts) |

### Metrics aggregations

| Aggregation                                                                                                                                         | Type tests                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [`avg`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-avg-aggregation)                                             | [Examples](./tests/aggregations/metrics/function.test.ts)                  |
| [`boxplot`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-boxplot-aggregation)                                     | [Examples](./tests/aggregations/metrics/boxplot.test.ts)                   |
| [`cardinality`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cardinality-aggregation)                             | [Examples](./tests/aggregations/metrics/function.test.ts)                  |
| [`cartesian_bounds`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cartesian-bounds-aggregation)                   | [Examples](./tests/aggregations/metrics/cartesian_bounds.test.ts)          |
| [`cartesian_centroid`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cartesian-centroid-aggregation)               | [Examples](./tests/aggregations/metrics/cartesian_centroid.test.ts)        |
| [`extended_stats`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-extendedstats-aggregation)                        | [Examples](./tests/aggregations/metrics/extended_stats.test.ts)            |
| [`geo_bounds`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geobounds-aggregation)                                | [Examples](./tests/aggregations/metrics/geo_bounds.test.ts)                |
| [`geo_centroid`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geocentroid-aggregation)                            | [Examples](./tests/aggregations/metrics/geo_centroid.test.ts)              |
| [`geo_line`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geo-line)                                               | [Examples](./tests/aggregations/metrics/geo_line.test.ts)                  |
| [`matrix_stats`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-matrix-stats-aggregation)                                   | [Examples](./tests/aggregations/metrics/matrix_stats.test.ts)              |
| [`max`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-max-aggregation)                                             | [Examples](./tests/aggregations/metrics/function.test.ts)                  |
| [`median_absolute_deviation`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-median-absolute-deviation-aggregation) | [Examples](./tests/aggregations/metrics/median_absolute_deviation.test.ts) |
| [`min`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-min-aggregation)                                             | [Examples](./tests/aggregations/metrics/function.test.ts)                  |
| [`percentile_ranks`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-percentile-rank-aggregation)                    | [Examples](./tests/aggregations/metrics/percentile_ranks.test.ts)          |
| [`percentiles`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-percentile-aggregation)                              | [Examples](./tests/aggregations/metrics/percentiles.test.ts)               |
| [`rate`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-rate-aggregation)                                           | [Examples](./tests/aggregations/metrics/rate.test.ts)                      |
| [`scripted_metric`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-scripted-metric-aggregation)                     | [Examples](./tests/aggregations/metrics/scripted_metric.test.ts)           |
| [`stats`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-stats-aggregation)                                         | [Examples](./tests/aggregations/metrics/stats.test.ts)                     |
| [`string_stats`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-string-stats-aggregation)                           | [Examples](./tests/aggregations/metrics/string_stats.test.ts)              |
| [`sum`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-sum-aggregation)                                             | [Examples](./tests/aggregations/metrics/function.test.ts)                  |
| [`t_test`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-ttest-aggregation)                                        | [Examples](./tests/aggregations/metrics/t_test.test.ts)                    |
| [`top_hits`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-hits-aggregation)                                   | [Examples](./tests/aggregations/metrics/top_hits.test.ts)                  |
| [`top_metrics`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-metrics)                                         | [Examples](./tests/aggregations/metrics/top_metrics.test.ts)               |
| [`value_count`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-valuecount-aggregation)                              | [Examples](./tests/aggregations/metrics/value-count.test.ts)               |
| [`weighted_avg`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-weight-avg-aggregation)                             | [Examples](./tests/aggregations/metrics/weighted_avg.test.ts)              |

### Pipeline aggregations

| Aggregation                                                                                                                                    | Type tests                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`avg_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-avg-bucket-aggregation)                         | [Examples](./tests/aggregations/pipeline/avg_bucket.test.ts)             |
| [`bucket_correlation`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-correlation-aggregation)                  | [Examples](./tests/aggregations/pipeline/bucket_correlation.test.ts)     |
| [`bucket_count_ks_test`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-count-ks-test-aggregation)              | [Examples](./tests/aggregations/pipeline/bucket_count_ks_test.test.ts)   |
| [`bucket_script`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-script-aggregation)                   | [Examples](./tests/aggregations/pipeline/bucket_script.test.ts)          |
| [`bucket_selector`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-selector-aggregation)               | [Examples](./tests/aggregations/pipeline/bucket_selector.test.ts)        |
| [`bucket_sort`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-sort-aggregation)                       | [Examples](./tests/aggregations/pipeline/bucket_sort.test.ts)            |
| [`change_point`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-change-point-aggregation)                              | [Examples](./tests/aggregations/pipeline/change_point.test.ts)           |
| [`cumulative_cardinality`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-cumulative-cardinality-aggregation) | [Examples](./tests/aggregations/pipeline/cumulative_cardinality.test.ts) |
| [`cumulative_sum`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-cumulative-sum-aggregation)                 | [Examples](./tests/aggregations/pipeline/cumulative_sum.test.ts)         |
| [`derivative`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-derivative-aggregation)                         | [Examples](./tests/aggregations/pipeline/derivative.test.ts)             |
| [`extended_stats_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-extended-stats-bucket-aggregation)   | [Examples](./tests/aggregations/pipeline/extended_stats_bucket.test.ts)  |
| [`inference`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-inference-bucket-aggregation)                    | [Examples](./tests/aggregations/pipeline/inference.test.ts)              |
| [`max_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-max-bucket-aggregation)                         | [Examples](./tests/aggregations/pipeline/max_bucket.test.ts)             |
| [`min_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-min-bucket-aggregation)                         | [Examples](./tests/aggregations/pipeline/min_bucket.test.ts)             |
| [`moving_fn`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-movfn-aggregation)                               | [Examples](./tests/aggregations/pipeline/moving_fn.test.ts)              |
| [`moving_percentiles`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-moving-percentiles-aggregation)         | [Examples](./tests/aggregations/pipeline/moving_percentiles.test.ts)     |
| [`normalize`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-normalize-aggregation)                           | [Examples](./tests/aggregations/pipeline/normalize.test.ts)              |
| [`percentiles_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-percentiles-bucket-aggregation)         | [Examples](./tests/aggregations/pipeline/percentiles_bucket.test.ts)     |
| [`serial_diff`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-serialdiff-aggregation)                        | [Examples](./tests/aggregations/pipeline/serial_diff.test.ts)            |
| [`stats_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-stats-bucket-aggregation)                     | [Examples](./tests/aggregations/pipeline/stats_bucket.test.ts)           |
| [`sum_bucket`](https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-sum-bucket-aggregation)                         | [Examples](./tests/aggregations/pipeline/sum_bucket.test.ts)             |

## Limitations

Use a concrete index name, a list of names or `_all`. Index wildcards are
unsupported. TypeScript checks literal `_source` paths, but some query clauses
and aggregation parameters still require Elasticsearch to validate them.

[Contributing](https://github.com/Vahor/typed-es/blob/main/CONTRIBUTING.md) ·
[MIT license](https://github.com/Vahor/typed-es/blob/main/LICENSE)
