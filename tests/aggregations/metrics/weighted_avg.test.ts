import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("WeightedAvg Aggregations", () => {
	test("default", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				weighted_score: {
					weighted_avg: {
						value: {
							field: "score";
						};
						weight: {
							field: "weight";
						};
					};
				};
				weighted_score_array: {
					weighted_avg: {
						value: {
							field: "score_array";
						};
						weight: {
							field: "weight";
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			weighted_score: {
				value: number | null;
				value_as_string?: string;
			};
			weighted_score_array: {
				value: number | null;
				value_as_string?: string;
			};
		}>();
	});

	test("reports a weight that always supplies multiple values", () => {
		type Aggregation = {
			weighted_avg: { value: { field: "grade" }; weight: { field: "weight" } };
		};
		type Result<Weight> = TypedSearchResponse<
			{ index: "exams"; aggs: { score: Aggregation } },
			{ exams: { grade: number; weight: Weight } }
		>["aggregations"]["score"];
		expectTypeOf<Result<[number, number]>>().toEqualTypeOf<
			InvalidFieldTypeInAggregation<
				"weight",
				"exams",
				Aggregation,
				[number, number],
				number
			>
		>();
		expectTypeOf<Result<number[]>["value"]>().toEqualTypeOf<number | null>();
	});

	test("formats multiple grades with a single weight unless the total weight is zero", () => {
		type Result = TypedSearchResponse<
			{
				index: "exams";
				aggs: {
					weighted_grade: {
						weighted_avg: {
							value: { field: "grade"; missing: 2 };
							weight: { field: "weight"; missing: 3 };
							format: "0.00";
						};
					};
				};
			},
			{ exams: { grade: number[]; weight?: readonly [number] } }
		>["aggregations"]["weighted_grade"];
		expectTypeOf<Result>().toEqualTypeOf<
			| { value: number; value_as_string: string }
			| { value: null; value_as_string?: never }
		>();
	});

	test("with script", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				weighted_score: {
					weighted_avg: {
						value: {
							script: "doc.score.value + 1";
						};
						weight: {
							field: "weight";
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			weighted_score: {
				value: number | null;
				value_as_string?: string;
			};
		}>();
	});

	test("fails when using an invalid field type (weight)", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					weighted_avg: {
						value: {
							field: "score";
						};
						weight: {
							field: "entity_id";
						};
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

	test("fails when using an invalid field (weight)", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					weighted_avg: {
						value: {
							field: "score";
						};
						weight: {
							field: "invalid_field";
						};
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

	test("fails when using an invalid field (value)", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					weighted_avg: {
						value: {
							field: "invalid_field";
						};
						weight: {
							field: "score";
						};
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
});
