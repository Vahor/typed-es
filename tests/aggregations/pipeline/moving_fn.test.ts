import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Moving Function Pipeline Aggregation", () => {
	test("docs example: unweighted average over window", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				my_date_histo: {
					date_histogram: { field: "date"; calendar_interval: "1M" };
					aggs: {
						the_sum: { sum: { field: "price" } };
						the_movfn: {
							moving_fn: {
								buckets_path: "the_sum";
								window: number;
								script: string;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			my_date_histo: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					the_sum: { value: number; value_as_string?: string };
					the_movfn:
						| undefined
						| { value: number | null; value_as_string?: string };
				}>;
			};
		}>();
	});

	test("keeps the scripted result for _count even in empty buckets", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				days: {
					date_histogram: { field: "date"; calendar_interval: "day" };
					aggs: {
						average: {
							moving_fn: {
								buckets_path: "_count";
								window: 7;
								script: { source: "MovingFunctions.unweightedAvg(values)" };
							};
						};
					};
				};
			}
		>;

		expectTypeOf<
			Aggregations["aggregations"]["days"]["buckets"][number]["average"]
		>().toEqualTypeOf<{ value: number | null; value_as_string?: string }>();
	});

	test("returns a null moving average without a label for an empty window", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				average: {
					moving_fn: {
						buckets_path: "_count";
						window: 2;
						script: "MovingFunctions.unweightedAvg(values)";
						format: "0.00";
					};
				};
			}
		>["aggregations"]["average"];
		expectTypeOf<Result>().toEqualTypeOf<
			| { value: number; value_as_string: string }
			| { value: null; value_as_string?: never }
		>();
	});
});
