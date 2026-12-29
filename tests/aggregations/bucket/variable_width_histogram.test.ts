import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { AtMostN } from "../../../src/types/helpers";
import type { TestAggregationOutput } from "../../shared";

describe("VariableWidthHistogram Aggregations", () => {
	test("default to at most ten buckets", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{ distribution: { variable_width_histogram: { field: "price" } } }
		>["aggregations"];

		expectTypeOf<
			Aggregations["distribution"]["buckets"]["length"]
		>().toEqualTypeOf<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10>();
	});

	test("allows every bucket count up to either target", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				prices: {
					variable_width_histogram: { field: "price"; buckets: 2 | 4 };
				};
			}
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1 | 2 | 3 | 4>();
	});

	test("includes the default when an optional target is omitted", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{ prices: { variable_width_histogram: { field: "price"; buckets?: 2 } } }
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<
			0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
		>();
	});

	test("respect an explicit bucket limit", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					variable_width_histogram: {
						field: "score";
						buckets: 2;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			prices: {
				buckets: AtMostN<
					{
						min: number;
						key: number;
						max: number;
						doc_count: number;
					},
					2
				>;
			};
		}>();

		const buckets = [] as Aggregations["aggregations"]["prices"]["buckets"];
		buckets[0];
		buckets[1];
		// @ts-expect-error: index out of bounds
		buckets[2];
	});

	test("supports nested sub-aggregations in buckets", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					variable_width_histogram: {
						field: "score";
						buckets: 10;
					};
					aggs: {
						by_status: { terms: { field: "price" } };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			prices: {
				buckets: AtMostN<
					{
						min: number;
						key: number;
						max: number;
						doc_count: number;
						by_status: {
							doc_count_error_upper_bound: number;
							sum_other_doc_count: number;
							buckets: Array<{
								key: number;
								key_as_string?: string;
								doc_count: number;
							}>;
						};
					},
					10
				>;
			};
		}>();

		const buckets = [] as Aggregations["aggregations"]["prices"]["buckets"];
		buckets[2];
		buckets[9];
		// @ts-expect-error: index out of bounds
		buckets[10];
	});

	test("fails when using an invalid field type", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					variable_width_histogram: {
						field: "entity_id";
						buckets: 10;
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
					variable_width_histogram: {
						field: "invalid_field";
						buckets: 10;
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

	test("large or runtime bucket counts remain usable", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				many: { variable_width_histogram: { field: "price"; buckets: 1000 } };
				dynamic: {
					variable_width_histogram: { field: "price"; buckets: number };
				};
			}
		>["aggregations"];
		expectTypeOf<
			Aggregations["many"]["buckets"][number]["key"]
		>().toEqualTypeOf<number>();
		expectTypeOf<
			Aggregations["dynamic"]["buckets"][number]["min"]
		>().toEqualTypeOf<number>();
	});

	test("formats the minimum, center and maximum of each bucket", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				prices: {
					variable_width_histogram: {
						field: "price";
						buckets: 2;
						format: "0.00";
					};
				};
			}
		>["aggregations"]["prices"]["buckets"][number];
		expectTypeOf<Bucket>().toEqualTypeOf<{
			key: number;
			min: number;
			max: number;
			doc_count: number;
			key_as_string: string;
			min_as_string: string;
			max_as_string: string;
		}>();
	});
});
