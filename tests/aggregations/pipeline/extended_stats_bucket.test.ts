import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidPropertyTypeInAggregation } from "../../../src";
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

	test("rejects negative sigma and keeps zero, fractional and dynamic values", () => {
		type Query = TestAggregationOutput<
			"demo",
			{
				zero: {
					extended_stats_bucket: { buckets_path: "months>sales"; sigma: 0 };
				};
				fractional: {
					extended_stats_bucket: { buckets_path: "months>sales"; sigma: 1.5 };
				};
				dynamic: {
					extended_stats_bucket: {
						buckets_path: "months>sales";
						sigma: number;
					};
				};
				negative: {
					extended_stats_bucket: { buckets_path: "months>sales"; sigma: -0.5 };
				};
			}
		>;
		type Result = Query["aggregations"];
		expectTypeOf<Result["zero"]["count"]>().toEqualTypeOf<number>();
		expectTypeOf<Result["fractional"]>().toEqualTypeOf<Result["zero"]>();
		expectTypeOf<Result["dynamic"]>().toEqualTypeOf<Result["zero"]>();
		expectTypeOf<Result["negative"]>().toEqualTypeOf<
			InvalidPropertyTypeInAggregation<
				"sigma",
				Query["input"]["negative"],
				-0.5,
				"sigma >= 0"
			>
		>();
	});

	test("omits formatted extended_stats_bucket labels when there are no values", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				scores: {
					extended_stats_bucket: {
						buckets_path: "months>sales";
						format: "0.00";
					};
				};
			}
		>["aggregations"]["scores"];
		type Empty = Extract<Result, { avg: null }>;
		type Populated = Extract<Result, { avg: number }>;
		expectTypeOf<Empty["sum_as_string"]>().toEqualTypeOf<undefined>();
		expectTypeOf<Populated["sum_as_string"]>().toEqualTypeOf<string>();
		expectTypeOf<
			Populated["std_deviation_bounds_as_string"]["lower"]
		>().toEqualTypeOf<string>();
		expectTypeOf<Populated["variance_sampling"]>().toEqualTypeOf<
			number | "NaN"
		>();
		expectTypeOf<
			Empty["std_deviation_bounds_as_string"]
		>().toEqualTypeOf<undefined>();
		expectTypeOf<
			Empty["std_deviation_bounds"]["upper"]
		>().toEqualTypeOf<null>();
	});
});
