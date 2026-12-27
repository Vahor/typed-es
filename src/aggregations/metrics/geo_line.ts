import type { ElasticsearchIndexes } from "../..";
import type { SpatialFieldResult } from "../../types/spatial-field";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-geo-line
 */
export type GeoLine<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	geo_line: {
		point: {
			field: infer Field extends string;
		};
		include_sort?: infer IncludeSort;
	};
}
	? SpatialFieldResult<
			E,
			Index,
			Agg,
			{
				type: "Feature";
				geometry: {
					type: "LineString";
					coordinates: Array<[lon: number, lat: number]>;
				};
				properties: IncludeSort extends true
					? { complete: boolean; sort_values: number[] }
					: { complete: boolean };
			},
			Field
		>
	: never;
