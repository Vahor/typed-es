import type { estypes } from "@elastic/elasticsearch";
import type {
	ElasticsearchIndexes,
	ElasticsearchOutputFields,
	ExtractQueryFields,
	ExtractScriptFieldsKeys,
	InnerHitsQueryTotal,
	SearchRequest,
	TypeOfField,
} from "../..";
import type { ArrayItem, PrettyArray } from "../../types/helpers";
import type { RecursiveDotNotation } from "../../types/object-to-dot-notation";
import type { NestedPath } from "../helpers";

// NOTE: Elasticsearch filters the root source before extracting the nested object.
type NestedSource<
	Source,
	Path extends string,
	Value = RecursiveDotNotation<Source, Path>,
> = Source extends undefined
	? undefined
	: string extends Path
		? unknown
		: [Value] extends [never]
			? {}
			: ArrayItem<Value>;

type TopHitDocument<Source, Path> = Path extends string
	? {
			_source: NestedSource<Source, Path>;
			// A dotted path may include both ordinary objects and nested levels.
			_nested: string extends Path
				? estypes.SearchNestedIdentity
				: Path extends `${string}.${string}`
					? estypes.SearchNestedIdentity
					: { field: Path; offset: number };
		}
	: { _source: Source };

type TopHitMetadata<BaseQuery, T> = Pick<
	estypes.SearchHit,
	| ("highlight" extends keyof T ? "highlight" : never)
	| (true extends T["explain" & keyof T] ? "_explanation" : never)
	| (true extends T["version" & keyof T] ? "_version" : never)
	| (true extends T["seq_no_primary_term" & keyof T]
			? "_seq_no" | "_primary_term"
			: never)
	| (Extract<"query" | "post_filter", keyof BaseQuery> extends never
			? never
			: "matched_queries")
>;

type StoredField<T> = T extends { stored_fields: infer Fields }
	? ArrayItem<Fields> & string
	: never;

// NOTE: Stored and script fields disable implicit source loading in Elasticsearch.
type ImplicitSource<
	T extends Record<string, unknown>,
	Source,
> = "stored_fields" extends keyof T
	? undefined
	: [ExtractScriptFieldsKeys<T>] extends [never]
		? Source
		: undefined;

type TopHitSource<
	T extends Record<string, unknown>,
	E extends ElasticsearchIndexes,
	Index extends string,
	Source = ElasticsearchOutputFields<T, E, Index, "_source">,
> = T extends { stored_fields: "_none_" | readonly ["_none_"] }
	? undefined
	: string extends StoredField<T>
		? Source | undefined
		: "_source" extends StoredField<T>
			? T extends { _source: false }
				? ElasticsearchOutputFields<{}, E, Index, "_source">
				: Source
			: "_source" extends keyof T
				? Source
				: ImplicitSource<T, Source>;

// NOTE: Each index can map the same field to a different type.
type TopHitFields<
	T extends Record<string, unknown>,
	E extends ElasticsearchIndexes,
	Index extends string,
	Fields extends string =
		| ExtractQueryFields<T>
		| Exclude<StoredField<T>, "_source" | "_none_">,
	Scripts extends PropertyKey = ExtractScriptFieldsKeys<T>,
> = [Fields | Scripts] extends [never]
	? {}
	: {
			fields?: Index extends string
				? Partial<
						ElasticsearchOutputFields<
							{ fields: Fields[] },
							E,
							Index,
							"fields"
						> &
							Record<Scripts, unknown[]>
					>
				: never;
		};

type SortValue<Value> = [Value] extends [never]
	? unknown
	: Value extends readonly (infer Item)[]
		? SortValue<Item>
		: Value extends Date
			? number
			: Value extends boolean
				? Value extends true
					? 1
					: 0
				: Value extends null | undefined
					? null
					: string extends Value
						? string | number
						: Value;

type SortItem<
	E extends ElasticsearchIndexes,
	Index extends string,
	Item,
	Field extends string = Item extends string ? Item : keyof Item & string,
> = Field extends "_score" | "_doc" | "_geo_distance"
	? number
	: Item extends Record<Field, { format: string }>
		? string
		: SortValue<TypeOfField<Field, E, Index>>;

type ScoreSort = "_score" | { _score: unknown };
type DescendingScore = "_score" | { _score: "desc" | { order: "desc" } };
type AscendingScore = { _score: "asc" | { order: "asc" } };

type SortFields<Item> = Item extends string
	? Item
	: {
			[K in keyof Item]: Exclude<keyof Item, K> extends never ? K : string;
		}[keyof Item];

type SortValues<
	E extends ElasticsearchIndexes,
	Index extends string,
	Sort extends readonly unknown[],
> = Sort extends readonly [] | readonly [DescendingScore]
	? undefined
	: Sort extends readonly [ScoreSort]
		? Sort extends readonly [AscendingScore]
			? [number]
			: [number] | undefined
		: number extends Sort["length"]
			? unknown[] | undefined
			: string extends SortFields<Sort[number]>
				? unknown[] | undefined
				: { -readonly [K in keyof Sort]: SortItem<E, Index, Sort[K]> };

type TopHitSort<
	E extends ElasticsearchIndexes,
	Index extends string,
	T,
> = T extends { sort: infer Sort }
	? SortValues<E, Index, Sort extends readonly unknown[] ? Sort : [Sort]>
	: undefined;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-hits-aggregation
 */
export type TopHits<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	top_hits: infer T extends Record<string, unknown>;
}
	? {
			hits: {
				total: InnerHitsQueryTotal<BaseQuery>;
				max_score: number | null;
				hits: PrettyArray<
					{
						_index: Index;
						_id: "_none_" extends StoredField<T>
							? estypes.SearchHit["_id"]
							: string;
						sort: TopHitSort<E, Index, T>;
						_score: number | null;
					} & TopHitMetadata<BaseQuery, T> &
						TopHitFields<T, E, Index> &
						TopHitDocument<TopHitSource<T, E, Index>, NestedPath<BaseQuery>>
				>;
			};
		}
	: never;
