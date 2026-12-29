import type { ElasticsearchIndexes } from "../..";
import type { SpatialFieldResult } from "../../types/spatial-field";

type GeoLinePosition = [lon: number, lat: number];

type GeoLineProperties<
	Options,
	IncludeSort = "include_sort" extends keyof Options
		? Options["include_sort"]
		: false,
> = [IncludeSort] extends [true]
	? { complete: boolean; sort_values: number[] }
	: true extends IncludeSort
		? { complete: boolean; sort_values?: number[] }
		: { complete: boolean };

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
	};
}
	? SpatialFieldResult<
			E,
			Index,
			Agg,
			{
				type: "Feature";
				// NOTE: Elasticsearch returns a GeoJSON point for a single position.
				geometry:
					| { type: "Point"; coordinates: GeoLinePosition }
					| { type: "LineString"; coordinates: GeoLinePosition[] };
				properties: GeoLineProperties<Agg["geo_line"]>;
			},
			Field
		>
	: never;
