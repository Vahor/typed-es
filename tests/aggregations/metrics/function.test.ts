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
	test("numeric metrics and value_count accept pre-aggregated histograms", () => {
		type Latency = { field: "latency_histo" };
		type Result = TypedSearchResponse<
			{
				index: "metrics_index";
				aggs: {
					avg_latency: { avg: Latency };
					min_latency: { min: Latency };
					max_latency: { max: Latency };
					total_latency: { sum: Latency };
					total_requests: { value_count: Latency };
					distinct: { cardinality: Latency };
					fallback: { sum: { field: "latency_histo"; missing: 0 } };
					incomplete: { avg: { field: "incomplete" } };
				};
			},
			{
				metrics_index: {
					latency_histo: {
						values: readonly number[];
						counts: readonly number[];
					};
					incomplete: { values: number[] };
				};
			}
		>["aggregations"];
		expectTypeOf<Result["avg_latency"]["value"]>().toEqualTypeOf<
			number | null
		>();
		expectTypeOf<Result["min_latency"]["value"]>().toEqualTypeOf<
			number | null
		>();
		expectTypeOf<Result["max_latency"]["value"]>().toEqualTypeOf<
			number | null
		>();
		expectTypeOf<Result["total_latency"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Result["total_requests"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Result["distinct"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"latency_histo", "metrics_index", unknown>
		>();
		expectTypeOf<Result["fallback"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"latency_histo", "metrics_index", unknown>
		>();
		expectTypeOf<Result["incomplete"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"incomplete", "metrics_index", unknown>
		>();
	});

	test("formatted sums include a label for both fields and scripts", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				price: { sum: { field: "price"; format: "#.00"; missing: 100 } };
				computed: { sum: { script: { source: "return 1" }; format: "#.00" } };
				dynamic: { sum: { field: "price"; format?: string } };
			}
		>["aggregations"];
		expectTypeOf<Result["price"]["value_as_string"]>().toEqualTypeOf<string>();
		expectTypeOf<
			Result["computed"]["value_as_string"]
		>().toEqualTypeOf<string>();
		expectTypeOf<Result["dynamic"]["value_as_string"]>().toEqualTypeOf<
			string | undefined
		>();
	});

	test("counts only return a numeric value", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				unique: {
					cardinality: {
						field: "entity_id";
						precision_threshold: 100;
						execution_hint: "direct";
						missing: "N/A";
					};
				};
				total: { value_count: { script: { source: "return 1" } } };
			}
		>["aggregations"];
		expectTypeOf<Result>().toEqualTypeOf<{
			unique: { value: number };
			total: { value: number };
		}>();
	});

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

	test("empty inputs allow null averages and extrema even for required fields", () => {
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
		expectTypeOf<Output["average"]["value"]>().toEqualTypeOf<number | null>();
		expectTypeOf<Output["minimum"]["value"]>().toEqualTypeOf<number | null>();
		expectTypeOf<Output["maximum"]["value"]>().toEqualTypeOf<number | null>();
		expectTypeOf<Output["optional"]["value"]>().toEqualTypeOf<number | null>();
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
				value: number | null;
				value_as_string?: string;
			};
		}>();
	});

	test("a computed minimum can be null on a required field", () => {
		const fn = "min";
		const query = typedEs(client, {
			index: "orders",
			aggs: { value: { [fn]: { field: "total" } } },
		});
		type Output = TypedSearchResponse<typeof query, CustomIndexes>;
		expectTypeOf<Output["aggregations"]["value"]["value"]>().toEqualTypeOf<
			number | null
		>();
	});

	test("a conditional minimum or maximum still requires a null check", () => {
		type Result = TestAggregationOutput<
			"orders",
			{ value: { min: { field: "total" } } | { max: { field: "total" } } }
		>["aggregations"]["value"];
		expectTypeOf<Result["value"]>().toEqualTypeOf<number | null>();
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
						value: number | null;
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
				value: number | null;
				value_as_string?: string;
			};
			num_min: {
				value: number | null;
				value_as_string?: string;
			};
			date_min: {
				value: number | null;
				value_as_string?: string;
			};
			str_max: {
				value: number | null;
				value_as_string?: string;
			};
			num_max: {
				value: number | null;
				value_as_string?: string;
			};
			date_max: {
				value: number | null;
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
				value: number | null;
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
			};
			num_value_count: {
				value: number;
			};
			date_value_count: {
				value: number;
			};
			str_cardinality: {
				value: number;
			};
			num_cardinality: {
				value: number;
			};
			date_cardinality: {
				value: number;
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
			Aggregations["invalid"]
		>().toEqualTypeOf<"Field 'entity_id' on index 'demo' has type 'string' but aggregation requires 'number'">();
	});

	test("formatted averages and extrema omit the label for empty inputs", () => {
		type Results = TestAggregationOutput<
			"demo",
			{
				mean: { avg: { field: "score"; format: "0.0" } };
				earliest: { min: { field: "date"; format: "yyyy-MM-dd" } };
				highest: { max: { script: { source: "return 1" }; format: "0.00" } };
			}
		>["aggregations"];
		type Expected =
			| { value: number; value_as_string: string }
			| { value: null; value_as_string?: never };
		expectTypeOf<Results["mean"]>().toEqualTypeOf<Expected>();
		expectTypeOf<Results["earliest"]>().toEqualTypeOf<Expected>();
		expectTypeOf<Results["highest"]>().toEqualTypeOf<Expected>();
	});
});
