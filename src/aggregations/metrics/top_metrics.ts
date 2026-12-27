import type { ElasticsearchIndexes, TypeOfField } from "../../lib";
import type { ArrayItem, AtMostN } from "../../types/helpers";

type MetricValue<Value> = [Value] extends [never]
	? unknown
	: Value extends readonly (infer Item)[]
		? MetricValue<Item>
		: Value extends Date
			? string
			: Value extends boolean
				? `${Value}`
				: Value extends null | undefined
					? null
					: Value;

type SortField<Sort> = Sort extends string ? Sort : keyof Sort & string;

type SortValue<
	E extends ElasticsearchIndexes,
	Index extends string,
	Sort,
	Field extends string = SortField<ArrayItem<Sort>>,
> = Field extends "_score" | "_geo_distance"
	? number
	: MetricValue<TypeOfField<Field, E, Index>>;

type DefaultSize = 1;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-top-metrics
 */
export type TopMetrics<
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	top_metrics: { metrics: infer M; size?: infer Size };
}
	? (M extends unknown ? ArrayItem<M> : never) extends {
			field: infer Field extends string;
		}
		? {
				top: AtMostN<
					{
						sort: Agg["top_metrics"] extends { sort: infer Sort }
							? [SortValue<E, Index, Sort>]
							: unknown[];
						metrics: {
							[k in Field]: MetricValue<TypeOfField<k, E, Index>>;
						};
					},
					Size extends number ? Size : DefaultSize
				>;
			}
		: never
	: never;
