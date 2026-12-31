import type {
	CanBeUsedInAggregation,
	ElasticsearchIndexes,
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
	InvalidPropertyTypeInAggregation,
	TypeOfField,
} from "../lib";
import type { ArrayItem, IsCompatible } from "../types/helpers";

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
	Check,
	ExpectedLabel extends string,
> =
	IsCompatible<Check, Expected> extends true
		? Result
		: InvalidPropertyTypeInAggregation<
				PropertyName,
				Aggregation,
				Got,
				Expected,
				ExpectedLabel
			>;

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
	Field extends string,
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
	//
	Value = TypeOfField<Field, E, Index>,
	Unwrap extends boolean = true,
> =
	IsCompatible<
		Unwrap extends true ? NonNullable<ArrayItem<Value>> : NonNullable<Value>,
		Expected
	> extends true
		? Result
		: InvalidFieldTypeInAggregation<Field, Index, Aggregation, Value, Expected>;

export type AggregationFieldTypeResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	Expected,
	Result,
	Field extends string,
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
	SecondUnwrap extends boolean = true,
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
				Result,
				TypeOfField<SecondField, E, Index>,
				SecondUnwrap
			>
		>,
		SecondField
	>,
	FirstField
>;
