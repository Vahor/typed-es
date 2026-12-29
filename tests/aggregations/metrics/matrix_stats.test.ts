import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("Matrix Stats Aggregations", () => {
	test("allows omitted fields and rows in any order with literal self-correlations", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				statistics: {
					matrix_stats: {
						fields: ["price", "score"];
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			statistics: {
				doc_count: number;
				fields?: Array<
					| {
							name: "price";
							count: number;
							mean: number;
							variance: number | "NaN";
							skewness: number | "NaN";
							kurtosis: number | "NaN";
							covariance: Record<"price" | "score", number | "NaN">;
							correlation: {
								price: 1.0;
								score: number | "NaN";
							};
					  }
					| {
							name: "score";
							count: number;
							mean: number;
							variance: number | "NaN";
							skewness: number | "NaN";
							kurtosis: number | "NaN";
							covariance: Record<"price" | "score", number | "NaN">;
							correlation: {
								price: number | "NaN";
								score: 1.0;
							};
					  }
				>;
			};
		}>();
	});

	test("with non string literal field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				statistics: {
					matrix_stats: {
						fields: string[];
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			statistics: {
				doc_count: number;
				fields?: Array<{
					name: string;
					count: number;
					mean: number;
					variance: number | "NaN";
					skewness: number | "NaN";
					kurtosis: number | "NaN";
					covariance: Record<string, number | "NaN">;
					correlation: Record<string, number | "NaN">;
				}>;
			};
		}>();
	});

	test("fails when using an invalid type field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					matrix_stats: {
						fields: ["entity_id", "score"];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: {
				doc_count: number;
				fields?: Array<
					| InvalidFieldTypeInAggregation<
							"entity_id",
							"demo",
							Aggregations["input"]["invalid_stats"],
							string,
							number
					  >
					| {
							name: "score";
							count: number;
							mean: number;
							variance: number | "NaN";
							skewness: number | "NaN";
							kurtosis: number | "NaN";
							covariance: Record<"entity_id" | "score", number | "NaN">;
							correlation: {
								entity_id: number | "NaN";
								score: 1.0;
							};
					  }
				>;
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					matrix_stats: {
						fields: ["invalid", "score"];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: {
				doc_count: number;
				fields?: Array<
					| InvalidFieldInAggregation<
							"invalid",
							"demo",
							Aggregations["input"]["invalid_stats"]
					  >
					| {
							name: "score";
							count: number;
							mean: number;
							variance: number | "NaN";
							skewness: number | "NaN";
							kurtosis: number | "NaN";
							covariance: Record<"invalid" | "score", number | "NaN">;
							correlation: {
								invalid: number | "NaN";
								score: 1.0;
							};
					  }
				>;
			};
		}>();
	});
});
