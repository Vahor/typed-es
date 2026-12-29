import { describe, expectTypeOf, test } from "bun:test";
import type { TimeSeriesKey } from "../../../src/aggregations/bucket/time_series";
import type { TestAggregationOutput } from "../../shared";

describe("Time Series Bucket Aggregation", () => {
	test("returns keyed buckets by default, including with a size limit", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				all: { time_series: {} };
				limited: { time_series: { size: 2 } };
			}
		>["aggregations"];

		type Result = {
			buckets: Record<string, { key: TimeSeriesKey; doc_count: number }>;
		};
		expectTypeOf<Aggregations>().toEqualTypeOf<{
			all: Result;
			limited: Result;
		}>();
	});

	test("allows either bucket shape for a dynamic keyed flag", () => {
		type Result = TestAggregationOutput<
			"demo",
			{ ts: { time_series: { keyed: boolean } } }
		>["aggregations"]["ts"];

		type Bucket = { key: TimeSeriesKey; doc_count: number };
		expectTypeOf<Result["buckets"]>().toEqualTypeOf<
			Record<string, Bucket> | Array<Bucket>
		>();
	});

	test("docs example: keyed=false", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ts: { time_series: { keyed: false } };
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ts: {
				buckets: Array<{
					key: TimeSeriesKey;
					doc_count: number;
				}>;
			};
		}>();
	});

	test("with keyed=true", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ts: { time_series: { keyed: true } };
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ts: {
				buckets: Record<
					string,
					{
						key: TimeSeriesKey;
						doc_count: number;
					}
				>;
			};
		}>();
	});

	test("with nested aggregations", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ts: {
					time_series: { keyed: false };
					aggs: {
						max_price: { max: { field: "price" } };
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ts: {
				buckets: Array<{
					key: TimeSeriesKey;
					doc_count: number;
					max_price: { value: number | null; value_as_string?: string };
				}>;
			};
		}>();
	});
});
