import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	InvalidPropertyTypeInAggregation,
	SearchRequest,
} from "../..";
import type { Prettify } from "../../types/helpers";
import type {
	ValidateProbability,
	ValidProbabilityRange,
} from "../../types/sampling-probability";
import type { BucketBase } from "../helpers";

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-random-sampler-aggregation
 */
export type RandomSampler<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends { random_sampler: { probability: infer P } }
	? ValidateProbability<P> extends true
		? Prettify<BucketBase & AppendSubAggs<BaseQuery, E, Index, Agg>>
		: InvalidPropertyTypeInAggregation<
				"probability",
				Agg,
				P,
				ValidProbabilityRange
			>
	: Agg extends { random_sampler: object }
		? Prettify<BucketBase & AppendSubAggs<BaseQuery, E, Index, Agg>>
		: never;
