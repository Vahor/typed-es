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

	test("returns numeric keys and nullable ranks when keyed is false", () => {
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
						key: 500 | 600;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 500 | 600;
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
});
