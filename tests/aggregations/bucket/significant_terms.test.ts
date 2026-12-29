import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Significant Terms Aggregations", () => {
	test("basic use", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_terms_agg: {
					significant_terms: {
						field: "entity_id";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			significant_terms_agg: {
				doc_count: number;
				bg_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
					score: number;
					bg_count: number;
				}>;
			};
		}>();
	});

	test("pairs numeric boolean keys with their formatted labels", () => {
		type Bucket = TypedSearchResponse<
			{
				index: "docs";
				aggs: { states: { significant_terms: { field: "active" } } };
			},
			{ docs: { active: readonly boolean[] } }
		>["aggregations"]["states"]["buckets"][number];
		expectTypeOf<
			Extract<Bucket, { key: 0 }>["key_as_string"]
		>().toEqualTypeOf<false>();
		expectTypeOf<
			Extract<Bucket, { key: 1 }>["key_as_string"]
		>().toEqualTypeOf<true>();
	});

	test("returns epoch keys and formatted labels for dates", () => {
		type Bucket = TestAggregationOutput<
			"test_types",
			{ dates: { significant_terms: { field: "timestamp" } } }
		>["aggregations"]["dates"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_terms_agg: {
					significant_terms: {
						field: "invalid_field";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			significant_terms_agg: InvalidFieldInAggregation<
				"invalid_field",
				"demo",
				Aggregations["input"]["significant_terms_agg"]
			>;
		}>();
	});

	test("infers numeric bucket keys for an integer field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_terms_agg: {
					significant_terms: {
						field: "score";
					};
				};
			}
		>;
		expectTypeOf<
			Aggregations["aggregations"]["significant_terms_agg"]["buckets"][number]["key"]
		>().toEqualTypeOf<number>();
	});

	test("with avg sub aggregation", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_terms_agg: {
					significant_terms: {
						field: "entity_id";
					};
					aggs: {
						avg_score: {
							avg: { field: "score" };
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			significant_terms_agg: {
				doc_count: number;
				bg_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
					score: number;
					bg_count: number;
					avg_score: {
						value: number | null;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("includes a label for each formatted numeric significant_terms key", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				scores: { significant_terms: { field: "score"; format: "000" } };
			}
		>["aggregations"]["scores"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});
});
