# @vahor/typed-es

## 1.1.1

### Patch Changes

- [#681](https://github.com/Vahor/typed-es/pull/681) [`f3aabf6`](https://github.com/Vahor/typed-es/commit/f3aabf64f1e37bc80d46a8bb3cad693f459f4d60) Thanks [@Vahor](https://github.com/Vahor)! - Add missing `@see` links to the Elasticsearch documentation on `Function` (avg, sum, min, max, value_count, cardinality), `TypedMsearchRequest`, `TypedMSearchResponse`, `TypedAsyncSearchSubmitResponse`, `TypedAsyncSearchGetResponse`, `TypedSearchResponse`, `SearchRequest` and `TypedSearchRequest`.

- [#678](https://github.com/Vahor/typed-es/pull/678) [`1f294dd`](https://github.com/Vahor/typed-es/commit/1f294dd1bafcb66ef8b42179e40dc82aafb25d42) Thanks [@Vahor](https://github.com/Vahor)! - Fix bucket aggregation inference to match the Elasticsearch documentation:
  
  - `time_series` now infers a keyed map when `keyed` is omitted, matching the documented default (`keyed: true`). Explicit `keyed: false` still infers an array, and a dynamic `boolean` infers both shapes.
  - `rare_terms` now requires `field`, as documented. Queries without a field infer `never` instead of a silent result.
  - `significant_text` no longer infers child aggregations in its buckets, which Elasticsearch does not support.

- [#680](https://github.com/Vahor/typed-es/pull/680) [`9da398d`](https://github.com/Vahor/typed-es/commit/9da398d3d3f96dd8f038f6d3d225ca9a9baaa6e7) Thanks [@Vahor](https://github.com/Vahor)! - Fix field validation to match the Elasticsearch documentation:
  
  - `rate` no longer requires `unit`: it defaults to the parent `date_histogram` interval, and queries without it now infer a result instead of `never`.
  - `weighted_avg` rejects multi-valued `weight` fields (Elasticsearch aborts the search), while multi-valued `value` fields remain supported.
  - `cartesian_bounds`, `geo_bounds`, `geo_centroid`, `geohash_grid`, `geohex_grid` and `geotile_grid` now reject non-spatial fields (for example numeric fields) with a type diagnostic, like `cartesian_centroid` already did.

- [#679](https://github.com/Vahor/typed-es/pull/679) [`aa5c016`](https://github.com/Vahor/typed-es/commit/aa5c016bc42d44449b0fd7a701ca31e9a925f26a) Thanks [@Vahor](https://github.com/Vahor)! - Fix pipeline aggregation inference to match the Elasticsearch documentation:
  
  - `moving_fn` results are no longer typed `| undefined`: the documentation shows the key always present, with `value: null` when the window cannot be computed.
  - `moving_percentiles` now requires `window`, as documented. Queries without it infer `never` instead of a silent result.

- [#682](https://github.com/Vahor/typed-es/pull/682) [`b498b41`](https://github.com/Vahor/typed-es/commit/b498b414b37eb322fa5565f6408ea5c99b5d9522) Thanks [@Vahor](https://github.com/Vahor)! - `stored_fields` can no longer be reassigned after `typedEs()`, keeping the inferred `_source` in sync with the request.

## 1.1.0

### Upgrade notes

- Handle a null `value` from `avg`, `min` or `max` when no documents match,
  even for required fields. Empty `stats` buckets can also have `avg: null`.
- Aggregation diagnostics now appear directly on the inferred result type.
  Drop the final `["error"]` from `Result["aggregations"]["by_brand"]["error"]`.
- Replace direct uses of `PipelineAggregations.BucketSelector` with `never`.
  Existing `bucket_selector` queries still filter their parent buckets.
- With `stored_fields` or nonempty `script_fields`, hits can omit `_source`.
  Set `_source: true` to fetch the document or select fields explicitly.

### New features

- Use `AggregationField<"products", Indexes>` for field suggestions when
  writing aggregations. Diagnostics now identify invalid fields and types.
- Reuse filters and aggregation arrays declared with `as const`. Pass a
  single field or wildcard to `_source`, `includes` or `excludes`.
- Typed ES supports versions 8.x and 9.x of `@elastic/elasticsearch` and
  `@elastic/transport`.

### Search improvements

- A dynamic `_source` string infers a partial document. An empty list
  selects the full document. Field requests also accept `include_unmapped`.
- `msearch` preserves each successful response's status and hits. For
  dynamically generated searches, `responses.length` is `number`.
- With `track_total_hits: false`, `hits.total` is `undefined` by default
  and `-1` with `rest_total_hits_as_int: true`.
- Combine built-in sorts with mapped fields. TypeScript flags `scroll` on
  async search submissions.

### Aggregation fixes

- `terms` keeps string literal keys. `multi_terms` preserves field order.
  Check for `after_key` before requesting the next `composite` page.
- With `keyed: false`, `percentiles` and `percentile_ranks` infer numeric
  order. For example, `[99, 25, 90.5]` yields `[25, 90.5, 99]`.
- `range` orders buckets by lower bound, then upper bound. TypeScript infers
  the exact range and percentile order for up to 16 fixed decimal entries.
- Date histograms and ranges preserve formatted keys. `ip_prefix` infers
  IPv4 netmasks from the prefix length.
- `top_hits` preserves selected fields and sort order. `top_metrics` respects
  the requested size. Conditional aggregations can be `undefined`.
- Formatted statistics omit labels on empty input. Pipeline results can be
  missing when there is no previous bucket or a script skips a value.

### Performance

We measured type instantiations on identical inputs with TypeScript 7.0.2
and `@elastic/elasticsearch` 8.19.2. Both runs used `--singleThreaded`.

| Project | 1.0.3 | 1.1.0 | Reduction |
| --- | ---: | ---: | ---: |
| 1.0.3 search example | 259,190 | 40,933 | 84.21% |
| Library and 21 unchanged test files | 330,326 | 95,630 | 71.05% |

<details>
<summary>Pull requests by topic</summary>

- Upgrade notes — [#626](https://github.com/Vahor/typed-es/pull/626), [#629](https://github.com/Vahor/typed-es/pull/629), [#640](https://github.com/Vahor/typed-es/pull/640), [#676](https://github.com/Vahor/typed-es/pull/676)
- Client and query types — [#497](https://github.com/Vahor/typed-es/pull/497), [#509](https://github.com/Vahor/typed-es/pull/509), [#511](https://github.com/Vahor/typed-es/pull/511), [#519](https://github.com/Vahor/typed-es/pull/519), [#535](https://github.com/Vahor/typed-es/pull/535), [#544](https://github.com/Vahor/typed-es/pull/544), [#617](https://github.com/Vahor/typed-es/pull/617)
- Search and multi-search — [#548](https://github.com/Vahor/typed-es/pull/548), [#575](https://github.com/Vahor/typed-es/pull/575), [#576](https://github.com/Vahor/typed-es/pull/576), [#577](https://github.com/Vahor/typed-es/pull/577), [#615](https://github.com/Vahor/typed-es/pull/615), [#616](https://github.com/Vahor/typed-es/pull/616)
- Terms and filters — [#512](https://github.com/Vahor/typed-es/pull/512), [#517](https://github.com/Vahor/typed-es/pull/517), [#520](https://github.com/Vahor/typed-es/pull/520), [#521](https://github.com/Vahor/typed-es/pull/521), [#546](https://github.com/Vahor/typed-es/pull/546), [#553](https://github.com/Vahor/typed-es/pull/553), [#554](https://github.com/Vahor/typed-es/pull/554), [#556](https://github.com/Vahor/typed-es/pull/556)
- Ranges and percentiles — [#522](https://github.com/Vahor/typed-es/pull/522), [#527](https://github.com/Vahor/typed-es/pull/527), [#542](https://github.com/Vahor/typed-es/pull/542), [#543](https://github.com/Vahor/typed-es/pull/543), [#555](https://github.com/Vahor/typed-es/pull/555), [#560](https://github.com/Vahor/typed-es/pull/560), [#648](https://github.com/Vahor/typed-es/pull/648)
- Date formats and intervals — [#528](https://github.com/Vahor/typed-es/pull/528), [#558](https://github.com/Vahor/typed-es/pull/558), [#561](https://github.com/Vahor/typed-es/pull/561), [#586](https://github.com/Vahor/typed-es/pull/586), [#655](https://github.com/Vahor/typed-es/pull/655)
- Bucket limits and sampling — [#513](https://github.com/Vahor/typed-es/pull/513), [#514](https://github.com/Vahor/typed-es/pull/514), [#539](https://github.com/Vahor/typed-es/pull/539), [#551](https://github.com/Vahor/typed-es/pull/551), [#591](https://github.com/Vahor/typed-es/pull/591), [#654](https://github.com/Vahor/typed-es/pull/654)
- Metrics and statistics — [#515](https://github.com/Vahor/typed-es/pull/515), [#523](https://github.com/Vahor/typed-es/pull/523), [#524](https://github.com/Vahor/typed-es/pull/524), [#526](https://github.com/Vahor/typed-es/pull/526), [#536](https://github.com/Vahor/typed-es/pull/536), [#537](https://github.com/Vahor/typed-es/pull/537), [#538](https://github.com/Vahor/typed-es/pull/538), [#606](https://github.com/Vahor/typed-es/pull/606)
- Top hits and metrics — [#530](https://github.com/Vahor/typed-es/pull/530), [#547](https://github.com/Vahor/typed-es/pull/547), [#557](https://github.com/Vahor/typed-es/pull/557), [#559](https://github.com/Vahor/typed-es/pull/559)
- Conditional results and metadata — [#516](https://github.com/Vahor/typed-es/pull/516), [#541](https://github.com/Vahor/typed-es/pull/541), [#545](https://github.com/Vahor/typed-es/pull/545)
- Pipeline results — [#525](https://github.com/Vahor/typed-es/pull/525), [#540](https://github.com/Vahor/typed-es/pull/540), [#552](https://github.com/Vahor/typed-es/pull/552), [#562](https://github.com/Vahor/typed-es/pull/562), [#607](https://github.com/Vahor/typed-es/pull/607), [#608](https://github.com/Vahor/typed-es/pull/608), [#612](https://github.com/Vahor/typed-es/pull/612), [#614](https://github.com/Vahor/typed-es/pull/614), [#652](https://github.com/Vahor/typed-es/pull/652)
- Formatting — [#563](https://github.com/Vahor/typed-es/pull/563), [#610](https://github.com/Vahor/typed-es/pull/610), [#630](https://github.com/Vahor/typed-es/pull/630), [#631](https://github.com/Vahor/typed-es/pull/631), [#632](https://github.com/Vahor/typed-es/pull/632), [#633](https://github.com/Vahor/typed-es/pull/633), [#634](https://github.com/Vahor/typed-es/pull/634), [#635](https://github.com/Vahor/typed-es/pull/635)
- Field inference — [#642](https://github.com/Vahor/typed-es/pull/642), [#646](https://github.com/Vahor/typed-es/pull/646), [#649](https://github.com/Vahor/typed-es/pull/649), [#651](https://github.com/Vahor/typed-es/pull/651), [#653](https://github.com/Vahor/typed-es/pull/653), [#656](https://github.com/Vahor/typed-es/pull/656), [#658](https://github.com/Vahor/typed-es/pull/658), [#660](https://github.com/Vahor/typed-es/pull/660), [#661](https://github.com/Vahor/typed-es/pull/661), [#671](https://github.com/Vahor/typed-es/pull/671)
- Search performance — [#570](https://github.com/Vahor/typed-es/pull/570), [#644](https://github.com/Vahor/typed-es/pull/644), [#645](https://github.com/Vahor/typed-es/pull/645), [#657](https://github.com/Vahor/typed-es/pull/657), [#669](https://github.com/Vahor/typed-es/pull/669)
- Aggregation performance — [#662](https://github.com/Vahor/typed-es/pull/662), [#664](https://github.com/Vahor/typed-es/pull/664), [#666](https://github.com/Vahor/typed-es/pull/666), [#667](https://github.com/Vahor/typed-es/pull/667), [#668](https://github.com/Vahor/typed-es/pull/668), [#670](https://github.com/Vahor/typed-es/pull/670), [#672](https://github.com/Vahor/typed-es/pull/672)
- Development tools — [#495](https://github.com/Vahor/typed-es/pull/495)

</details>

## 1.0.3

### Patch Changes

- [#473](https://github.com/Vahor/typed-es/pull/473) [`acd1610`](https://github.com/Vahor/typed-es/commit/acd16104786b6693916fc6aba0f87d4526dc4485) Thanks [@Vahor](https://github.com/Vahor)! - Infer `null` in standalone `avg`, `min`, and `max` values only when the field definition explicitly includes `null`. Nullable numeric fields retain numeric `min`/`max` values without an additional `string` possibility. `sum`, `value_count`, and `cardinality` remain non-nullable. Non-nullable field definitions retain their existing result types, even though Elasticsearch can return `null` for empty results.

- [#472](https://github.com/Vahor/typed-es/pull/472) [`e141ef4`](https://github.com/Vahor/typed-es/commit/e141ef4223efa6bb2a19be8cb0c8f100891c7edf) Thanks [@Vahor](https://github.com/Vahor)! - Apply `_source` exclusions to wildcard selections and nested fields without restoring excluded children through included parent objects.

- [#471](https://github.com/Vahor/typed-es/pull/471) [`5691254`](https://github.com/Vahor/typed-es/commit/56912545dbc7147b77e8468e7810caf73266aad9) Thanks [@Vahor](https://github.com/Vahor)! - Fix `top_metrics` inference for single-metric objects and readonly metric arrays.

- [#470](https://github.com/Vahor/typed-es/pull/470) [`25c5405`](https://github.com/Vahor/typed-es/commit/25c5405b09e7813c505e6ff2c1fd0dbc64816033) Thanks [@Vahor](https://github.com/Vahor)! - Update development dependencies and vulnerable transitive packages while retaining Elasticsearch 8 compatibility. Use Elasticsearch 8 for local development and validate Elasticsearch 8 and 9 with TypeScript 6 and 7 in CI.

## 1.0.2

### Patch Changes

- [#457](https://github.com/Vahor/typed-es/pull/457) [`03519fb`](https://github.com/Vahor/typed-es/commit/03519fb633af983ccffff79badad8f93aa99e97c) Thanks [@Vahor](https://github.com/Vahor)! - Update release tooling to Changesets v3.

## 1.0.1

### Patch Changes

- [#428](https://github.com/Vahor/typed-es/pull/428) [`fa14416`](https://github.com/Vahor/typed-es/commit/fa1441678dbbbaf96f97242efe72977bed98674a) Thanks [@Vahor](https://github.com/Vahor)! - Validate `collapse` field against the index schema, including secondary collapse inside `inner_hits`.

- [#431](https://github.com/Vahor/typed-es/pull/431) [`ef6d6c1`](https://github.com/Vahor/typed-es/commit/ef6d6c1b1eb477e176e47f70b232ee365fc7693c) Thanks [@Vahor](https://github.com/Vahor)! - Validate sort field names against the index schema

## 1.0.0

### Major Changes

- [#414](https://github.com/Vahor/typed-es/pull/414) [`29b5bcd`](https://github.com/Vahor/typed-es/commit/29b5bcd7ff4e4cefd41134a1155284e39d1413b2) Thanks [@Vahor](https://github.com/Vahor)! - Prepare for v1 stable release. All Elasticsearch aggregations are now implemented, with full bucket, metrics, and pipeline coverage. ESM types resolution fixed in package exports, and documentation updated for v1 semver conventions.

## 0.4.4

### Patch Changes

- [`9dca94c`](https://github.com/Vahor/typed-es/commit/9dca94c1220b137354f8f3d563aba31751c1768c) Thanks [@Vahor](https://github.com/Vahor)! - Fix fields output type for array-typed schema fields (e.g. `Date[]`) being double-wrapped into `Date[][]` instead of `Date[]`

## 0.4.3

### Patch Changes

- [#408](https://github.com/Vahor/typed-es/pull/408) [`45e0b1c`](https://github.com/Vahor/typed-es/commit/45e0b1cc6add2bbbc4c8ea62e93cfb7e269c09c8) Thanks [@Vahor](https://github.com/Vahor)! - Fix `fields` and `_source` output typing for paths inside nested object arrays.

## 0.4.2

### Patch Changes

- [#395](https://github.com/Vahor/typed-es/pull/395) [`76dd0d3`](https://github.com/Vahor/typed-es/commit/76dd0d325d9b2766508ee7706cbd4aafeb2ceb17) Thanks [@Vahor](https://github.com/Vahor)! - Add npm publish provenance by publishing releases through Changesets.

## 0.4.1

### Patch Changes

- [#390](https://github.com/Vahor/typed-es/pull/390) [`0982df0`](https://github.com/Vahor/typed-es/commit/0982df0d3aeb31b7055ca1a32e8fab5bc0b0803f) Thanks [@Vahor](https://github.com/Vahor)! - Export the `bucket_selector` pipeline aggregation output type, which correctly resolves to no response entry because `bucket_selector` only filters parent buckets.

- [#380](https://github.com/Vahor/typed-es/pull/380) [`b29dafa`](https://github.com/Vahor/typed-es/commit/b29dafaee6643eab65e807076cb26d30e4c83c00) Thanks [@Vahor](https://github.com/Vahor)! - Mark `bucket_selector` aggregation support as implemented with type coverage for its output shape.

- [#382](https://github.com/Vahor/typed-es/pull/382) [`a8215ca`](https://github.com/Vahor/typed-es/commit/a8215ca4ac196c61d6b5e45aa1f73d26d5753432) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `change_point` pipeline aggregation.

- [#393](https://github.com/Vahor/typed-es/pull/393) [`6ef13cf`](https://github.com/Vahor/typed-es/commit/6ef13cf9a491bc57c409d67b2b99d5dd78857c60) Thanks [@Vahor](https://github.com/Vahor)! - Clean up response override helper types and remove unnecessary type suppressions.

- [#394](https://github.com/Vahor/typed-es/pull/394) [`428181b`](https://github.com/Vahor/typed-es/commit/428181b8f295005cf89e395ac17df48c355a2011) Thanks [@Vahor](https://github.com/Vahor)! - Refactor type helpers for requested fields, output fields, and typed client overrides, and remove the legacy `ExtractQuery_Source` export.

- [#379](https://github.com/Vahor/typed-es/pull/379) [`427dd14`](https://github.com/Vahor/typed-es/commit/427dd145f9c6a2b7fb23f6dd9c269bf2f3536a53) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `cumulative_cardinality` pipeline aggregation.

- [#381](https://github.com/Vahor/typed-es/pull/381) [`391eb47`](https://github.com/Vahor/typed-es/commit/391eb470d4d06599f070f884f3460f853a85dd3e) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the inference bucket pipeline aggregation.

- [#389](https://github.com/Vahor/typed-es/pull/389) [`cc18a80`](https://github.com/Vahor/typed-es/commit/cc18a8057bbfedd04b10b37a127d33431f3c0608) Thanks [@Vahor](https://github.com/Vahor)! - Add field-type validation to `extended_stats`, `histogram`, `range`, `auto_date_histogram`, `date_histogram`, and `date_range`, so incompatible fields now return `InvalidFieldTypeInAggregation`.

- [#387](https://github.com/Vahor/typed-es/pull/387) [`74e0c70`](https://github.com/Vahor/typed-es/commit/74e0c70d4d2697e5350603e49caa9f7820ffce9c) Thanks [@Vahor](https://github.com/Vahor)! - Validate `sum` and `avg` metric aggregation fields as numeric fields.

- [#386](https://github.com/Vahor/typed-es/pull/386) [`87ba353`](https://github.com/Vahor/typed-es/commit/87ba353f31556d0035c54e5cfb57362f09b26a06) Thanks [@Vahor](https://github.com/Vahor)! - Restrict the `stats` aggregation to numeric fields.

- [#374](https://github.com/Vahor/typed-es/pull/374) [`85085dd`](https://github.com/Vahor/typed-es/commit/85085dd23ae40a058fcd6f3a60246d42c5c4e962) Thanks [@Vahor](https://github.com/Vahor)! - Refactor aggregation field validation through shared helper types.

- [`dc2be93`](https://github.com/Vahor/typed-es/commit/dc2be9327e7cc51d9201cfee9981e13f924e1d88) Thanks [@Vahor](https://github.com/Vahor)! - Validate literal `_source` fields in `typedEs`, so invalid fields now report the selected `index` instead of unrelated index fields while preserving wildcard and dynamic string support.

- [#377](https://github.com/Vahor/typed-es/pull/377) [`d49fb32`](https://github.com/Vahor/typed-es/commit/d49fb32dbd6df4155cec6a4724c8dcad5c8d4d06) Thanks [@Vahor](https://github.com/Vahor)! - Add `_all` as a supported typed search index target.

- [#378](https://github.com/Vahor/typed-es/pull/378) [`bdd16d4`](https://github.com/Vahor/typed-es/commit/bdd16d4b8ec0a8195c3dd0913f9d0f79c9893029) Thanks [@Vahor](https://github.com/Vahor)! - Add typed search and msearch support for index lists.

- [#383](https://github.com/Vahor/typed-es/pull/383) [`dfc1ceb`](https://github.com/Vahor/typed-es/commit/dfc1ceb67bdccdae0900f249500622d9bbd1e1e2) Thanks [@Vahor](https://github.com/Vahor)! - Add type support for the `time_series` bucket aggregation.

## 0.4.0

### Minor Changes

- [#372](https://github.com/Vahor/typed-es/pull/372) [`9a0178d`](https://github.com/Vahor/typed-es/commit/9a0178d944fe9dc43c41518a7662a58d67e5ead2) Thanks [@Vahor](https://github.com/Vahor)! - Rename exported aggregation helper types to remove the `Aggs` suffix and add category namespace exports.

- [#372](https://github.com/Vahor/typed-es/pull/372) [`9a0178d`](https://github.com/Vahor/typed-es/commit/9a0178d944fe9dc43c41518a7662a58d67e5ead2) Thanks [@Vahor](https://github.com/Vahor)! - Disable tsdown CJS declaration re-exports. As it assumes CJS and ESM builds share the same output directory.

## 0.3.1

### Patch Changes

- [#367](https://github.com/Vahor/typed-es/pull/367) [`34acba4`](https://github.com/Vahor/typed-es/commit/34acba45111afd871f24c9d453766538c8d0557a) Thanks [@Vahor](https://github.com/Vahor)! - Add bucket correlation pipeline aggregation output typing.

- [#366](https://github.com/Vahor/typed-es/pull/366) [`d828ddf`](https://github.com/Vahor/typed-es/commit/d828ddfdaadcb00806d051e720fdc85374671a53) Thanks [@Vahor](https://github.com/Vahor)! - Add `bucket_count_ks_test` pipeline aggregation output typing.

- [#365](https://github.com/Vahor/typed-es/pull/365) [`0613a96`](https://github.com/Vahor/typed-es/commit/0613a96c8596e27bb4d7a29333144d482ef07c31) Thanks [@Vahor](https://github.com/Vahor)! - Add output typing for the `bucket_script` pipeline aggregation.

- [#363](https://github.com/Vahor/typed-es/pull/363) [`724d878`](https://github.com/Vahor/typed-es/commit/724d87890cbc44aaa1dce979c7507b245e0edc24) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `cumulative_sum` pipeline aggregation.

- [#364](https://github.com/Vahor/typed-es/pull/364) [`af5225b`](https://github.com/Vahor/typed-es/commit/af5225bb2008453ab59ce3d661426d9ff58d4566) Thanks [@Vahor](https://github.com/Vahor)! - Add response typing for the derivative pipeline aggregation.

- [#370](https://github.com/Vahor/typed-es/pull/370) [`e83d71c`](https://github.com/Vahor/typed-es/commit/e83d71cf79d926671032f48368ac4e18150ace83) Thanks [@Vahor](https://github.com/Vahor)! - Add type support for the `moving_fn` pipeline aggregation.

- [#361](https://github.com/Vahor/typed-es/pull/361) [`0ea12a9`](https://github.com/Vahor/typed-es/commit/0ea12a94a397963e2174160ab025ccf6e752ce3d) Thanks [@Vahor](https://github.com/Vahor)! - Add type tests for msearch responses with different aggregations.

- [#368](https://github.com/Vahor/typed-es/pull/368) [`c12c4d7`](https://github.com/Vahor/typed-es/commit/c12c4d77a681018686d84d94ca3d0c1e0d499286) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `normalize` pipeline aggregation.

- [#369](https://github.com/Vahor/typed-es/pull/369) [`9be0e4a`](https://github.com/Vahor/typed-es/commit/9be0e4a90de15edce58d2126f9280bfa4331ce87) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `serial_diff` pipeline aggregation.

- [#371](https://github.com/Vahor/typed-es/pull/371) [`7cc6e07`](https://github.com/Vahor/typed-es/commit/7cc6e071d7d069c3680489d957d5ed06bd5dfb3b) Thanks [@Vahor](https://github.com/Vahor)! - Add optional `value_as_string` fields to additional aggregation response types.

## 0.3.0

### Minor Changes

- [`0c53109`](https://github.com/Vahor/typed-es/commit/0c5310984af0b26fdfef4d8ea51c8f293139b5a8) Thanks [@Vahor](https://github.com/Vahor)! - Improve TypeScript compatibility for projects mixing ESM and CJS resolution. Types now resolve from the ESM declarations for both module systems, while `typedEs` remains importable from ESM and CJS.

## 0.2.5

### Patch Changes

- [#358](https://github.com/Vahor/typed-es/pull/358) [`fd1d646`](https://github.com/Vahor/typed-es/commit/fd1d646f6d5e457fd3f0eb95130c9d9c8f813ed3) Thanks [@Vahor](https://github.com/Vahor)! - Improve package metadata, README positioning, examples, and issue templates for discovery and adoption.

## 0.2.4

### Patch Changes

- [#354](https://github.com/Vahor/typed-es/pull/354) [`440adf0`](https://github.com/Vahor/typed-es/commit/440adf00fc1a5e54effc885bb4a23b350857af97) Thanks [@Vahor](https://github.com/Vahor)! - `TypedSearchRequest` now includes all standard Elasticsearch request fields (e.g. `timeout`, `size`, `from`), providing autocomplete for any field not overwritten by typed-es. `typedEs` also widens its return type accordingly, so those fields can be assigned after creation.

## 0.2.3

### Patch Changes

- [#350](https://github.com/Vahor/typed-es/pull/350) [`da11a6a`](https://github.com/Vahor/typed-es/commit/da11a6a6cf21a643d9b98ccab8959e4b9f3a0e49) Thanks [@Vahor](https://github.com/Vahor)! - Add support for optional `inner_hits` inside `has_child` filters.

  Result type will be `{...} | undefined` depending on whether `inner_hits` is present.

## 0.2.2

### Patch Changes

- [`236919a`](https://github.com/Vahor/typed-es/commit/236919a0db9028457bf65529e05f265855302d73) Thanks [@Vahor](https://github.com/Vahor)! - fix: ignore query type as it cause issues and not actually needed

## 0.2.1

### Patch Changes

- [#340](https://github.com/Vahor/typed-es/pull/340) [`76823bf`](https://github.com/Vahor/typed-es/commit/76823bff0edf94267d2a62b3d59bc16efac5363d) Thanks [@Vahor](https://github.com/Vahor)! - Add typed `inner_hits` support for `has_child` queries. The response `hit.inner_hits` is now keyed by the child `type`, or by `inner_hits.name` when specified.

## 0.2.0

### Minor Changes

- [#333](https://github.com/Vahor/typed-es/pull/333) [`70c1e06`](https://github.com/Vahor/typed-es/commit/70c1e0658eb8491ddadc407ff96ed9204a0df1af) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `script_fields` in output. Result will be of type unknown

## 0.1.9

### Patch Changes

- [#320](https://github.com/Vahor/typed-es/pull/320) [`c9e76c2`](https://github.com/Vahor/typed-es/commit/c9e76c2c04fc66f8c28958ae2ae3e81b1d452004) Thanks [@Vahor](https://github.com/Vahor)! - feat: propagate `rest_total_hits_as_int` from query to searches

## 0.1.8

### Patch Changes

- [#318](https://github.com/Vahor/typed-es/pull/318) [`f8c1f17`](https://github.com/Vahor/typed-es/commit/f8c1f1734500b7f1c209f4585d5cef4867279eb1) Thanks [@Vahor](https://github.com/Vahor)! - fix: support readonly arrays in msearch

## 0.1.7

### Patch Changes

- [`d99ee99`](https://github.com/Vahor/typed-es/commit/d99ee994a77b432f4cd4d0d9f825248f8f5ba862) Thanks [@Vahor](https://github.com/Vahor)! - fix: remove autoupdate

## 0.1.6

### Patch Changes

- [`84574c4`](https://github.com/Vahor/typed-es/commit/84574c428d144ee1900c8ab12e4dca49ba8b12e3) Thanks [@Vahor](https://github.com/Vahor)! - Make peer dependencies versions for @elastic/elasticsearch and @elastic/transport less strict, limiting to `>=8` only.

## 0.1.5

### Patch Changes

- [`5d8d314`](https://github.com/Vahor/typed-es/commit/5d8d314ecc03d009599d92d8c1761404f77d69ae) Thanks [@Vahor](https://github.com/Vahor)! - trigger npm publish

## 0.1.4

### Patch Changes

- [#311](https://github.com/Vahor/typed-es/pull/311) [`82e5993`](https://github.com/Vahor/typed-es/commit/82e599331622e64e2537d61704d636b37390263b) Thanks [@Vahor](https://github.com/Vahor)! - Add support for non-tuple msearch `searches` field

- [`aad5cda`](https://github.com/Vahor/typed-es/commit/aad5cda2b34aba44e891b39b4f51a5bc4924b998) Thanks [@Vahor](https://github.com/Vahor)! - Add `hits` as discrimated union key for msearch, to make type check easier

## 0.1.3

### Patch Changes

- [`6d91c4b`](https://github.com/Vahor/typed-es/commit/6d91c4be6b82e57e8ebbe65c11637ab8bdcc3647) Thanks [@Vahor](https://github.com/Vahor)! - update build dependencies

## 0.1.2

### Patch Changes

- [#301](https://github.com/Vahor/typed-es/pull/301) [`73a5435`](https://github.com/Vahor/typed-es/commit/73a5435ecd9b67661098d54b3ec0d953023b3b54) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `moving_percentiles` pipeline aggregation

## 0.1.1

### Patch Changes

- [#296](https://github.com/Vahor/typed-es/pull/296) [`e6ad7e2`](https://github.com/Vahor/typed-es/commit/e6ad7e268f330770fc33d5d0dd7b5da445c18433) Thanks [@Vahor](https://github.com/Vahor)! - - Added support for `avg_bucket` pipeline aggregation

  - Added support for `sum_bucket` pipeline aggregation
  - Added support for `stats_bucket` pipeline aggregation
  - Added support for `min_bucket` pipeline aggregation
  - Added support for `max_bucket` pipeline aggregation
  - Added support for `extended_stats_bucket` pipeline aggregation
  - Added support for `percentiles_bucket` pipeline aggregation

- [#299](https://github.com/Vahor/typed-es/pull/299) [`34eca5c`](https://github.com/Vahor/typed-es/commit/34eca5c8c68b06fe6ac31bedecc05d604670cd5b) Thanks [@Vahor](https://github.com/Vahor)! - Add typed `msearch` support and document usage with example. Responses are strongly typed per search pair. Check README example for usage.

## 0.1.0

### Minor Changes

- [#292](https://github.com/Vahor/typed-es/pull/292) [`3560fa0`](https://github.com/Vahor/typed-es/commit/3560fa085d368322685dd7eddcff1cd6a16af9ee) Thanks [@Vahor](https://github.com/Vahor)! - Replace build process to have one dts file per type instead of one large one.

  Should not be breaking.

## 0.0.35

### Patch Changes

- [#286](https://github.com/Vahor/typed-es/pull/286) [`0611ca4`](https://github.com/Vahor/typed-es/commit/0611ca43af3b150b862fb32c50d35f7fa4d7c4b5) Thanks [@Vahor](https://github.com/Vahor)! - Add `global` aggregation support

- [`d55e8a9`](https://github.com/Vahor/typed-es/commit/d55e8a959b28657c58a1b7cb54848852aa71d701) Thanks [@Vahor](https://github.com/Vahor)! - Added support for `rare_terms` bucket aggregation.

- [#287](https://github.com/Vahor/typed-es/pull/287) [`2033a56`](https://github.com/Vahor/typed-es/commit/2033a560bfada3102e863f619a16668774900617) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `significant_terms` aggregation

- [#262](https://github.com/Vahor/typed-es/pull/262) [`fbe2710`](https://github.com/Vahor/typed-es/commit/fbe2710bc9b6a8973e6e2f7c74c990fd01f97c44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps-dev): bump @biomejs/biome from 2.3.0 to 2.3.1

- [#290](https://github.com/Vahor/typed-es/pull/290) [`566104a`](https://github.com/Vahor/typed-es/commit/566104a2ee5db134c76c124889248ade51fa9a5e) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `multi_terms` bucket aggregation

## 0.0.34

### Patch Changes

- [#283](https://github.com/Vahor/typed-es/pull/283) [`8f2edc8`](https://github.com/Vahor/typed-es/commit/8f2edc81393700ef3a46c0aad33ac1f5c50cbf55) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `frequent_item_sets` bucket aggregation

- [#284](https://github.com/Vahor/typed-es/pull/284) [`ba28c0f`](https://github.com/Vahor/typed-es/commit/ba28c0f1445557b1d1a1514e3f1c0340628e131c) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `diversified_sampler` bucket aggregation

## 0.0.33

### Patch Changes

- [#266](https://github.com/Vahor/typed-es/pull/266) [`488bd1c`](https://github.com/Vahor/typed-es/commit/488bd1c7dc51a3796c8bfa4466500793a005c6b7) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `cartesian_bounds` metric aggregation

- [#265](https://github.com/Vahor/typed-es/pull/265) [`b76785a`](https://github.com/Vahor/typed-es/commit/b76785a91763469b024333c64452acf60dd4f484) Thanks [@Vahor](https://github.com/Vahor)! - Add support for T-test aggregation

## 0.0.32

### Patch Changes

- [#258](https://github.com/Vahor/typed-es/pull/258) [`2945ace`](https://github.com/Vahor/typed-es/commit/2945ace62c463cc657c930b63e4dd595f3f8f0cd) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `random_sampler` bucket aggregation with compile-time `probability` validation. The validation ensures that the `probability` parameter is greater than 0, less than 0.5, or exactly 1, catching invalid values at compile-time when using literal numbers.

- [#259](https://github.com/Vahor/typed-es/pull/259) [`ce62209`](https://github.com/Vahor/typed-es/commit/ce62209b1633b021c12f897dc85a37f074e502e7) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `bucket_sort` pipeline aggregation

- [#251](https://github.com/Vahor/typed-es/pull/251) [`4228ee3`](https://github.com/Vahor/typed-es/commit/4228ee36f8d3624d7f9ae75bf41417702c231f9b) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `categorize_text` bucket aggregation

- [#254](https://github.com/Vahor/typed-es/pull/254) [`016ecef`](https://github.com/Vahor/typed-es/commit/016ecef04c1d5742ae335479248c6635c5ac5f4b) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `geohash_grid` bucket aggregation

- [#248](https://github.com/Vahor/typed-es/pull/248) [`d6390c9`](https://github.com/Vahor/typed-es/commit/d6390c9ccaae017658975dd292804b94415b60f9) Thanks [@Vahor](https://github.com/Vahor)! - Add ctrl-click functionality on \_source fields in response

- [#256](https://github.com/Vahor/typed-es/pull/256) [`ec7f56d`](https://github.com/Vahor/typed-es/commit/ec7f56dae244a50f3fcdd6387c1698348eb1c3ae) Thanks [@Vahor](https://github.com/Vahor)! - add support for `missing` bucket aggregation

- [#261](https://github.com/Vahor/typed-es/pull/261) [`ec981c2`](https://github.com/Vahor/typed-es/commit/ec981c225442d4bcbed97f82e83804643bf8cc49) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `reverse_nested` bucket aggregation

- [#255](https://github.com/Vahor/typed-es/pull/255) [`e6bf837`](https://github.com/Vahor/typed-es/commit/e6bf8371dda2fd10871dc60210d43e8f1c66f960) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `nested` bucket aggregation

- [#257](https://github.com/Vahor/typed-es/pull/257) [`261d1ab`](https://github.com/Vahor/typed-es/commit/261d1ab2fc1e3476a1ba2d67328b77832907dba3) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `parent` bucket aggregation

- [#252](https://github.com/Vahor/typed-es/pull/252) [`da1a3aa`](https://github.com/Vahor/typed-es/commit/da1a3aa9525de9e1b2b78761d6d731cfbe14385b) Thanks [@Vahor](https://github.com/Vahor)! - feat: add support for `children` bucket aggregation

- [#253](https://github.com/Vahor/typed-es/pull/253) [`4497ab0`](https://github.com/Vahor/typed-es/commit/4497ab09c5b3d8cc7e40b8d668d3a8990dd4f7c2) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `filter` bucket aggregation

## 0.0.31

### Patch Changes

- [#211](https://github.com/Vahor/typed-es/pull/211) [`c929cb1`](https://github.com/Vahor/typed-es/commit/c929cb142f0afe3177e991131f8937a87d12cc9f) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `adjacency_matrix` bucket aggregation

- [#213](https://github.com/Vahor/typed-es/pull/213) [`7644388`](https://github.com/Vahor/typed-es/commit/7644388089ee62721445287202e70cc93e7c7301) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `auto_date_histogram` bucket aggregation.

## 0.0.30

### Patch Changes

- [#209](https://github.com/Vahor/typed-es/pull/209) [`8d63b1e`](https://github.com/Vahor/typed-es/commit/8d63b1ea7b43551522cc56c8507853b151bd4c4b) Thanks [@Vahor](https://github.com/Vahor)! - Replace `never` with `undefined` for query option results

## 0.0.29

### Patch Changes

- [`5587c62`](https://github.com/Vahor/typed-es/commit/5587c627c1b1d0eaacc6c558a2a6a4025a78b738) Thanks [@Vahor](https://github.com/Vahor)! - simplify sort check

## 0.0.28

### Patch Changes

- [#205](https://github.com/Vahor/typed-es/pull/205) [`359bbce`](https://github.com/Vahor/typed-es/commit/359bbce181ec0ce7d0eed498987978e86cb23567) Thanks [@Vahor](https://github.com/Vahor)! - Enforce type of `hits[number].sort` based on the query `sort` parameter

## 0.0.27

### Patch Changes

- [#193](https://github.com/Vahor/typed-es/pull/193) [`2c384e7`](https://github.com/Vahor/typed-es/commit/2c384e72cfb251476e62e0909370a6037fb5fbfe) Thanks [@dependabot](https://github.com/apps/dependabot)! - Bump @biomejs/biome from 2.2.2 to 2.2.4

- [#195](https://github.com/Vahor/typed-es/pull/195) [`8027533`](https://github.com/Vahor/typed-es/commit/802753347b2b4fbc5e765560e129c9dd1953e949) Thanks [@dependabot](https://github.com/apps/dependabot)! - Bump @changesets/cli from 2.29.6 to 2.29.7

- [#196](https://github.com/Vahor/typed-es/pull/196) [`7608fdb`](https://github.com/Vahor/typed-es/commit/7608fdbbf0fcf7cbf070ceab2914bcc8189bd8e8) Thanks [@dependabot](https://github.com/apps/dependabot)! - Bump pkg-pr-new from 0.0.57 to 0.0.60

- [#198](https://github.com/Vahor/typed-es/pull/198) [`d1dabd7`](https://github.com/Vahor/typed-es/commit/d1dabd75e1f7f16b70a2d20aed74b0381cc31132) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `significant_text` bucket aggregation

- [#199](https://github.com/Vahor/typed-es/pull/199) [`6e5d109`](https://github.com/Vahor/typed-es/commit/6e5d1098c3c43435fa478befabc4cb200998326a) Thanks [@Vahor](https://github.com/Vahor)! - add support for `sampler` bucket agg

## 0.0.26

### Patch Changes

- [#185](https://github.com/Vahor/typed-es/pull/185) [`f67bff3`](https://github.com/Vahor/typed-es/commit/f67bff333027b55bd4b5d0957b4421d0350c8289) Thanks [@Vahor](https://github.com/Vahor)! - Reduce requirements on SearchRequest type - In results if the type of any field except `_source`, `aggs`, `aggregations`, `index`, `fields`, `track_total_hits` or `rest_total_hits_as_int` is invalid or impossible to detect (any/unknown/complex union) ; the output type will still be correctly infered.

## 0.0.25

### Patch Changes

- [#164](https://github.com/Vahor/typed-es/pull/164) [`6efcd00`](https://github.com/Vahor/typed-es/commit/6efcd0065d08753baf5e39ab309e407990255cb9) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `cartesian_centroid` metric aggregation.

- [#180](https://github.com/Vahor/typed-es/pull/180) [`65eef16`](https://github.com/Vahor/typed-es/commit/65eef165490e6f72a69de46b8d22d4e4651cf11e) Thanks [@Vahor](https://github.com/Vahor)! - nullable properties result in never type in output

- [#166](https://github.com/Vahor/typed-es/pull/166) [`b8b1e75`](https://github.com/Vahor/typed-es/commit/b8b1e7543fe9f10033a1ece13968f6113e7531c4) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `variable_width_histogram` bucket aggregation.

## 0.0.24

### Patch Changes

- [#156](https://github.com/Vahor/typed-es/pull/156) [`a7dd54d`](https://github.com/Vahor/typed-es/commit/a7dd54d4fd6f620a5687b6f456786d08ef13b643) Thanks [@Vahor](https://github.com/Vahor)! - fix: parse Query passed in `asyncSearch.submit` method

## 0.0.23

### Patch Changes

- [#151](https://github.com/Vahor/typed-es/pull/151) [`05a000e`](https://github.com/Vahor/typed-es/commit/05a000ee3a2ddd9d771f1e292ecd0b50f1c6e6ff) Thanks [@Vahor](https://github.com/Vahor)! - fix: missing promise

## 0.0.22

### Patch Changes

- [#140](https://github.com/Vahor/typed-es/pull/140) [`3cd3301`](https://github.com/Vahor/typed-es/commit/3cd3301786bf20f35888292ab90e9bf140e0542b) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `rate` metric aggregation.

- [#141](https://github.com/Vahor/typed-es/pull/141) [`b9b286b`](https://github.com/Vahor/typed-es/commit/b9b286b0ce1b4c1111c2801dd40bedfaf35a5de2) Thanks [@Vahor](https://github.com/Vahor)! - Add `matrix_stats` metrics aggregation.

- [#138](https://github.com/Vahor/typed-es/pull/138) [`5f982e1`](https://github.com/Vahor/typed-es/commit/5f982e1a1514163495290da614b95cd3b08812e9) Thanks [@Vahor](https://github.com/Vahor)! - Add `weighted_avg` metric aggregation.

- [#136](https://github.com/Vahor/typed-es/pull/136) [`c40559f`](https://github.com/Vahor/typed-es/commit/c40559f9d475203ac87f371915784e285e95fc0a) Thanks [@Vahor](https://github.com/Vahor)! - Add `boxplot` metric aggregation.

- [#149](https://github.com/Vahor/typed-es/pull/149) [`f477199`](https://github.com/Vahor/typed-es/commit/f4771991e5e005089db66d738d1c7c3f98fdc601) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `asyncSearch.submit` method.

- [#148](https://github.com/Vahor/typed-es/pull/148) [`f25ed29`](https://github.com/Vahor/typed-es/commit/f25ed299a1138795404b47cb4495aac2fe9257a3) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `asyncSearch.get` method.

## 0.0.21

### Patch Changes

- [#124](https://github.com/Vahor/typed-es/pull/124) [`560feb3`](https://github.com/Vahor/typed-es/commit/560feb3f53d8df1035e30935a6e70e9ba2393a62) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `geohex_grid` bucket aggregation

- [#121](https://github.com/Vahor/typed-es/pull/121) [`d83adbc`](https://github.com/Vahor/typed-es/commit/d83adbc6b88583d184b69c9c840d5bd682a047a1) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `geotile_grid` bucket agg

- [#127](https://github.com/Vahor/typed-es/pull/127) [`76ce0c8`](https://github.com/Vahor/typed-es/commit/76ce0c8fc6aefce89be7af6a4e8857ef65bd960f) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `ip_prefix` bucket aggregation.

- [#126](https://github.com/Vahor/typed-es/pull/126) [`91c06c3`](https://github.com/Vahor/typed-es/commit/91c06c364f0e349cac4ff44c010c31c15f4c8982) Thanks [@Vahor](https://github.com/Vahor)! - Add `ip_range` bucket agg support.

## 0.0.20

### Patch Changes

- [#113](https://github.com/Vahor/typed-es/pull/113) [`e9e8f2b`](https://github.com/Vahor/typed-es/commit/e9e8f2be8483a0ccbcca8b0997de4ea36c00691f) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `median_absolute_deviation` aggregation.

- [#114](https://github.com/Vahor/typed-es/pull/114) [`b814619`](https://github.com/Vahor/typed-es/commit/b814619983789e24c371589779cb1ecb0e8455c5) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `string_stats` aggregation.

- [#111](https://github.com/Vahor/typed-es/pull/111) [`d4ca90b`](https://github.com/Vahor/typed-es/commit/d4ca90b98cbad93af9c3c6dcc5a8aea28a905eda) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `percentile_ranks` aggregation.

## 0.0.19

### Patch Changes

- [#109](https://github.com/Vahor/typed-es/pull/109) [`2e01516`](https://github.com/Vahor/typed-es/commit/2e015169bbfc562e72cfa8db69f68a2c9e215ec4) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `geo_line` aggregation

- [#110](https://github.com/Vahor/typed-es/pull/110) [`90a94dc`](https://github.com/Vahor/typed-es/commit/90a94dc8f677c8e5b190e55a7a87ddb05c6417c3) Thanks [@Vahor](https://github.com/Vahor)! - Add `percentiles` aggregations support.

- [#106](https://github.com/Vahor/typed-es/pull/106) [`0e2a57e`](https://github.com/Vahor/typed-es/commit/0e2a57e70ba1b08dfa70d3b05cd9a21093e8e874) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `geo_bounds` aggregations.

## 0.0.18

### Patch Changes

- [#101](https://github.com/Vahor/typed-es/pull/101) [`e3675bf`](https://github.com/Vahor/typed-es/commit/e3675bf21a9821dba8a5686a5459830919156ee1) Thanks [@Vahor](https://github.com/Vahor)! - Move `stats` aggregation in his own agg file

- [#103](https://github.com/Vahor/typed-es/pull/103) [`c342581`](https://github.com/Vahor/typed-es/commit/c3425810f994119e60bae0460f11019a5bfce3e1) Thanks [@Vahor](https://github.com/Vahor)! - Add `extended_stats` aggregation support

- [#105](https://github.com/Vahor/typed-es/pull/105) [`66189a9`](https://github.com/Vahor/typed-es/commit/66189a9d99e2b4b90322e6c1925dd8bb67f4b878) Thanks [@Vahor](https://github.com/Vahor)! - Add `geo_centroid` aggregation support.

## 0.0.17

### Patch Changes

- [#88](https://github.com/Vahor/typed-es/pull/88) [`55a87b8`](https://github.com/Vahor/typed-es/commit/55a87b881d63035302fd7f5e7275823cd0d73398) Thanks [@Vahor](https://github.com/Vahor)! - Using an invalid field in an aggregation will now cause an "error" instead of returning unknown of assuming "number".

  For example, with this index:

  ```typescript
  type Indexes = {
    index_name: {
      score: number;
    };
  };
  ```

  When requesting

  ```typescript
  {
  			aggs: {
  				min_value: {
  					min: {
  						field: "price",
  					},
  				},
  			},
  }
  ```

  You'll get:

  ```typescript
  {
  aggregations: {
      min_value: {
          message: `Field 'price' cannot be used in aggregation on 'index_name'`;
          aggregation: {
              min: {
                  field: "price",
              },
          };
      }
  }
  ```

- [#85](https://github.com/Vahor/typed-es/pull/85) [`423714f`](https://github.com/Vahor/typed-es/commit/423714fbfcd20b845c000e16b96e2c237c20fc2f) Thanks [@Vahor](https://github.com/Vahor)! - Add `unknown` types to custom fields.

  Custom object properties are not supported. This only works on leaf types.
  Example:

  ```typescript
  type Index = {
    index_name: {
      name: string;
      object: {
        nested: number;
      };
    };
  };
  ```

  With an Elasticsearch mapping like:

  ```json
  {
      "properties": {
          "name": {
              "type": "text",
              "fields": {
                  "keyword": {
                      "type": "keyword"
                  }
              }
          }
              ...
      }
  }
  ```

  You can now request

  ```typescript
  _source: [
    "name.keyword",
    "object.nested.something",
    "invalid",
    "object.variant",
  ];
  ```

  and the output will be:

  ```typescript
  { name: unknown, object: { nested: unknown} }
  ```

  As `invalid` is not a valid field, it will be ignored.
  And as `object` is an object, `variant` can't be a valid field on it. (only leaf types can have custom variants)

## 0.0.16

### Patch Changes

- [#79](https://github.com/Vahor/typed-es/pull/79) [`4d783a7`](https://github.com/Vahor/typed-es/commit/4d783a71ebeafe73c36c46be7578e66a8b20de40) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `range` aggregation

- [#84](https://github.com/Vahor/typed-es/pull/84) [`b11c57e`](https://github.com/Vahor/typed-es/commit/b11c57ee5c50b73f109cdeecfdfa7fd85b43ecf9) Thanks [@Vahor](https://github.com/Vahor)! - Add `keyed` option support on `date_histogram` aggregation

- [#81](https://github.com/Vahor/typed-es/pull/81) [`7226880`](https://github.com/Vahor/typed-es/commit/72268805a7a2320552222d08f222585198173c84) Thanks [@Vahor](https://github.com/Vahor)! - Add support for the `histogram` aggregation based on the [Elasticsearch histogram aggregation docs](https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-histogram-aggregation)

- [#82](https://github.com/Vahor/typed-es/pull/82) [`38d655b`](https://github.com/Vahor/typed-es/commit/38d655bd0f38276462caa6f41532368144016f1d) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `date_range` agg based on https://elastic.co/docs/reference/aggregations/search-aggregations-bucket-daterange-aggregation

## 0.0.15

### Patch Changes

- [#75](https://github.com/Vahor/typed-es/pull/75) [`971cefb`](https://github.com/Vahor/typed-es/commit/971cefb33df88ae9ff8eba7a4ff1df5985e11440) Thanks [@Vahor](https://github.com/Vahor)! - Add `filters` aggregation based on https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-filters-aggregation.

## 0.0.14

### Patch Changes

- [#73](https://github.com/Vahor/typed-es/pull/73) [`294dc14`](https://github.com/Vahor/typed-es/commit/294dc148be9d97b65625ab871ee9d1da4cba8328) Thanks [@Vahor](https://github.com/Vahor)! - set type of invalid field to `unknown`

  `field.keyword` now gives `field: unknown` in the output
  `invalid` gives `invalid: unknown` in the output

  Valid fields and nested valid fields still give the correct type

- [#71](https://github.com/Vahor/typed-es/pull/71) [`c7db764`](https://github.com/Vahor/typed-es/commit/c7db764e215a237750979e2aad35b2b425048562) Thanks [@Vahor](https://github.com/Vahor)! - `field` and `docvalues_fields` should only return leaf types

## 0.0.13

### Patch Changes

- [#63](https://github.com/Vahor/typed-es/pull/63) [`31e63d3`](https://github.com/Vahor/typed-es/commit/31e63d3e496afaf2acf81e761859d4cbab77e454) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `top_metrics` agg

- [#61](https://github.com/Vahor/typed-es/pull/61) [`da81d18`](https://github.com/Vahor/typed-es/commit/da81d188ad1e2307dfd6a60ff02ef93c81d9af5e) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `scripted_metric` agg

## 0.0.12

### Patch Changes

- [#55](https://github.com/Vahor/typed-es/pull/55) [`2a7c602`](https://github.com/Vahor/typed-es/commit/2a7c60206854ea7a2f7daf2e1878dd3ee77f932d) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `fields` key in query

- [#56](https://github.com/Vahor/typed-es/pull/56) [`9076363`](https://github.com/Vahor/typed-es/commit/907636352de06c05716a2c3698514861892fc64e) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `docvalue_fields`

- [#49](https://github.com/Vahor/typed-es/pull/49) [`5bb7d36`](https://github.com/Vahor/typed-es/commit/5bb7d366b57561a7a00265562447ec125bbcefd2) Thanks [@Vahor](https://github.com/Vahor)! - fix `top_hits` agg output type

- [#52](https://github.com/Vahor/typed-es/pull/52) [`4f4c1b7`](https://github.com/Vahor/typed-es/commit/4f4c1b77af17d384f7ea867ffe258bd8957907e8) Thanks [@Vahor](https://github.com/Vahor)! - add `value_as_string?: string` in every agg function

## 0.0.11

### Patch Changes

- [#43](https://github.com/Vahor/typed-es/pull/43) [`72eb350`](https://github.com/Vahor/typed-es/commit/72eb3505f90529fcb32168f3e81d2d886ca7576e) Thanks [@Vahor](https://github.com/Vahor)! - Add support for generic functions in aggregations.

  Check tests in `tests/aggregations/function.test.ts` for examples.
  To make the generic function work you'll need to add `as const` in the conditional part.

- [#41](https://github.com/Vahor/typed-es/pull/41) [`fb3bfe3`](https://github.com/Vahor/typed-es/commit/fb3bfe36c74f039277eda137a42628eae58366d9) Thanks [@Vahor](https://github.com/Vahor)! - improve leaf type detection

## 0.0.10

### Patch Changes

- [#38](https://github.com/Vahor/typed-es/pull/38) [`8169fc9`](https://github.com/Vahor/typed-es/commit/8169fc95d3cc692910c6f78849171e91fced0bb4) Thanks [@Vahor](https://github.com/Vahor)! - add `top_hits` aggregation

## 0.0.9

### Patch Changes

- [`5868cb3`](https://github.com/Vahor/typed-es/commit/5868cb323b34b49798348beee0294e44bb983826) Thanks [@Vahor](https://github.com/Vahor)! - Add type to `after_key` and `key` in aggregation result/bucket when using composite

## 0.0.8

### Patch Changes

- [#32](https://github.com/Vahor/typed-es/pull/32) [`d591ad6`](https://github.com/Vahor/typed-es/commit/d591ad6cd4ccdb851757642fb948746d0edf693f) Thanks [@Vahor](https://github.com/Vahor)! - make aggregations field in output non nullable if present in query

## 0.0.7

### Patch Changes

- [#28](https://github.com/Vahor/typed-es/pull/28) [`fc536a0`](https://github.com/Vahor/typed-es/commit/fc536a08273c13d463846c4a7c59cbee87c52981) Thanks [@Vahor](https://github.com/Vahor)! - split files, should not cause any issues

## 0.0.6

### Patch Changes

- [#23](https://github.com/Vahor/typed-es/pull/23) [`d1ee874`](https://github.com/Vahor/typed-es/commit/d1ee8740a30018ca6a6d9ae01388b5c071cd734f) Thanks [@Vahor](https://github.com/Vahor)! - add support for nested fields

  Note: current goal is to support nested fields in `_source`, aggregations can work but not guaranteed

## 0.0.5

### Patch Changes

- [#17](https://github.com/Vahor/typed-es/pull/17) [`ddaa347`](https://github.com/Vahor/typed-es/commit/ddaa3471b236d664d4ec8d8d1e78849ad0dfb7a7) Thanks [@Vahor](https://github.com/Vahor)! - handle `rest_total_hits_as_int` option

- [#20](https://github.com/Vahor/typed-es/pull/20) [`a3e8154`](https://github.com/Vahor/typed-es/commit/a3e815424582f9b7bd067814a826a22267509a4b) Thanks [@Vahor](https://github.com/Vahor)! - Add support for `includes` and `excludes` (and singular version) in `_source`

- [#20](https://github.com/Vahor/typed-es/pull/20) [`a3e8154`](https://github.com/Vahor/typed-es/commit/a3e815424582f9b7bd067814a826a22267509a4b) Thanks [@Vahor](https://github.com/Vahor)! - Add support for wildcards in `_source`

## 0.0.4

### Patch Changes

- [#13](https://github.com/Vahor/typed-es/pull/13) [`84d07c6`](https://github.com/Vahor/typed-es/commit/84d07c66ac5e7fd39f5d39b625bcfd09ebdee8ce) Thanks [@Vahor](https://github.com/Vahor)! - handle `aggregations` as aggregation key (previously only `aggs`)

## 0.0.3

### Patch Changes

- [#10](https://github.com/Vahor/typed-es/pull/10) [`8b7f74a`](https://github.com/Vahor/typed-es/commit/8b7f74a2f9e37ff64175ff9b748cc99bc2a1a7f2) Thanks [@Vahor](https://github.com/Vahor)! - improve types of hits.total and hits.hits[number].\_source based on the query

## 0.0.2

### Patch Changes

- [#8](https://github.com/Vahor/typed-es/pull/8) [`d2cceca`](https://github.com/Vahor/typed-es/commit/d2cceca9ca53197a2eee2b329d9828c378c50857) Thanks [@Vahor](https://github.com/Vahor)! - allow "@elastic/elasticsearch" to be v8 or v9

## 0.0.1

### Patch Changes

- [`dfe44db`](https://github.com/Vahor/typed-es/commit/dfe44dbabca27b2b3c481d1a44c1c96f8c439173) Thanks [@Vahor](https://github.com/Vahor)! - trigger changeset

- [`388735f`](https://github.com/Vahor/typed-es/commit/388735f0dd3b8dfc5ba529927317c272de4b6578) Thanks [@Vahor](https://github.com/Vahor)! - initialize project
