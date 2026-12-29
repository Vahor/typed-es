import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { PrettyArray, RangeInclusive } from "../../types/helpers";
import type {
	SpatialFieldResult,
	TileKey,
	TilePrecision,
} from "../../types/spatial-field";
import type {
	AggregationPropertyTypeResult,
	KeyedBucketBase,
} from "../helpers";

type Range_0_29 = RangeInclusive<0, 29>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geotilegrid-aggregation
 */
export type GeoTileGrid<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	geotile_grid: {
		field: infer Field extends string;
		precision?: infer Precision;
	};
}
	? SpatialFieldResult<
			E,
			Index,
			Agg,
			AggregationPropertyTypeResult<
				"precision",
				Agg,
				Precision,
				Range_0_29,
				{
					buckets: PrettyArray<
						KeyedBucketBase<TileKey<Agg["geotile_grid"]>> &
							AppendSubAggs<BaseQuery, E, Index, Agg>
					>;
				},
				TilePrecision<Precision>,
				"an integer from 0 to 29"
			>,
			Field
		>
	: never;
