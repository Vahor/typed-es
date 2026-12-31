import type { ElasticsearchIndexes } from "../..";
import type { EsPoint, EsShape } from "../../types/fields";
import type { SpatialFieldResult } from "../../types/spatial-field";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geocentroid-aggregation
 */
export type GeoCentroid<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	geo_centroid: {
		field: infer Field extends string;
	};
}
	? SpatialFieldResult<
			E,
			Index,
			Agg,
			{
				location?: {
					lat: number;
					lon: number;
				};
				count: number;
			},
			Field,
			EsPoint | EsShape
		>
	: never;
