import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("PercentileRanks Aggregation", () => {
	test("maps decimal string keys to nullable ranks", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				load_time_ranks: {
					percentile_ranks: {
						field: "total";
						values: [500, 600];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_ranks: {
				values: {
					"500.0": number | null;
					"600.0": number | null;
				};
			};
		}>();
	});

	test("sorts unkeyed ranks and preserves nullable values", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				load_time_ranks: {
					percentile_ranks: {
						field: "total";
						values: [600, 500];
						keyed: false;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_ranks: {
				values: [
					{
						key: 500;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 600;
						value: number | null;
						value_as_string?: string;
					},
				];
			};
		}>();
	});

	test("fails when using an invalid type field", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				load_time_ranks: {
					percentile_ranks: {
						field: "id";
						values: [500, 600];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_ranks: InvalidFieldTypeInAggregation<
				"id",
				"orders",
				Aggregations["input"]["load_time_ranks"],
				string,
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				load_time_ranks: {
					percentile_ranks: {
						field: "invalid";
						values: [500, 600];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_ranks: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["load_time_ranks"]
			>;
		}>();
	});

	test("narrows formatted percentile_ranks labels for keyed and array results", () => {
		type Results = TestAggregationOutput<
			"demo",
			{
				keyed: {
					percentile_ranks: {
						field: "score";
						values: [50, 99.5];
						format: "0.0";
					};
				};
				array: {
					percentile_ranks: {
						field: "score";
						values: [50];
						format: "0.0";
						keyed: false;
					};
				};
			}
		>["aggregations"];
		type Values = Results["keyed"]["values"];
		expectTypeOf<
			Extract<Values, { "50.0": number }>["50.0_as_string"]
		>().toEqualTypeOf<string>();
		expectTypeOf<
			Extract<Values, { "99.5": null }>["99.5_as_string"]
		>().toEqualTypeOf<undefined>();
		expectTypeOf<Results["array"]["values"][0]>().toEqualTypeOf<
			| { key: 50; value: number; value_as_string: string }
			| { key: 50; value: null; value_as_string?: never }
		>();
	});
});
