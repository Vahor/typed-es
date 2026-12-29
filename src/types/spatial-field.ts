import type {
	AggregationFieldResult,
	AggregationFieldTypeResult,
} from "../aggregations/helpers";
import type { ElasticsearchIndexes, TypeOfField } from "../lib";
import type { ArrayItem } from "./helpers";

// NOTE: Elasticsearch can map a coordinate object as one field.
type SpatialValue =
	| { lat: number; lon: number }
	| { x: number; y: number }
	| { type: string; coordinates: readonly unknown[] };

export type SpatialFieldResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	Result,
	Field extends string,
	Expected = never,
	Value = TypeOfField<Field, E, Index>,
> =
	NonNullable<ArrayItem<Value>> extends SpatialValue
		? Result
		: [Expected] extends [never]
			? AggregationFieldResult<E, Index, Aggregation, Result, Field>
			: AggregationFieldTypeResult<
					E,
					Index,
					Aggregation,
					Expected,
					Result,
					Field
				>;

type DefaultTilePrecision = 7;

export type TilePrecision<P> = P extends number ? P : DefaultTilePrecision;

export type TileKey<Options> =
	`${TilePrecision<"precision" extends keyof Options ? Options["precision"] : undefined>}/${number}/${number}`;
