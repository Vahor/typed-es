import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("BoxPlot Aggregations", () => {
	test("accepts histogram and exponential histogram fields", () => {
		type Result = TypedSearchResponse<
			{
				index: "latency";
				aggs: {
					ordinary: { boxplot: { field: "load_time" } };
					exponential: { boxplot: { field: "duration" } };
					range: { boxplot: { field: "bounds" } };
				};
			},
			{
				latency: {
					load_time: { values: readonly number[]; counts: readonly number[] };
					duration: {
						scale: number;
						positive: { indices: number[]; counts: number[] };
					};
					bounds: { gte: number; lt: number };
				};
			}
		>["aggregations"];
		expectTypeOf<Result["ordinary"]["q2"]>().toEqualTypeOf<number | "NaN">();
		expectTypeOf<Result["exponential"]>().toEqualTypeOf<Result["ordinary"]>();
		expectTypeOf<Result["range"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"bounds", "latency", unknown>
		>();
	});

	test("allows non-finite strings for empty input", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				load_time_boxplot: {
					boxplot: {
						field: "load_time";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_boxplot: {
				min: number | "Infinity";
				max: number | "-Infinity";
				q1: number | "NaN";
				q2: number | "NaN";
				q3: number | "NaN";
				lower: number | "NaN";
				upper: number | "-Infinity";
			};
		}>();
	});

	test("fails when using an invalid field type", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					boxplot: {
						field: "entity_id";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldTypeInAggregation<
				"entity_id",
				"demo",
				Aggregations["input"]["invalid_stats"],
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
					boxplot: {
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

	test("includes labels for all seven box plot values even on empty input", () => {
		type Plot = TestAggregationOutput<
			"demo",
			{
				prices: { boxplot: { field: "price"; format: "0.00" } };
			}
		>["aggregations"]["prices"];
		type Labels = "min" | "max" | "q1" | "q2" | "q3" | "lower" | "upper";
		expectTypeOf<Plot[`${Labels}_as_string`]>().toEqualTypeOf<string>();
		expectTypeOf<Plot["q2"]>().toEqualTypeOf<number | "NaN">();
	});
});
