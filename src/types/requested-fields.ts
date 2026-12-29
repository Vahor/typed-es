import type { RequestedIndex } from "../lib";
import type { IsNever } from "./helpers";
import type { DotNotationLeaf } from "./object-to-dot-notation";
import type { WildcardSearch } from "./wildcard-search";

export type PartialSource<T> = T extends DotNotationLeaf
	? T
	: T extends readonly unknown[]
		? { [K in keyof T]: PartialSource<T[K]> }
		: { [K in keyof T]?: PartialSource<T[K]> };

export type SourceFilterKey = "includes" | "include" | "excludes" | "exclude";
type SourceSelection = string | readonly string[];
type SelectedFields<T> = T extends readonly string[] ? T[number] : T;
type SourceFilter = Partial<Record<SourceFilterKey, SourceSelection>>;

type StoredSource<
	Fields extends SourceSelection,
	Document,
> = Fields extends readonly [string, ...string[]]
	? "_source" extends Fields[number]
		? Document
		: undefined
	: Fields extends "_source"
		? Document
		: "_source" extends (Fields extends string ? Fields : Fields[number])
			? Document | undefined
			: undefined;

// NOTE: Stored fields and nonempty script fields disable implicit `_source`.
export type ImplicitSource<Query, Document> = Query extends {
	stored_fields: infer Fields extends SourceSelection;
}
	? StoredSource<Fields, Document>
	: Query extends { script_fields: infer Scripts }
		? keyof Scripts extends never
			? Document
			: {} extends Scripts
				? Document | undefined
				: undefined
		: Document;

type SourceFilterValue<T, Key extends SourceFilterKey> = Key extends string
	? T extends { [K in Key]: infer Field extends SourceSelection }
		? SelectedFields<Field>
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
	Source = Query["_source"],
> = Source extends readonly []
	? AllFields
	: Source extends SourceSelection
		? SelectedFields<Source>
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

export type ExcludeQuerySource<Query, Source> = Query extends {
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
