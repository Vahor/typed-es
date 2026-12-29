import type {
	CanBeUsedInAggregation,
	ElasticsearchIndexes,
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
	InvalidPropertyTypeInAggregation,
	TypeOfField,
} from "../lib";
import type { ArrayItem, IsSomeSortOf, ToString } from "../types/helpers";

declare const nestedPath: unique symbol;

// NOTE: Only `nested` and `reverse_nested` change the scope of child hits.
// An omitted `reverse_nested.path` returns to the root document.
export type SubAggregationQuery<Query, Agg> = Agg extends
	| { nested: infer Options }
	| { reverse_nested: infer Options }
	? Omit<Query, typeof nestedPath> &
			(Options extends { path: infer Path extends string }
				? { [nestedPath]: Path }
				: {})
	: Query;

export type NestedPath<Query> = Query extends {
	[nestedPath]: infer Path extends string;
}
	? Path
	: undefined;

export type BucketBase = {
	doc_count: number;
};

export type KeyedBucketBase<Key = string | number> = {
	key: Key;
	doc_count: number;
};

export type UnknownKeyedBucketBase<Key = string | number> =
	KeyedBucketBase<Key> & {
		[property: string]: unknown;
	};

export type AggregationPropertyTypeResult<
	PropertyName extends string,
	Aggregation,
	Got,
	Expected,
	Result,
	Check = Got,
	ExpectedLabel extends string = ToString<Expected>,
> =
	IsSomeSortOf<Check, Expected> extends true
		? Result
		: InvalidPropertyTypeInAggregation<
				PropertyName,
				Aggregation,
				Got,
				Expected,
				ExpectedLabel
			>;

type ExtractAggregationField<Aggregation> = {
	[K in keyof Aggregation]: Aggregation[K] extends {
		field?: infer Field extends string;
	}
		? Field
		: never;
}[keyof Aggregation];

type InvalidFields<
	Field extends string,
	Index extends string,
	E extends ElasticsearchIndexes,
> = Field extends unknown
	? CanBeUsedInAggregation<Field, Index, E> extends true
		? never
		: Field
	: never;

export type AggregationFieldResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	Result,
	Field extends string = ExtractAggregationField<Aggregation>,
> =
	CanBeUsedInAggregation<Field, Index, E> extends true
		? Result
		: InvalidFieldInAggregation<
				InvalidFields<Field, Index, E>,
				Index,
				Aggregation
			>;

type AggregationFieldTypeCheckResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	Field extends string,
	Expected,
	Result,
> =
	IsSomeSortOf<
		NonNullable<ArrayItem<TypeOfField<Field, E, Index>>>,
		Expected
	> extends true
		? Result
		: InvalidFieldTypeInAggregation<
				Field,
				Index,
				Aggregation,
				TypeOfField<Field, E, Index>,
				Expected
			>;

export type AggregationFieldTypeResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	Expected,
	Result,
	Field extends string = ExtractAggregationField<Aggregation>,
> = AggregationFieldResult<
	E,
	Index,
	Aggregation,
	AggregationFieldTypeCheckResult<
		E,
		Index,
		Aggregation,
		Field,
		Expected,
		Result
	>,
	Field
>;

export type AggregationTwoFieldTypeResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	FirstField extends string,
	FirstExpected,
	SecondField extends string,
	SecondExpected,
	Result,
> = AggregationFieldResult<
	E,
	Index,
	Aggregation,
	AggregationFieldResult<
		E,
		Index,
		Aggregation,
		AggregationFieldTypeCheckResult<
			E,
			Index,
			Aggregation,
			FirstField,
			FirstExpected,
			AggregationFieldTypeCheckResult<
				E,
				Index,
				Aggregation,
				SecondField,
				SecondExpected,
				Result
			>
		>,
		SecondField
	>,
	FirstField
>;
