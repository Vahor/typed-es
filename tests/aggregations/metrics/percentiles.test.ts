import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("Percentiles Aggregation", () => {
	test("accept nullable fields", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{ scores: { percentiles: { field: "nullable"; percents: [95] } } }
		>["aggregations"];

		expectTypeOf<
			keyof Aggregations["scores"]["values"]
		>().toEqualTypeOf<"95.0">();
	});

	test("simple", () => {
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

	test("with custom percents", () => {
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

	test("with keyed=false", () => {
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

	test("runtime percent arrays accept decimal keys", () => {
		type Values = TestAggregationOutput<
			"demo",
			{ p: { percentiles: { field: "score"; percents: number[] } } }
		>["aggregations"]["p"]["values"];
		expectTypeOf<keyof Values>().toEqualTypeOf<`${number}`>();
	});
});
