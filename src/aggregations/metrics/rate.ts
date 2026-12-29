import type { ElasticsearchIndexes } from "../..";
import type { HistogramFieldResult } from "../../types/histogram-field";
import type { MetricResult } from "../../types/metric-result";

// A document count without a value source ignores the requested format.
type RateResult<Options> = Options extends
	| { field: string }
	| { script: unknown }
	? MetricResult<Options, number>
	: Options extends { format: string }
		? { value: number }
		: { value: number; value_as_string?: string };

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-rate-aggregation
 */
export type Rate<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends { rate: infer Options }
	? Options extends { field: infer Field extends string }
		? HistogramFieldResult<E, Index, Agg, number, RateResult<Options>, Field>
		: RateResult<Options>
	: never;
