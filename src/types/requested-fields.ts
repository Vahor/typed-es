import type {
	ElasticsearchIndexes,
	ElasticsearchOutputFields,
	ExtractScriptFieldsKeys,
	RequestedIndex,
} from "../lib";
import type { ArrayItem, IsNever, KeysOfUnion } from "./helpers";
import type { DotNotationLeaf } from "./object-to-dot-notation";
import type { WildcardSearch } from "./wildcard-search";

export type AllIndex = "_all";

export type FullSource<
	E extends ElasticsearchIndexes,
	Index extends string,
> = Index extends AllIndex ? E[keyof E] : E[Index];

export type PartialSource<T> = T extends DotNotationLeaf
	? T
	: T extends readonly unknown[]
		? { [K in keyof T]: PartialSource<T[K]> }
		: { [K in keyof T]?: PartialSource<T[K]> };

export type StoredField<T> = T extends { stored_fields: infer Fields }
	? Fields extends readonly string[]
		? Fields[number]
		: Fields & string
	: never;

// NOTE: Stored fields and non-empty script fields disable implicit source loading.
type ImplicitSource<T extends Record<string, unknown>, Source> = T extends {
	stored_fields: SourceSelection;
}
	? undefined
	: [ExtractScriptFieldsKeys<T>] extends [never]
		? Source
		: undefined;

export type HitSource<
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
				? FullSource<E, Index>
				: Source
			: "_source" extends keyof T
				? Source
				: ImplicitSource<T, Source>;

type SourceFilterKey = "includes" | "include" | "excludes" | "exclude";
type SourceSelection = string | readonly string[];
type SourceFilter = Partial<Record<SourceFilterKey, SourceSelection>>;

type SplitSourceList<
	Value,
	Fields = never,
> = Value extends `${infer Head},${infer Rest}`
	? SplitSourceList<Rest, Fields | Head>
	: Exclude<Value | Fields, "">;

type UrlSourceKey = "_source_includes" | "_source_excludes";

type UrlSourceFields<Query, Key extends UrlSourceKey> = Query extends {
	[K in Key]: infer Value extends SourceSelection;
}
	? SplitSourceList<ArrayItem<Value>>
	: never;

// NOTE: The JS client sends `_source` in the body. Elasticsearch applies
// URL filters afterward, replacing the body's source selection.
export type WithUrlSource<Query> =
	Extract<UrlSourceKey, KeysOfUnion<Query>> extends never
		? Query
		: Query extends
					| { _source_includes: SourceSelection }
					| { _source_excludes: SourceSelection }
			? Omit<Query, "_source" | UrlSourceKey> & {
					_source: string extends UrlSourceFields<Query, "_source_excludes">
						? string
						: {
								includes: UrlSourceFields<Query, "_source_includes">[];
								excludes: UrlSourceFields<Query, "_source_excludes">[];
							};
				}
			: Query;

type SourceFilterValue<T, Key extends SourceFilterKey> = Key extends string
	? T extends { [K in Key]: infer Field extends SourceSelection }
		? Field extends readonly string[]
			? Field[number]
			: Field
		: never
	: never;

type SourceIncludeFields<Source, AllFields> =
	IsNever<SourceFilterValue<Source, "includes" | "include">> extends true
		? AllFields
		: SourceFilterValue<Source, "includes" | "include">;

export type ExtractQuerySource<
	Query extends Record<string, unknown>,
	Indexes,
	Index extends string = RequestedIndex<Query>,
	AllFields = Index extends keyof Indexes ? keyof Indexes[Index] : never,
	Source = WithUrlSource<Query>["_source"],
> = Source extends readonly []
	? AllFields
	: Source extends string
		? Source
		: Source extends readonly (infer Fields extends string)[]
			? Fields
			: Source extends SourceFilter
				? Exclude<
						SourceIncludeFields<Source, AllFields>,
						SourceFilterValue<Source, "excludes" | "exclude">
					>
				: Source extends false
					? never
					: AllFields;

// Exclude fields before picking them so an included parent cannot restore excluded children.
type ExcludeSourceFields<
	Source,
	Excludes,
	Prefix extends string = "",
> = Source extends DotNotationLeaf
	? Source
	: Source extends readonly unknown[]
		? {
				[K in keyof Source]: ExcludeSourceFields<Source[K], Excludes, Prefix>;
			}
		: Source extends object
			? {
					[K in keyof Source as IsNever<
						WildcardSearch<`${Prefix}${Extract<K, string>}`, Excludes>
					> extends true
						? K
						: never]: ExcludeSourceFields<
						Source[K],
						Excludes,
						`${Prefix}${Extract<K, string>}.`
					>;
				}
			: Source;

export type ExcludeQuerySource<Query, Source> =
	WithUrlSource<Query> extends {
		_source: infer Filter extends
			| { excludes: SourceSelection }
			| { exclude: SourceSelection };
	}
		? ExcludeSourceFields<
				Source,
				SourceFilterValue<Filter, "excludes" | "exclude">
			>
		: Source;

type FieldRequestName<Field> = Field extends string
	? Field
	: Field extends { field: infer Name extends string }
		? Name
		: never;

export type ExtractQueryFields<
	Query extends Record<string, unknown>,
	Fields = Query[keyof Query & ("fields" | "docvalue_fields")],
> = Fields extends readonly (infer Field)[] ? FieldRequestName<Field> : never;
