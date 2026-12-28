import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
	InvalidPropertyTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("Extended Stats Aggregations", () => {
	test("allows null variance and deviation bounds for empty input", () => {
		type Aggregations = TestAggregationOutput<
			"test_types",
			{
				price_stats: {
					extended_stats: {
						field: "price";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_stats: {
				count: number;
				min: number | null;
				min_as_string?: string;
				max: number | null;
				max_as_string?: string;
				avg: number | null;
				avg_as_string?: string;
				sum: number;
				sum_as_string?: string;
				sum_of_squares: number | null;
				sum_of_squares_as_string?: string;
				variance: number | null;
				variance_as_string?: string;
				variance_population: number | null;
				variance_population_as_string?: string;
				variance_sampling: number | null;
				variance_sampling_as_string?: string;
				std_deviation: number | null;
				std_deviation_as_string?: string;
				std_deviation_population: number | null;
				std_deviation_population_as_string?: string;
				std_deviation_sampling: number | null;
				std_deviation_sampling_as_string?: string;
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
			};
		}>();
	});

	test("allows zero and fractional sigma but rejects negative values", () => {
		type Query = TestAggregationOutput<
			"demo",
			{
				zero: { extended_stats: { field: "score"; sigma: 0 } };
				fractional: { extended_stats: { field: "score"; sigma: 1.5 } };
				dynamic: { extended_stats: { field: "score"; sigma: number } };
				negative: { extended_stats: { field: "score"; sigma: -0.5 } };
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

	test("fails when using a non-numeric field", () => {
		type Aggregations = TestAggregationOutput<
			"test_types",
			{
				price_stats: {
					extended_stats: {
						field: "name";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_stats: InvalidFieldTypeInAggregation<
				"name",
				"test_types",
				Aggregations["input"]["price_stats"],
				string,
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					extended_stats: {
						field: "invalid_field";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldInAggregation<
				"invalid_field",
				"demo",
				Aggregations["input"]["invalid_stats"]
			>;
		}>();
	});

	test("omits formatted extended_stats labels when there are no values", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				scores: { extended_stats: { field: "score"; format: "0.00" } };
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
