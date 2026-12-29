import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Histogram Aggregations", () => {
	test("counts pre-aggregated histogram values in each interval", () => {
		type Buckets = TypedSearchResponse<
			{
				index: "metrics_index";
				aggs: {
					latency_buckets: {
						histogram: { field: "latency_histo"; interval: 5 };
					};
				};
			},
			{
				metrics_index: {
					latency_histo: {
						values: readonly number[];
						counts: readonly number[];
					};
				};
			}
		>["aggregations"]["latency_buckets"]["buckets"];
		expectTypeOf<Buckets[number]>().toEqualTypeOf<{
			key: number;
			doc_count: number;
		}>();
	});

	test("accepts numeric range fields", () => {
		type Buckets = TypedSearchResponse<
			{
				index: "sales";
				aggs: { prices: { histogram: { field: "price"; interval: 50 } } };
			},
			{ sales: { price: { gte: number; lt: number } } }
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets[number]>().toEqualTypeOf<{
			key: number;
			doc_count: number;
		}>();
	});

	test("rejects missing values and child aggregations on histogram fields", () => {
		type Result = TypedSearchResponse<
			{
				index: "metrics";
				aggs: {
					fallback: {
						histogram: { field: "latency"; interval: 5; missing: 0 };
					};
					children: {
						histogram: { field: "latency"; interval: 5 };
						aggs: { avg_time: { avg: { field: "time" } } };
					};
				};
			},
			{
				metrics: {
					latency: { values: number[]; counts: number[] };
					time: number;
				};
			}
		>["aggregations"];
		expectTypeOf<Result["fallback"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"latency", "metrics", unknown>
		>();
		expectTypeOf<Result["children"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"latency", "metrics", unknown>
		>();
	});

	test("default", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					histogram: {
						field: "score";
						interval: 50;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			prices: {
				buckets: Array<{
					key: number;
					doc_count: number;
				}>;
			};
		}>();
	});

	test("with keyed", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					histogram: {
						field: "score";
						interval: 50;
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			prices: {
				buckets: Record<
					`${number}`,
					{
						key: number;
						doc_count: number;
					}
				>;
			};
		}>();
	});

	test("fails when using a non-numeric field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					histogram: {
						field: "entity_id";
						interval: 50;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			prices: InvalidFieldTypeInAggregation<
				"entity_id",
				"demo",
				Aggregations["input"]["prices"],
				string,
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					histogram: {
						field: "invalid";
						interval: 50;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			prices: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["prices"]
			>;
		}>();
	});
});
