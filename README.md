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

When requesting `stored_fields` or nonempty `script_fields`, set
`_source: true` to fetch the document too.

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
hits, so check both before reading the first document.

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

| Aggregation                  | Type tests                                 |
| ---------------------------- | ------------------------------------------ |
| [`adjacency_matrix`]         | [Examples][adjacency_matrix-tests]         |
| [`auto_date_histogram`]      | [Examples][auto_date_histogram-tests]      |
| [`categorize_text`]          | [Examples][categorize_text-tests]          |
| [`children`]                 | [Examples][children-tests]                 |
| [`composite`]                | [Examples][composite-tests]                |
| [`date_histogram`]           | [Examples][date_histogram-tests]           |
| [`date_range`]               | [Examples][date_range-tests]               |
| [`diversified_sampler`]      | [Examples][diversified_sampler-tests]      |
| [`filter`]                   | [Examples][filter-tests]                   |
| [`filters`]                  | [Examples][filters-tests]                  |
| [`frequent_item_sets`]       | [Examples][frequent_item_sets-tests]       |
| [`geohash_grid`]             | [Examples][geohash_grid-tests]             |
| [`geohex_grid`]              | [Examples][geohex_grid-tests]              |
| [`geotile_grid`]             | [Examples][geotile_grid-tests]             |
| [`global`]                   | [Examples][global-tests]                   |
| [`histogram`]                | [Examples][histogram-tests]                |
| [`ip_prefix`]                | [Examples][ip_prefix-tests]                |
| [`ip_range`]                 | [Examples][ip_range-tests]                 |
| [`missing`]                  | [Examples][missing-tests]                  |
| [`multi_terms`]              | [Examples][multi_terms-tests]              |
| [`nested`]                   | [Examples][nested-tests]                   |
| [`parent`]                   | [Examples][parent-tests]                   |
| [`random_sampler`]           | [Examples][random_sampler-tests]           |
| [`range`]                    | [Examples][range-tests]                    |
| [`rare_terms`]               | [Examples][rare_terms-tests]               |
| [`reverse_nested`]           | [Examples][reverse_nested-tests]           |
| [`sampler`]                  | [Examples][sampler-tests]                  |
| [`significant_terms`]        | [Examples][significant_terms-tests]        |
| [`significant_text`]         | [Examples][significant_text-tests]         |
| [`terms`]                    | [Examples][terms-tests]                    |
| [`time_series`]              | [Examples][time_series-tests]              |
| [`variable_width_histogram`] | [Examples][variable_width_histogram-tests] |

[`adjacency_matrix`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-adjacency-matrix-aggregation
[`auto_date_histogram`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-autodatehistogram-aggregation
[`categorize_text`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-categorize-text-aggregation
[`children`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-children-aggregation
[`composite`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-composite-aggregation
[`date_histogram`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-datehistogram-aggregation
[`date_range`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-daterange-aggregation
[`diversified_sampler`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-diversified-sampler-aggregation
[`filter`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-filter-aggregation
[`filters`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-filters-aggregation
[`frequent_item_sets`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-frequent-item-sets-aggregation
[`geohash_grid`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geohashgrid-aggregation
[`geohex_grid`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geohexgrid-aggregation
[`geotile_grid`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geotilegrid-aggregation
[`global`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-global-aggregation
[`histogram`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-histogram-aggregation
[`ip_prefix`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-ipprefix-aggregation
[`ip_range`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-iprange-aggregation
[`missing`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-missing-aggregation
[`multi_terms`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-multi-terms-aggregation
[`nested`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-nested-aggregation
[`parent`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-parent-aggregation
[`random_sampler`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-random-sampler-aggregation
[`range`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-range-aggregation
[`rare_terms`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-rare-terms-aggregation
[`reverse_nested`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-reverse-nested-aggregation
[`sampler`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-sampler-aggregation
[`significant_terms`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significantterms-aggregation
[`significant_text`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-significanttext-aggregation
[`terms`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-terms-aggregation
[`time_series`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-time-series-aggregation
[`variable_width_histogram`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-variablewidthhistogram-aggregation
[adjacency_matrix-tests]: ./tests/aggregations/bucket/adjacency_matrix.test.ts
[auto_date_histogram-tests]: ./tests/aggregations/bucket/auto_date_histogram.test.ts
[categorize_text-tests]: ./tests/aggregations/bucket/categorize_text.test.ts
[children-tests]: ./tests/aggregations/bucket/children.test.ts
[composite-tests]: ./tests/aggregations/bucket/composite.test.ts
[date_histogram-tests]: ./tests/aggregations/bucket/date_histogram.test.ts
[date_range-tests]: ./tests/aggregations/bucket/date_range.test.ts
[diversified_sampler-tests]: ./tests/aggregations/bucket/diversified_sampler.test.ts
[filter-tests]: ./tests/aggregations/bucket/filter.test.ts
[filters-tests]: ./tests/aggregations/bucket/filters.test.ts
[frequent_item_sets-tests]: ./tests/aggregations/bucket/frequent_item_sets.test.ts
[geohash_grid-tests]: ./tests/aggregations/bucket/geohash_grid.test.ts
[geohex_grid-tests]: ./tests/aggregations/bucket/geohex_grid.test.ts
[geotile_grid-tests]: ./tests/aggregations/bucket/geotile_grid.test.ts
[global-tests]: ./tests/aggregations/bucket/global.test.ts
[histogram-tests]: ./tests/aggregations/bucket/histogram.test.ts
[ip_prefix-tests]: ./tests/aggregations/bucket/ip_prefix.test.ts
[ip_range-tests]: ./tests/aggregations/bucket/ip_range.test.ts
[missing-tests]: ./tests/aggregations/bucket/missing.test.ts
[multi_terms-tests]: ./tests/aggregations/bucket/multi_terms.test.ts
[nested-tests]: ./tests/aggregations/bucket/nested.test.ts
[parent-tests]: ./tests/aggregations/bucket/parent.test.ts
[random_sampler-tests]: ./tests/aggregations/bucket/random_sampler.test.ts
[range-tests]: ./tests/aggregations/bucket/range.test.ts
[rare_terms-tests]: ./tests/aggregations/bucket/rare_terms.test.ts
[reverse_nested-tests]: ./tests/aggregations/bucket/reverse_nested.test.ts
[sampler-tests]: ./tests/aggregations/bucket/sampler.test.ts
[significant_terms-tests]: ./tests/aggregations/bucket/significant_terms.test.ts
[significant_text-tests]: ./tests/aggregations/bucket/significant_text.test.ts
[terms-tests]: ./tests/aggregations/bucket/terms.test.ts
[time_series-tests]: ./tests/aggregations/bucket/time_series.test.ts
[variable_width_histogram-tests]: ./tests/aggregations/bucket/variable_width_histogram.test.ts

### Metrics aggregations

| Aggregation                   | Type tests                                  |
| ----------------------------- | ------------------------------------------- |
| [`avg`]                       | [Examples][function-tests]                  |
| [`boxplot`]                   | [Examples][boxplot-tests]                   |
| [`cardinality`]               | [Examples][function-tests]                  |
| [`cartesian_bounds`]          | [Examples][cartesian_bounds-tests]          |
| [`cartesian_centroid`]        | [Examples][cartesian_centroid-tests]        |
| [`extended_stats`]            | [Examples][extended_stats-tests]            |
| [`geo_bounds`]                | [Examples][geo_bounds-tests]                |
| [`geo_centroid`]              | [Examples][geo_centroid-tests]              |
| [`geo_line`]                  | [Examples][geo_line-tests]                  |
| [`matrix_stats`]              | [Examples][matrix_stats-tests]              |
| [`max`]                       | [Examples][function-tests]                  |
| [`median_absolute_deviation`] | [Examples][median_absolute_deviation-tests] |
| [`min`]                       | [Examples][function-tests]                  |
| [`percentile_ranks`]          | [Examples][percentile_ranks-tests]          |
| [`percentiles`]               | [Examples][percentiles-tests]               |
| [`rate`]                      | [Examples][rate-tests]                      |
| [`scripted_metric`]           | [Examples][scripted_metric-tests]           |
| [`stats`]                     | [Examples][stats-tests]                     |
| [`string_stats`]              | [Examples][string_stats-tests]              |
| [`sum`]                       | [Examples][function-tests]                  |
| [`t_test`]                    | [Examples][t_test-tests]                    |
| [`top_hits`]                  | [Examples][top_hits-tests]                  |
| [`top_metrics`]               | [Examples][top_metrics-tests]               |
| [`value_count`]               | [Examples][value-count-tests]               |
| [`weighted_avg`]              | [Examples][weighted_avg-tests]              |

[`avg`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-avg-aggregation
[`boxplot`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-boxplot-aggregation
[`cardinality`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cardinality-aggregation
[`cartesian_bounds`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cartesian-bounds-aggregation
[`cartesian_centroid`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cartesian-centroid-aggregation
[`extended_stats`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-extendedstats-aggregation
[`geo_bounds`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geobounds-aggregation
[`geo_centroid`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geocentroid-aggregation
[`geo_line`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geo-line
[`matrix_stats`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-matrix-stats-aggregation
[`max`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-max-aggregation
[`median_absolute_deviation`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-median-absolute-deviation-aggregation
[`min`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-min-aggregation
[`percentile_ranks`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-percentile-rank-aggregation
[`percentiles`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-percentile-aggregation
[`rate`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-rate-aggregation
[`scripted_metric`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-scripted-metric-aggregation
[`stats`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-stats-aggregation
[`string_stats`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-string-stats-aggregation
[`sum`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-sum-aggregation
[`t_test`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-ttest-aggregation
[`top_hits`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-hits-aggregation
[`top_metrics`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-metrics
[`value_count`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-valuecount-aggregation
[`weighted_avg`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-weight-avg-aggregation
[function-tests]: ./tests/aggregations/metrics/function.test.ts
[boxplot-tests]: ./tests/aggregations/metrics/boxplot.test.ts
[cartesian_bounds-tests]: ./tests/aggregations/metrics/cartesian_bounds.test.ts
[cartesian_centroid-tests]: ./tests/aggregations/metrics/cartesian_centroid.test.ts
[extended_stats-tests]: ./tests/aggregations/metrics/extended_stats.test.ts
[geo_bounds-tests]: ./tests/aggregations/metrics/geo_bounds.test.ts
[geo_centroid-tests]: ./tests/aggregations/metrics/geo_centroid.test.ts
[geo_line-tests]: ./tests/aggregations/metrics/geo_line.test.ts
[matrix_stats-tests]: ./tests/aggregations/metrics/matrix_stats.test.ts
[median_absolute_deviation-tests]: ./tests/aggregations/metrics/median_absolute_deviation.test.ts
[percentile_ranks-tests]: ./tests/aggregations/metrics/percentile_ranks.test.ts
[percentiles-tests]: ./tests/aggregations/metrics/percentiles.test.ts
[rate-tests]: ./tests/aggregations/metrics/rate.test.ts
[scripted_metric-tests]: ./tests/aggregations/metrics/scripted_metric.test.ts
[stats-tests]: ./tests/aggregations/metrics/stats.test.ts
[string_stats-tests]: ./tests/aggregations/metrics/string_stats.test.ts
[t_test-tests]: ./tests/aggregations/metrics/t_test.test.ts
[top_hits-tests]: ./tests/aggregations/metrics/top_hits.test.ts
[top_metrics-tests]: ./tests/aggregations/metrics/top_metrics.test.ts
[value-count-tests]: ./tests/aggregations/metrics/value-count.test.ts
[weighted_avg-tests]: ./tests/aggregations/metrics/weighted_avg.test.ts

### Pipeline aggregations

| Aggregation                | Type tests                               |
| -------------------------- | ---------------------------------------- |
| [`avg_bucket`]             | [Examples][avg_bucket-tests]             |
| [`bucket_correlation`]     | [Examples][bucket_correlation-tests]     |
| [`bucket_count_ks_test`]   | [Examples][bucket_count_ks_test-tests]   |
| [`bucket_script`]          | [Examples][bucket_script-tests]          |
| [`bucket_selector`]        | [Examples][bucket_selector-tests]        |
| [`bucket_sort`]            | [Examples][bucket_sort-tests]            |
| [`change_point`]           | [Examples][change_point-tests]           |
| [`cumulative_cardinality`] | [Examples][cumulative_cardinality-tests] |
| [`cumulative_sum`]         | [Examples][cumulative_sum-tests]         |
| [`derivative`]             | [Examples][derivative-tests]             |
| [`extended_stats_bucket`]  | [Examples][extended_stats_bucket-tests]  |
| [`inference`]              | [Examples][inference-tests]              |
| [`max_bucket`]             | [Examples][max_bucket-tests]             |
| [`min_bucket`]             | [Examples][min_bucket-tests]             |
| [`moving_fn`]              | [Examples][moving_fn-tests]              |
| [`moving_percentiles`]     | [Examples][moving_percentiles-tests]     |
| [`normalize`]              | [Examples][normalize-tests]              |
| [`percentiles_bucket`]     | [Examples][percentiles_bucket-tests]     |
| [`serial_diff`]            | [Examples][serial_diff-tests]            |
| [`stats_bucket`]           | [Examples][stats_bucket-tests]           |
| [`sum_bucket`]             | [Examples][sum_bucket-tests]             |

[`avg_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-avg-bucket-aggregation
[`bucket_correlation`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-correlation-aggregation
[`bucket_count_ks_test`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-count-ks-test-aggregation
[`bucket_script`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-script-aggregation
[`bucket_selector`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-selector-aggregation
[`bucket_sort`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-bucket-sort-aggregation
[`change_point`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-change-point-aggregation
[`cumulative_cardinality`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-cumulative-cardinality-aggregation
[`cumulative_sum`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-cumulative-sum-aggregation
[`derivative`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-derivative-aggregation
[`extended_stats_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-extended-stats-bucket-aggregation
[`inference`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-inference-bucket-aggregation
[`max_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-max-bucket-aggregation
[`min_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-min-bucket-aggregation
[`moving_fn`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-movfn-aggregation
[`moving_percentiles`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-moving-percentiles-aggregation
[`normalize`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-normalize-aggregation
[`percentiles_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-percentiles-bucket-aggregation
[`serial_diff`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-serialdiff-aggregation
[`stats_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-stats-bucket-aggregation
[`sum_bucket`]: https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-sum-bucket-aggregation
[avg_bucket-tests]: ./tests/aggregations/pipeline/avg_bucket.test.ts
[bucket_correlation-tests]: ./tests/aggregations/pipeline/bucket_correlation.test.ts
[bucket_count_ks_test-tests]: ./tests/aggregations/pipeline/bucket_count_ks_test.test.ts
[bucket_script-tests]: ./tests/aggregations/pipeline/bucket_script.test.ts
[bucket_selector-tests]: ./tests/aggregations/pipeline/bucket_selector.test.ts
[bucket_sort-tests]: ./tests/aggregations/pipeline/bucket_sort.test.ts
[change_point-tests]: ./tests/aggregations/pipeline/change_point.test.ts
[cumulative_cardinality-tests]: ./tests/aggregations/pipeline/cumulative_cardinality.test.ts
[cumulative_sum-tests]: ./tests/aggregations/pipeline/cumulative_sum.test.ts
[derivative-tests]: ./tests/aggregations/pipeline/derivative.test.ts
[extended_stats_bucket-tests]: ./tests/aggregations/pipeline/extended_stats_bucket.test.ts
[inference-tests]: ./tests/aggregations/pipeline/inference.test.ts
[max_bucket-tests]: ./tests/aggregations/pipeline/max_bucket.test.ts
[min_bucket-tests]: ./tests/aggregations/pipeline/min_bucket.test.ts
[moving_fn-tests]: ./tests/aggregations/pipeline/moving_fn.test.ts
[moving_percentiles-tests]: ./tests/aggregations/pipeline/moving_percentiles.test.ts
[normalize-tests]: ./tests/aggregations/pipeline/normalize.test.ts
[percentiles_bucket-tests]: ./tests/aggregations/pipeline/percentiles_bucket.test.ts
[serial_diff-tests]: ./tests/aggregations/pipeline/serial_diff.test.ts
[stats_bucket-tests]: ./tests/aggregations/pipeline/stats_bucket.test.ts
[sum_bucket-tests]: ./tests/aggregations/pipeline/sum_bucket.test.ts

## Limitations

Use a concrete index name, a list of names or `_all`. Index wildcards are
unsupported. TypeScript checks literal `_source` paths, but some query clauses
and aggregation parameters still require Elasticsearch to validate them.

[Contributing](https://github.com/Vahor/typed-es/blob/main/CONTRIBUTING.md) ·
[MIT license](https://github.com/Vahor/typed-es/blob/main/LICENSE)
