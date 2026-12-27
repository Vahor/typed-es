import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Extended Stats Bucket Pipeline Aggregation", () => {
	test("allows null variance and deviation bounds for monthly sales", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				stats_monthly_sales: {
					extended_stats_bucket: { buckets_path: "sales_per_month>sales" };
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
				sum_of_squares: number | null;
				variance: number | null;
				variance_population: number | null;
				variance_sampling: number | null;
				std_deviation: number | null;
				std_deviation_population: number | null;
				std_deviation_sampling: number | null;
				std_deviation_bounds: {
					upper: number | null;
					lower: number | null;
					upper_population: number | null;
					lower_population: number | null;
					upper_sampling: number | null;
					lower_sampling: number | null;
				};
				std_deviation_bounds_as_string?: {
					upper: string;
					lower: string;
					upper_population: string;
					lower_population: string;
					upper_sampling: string;
					lower_sampling: string;
				};
				min_as_string?: string;
				max_as_string?: string;
				avg_as_string?: string;
				sum_as_string?: string;
				sum_of_squares_as_string?: string;
				variance_as_string?: string;
				variance_population_as_string?: string;
				variance_sampling_as_string?: string;
				std_deviation_as_string?: string;
				std_deviation_population_as_string?: string;
				std_deviation_sampling_as_string?: string;
			};
		}>();
	});
});
