import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	InvalidPropertyTypeInAggregation,
	SearchRequest,
} from "../..";
import type { Prettify } from "../../types/helpers";
import type { BucketBase } from "../helpers";

type SampleBucket<Options> = BucketBase & {
	seed: Options extends { seed: infer Seed extends number } ? Seed : number;
	probability: Options extends { probability: infer P extends number }
		? P
		: number;
} & {
	-readonly [K in keyof Options as K extends "shard_seed"
		? K
		: never]: Options[K];
};

/**
 * Valid probability range for `random_sampler` aggregation.
 * Must be greater than 0, less than 0.5, or exactly 1.
 */
type ValidProbabilityRange = "0 < probability < 0.5 or probability === 1";

type ValidateProbability<P> = P extends number
	? number extends P
		? true
		: `${P}` extends `-${string}`
			? false
			: `${P}` extends
						| "1"
						| `0.${0 | 1 | 2 | 3 | 4}${string}`
						| `${number}e-${number}`
				? true
				: false
	: false;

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
		? Prettify<
				SampleBucket<Agg["random_sampler"]> &
					AppendSubAggs<BaseQuery, E, Index, Agg>
			>
		: InvalidPropertyTypeInAggregation<
				"probability",
				Agg,
				P,
				ValidProbabilityRange
			>
	: Agg extends { random_sampler: object }
		? Prettify<
				SampleBucket<Agg["random_sampler"]> &
					AppendSubAggs<BaseQuery, E, Index, Agg>
			>
		: never;
