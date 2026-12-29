import type {
	AggregationFieldResult,
	AggregationFieldTypeResult,
} from "../aggregations/helpers";
import type { ElasticsearchIndexes, TypeOfField } from "../lib";
import type { IsNever } from "./helpers";

// NOTE: A spatial field can mix WKT strings, coordinate arrays and GeoJSON.
type SpatialValue =
	| string
	| readonly number[]
	| { lat: number; lon: number }
	| { x: number; y: number }
	| { type: string; coordinates: readonly unknown[] }
	| { type: "GeometryCollection"; geometries: readonly unknown[] };

type IsSpatialField<Value> =
	IsNever<Value> extends true
		? false
		: NonNullable<Value> extends
					| SpatialValue
					| readonly (SpatialValue | null | undefined)[]
			? true
			: false;

export type SpatialFieldResult<
	E extends ElasticsearchIndexes,
	Index extends string,
	Aggregation,
	Result,
	Field extends string,
	Expected = never,
	Value = TypeOfField<Field, E, Index>,
> =
	IsSpatialField<Value> extends true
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
