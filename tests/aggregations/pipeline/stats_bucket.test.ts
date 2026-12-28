import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Stats Bucket Pipeline Aggregation", () => {
	test("allows null min, max and avg across monthly sales buckets", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				stats_monthly_sales: {
					stats_bucket: { buckets_path: "sales_per_month>sales" };
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_per_month: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					sales: { value: number; value_as_string?: string };
				}>;
			};
			stats_monthly_sales: {
				count: number;
				min: number | null;
				max: number | null;
				avg: number | null;
				sum: number;
				min_as_string?: string;
				max_as_string?: string;
				avg_as_string?: string;
				sum_as_string?: string;
			};
		}>();
	});

	test("omits formatted stats_bucket labels when there are no values", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				scores: {
					stats_bucket: { buckets_path: "months>sales"; format: "0.00" };
				};
			}
		>["aggregations"]["scores"];
		type Empty = Extract<Result, { avg: null }>;
		type Populated = Extract<Result, { avg: number }>;
		expectTypeOf<Empty["sum_as_string"]>().toEqualTypeOf<undefined>();
		expectTypeOf<Populated["sum_as_string"]>().toEqualTypeOf<string>();

		expectTypeOf<Populated["avg_as_string"]>().toEqualTypeOf<string>();
		expectTypeOf<Empty["sum"]>().toEqualTypeOf<0>();
		expectTypeOf<Empty["count"]>().toEqualTypeOf<0>();
	});
});
