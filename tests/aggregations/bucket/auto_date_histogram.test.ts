import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldTypeInAggregation } from "../../../src/index";
import type { AtMostN } from "../../../src/types/helpers";
import type { TestAggregationOutput } from "../../shared";

describe("Auto Date Histogram Aggregations", () => {
	test("defaults to at most ten buckets", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{ dates: { auto_date_histogram: { field: "date" } } }
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<
			0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
		>();
	});

	test("respects literal targets and falls back to arrays for large or runtime counts", () => {
		type Results = TestAggregationOutput<
			"demo",
			{
				dates: { auto_date_histogram: { field: "date"; buckets: 2 | 3 } };
				many: { auto_date_histogram: { field: "date"; buckets: 1000 } };
				dynamic: { auto_date_histogram: { field: "date"; buckets: number } };
			}
		>["aggregations"];
		expectTypeOf<Results["dates"]["buckets"]["length"]>().toEqualTypeOf<
			0 | 1 | 2 | 3
		>();
		expectTypeOf<
			Results["many"]["buckets"]["length"]
		>().toEqualTypeOf<number>();
		expectTypeOf<
			Results["dynamic"]["buckets"]["length"]
		>().toEqualTypeOf<number>();
	});

	test("returns a numeric string for epoch milliseconds", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				dates: {
					auto_date_histogram: {
						field: "date";
						format: "epoch_millis";
						buckets: 5;
					};
				};
			}
		>["aggregations"]["dates"]["buckets"][number];
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<`${number}`>();
	});

	type Intervals =
		| `${1 | 5 | 10 | 30}${"s" | "m"}`
		| `${1 | 3 | 12}h`
		| `${1 | 7}d`
		| `${1 | 3}M`
		| `${1 | 5 | 10 | 20 | 50 | 100}y`;

	test("returns only month and year intervals for a monthly minimum", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				sales: {
					auto_date_histogram: {
						field: "date";
						buckets: 5;
						minimum_interval: "month";
					};
				};
			}
		>["aggregations"]["sales"];
		expectTypeOf<Result["interval"]>().toEqualTypeOf<
			"1M" | "3M" | `${1 | 5 | 10 | 20 | 50 | 100}y`
		>();
	});

	test("returns an interval supported by Elasticsearch", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					auto_date_histogram: {
						field: "date";
						buckets: 10;
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: {
				buckets: AtMostN<
					{
						key_as_string: string;
						key: number;
						doc_count: number;
					},
					10
				>;
				interval: Intervals;
			};
		}>();
	});

	test("fails when using a non-date field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					auto_date_histogram: {
						field: "score";
						buckets: 10;
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["sales_over_time"],
				number,
				string | Date
			>;
		}>();
	});

	test("with nested aggregations", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					auto_date_histogram: {
						field: "date";
						buckets: 5;
					};
					aggs: {
						total_sales: { sum: { field: "score" } };
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: {
				buckets: AtMostN<
					{
						key_as_string: string;
						key: number;
						doc_count: number;
						total_sales: {
							value: number;
							value_as_string?: string;
						};
					},
					5
				>;
				interval: Intervals;
			};
		}>();
	});
});
