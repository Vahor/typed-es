import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type { EsPoint, EsShape } from "../../types/fields";
import type { PrettyArray, RangeInclusive } from "../../types/helpers";
import type { SpatialFieldResult } from "../../types/spatial-field";
import type {
	AggregationPropertyTypeResult,
	KeyedBucketBase,
} from "../helpers";

type DefaultPrecision = 5;
type GetPrecision<P> = P extends number ? P : DefaultPrecision;
type Range_1_12 = RangeInclusive<1, 12>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-geohashgrid-aggregation
 */
export type GeoHashGrid<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	geohash_grid: {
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
				Range_1_12,
				{
					buckets: PrettyArray<
						KeyedBucketBase<string> & AppendSubAggs<BaseQuery, E, Index, Agg>
					>;
				},
				GetPrecision<Precision>,
				"an integer from 1 to 12"
			>,
			Field,
			EsPoint | EsShape
		>
	: never;
