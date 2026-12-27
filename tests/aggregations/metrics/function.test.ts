import { describe, expectTypeOf, test } from "bun:test";
import {
	type AggregationField,
	type InvalidFieldInAggregation,
	type InvalidFieldTypeInAggregation,
	typedEs,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import {
	type CustomIndexes,
	client,
	type TestAggregationOutput,
} from "../../shared";

describe("Leaf Function Aggregations", () => {
	test("script-only extrema can be null while sums remain numeric", () => {
		type Script = { script: { source: "return 1" } };
		type Result = TestAggregationOutput<
			"demo",
			{
				lowest: { min: Script };
				highest: { max: Script };
				total: { sum: Script };
			}
		>["aggregations"];
		expectTypeOf<Result["lowest"]["value"]>().toEqualTypeOf<number | null>();
		expectTypeOf<Result["highest"]["value"]>().toEqualTypeOf<number | null>();
		expectTypeOf<Result["total"]["value"]>().toEqualTypeOf<number>();
	});

	test("script-only averages can be null on empty input", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{ computed: { avg: { script: { source: "return 1" } } } }
		>["aggregations"];

		expectTypeOf<Aggregations["computed"]["value"]>().toEqualTypeOf<
			number | null
		>();
	});

	test("metric nullability follows explicit null in the field definition", () => {
		type Output = TypedSearchResponse<
			{
				index: "docs";
				aggs: {
					average: { avg: { field: "price" } };
					minimum: { min: { field: "price" } };
					maximum: { max: { field: "price" } };
					optional: { avg: { field: "optional_price" } };
					nullable_average: { avg: { field: "nullable_price" } };
					nullable_minimum: { min: { field: "nullable_price" } };
					nullable_maximum: { max: { field: "optional_nullable_price" } };
					sum: { sum: { field: "nullable_price" } };
					count: { value_count: { field: "nullable_price" } };
					cardinality: { cardinality: { field: "nullable_price" } };
				};
			},
			{
				docs: {
					price: number;
					optional_price?: number;
					nullable_price: number | null;
					optional_nullable_price?: number | null;
				};
			}
		>["aggregations"];
		expectTypeOf<Output["average"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Output["minimum"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Output["maximum"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Output["optional"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Output["nullable_average"]["value"]>().toEqualTypeOf<
			number | null
		>();
		expectTypeOf<Output["nullable_minimum"]["value"]>().toEqualTypeOf<
			number | null
		>();
		expectTypeOf<Output["nullable_maximum"]["value"]>().toEqualTypeOf<
			number | null
		>();
		expectTypeOf<Output["sum"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Output["count"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Output["cardinality"]["value"]>().toEqualTypeOf<number>();
	});

	test("with min", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				min_value: {
					min: {
						field: "total";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			min_value: {
				value: number;
				value_as_string?: string;
			};
		}>();
	});

	test("with generic function", () => {
		const fn = "" as "min" | "max" | "sum" | "avg";
		const query = typedEs(client, {
			index: "orders",
			size: 0,
			_source: false,
			aggs: {
				value: {
					// HACK: adding as "min" to make sure it's not a string
					// HACK: Type assertion needed because TypeScript can't infer the dynamic key
					// All functions in the union return the same structure, so "min" is used as representative
					[fn as "min"]: { field: "total" },
				},
			},
		});
		type Output = TypedSearchResponse<typeof query, CustomIndexes>;
		type Aggregations = Output["aggregations"];
		expectTypeOf<Aggregations>().toEqualTypeOf<{
			value: {
				value: number;
				value_as_string?: string;
			};
		}>();
	});

	test("with conditional generic function", () => {
		const fn = "" as "min" | "max" | "sum" | "avg";
		const query = typedEs(client, {
			index: "orders",
			size: 0,
			_source: false,
			aggs: {
				value: {
					...(fn === "max"
						? {
								max: {
									field: "total" as const,
								},
							}
						: { [fn as "min"]: { field: "total" as const } }),
				},
			},
		});
		type Output = TypedSearchResponse<typeof query, CustomIndexes>;
		type Aggregations = Output["aggregations"];
		expectTypeOf<Aggregations>().toEqualTypeOf<{
			value:
				| {
						value: number;
						value_as_string?: string;
				  }
				| {
						value: number;
						value_as_string?: string;
				  };
		}>();
	});

	test("infers a metric or unsorted top_hits result for the same key", () => {
		const fn = "" as "min" | "max" | "sum" | "avg" | "last";
		const query = typedEs(client, {
			index: "orders",
			size: 0,
			_source: false,
			rest_total_hits_as_int: true,
			aggs: {
				value: {
					...(fn === "last"
						? ({
								top_hits: {
									_source: ["total"],
									size: 1,
								},
							} as const)
						: { [fn as "min"]: { field: "total" as const } }),
				},
			},
		});
		type Output = TypedSearchResponse<typeof query, CustomIndexes>;
		type Aggregations = Output["aggregations"];
		expectTypeOf<Aggregations>().toEqualTypeOf<{
			value:
				| {
						value: number;
						value_as_string?: string;
				  }
				| {
						hits: {
							total: number;
							max_score: number | null;
							hits: Array<{
								_index: "orders";
								_id: string;
								_source: {
									total: number;
								};
								sort: undefined;
								_score: number | null;
							}>;
						};
				  };
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				min_value: {
					min: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			min_value: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["min_value"]
			>;
		}>();
	});

	test("output type should be correct for all agg functions", () => {
		type Aggregations = TestAggregationOutput<
			"test_types",
			{
				str_min: {
					min: {
						field: "name";
					};
				};
				num_min: {
					min: {
						field: "price";
					};
				};
				date_min: {
					min: {
						field: "timestamp";
					};
				};
				//
				str_max: {
					max: {
						field: "name";
					};
				};
				num_max: {
					max: {
						field: "price";
					};
				};
				date_max: {
					max: {
						field: "timestamp";
					};
				};
				//
				str_avg: {
					avg: {
						field: "name";
					};
				};
				num_avg: {
					avg: {
						field: "price";
					};
				};
				date_avg: {
					avg: {
						field: "timestamp";
					};
				};
				//
				str_sum: {
					sum: {
						field: "name";
					};
				};
				num_sum: {
					sum: {
						field: "price";
					};
				};
				date_sum: {
					sum: {
						field: "timestamp";
					};
				};
				//
				str_value_count: {
					value_count: {
						field: "name";
					};
				};
				num_value_count: {
					value_count: {
						field: "price";
					};
				};
				date_value_count: {
					value_count: {
						field: "timestamp";
					};
				};
				//
				str_cardinality: {
					cardinality: {
						field: "name";
					};
				};
				num_cardinality: {
					cardinality: {
						field: "price";
					};
				};
				date_cardinality: {
					cardinality: {
						field: "timestamp";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			str_min: {
				value: number;
				value_as_string?: string;
			};
			num_min: {
				value: number;
				value_as_string?: string;
			};
			date_min: {
				value: number;
				value_as_string?: string;
			};
			str_max: {
				value: number;
				value_as_string?: string;
			};
			num_max: {
				value: number;
				value_as_string?: string;
			};
			date_max: {
				value: number;
				value_as_string?: string;
			};
			str_avg: InvalidFieldTypeInAggregation<
				"name",
				"test_types",
				Aggregations["input"]["str_avg"],
				string,
				number
			>;
			num_avg: {
				value: number;
				value_as_string?: string;
			};
			date_avg: InvalidFieldTypeInAggregation<
				"timestamp",
				"test_types",
				Aggregations["input"]["date_avg"],
				Date,
				number
			>;
			str_sum: InvalidFieldTypeInAggregation<
				"name",
				"test_types",
				Aggregations["input"]["str_sum"],
				string,
				number
			>;
			num_sum: {
				value: number;
				value_as_string?: string;
			};
			date_sum: InvalidFieldTypeInAggregation<
				"timestamp",
				"test_types",
				Aggregations["input"]["date_sum"],
				Date,
				number
			>;
			str_value_count: {
				value: number;
				value_as_string?: string;
			};
			num_value_count: {
				value: number;
				value_as_string?: string;
			};
			date_value_count: {
				value: number;
				value_as_string?: string;
			};
			str_cardinality: {
				value: number;
				value_as_string?: string;
			};
			num_cardinality: {
				value: number;
				value_as_string?: string;
			};
			date_cardinality: {
				value: number;
				value_as_string?: string;
			};
		}>();
	});

	test("diagnostics identify actual and expected field types", () => {
		const field = "entity_id" satisfies AggregationField<"demo", CustomIndexes>;
		const query = typedEs(client, {
			index: "demo",
			aggs: { invalid: { avg: { field } } },
		});

		type Aggregations = Awaited<
			ReturnType<typeof client.search<typeof query>>
		>["aggregations"];
		expectTypeOf<
			Aggregations["invalid"]["error"]
		>().toEqualTypeOf<"Field 'entity_id' on index 'demo' has type 'string' but aggregation requires 'number'">();
	});
});
