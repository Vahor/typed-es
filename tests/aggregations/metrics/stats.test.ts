import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("Stats Aggregation", () => {
	test("accept numeric arrays", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{ scores: { stats: { field: "score_array" } } }
		>["aggregations"];

		expectTypeOf<Aggregations["scores"]["count"]>().toEqualTypeOf<number>();
	});

	test("keeps count and sum numeric when min, max and avg can be null", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				total_stats: {
					stats: {
						field: "total";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			total_stats: {
				count: number;
				min: number | null;
				min_as_string?: string;
				max: number | null;
				max_as_string?: string;
				avg: number | null;
				avg_as_string?: string;
				sum: number;
				sum_as_string?: string;
			};
		}>();
	});

	test("fails when using a non-numeric field", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				status_stats: {
					stats: {
						field: "status";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			status_stats: InvalidFieldTypeInAggregation<
				"status",
				"orders",
				Aggregations["input"]["status_stats"],
				"pending" | "completed" | "cancelled",
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					stats: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["invalid_stats"]
			>;
		}>();
	});

	test("omits formatted stats labels when there are no values", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				scores: { stats: { field: "score"; format: "0.00" } };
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
