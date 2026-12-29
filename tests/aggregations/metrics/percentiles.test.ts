import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Percentiles Aggregation", () => {
	test("accepts histogram and exponential histogram fields", () => {
		type Result = TypedSearchResponse<
			{
				index: "latency";
				aggs: {
					ordinary: {
						percentiles: { field: "load_time"; percents: [95, 99.9] };
					};
					exponential: {
						percentiles: { field: "duration"; percents: [95, 99.9] };
					};
				};
			},
			{
				latency: {
					load_time: { values: readonly number[]; counts: readonly number[] };
					duration: {
						scale: number;
						positive: { indices: number[]; counts: number[] };
					};
				};
			}
		>["aggregations"];
		expectTypeOf<Result["ordinary"]["values"]>().toEqualTypeOf<
			Record<"95.0" | "99.9", number | null>
		>();
		expectTypeOf<Result["exponential"]>().toEqualTypeOf<Result["ordinary"]>();
	});

	test("sorts unkeyed percentile keys numerically", () => {
		type Values = TestAggregationOutput<
			"demo",
			{
				scores: {
					percentiles: {
						field: "price";
						percents: readonly [99, 25, 90.5];
						keyed: false;
					};
				};
			}
		>["aggregations"]["scores"]["values"];
		expectTypeOf<Values[0]["key"]>().toEqualTypeOf<25>();
		expectTypeOf<Values[1]["key"]>().toEqualTypeOf<90.5>();
		expectTypeOf<Values[2]["key"]>().toEqualTypeOf<99>();
		expectTypeOf<Values["length"]>().toEqualTypeOf<3>();
	});

	test("keeps numeric keys for a dynamic unkeyed list", () => {
		type Values = TestAggregationOutput<
			"demo",
			{
				p: {
					percentiles: { field: "score"; percents: number[]; keyed: false };
				};
			}
		>["aggregations"]["p"]["values"];
		expectTypeOf<Values>().toEqualTypeOf<
			Array<{ key: number; value: number | null; value_as_string?: string }>
		>();
	});

	test("accept nullable fields", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{ scores: { percentiles: { field: "nullable"; percents: [95] } } }
		>["aggregations"];

		expectTypeOf<
			keyof Aggregations["scores"]["values"]
		>().toEqualTypeOf<"95.0">();
	});

	test("maps default percentile keys to nullable values", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				load_time_outlier: {
					percentiles: {
						field: "total";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_outlier: {
				values: {
					"1.0": number | null;
					"5.0": number | null;
					"25.0": number | null;
					"50.0": number | null;
					"75.0": number | null;
					"95.0": number | null;
					"99.0": number | null;
				};
			};
		}>();
	});

	test("formats whole and fractional percents as decimal string keys", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				load_time_outlier: {
					percentiles: {
						field: "total";
						percents: [95, 99, 99.9];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_outlier: {
				values: {
					"95.0": number | null;
					"99.0": number | null;
					"99.9": number | null;
				};
			};
		}>();
	});

	test("returns numeric keys and nullable values when keyed is false", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				load_time_outlier: {
					percentiles: {
						field: "total.some_format";
						keyed: false;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_outlier: {
				values: [
					{
						key: 1;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 5;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 25;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 50;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 75;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 95;
						value: number | null;
						value_as_string?: string;
					},
					{
						key: 99;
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
				load_time_outlier: {
					percentiles: {
						field: "id";
						keyed: false;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_outlier: InvalidFieldTypeInAggregation<
				"id",
				"orders",
				Aggregations["input"]["load_time_outlier"],
				string,
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				load_time_outlier: {
					percentiles: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			load_time_outlier: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["load_time_outlier"]
			>;
		}>();
	});

	test("infers numeric string keys for a dynamic list of percents", () => {
		type Values = TestAggregationOutput<
			"demo",
			{ p: { percentiles: { field: "score"; percents: number[] } } }
		>["aggregations"]["p"]["values"];
		expectTypeOf<keyof Values>().toEqualTypeOf<`${number}`>();
	});
});
