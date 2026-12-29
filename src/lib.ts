import type { estypes } from "@elastic/elasticsearch";
import type * as Bucket from "./aggregations/bucket";
import type * as Metric from "./aggregations/metrics";
import type * as Pipeline from "./aggregations/pipeline";
import type { BucketPathKey } from "./types/bucket-path-key";
import type {
	AnyString,
	ArrayItem,
	DeepPickPaths,
	IsNever,
	IsOptional,
	IsStringLiteral,
	Optional,
	RArray,
	ReadonlyRequest,
	ToString,
} from "./types/helpers";
import type {
	DotNotationLeaf,
	JoinKeys,
	RecursiveDotNotation,
	RemoveLastDot,
} from "./types/object-to-dot-notation";
import type {
	FieldsOutputForSchema,
	MergeFieldsOutputEntries,
} from "./types/output-fields";
import type {
	ExcludeQuerySource,
	ExtractQueryFields,
	ExtractQuerySource,
	PartialSource,
} from "./types/requested-fields";
import type {
	InverseWildcardSearch,
	WildcardSearch,
} from "./types/wildcard-search";

type AllIndex = "_all";
export type ElasticsearchIndex<Indexes extends ElasticsearchIndexes> =
	| Extract<keyof Indexes, string>
	| AllIndex
	| RArray<Extract<keyof Indexes, string>>;

/**
 * List field paths for an index, using dot notation for nested objects.
 *
 * @template Index - The index name
 * @template Indexes - Your Elasticsearch index definitions
 * @template OnlyLeaf - Set to `true` to exclude parent objects.
 * @template AllowVariants - Include variants like `name.keyword` when `true`.
 *
 * @example
 * ```typescript
 * import type { PossibleFields } from "@vahor/typed-es";
 *
 * type Indexes = {
 *   "products": {
 *     info: {
 *       name: string;
 *       price: number;
 *     }
 *   }
 * };
 *
 * type Fields = PossibleFields<"products", Indexes>;
 * //   ^? "info" | "info.name" | "info.price"
 * type Leaves = PossibleFields<"products", Indexes, true>;
 * //   ^? "info.name" | "info.price"
 * ```
 */
export type PossibleFields<
	Index,
	Indexes extends ElasticsearchIndexes,
	OnlyLeaf = false,
	AllowVariants = false,
> = Index extends AllIndex
	? {
			[K in Extract<keyof Indexes, string>]: PossibleFields<
				K,
				Indexes,
				OnlyLeaf,
				AllowVariants
			>;
		}[Extract<keyof Indexes, string>]
	: Index extends keyof Indexes
		?
				| JoinKeys<Indexes[Index], OnlyLeaf>
				| (AllowVariants extends true
						? `${JoinKeys<Indexes[Index], true>}.${string}`
						: never)
		: never;

/**
 * Suggest leaf fields and variants for an aggregation. Use `satisfies`
 * to check a field name while keeping its literal type.
 *
 * @example Select a field from a nested object
 * ```typescript
 * import type { AggregationField } from "@vahor/typed-es";
 *
 * type Indexes = { products: { info: { name: string } } };
 * const field = "info.name" satisfies AggregationField<"products", Indexes>;
 * ```
 */
export type AggregationField<
	Index,
	Indexes extends ElasticsearchIndexes,
> = PossibleFields<Index, Indexes, true, true>;

export type CanBeUsedInAggregation<
	Field extends string,
	Index extends string,
	E extends ElasticsearchIndexes,
> =
	IsStringLiteral<Field> extends false
		? true
		: Field extends AggregationField<Index, E>
			? true
			: false;

/**
 * The inferred aggregation result when a field is missing from the index
 * or points to a parent object. Use {@link AggregationField} to find a leaf
 * field. Hover over the aggregation to read the diagnostic.
 *
 * @example Check an unknown field
 * ```typescript
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type Indexes = { products: { name: string } };
 * declare const client: TypedClient<Indexes>;
 * const query = typedEs(client, {
 *   index: "products",
 *   aggs: { by_brand: { terms: { field: "brand" } } },
 * });
 *
 * type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
 * type Message = Result["aggregations"]["by_brand"];
 * //   ^? "Unknown or non-leaf field 'brand' in 'products'."
 * ```
 */
export type InvalidFieldInAggregation<
	Field extends string,
	Index extends string,
	_Aggregation,
> = `Unknown or non-leaf field '${Field}' in '${Index}'.`;

type FieldTypeName<T> = T extends string
	? "string"
	: T extends number
		? "number"
		: T extends boolean
			? "boolean"
			: T extends Date
				? "Date"
				: T extends readonly (infer Element)[]
					? `${FieldTypeName<Element>}[]`
					: ToString<T>;

/**
 * The inferred aggregation result when the field exists but its type is
 * incompatible with the aggregation. The diagnostic names the actual and
 * required field types.
 *
 * @example Check the input to `avg`
 * ```typescript
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type Indexes = { products: { name: string; price: number } };
 * declare const client: TypedClient<Indexes>;
 * const query = typedEs(client, {
 *   index: "products",
 *   aggs: { avg_name: { avg: { field: "name" } } },
 * });
 *
 * type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
 * type Message = Result["aggregations"]["avg_name"];
 * //   ^? "Field 'name' on index 'products' has type 'string' but aggregation requires 'number'"
 * ```
 */
export type InvalidFieldTypeInAggregation<
	Field extends string,
	Index extends string,
	_Aggregation,
	Got,
	Expected,
> = `Field '${Field}' on index '${Index}' has type '${FieldTypeName<Got>}' but aggregation requires '${FieldTypeName<Expected>}'`;

/**
 * The inferred aggregation result when an option falls outside the
 * supported values. The diagnostic includes the option and its allowed range.
 *
 * @example Check the precision of a `geohash_grid`
 * ```typescript
 * import { type TypedClient, typedEs } from "@vahor/typed-es";
 *
 * type Indexes = { products: { location: string } };
 * declare const client: TypedClient<Indexes>;
 * const query = typedEs(client, {
 *   index: "products",
 *   aggs: { grid: { geohash_grid: { field: "location", precision: 15 } } },
 * });
 *
 * type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
 * type Message = Result["aggregations"]["grid"];
 * //   ^? "Property 'precision' expects an integer from 1 to 12, got 15"
 * ```
 */
export type InvalidPropertyTypeInAggregation<
	PropertyName extends string,
	_Aggregation,
	Got,
	Expected,
	ExpectedLabel extends string = ToString<Expected>,
> = `Property '${PropertyName}' expects ${ExpectedLabel}, got ${ToString<Got>}`;

export type PossibleFieldsWithWildcards<
	Index,
	Indexes extends ElasticsearchIndexes,
	OnlyLeaf = false,
> = PossibleFields<Index, Indexes, OnlyLeaf> | AnyString;

export type {
	InvalidSourceField,
	ValidateTypedSearchRequest,
} from "./types/source-validation";

export type TypeOfField<
	Field extends string,
	Indexes extends ElasticsearchIndexes,
	Index extends string,
> = Index extends AllIndex
	? {
			[K in Extract<keyof Indexes, string>]: RecursiveDotNotation<
				Indexes[K],
				Field
			>;
		}[Extract<keyof Indexes, string>]
	: Index extends keyof Indexes
		? RecursiveDotNotation<Indexes[Index], Field>
		: never;

type RequestedIndexValue<Index> = Index extends string
	? Index
	: Index extends RArray<infer I extends string>
		? I
		: never;

export type RequestedIndex<Query> = "index" extends keyof Query
	? RequestedIndexValue<NonNullable<Query["index"]>>
	: never;

export type HasOption<
	Query extends SearchRequest,
	Option extends keyof Query,
	V = unknown,
> = Query[Option] extends V ? true : false;

export type ExtractAggsKey<Query extends SearchRequest> =
	ExtractAggs<Query> extends Record<infer K, unknown>
		? K extends string
			? K
			: never
		: never;

type KeysOfUnion<T> = T extends unknown ? keyof T : never;

type ObjectKeysWithSpecificKeys<T, TargetKeys extends string> = {
	[k in keyof T]-?: Extract<KeysOfUnion<T[k]>, TargetKeys> extends never
		? never
		: k;
}[keyof T];

export type NextAggsParentKey<
	Query extends Record<string, unknown>,
	Aggs = ExtractAggs<Query>,
	Outputs = AggregationOutputMap<
		SearchRequest,
		Query,
		ElasticsearchIndexes,
		string,
		never
	>,
> = ObjectKeysWithSpecificKeys<Aggs, keyof Outputs & string>;

type AggregationOutputMap<
	BaseQuery extends SearchRequest,
	Query extends Record<string, unknown>,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = {
	// Only aggregations that add entries to the response belong here.
	// Bucket aggregations
	adjacency_matrix: Bucket.AdjacencyMatrix<BaseQuery, E, Index, Agg>;
	auto_date_histogram: Bucket.AutoDateHistogram<BaseQuery, E, Index, Agg>;
	categorize_text: Bucket.CategorizeText<BaseQuery, E, Index, Agg>;
	children: Bucket.Children<BaseQuery, E, Index, Agg>;
	composite: Bucket.Composite<BaseQuery, E, Index, Agg>;
	date_histogram: Bucket.DateHistogram<BaseQuery, E, Index, Agg>;
	date_range: Bucket.DateRange<BaseQuery, E, Index, Agg>;
	diversified_sampler: Bucket.DiversifiedSampler<BaseQuery, E, Index, Agg>;
	filter: Bucket.Filter<BaseQuery, E, Index, Agg>;
	filters: Bucket.Filters<BaseQuery, E, Index, Agg>;
	frequent_item_sets: Bucket.FrequentItemSets<BaseQuery, E, Index, Agg>;
	geohash_grid: Bucket.GeoHashGrid<BaseQuery, E, Index, Agg>;
	geohex_grid: Bucket.GeoHexGrid<BaseQuery, E, Index, Agg>;
	geotile_grid: Bucket.GeoTileGrid<BaseQuery, E, Index, Agg>;
	histogram: Bucket.Histogram<BaseQuery, E, Index, Agg>;
	ip_prefix: Bucket.IpPrefix<BaseQuery, E, Index, Agg>;
	ip_range: Bucket.IpRange<BaseQuery, E, Index, Agg>;
	parent: Bucket.Parent<BaseQuery, E, Index, Agg>;
	global: Bucket.Global<BaseQuery, E, Index, Agg>;
	missing: Bucket.Missing<BaseQuery, E, Index, Agg>;
	nested: Bucket.Nested<BaseQuery, E, Index, Agg>;
	range: Bucket.Range<BaseQuery, E, Index, Agg>;
	random_sampler: Bucket.RandomSampler<BaseQuery, E, Index, Agg>;
	sampler: Bucket.Sampler<BaseQuery, E, Index, Agg>;
	significant_text: Bucket.SignificantText<BaseQuery, E, Index, Agg>;
	significant_terms: Bucket.SignificantTerms<BaseQuery, E, Index, Agg>;
	terms: Bucket.Terms<BaseQuery, E, Index, Agg>;
	time_series: Bucket.TimeSeries<BaseQuery, E, Index, Agg>;
	rare_terms: Bucket.RareTerms<BaseQuery, E, Index, Agg>;
	multi_terms: Bucket.MultiTerms<BaseQuery, E, Index, Agg>;
	variable_width_histogram: Bucket.VariableWidthHistogram<
		BaseQuery,
		E,
		Index,
		Agg
	>;
	reverse_nested: Bucket.ReverseNested<BaseQuery, E, Index, Agg>;
	// Metric aggregations
	boxplot: Metric.Boxplot<E, Index, Agg>;
	cartesian_bounds: Metric.CartesianBounds<E, Index, Agg>;
	cartesian_centroid: Metric.CartesianCentroid<E, Index, Agg>;
	extended_stats: Metric.ExtendedStats<E, Index, Agg>;
	value_count: Metric.Function<E, Index, Agg>;
	cardinality: Metric.Function<E, Index, Agg>;
	sum: Metric.Function<E, Index, Agg>;
	avg: Metric.Function<E, Index, Agg>;
	max: Metric.Function<E, Index, Agg>;
	min: Metric.Function<E, Index, Agg>;
	geo_bounds: Metric.GeoBounds<E, Index, Agg>;
	geo_centroid: Metric.GeoCentroid<E, Index, Agg>;
	geo_line: Metric.GeoLine<E, Index, Agg>;
	matrix_stats: Metric.MatrixStats<E, Index, Agg>;
	median_absolute_deviation: Metric.MedianAbsoluteDeviation<E, Index, Agg>;
	percentiles: Metric.Percentiles<E, Index, Agg>;
	percentile_ranks: Metric.PercentileRanks<E, Index, Agg>;
	rate: Metric.Rate<E, Index, Agg>;
	scripted_metric: Metric.ScriptedMetric<Agg>;
	stats: Metric.Stats<E, Index, Agg>;
	string_stats: Metric.StringStats<E, Index, Agg>;
	t_test: Metric.TTest<E, Index, Agg>;
	top_hits: Metric.TopHits<BaseQuery, E, Index, Agg>;
	top_metrics: Metric.TopMetrics<E, Index, Agg>;
	weighted_avg: Metric.WeightedAvg<E, Index, Agg>;
	// Pipeline aggregations
	avg_bucket: Pipeline.AvgBucket<Agg>;
	bucket_correlation: Pipeline.BucketCorrelation<Agg>;
	bucket_count_ks_test: Pipeline.BucketCountKSTest<Agg>;
	bucket_script: Pipeline.BucketScript<Agg>;
	change_point: Pipeline.ChangePoint<BaseQuery, Query, E, Index, Agg>;
	cumulative_cardinality: Pipeline.CumulativeCardinality<Agg>;
	cumulative_sum: Pipeline.CumulativeSum<Agg>;
	derivative: Pipeline.Derivative<Agg>;
	extended_stats_bucket: Pipeline.ExtendedStatsBucket<Agg>;
	inference: Pipeline.Inference<Agg>;
	max_bucket: Pipeline.MaxBucket<
		Agg,
		BucketPathKey<ExtractAggs<Query>, E, Index, Agg>
	>;
	min_bucket: Pipeline.MinBucket<
		Agg,
		BucketPathKey<ExtractAggs<Query>, E, Index, Agg>
	>;
	moving_fn: Pipeline.MovingFunction<Agg>;
	moving_percentiles: Pipeline.MovingPercentiles<
		ExtractAggs<Query>,
		E,
		Index,
		Agg
	>;
	normalize: Pipeline.Normalize<Agg>;
	percentiles_bucket: Pipeline.PercentilesBucket<Agg>;
	serial_diff: Pipeline.SerialDiff<Agg>;
	stats_bucket: Pipeline.StatsBucket<Agg>;
	sum_bucket: Pipeline.SumBucket<Agg>;
};

type WithAggregationMetadata<Result, Meta> = Result extends string | undefined
	? Result
	: Result & { meta: Meta };

type AggregationResults<Agg, Outputs> = {
	[K in keyof Outputs]: Agg extends undefined
		? undefined
		: Agg extends { meta: infer Meta }
			? WithAggregationMetadata<Outputs[K], Meta>
			: Outputs[K];
};

export type AggregationOutput<
	BaseQuery extends SearchRequest,
	Query extends Record<string, unknown>,
	E extends ElasticsearchIndexes,
	CurrentAggregationKey extends keyof ExtractAggs<Query>,
	Index extends string = RequestedIndex<Query>,
	Agg = ExtractAggs<Query>[CurrentAggregationKey],
	// NOTE: Only distribute the output map when a branch adds metadata or is absent.
	Outputs = IsNever<Extract<Agg, { meta: unknown } | undefined>> extends true
		? AggregationOutputMap<BaseQuery, Query, E, Index, Agg>
		: Agg extends unknown
			? AggregationResults<
					Agg,
					AggregationOutputMap<BaseQuery, Query, E, Index, Agg>
				>
			: never,
	Key extends keyof Outputs = Extract<KeysOfUnion<Agg>, keyof Outputs>,
> = IsNever<CurrentAggregationKey> extends true ? never : Outputs[Key];

export type AggregationOutputs<
	BaseQuery extends SearchRequest,
	Query extends Record<string, unknown>,
	E extends ElasticsearchIndexes,
	Index extends string = RequestedIndex<Query>,
> =
	IsNever<ExtractAggs<Query>> extends true
		? never
		: {
				[K in NextAggsParentKey<Query> & string]: AggregationOutput<
					BaseQuery,
					Query,
					E,
					K,
					Index
				>;
			};

export type AppendSubAggs<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
> = Agg extends { aggs: unknown } | { aggregations: unknown }
	? AggregationOutputs<BaseQuery, Agg, E, Index>
	: {};

/**
 * The base type for defining your Elasticsearch index mappings.
 *
 * Each key names an index. Its value describes the documents in that index.
 *
 * @example
 * ```typescript
 * type MyIndexes = {
 *   "products": {
 *     id: number;
 *     name: string;
 *     price: number;
 *   };
 *   "orders": {
 *     order_id: string;
 *     product_id: number;
 *     quantity: number;
 *   };
 * };
 * ```
 */
export type ElasticsearchIndexes = Record<string, Record<string, unknown>>;

// NOTE: Integer totals use `-1` when Elasticsearch skips hit counting.
type HitTotal<Track, AsInt> = AsInt extends true
	? Track extends false
		? -1
		: number
	: Track extends false
		? undefined
		: estypes.SearchTotalHits;

export type QueryTotal<Query extends SearchRequest> = HitTotal<
	Query["track_total_hits"],
	Query["rest_total_hits_as_int"]
>;

type LeafFieldValue = DotNotationLeaf | ReadonlyArray<DotNotationLeaf>;

type IsParentKeyALeaf<
	K extends string,
	E extends ElasticsearchIndexes,
	Index extends string,
	ParentKey = RemoveLastDot<K>,
> = ParentKey extends string
	? IsNever<TypeOfField<ParentKey, E, Index>> extends true
		? false
		: TypeOfField<ParentKey, E, Index> extends LeafFieldValue
			? true
			: false
	: false;

type DeepPickFieldsForAllIndex<
	E extends ElasticsearchIndexes,
	Paths extends string,
> = {
	[K in Extract<keyof E, string>]: Extract<
		Paths,
		PossibleFields<K, E>
	> extends never
		? {}
		: DeepPickPaths<E[K], Extract<Paths, PossibleFields<K, E>>>;
}[Extract<keyof E, string>];

type DeepPickPathsForIndex<
	E extends ElasticsearchIndexes,
	Index extends string,
	Paths extends string,
> = Paths extends string
	? IsNever<TypeOfField<Paths, E, Index>> extends false
		? Paths
		: IsParentKeyALeaf<Paths, E, Index> extends true
			? Paths
			: never
	: never;

type DeepPickFieldsForIndex<
	E extends ElasticsearchIndexes,
	Index extends string,
	Paths extends string,
> = Index extends AllIndex
	? [Paths] extends [PossibleFields<Index, E>]
		? [PossibleFields<Index, E>] extends [Paths]
			? E[Extract<keyof E, string>]
			: DeepPickFieldsForAllIndex<E, Paths>
		: DeepPickFieldsForAllIndex<E, Paths>
	: Index extends keyof E
		? DeepPickPaths<E[Index], DeepPickPathsForIndex<E, Index, Paths>>
		: never;

type FieldVariantFields<
	E extends ElasticsearchIndexes,
	Index extends string,
	PossibleFieldPaths,
	RequestedFields,
> =
	InverseWildcardSearch<PossibleFieldPaths, RequestedFields> extends infer Field
		? Field extends string
			? IsParentKeyALeaf<Field, E, Index> extends true
				? Field
				: never
			: never
		: never;

type FieldsOutputForIndex<
	E extends ElasticsearchIndexes,
	Index extends string,
	Field extends string,
	Value,
> = Index extends AllIndex
	? {
			[K in Extract<keyof E, string>]: FieldsOutputForSchema<
				E[K],
				Field,
				Value
			>;
		}[Extract<keyof E, string>]
	: Index extends keyof E
		? FieldsOutputForSchema<E[Index], Field, Value>
		: Record<Field, Value>;

type FieldsOutputEntry<
	E extends ElasticsearchIndexes,
	Index extends string,
	Field extends string,
	VariantFields,
> = Field extends VariantFields
	? FieldsOutputForIndex<E, Index, Field, unknown[]>
	: FieldsOutputForIndex<
			E,
			Index,
			Field,
			Array<ArrayItem<TypeOfField<Field, E, Index>>>
		>;

type ElasticsearchFieldsResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	OutputFields,
	VariantFields,
	Field extends string = Extract<OutputFields, string>,
> =
	IsNever<Field> extends true
		? {}
		: MergeFieldsOutputEntries<
				Field extends string
					? FieldsOutputEntry<E, Index, Field, VariantFields>
					: never
			>;

type SourceResult<
	Query,
	E extends ElasticsearchIndexes,
	Index extends string,
	Fields,
	Paths,
	Document = Index extends AllIndex ? E[keyof E] : E[Index],
> = string extends Fields
	? PartialSource<Document>
	: DeepPickFieldsForIndex<
			{ [K in keyof E]: ExcludeQuerySource<Query, E[K]> },
			Index,
			Extract<Paths, string>
		>;

export type ElasticsearchOutputFields<
	QueryWithSource extends Partial<SearchRequest>,
	E extends ElasticsearchIndexes,
	Index extends string,
	Type extends "_source" | "fields",
	//
	RequestedFields = Type extends "_source"
		? ExtractQuerySource<
				QueryWithSource,
				E,
				Index,
				Index extends keyof E ? keyof E[Index] : PossibleFields<Index, E>
			>
		: ExtractQueryFields<QueryWithSource>,
	PossibleFieldPaths = PossibleFields<
		Index,
		E,
		Type extends "fields" ? true : false
	>,
	MatchedFields = WildcardSearch<PossibleFieldPaths, RequestedFields>,
	// NOTE: Keep variants like `field.keyword` when `field` is a leaf.
	VariantFields = FieldVariantFields<
		E,
		Index,
		PossibleFieldPaths,
		RequestedFields
	>,
	OutputFields = MatchedFields | VariantFields,
	Source = QueryWithSource["_source"],
> = Type extends "_source"
	? "_source" extends keyof QueryWithSource
		? Source extends false
			? undefined
			: Source extends true | undefined | readonly []
				? Index extends AllIndex
					? E[keyof E]
					: E[Index]
				: Source extends string
					? SourceResult<
							QueryWithSource,
							E,
							Index,
							Source,
							| WildcardSearch<PossibleFieldPaths, Source>
							| Extract<Source, PossibleFieldPaths>
						>
					: SourceResult<
							QueryWithSource,
							E,
							Index,
							RequestedFields,
							MatchedFields | Extract<RequestedFields, PossibleFieldPaths>
						>
		: Index extends AllIndex
			? E[keyof E]
			: E[Index]
	: Extract<"fields" | "docvalue_fields", keyof QueryWithSource> extends never
		? {}
		: ElasticsearchFieldsResult<E, Index, OutputFields, VariantFields>;

export type ExtractScriptFieldsKeys<Query extends SearchRequest> =
	Query extends {
		script_fields: infer S;
	}
		? S extends Record<string, { script: unknown }>
			? keyof S
			: never
		: never;

type RecursiveExtractHasChild<Q> =
	Q extends ReadonlyArray<infer I>
		? RecursiveExtractHasChild<I>
		: Q extends Record<string, unknown>
			? {
					[K in keyof Q]: K extends "has_child"
						? Q[K] extends {
								inner_hits: Optional<{ name: infer N extends string }>;
							}
							? { name: N; optional: IsOptional<Q[K]["inner_hits"]> }
							: Q[K] extends {
										inner_hits: Optional<unknown>;
										type: infer T extends string;
									}
								? { name: T; optional: IsOptional<Q[K]["inner_hits"]> }
								: never
						: RecursiveExtractHasChild<Q[K]>;
				}[keyof Q]
			: never;

export type ExtractHasChildInnerHitsKeys<Query extends SearchRequest> =
	Query extends { query: infer Q } ? RecursiveExtractHasChild<Q> : never;

export type InnerHitsQueryTotal<Query extends SearchRequest> = HitTotal<
	true,
	Query["rest_total_hits_as_int"]
>;

/**
 * Fields that are updated by this lib.
 */
export type OverwrittenSearchRequestFields =
	| "_source"
	| "aggs"
	| "aggregations"
	| "collapse"
	| "docvalue_fields"
	| "script_fields"
	| "fields"
	| "index"
	| "track_total_hits"
	| "rest_total_hits_as_int"
	| "sort"
	| "query"
	| "post_filter";

type SearchSourceRequest<Field extends string> =
	| Field
	| RArray<Field>
	| boolean
	| {
			exclude_vectors?: boolean;
			includes?: Field | RArray<Field>;
			include?: Field | RArray<Field>;
			excludes?: Field | RArray<Field>;
			exclude?: Field | RArray<Field>;
	  };

type SearchFieldsRequest<Field extends string> = RArray<
	Field | (Omit<estypes.QueryDslFieldAndFormat, "field"> & { field: Field })
>;

type SearchInnerHitsWithCollapse<Field extends string> = Omit<
	estypes.SearchInnerHits,
	"collapse"
> & {
	collapse?: SearchCollapseRequest<Field>;
};

type SearchCollapseRequest<Field extends string> = Omit<
	estypes.SearchFieldCollapse,
	"field" | "inner_hits" | "collapse"
> & {
	field: Field;
	inner_hits?:
		| SearchInnerHitsWithCollapse<Field>
		| RArray<SearchInnerHitsWithCollapse<Field>>;
	collapse?: SearchCollapseRequest<Field>;
};

type SearchSortFieldValue = estypes.FieldSort | estypes.SortOrder;

type SearchSortField<Field extends string> = {
	[K in Field]: {
		[P in K]: SearchSortFieldValue;
	};
}[Field];

type SearchSortRequest<Field extends string> =
	Field | SearchSortField<Field> | ReadonlyRequest<estypes.SortOptionsKeys>;

type SearchSort<
	Fields extends string,
	Sort = SearchSortRequest<Fields | "_score" | "_doc" | "_shard_doc">,
> = Sort | RArray<Sort>;

type TopMetricsValue = estypes.AggregationsTopMetricsValue & {
	missing?: estypes.AggregationsMissing;
};

type FormattableAggregations = {
	[K in
		| "boxplot"
		| "geo_line"
		| "matrix_stats"
		| "missing"
		| "rare_terms"
		| "significant_terms"
		| "string_stats"
		| "t_test"
		| "variable_width_histogram"]?: estypes.AggregationsAggregationContainer[K] & {
		format?: string;
	};
};

type SearchAggregationContainer = Omit<
	estypes.AggregationsAggregationContainer,
	| "aggs"
	| "aggregations"
	| "categorize_text"
	| "top_metrics"
	| "percentiles_bucket"
	| "moving_fn"
	| "multi_terms"
	| keyof FormattableAggregations
> &
	FormattableAggregations & {
		multi_terms?: Omit<estypes.AggregationsMultiTermsAggregation, "terms"> & {
			terms: (estypes.AggregationsMultiTermLookup & { format?: string })[];
		};
		aggs?: Record<string, SearchAggregationContainer>;
		aggregations?: Record<string, SearchAggregationContainer>;
		moving_fn?: Omit<
			estypes.AggregationsMovingFunctionAggregation,
			"script"
		> & {
			script?: string | estypes.Script;
		};
		percentiles_bucket?: estypes.AggregationsPercentilesBucketAggregation & {
			keyed?: boolean;
		};
		top_metrics?: Omit<estypes.AggregationsTopMetricsAggregation, "metrics"> & {
			metrics?: TopMetricsValue | TopMetricsValue[];
		};
		// NOTE: The ML analyzer type includes inline tokenizer and filter definitions.
		categorize_text?: Omit<
			estypes.AggregationsCategorizeTextAggregation,
			"categorization_analyzer"
		> & {
			categorization_analyzer?:
				| estypes.AggregationsCategorizeTextAnalyzer
				| (estypes.MlCategorizationAnalyzerDefinition & {
						tokenizer: estypes.AnalysisTokenizer;
				  });
		};
	};

type SearchAggregations = Partial<
	ReadonlyRequest<Record<string, SearchAggregationContainer>>
>;

type SearchFiltersAndAggregations = {
	post_filter?: ReadonlyRequest<estypes.SearchRequest["post_filter"]>;
	aggs?: SearchAggregations;
	aggregations?: SearchAggregations;
};

export type SearchRequest = SearchFiltersAndAggregations &
	Pick<
		estypes.SearchRequest,
		Exclude<
			OverwrittenSearchRequestFields,
			ReadonlyRequestFields | keyof SearchFiltersAndAggregations
		>
	> & {
		index?: estypes.SearchRequest["index"] | RArray<string>;
		_source?: estypes.SearchRequest["_source"] | SearchSourceRequest<string>;
		fields?: estypes.SearchRequest["fields"] | SearchFieldsRequest<string>;
		docvalue_fields?:
			| estypes.SearchRequest["docvalue_fields"]
			| SearchFieldsRequest<string>;
		collapse?: SearchCollapseRequest<string>;
	};

type ReadonlyRequestFields =
	"sort" | "query" | "index" | "_source" | "fields" | "docvalue_fields";

type TypedSearchRequestForIndex<
	Indexes extends ElasticsearchIndexes,
	Index extends string,
	IndexInput = Index,
> = {
	index: IndexInput;
	_source?: SearchSourceRequest<PossibleFieldsWithWildcards<Index, Indexes>>;
	fields?: SearchFieldsRequest<
		PossibleFieldsWithWildcards<Index, Indexes, true>
	>;
	docvalue_fields?: SearchFieldsRequest<
		PossibleFieldsWithWildcards<Index, Indexes, true>
	>;
	collapse?: SearchCollapseRequest<PossibleFields<Index, Indexes, true, true>>;
	sort?: SearchSort<PossibleFields<Index, Indexes, true>>;
};

/**
 * A search request with index checking and field suggestions for `_source`,
 * `fields` and `docvalue_fields`. Wildcard patterns are supported.
 * Use {@link typedEs} to check literal `_source` paths and preserve the
 * query shape for response inference.
 *
 * @template Indexes - Your Elasticsearch index definitions.
 *
 * @example Check the index and keep the selected fields
 * ```typescript
 * import {
 *   type TypedClient, type TypedSearchRequest, typedEs,
 * } from "@vahor/typed-es";
 *
 * type Indexes = { products: { id: number; name: string; price: number } };
 * const query = {
 *   index: "products",
 *   _source: ["id", "name"],
 * } as const satisfies TypedSearchRequest<Indexes>;
 *
 * declare const client: TypedClient<Indexes>;
 * const request = typedEs(client, { ...query, query: { match_all: {} } });
 *
 * // An unknown index fails the request type check.
 * // const invalid: TypedSearchRequest<Indexes> = { index: "orders" };
 *
 * // `typedEs` flags `brand` in the source list.
 * // typedEs(client, { index: "products", _source: ["brand"] });
 * ```
 */
export type TypedSearchRequest<Indexes extends ElasticsearchIndexes> =
	SearchFiltersAndAggregations & {
		query?: ReadonlyRequest<estypes.SearchRequest["query"]> | object;
	} & Omit<
			estypes.SearchRequest,
			| keyof SearchFiltersAndAggregations
			| "index"
			| "_source"
			| "fields"
			| "docvalue_fields"
			| "collapse"
			| ReadonlyRequestFields
		> &
		(
			| {
					[K in Extract<keyof Indexes, string>]: TypedSearchRequestForIndex<
						Indexes,
						K
					>;
			  }[Extract<keyof Indexes, string>]
			| TypedSearchRequestForIndex<Indexes, AllIndex>
			| TypedSearchRequestForIndex<
					Indexes,
					Extract<keyof Indexes, string>,
					RArray<Extract<keyof Indexes, string>>
			  >
		);

export type ExtractAggs<V> = V extends
	| { aggs: infer A }
	| { aggregations: infer A }
	? A
	: never;
