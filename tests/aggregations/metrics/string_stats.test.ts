import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("String Stats Aggregation", () => {
	test("allows null lengths and entropy while keeping count numeric", () => {
		type Aggregations = TestAggregationOutput<
			"reviews",
			{
				rating_stats: {
					string_stats: { field: "rating.string" };
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rating_stats: {
				count: number;
				min_length: number | null;
				max_length: number | null;
				avg_length: number | null;
				entropy: number | null;
			};
		}>();
	});

	test("includes a nullable distribution when show_distribution is true", () => {
		type Aggregations = TestAggregationOutput<
			"reviews",
			{
				rating_stats: {
					string_stats: { field: "rating.string"; show_distribution: true };
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rating_stats: {
				count: number;
				min_length: number | null;
				max_length: number | null;
				avg_length: number | null;
				entropy: number | null;
				distribution: Record<string, number> | null;
			};
		}>();
	});

	test("allows an omitted distribution for a runtime flag", () => {
		type Results = TestAggregationOutput<
			"reviews",
			{
				dynamic: {
					string_stats: { field: "rating.string"; show_distribution: boolean };
				};
				disabled: {
					string_stats: { field: "rating.string"; show_distribution: false };
				};
			}
		>["aggregations"];
		expectTypeOf<Results["dynamic"]>().toEqualTypeOf<{
			count: number;
			min_length: number | null;
			max_length: number | null;
			avg_length: number | null;
			entropy: number | null;
			distribution?: Record<string, number> | null;
		}>();
		expectTypeOf<
			"distribution" extends keyof Results["disabled"] ? true : false
		>().toEqualTypeOf<false>();
	});

	test("fails when using an invalid type field", () => {
		type Aggregations = TestAggregationOutput<
			"reviews",
			{
				rating_stats: { string_stats: { field: "rating" } };
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rating_stats: InvalidFieldTypeInAggregation<
				"rating",
				"reviews",
				Aggregations["input"]["rating_stats"],
				number,
				string
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"reviews",
			{
				invalid_stats: {
					string_stats: { field: "invalid" };
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldInAggregation<
				"invalid",
				"reviews",
				Aggregations["input"]["invalid_stats"]
			>;
		}>();
	});
});
