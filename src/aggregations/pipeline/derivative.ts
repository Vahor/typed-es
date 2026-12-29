import type { Prettify } from "../../types/helpers";
import type { MetricResult } from "../../types/metric-result";

type NormalizedValue<Options> = Options extends { unit: string }
	? Options extends { format: string }
		?
				| { normalized_value: number; normalized_value_as_string: string }
				| { normalized_value: null; normalized_value_as_string?: never }
		: { normalized_value: number | null }
	: { normalized_value?: number | null };

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-pipeline-derivative-aggregation
 */
export type Derivative<Agg> = Agg extends {
	derivative: infer Options extends { buckets_path: string };
}
	? Prettify<MetricResult<Options> & NormalizedValue<Options>> | undefined
	: never;
