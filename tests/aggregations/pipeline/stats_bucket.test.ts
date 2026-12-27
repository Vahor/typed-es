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
});
