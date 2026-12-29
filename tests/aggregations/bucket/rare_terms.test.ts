import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Rare Terms Aggregations", () => {
	test("infers scalar keys for numeric, array and enum fields", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				number_agg: {
					rare_terms: {
						field: "user_id";
					};
				};
				string_agg: {
					rare_terms: {
						field: "product_ids";
					};
				};
				string_enum_agg: {
					rare_terms: {
						field: "status";
						max_doc_count: 2;
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			number_agg: {
				buckets: Array<{
					key: number;
					key_as_string?: string;
					doc_count: number;
				}>;
			};
			string_agg: {
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
				}>;
			};
			string_enum_agg: {
				buckets: Array<{
					key: "pending" | "completed" | "cancelled";
					doc_count: number;
				}>;
			};
		}>();
	});

	test("pairs numeric boolean keys with their formatted labels", () => {
		type Bucket = TypedSearchResponse<
			{
				index: "docs";
				aggs: { states: { rare_terms: { field: "active" } } };
			},
			{ docs: { active: readonly boolean[] } }
		>["aggregations"]["states"]["buckets"][number];
		expectTypeOf<
			Extract<Bucket, { key: 0 }>["key_as_string"]
		>().toEqualTypeOf<"false">();
		expectTypeOf<
			Extract<Bucket, { key: 1 }>["key_as_string"]
		>().toEqualTypeOf<"true">();
	});

	test("returns epoch keys and formatted labels for dates", () => {
		type Bucket = TestAggregationOutput<
			"test_types",
			{ dates: { rare_terms: { field: "timestamp" } } }
		>["aggregations"]["dates"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				rare_terms_agg: {
					rare_terms: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rare_terms_agg: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["rare_terms_agg"]
			>;
		}>();
	});

	test("includes a label for each formatted numeric rare_terms key", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				scores: { rare_terms: { field: "score"; format: "000" } };
			}
		>["aggregations"]["scores"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});
});
