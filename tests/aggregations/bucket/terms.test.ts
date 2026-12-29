import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { CustomIndexes, TestAggregationOutput } from "../../shared";

describe("Terms Aggregations", () => {
	test("pairs boolean keys with their labels and preserves a literal true field", () => {
		type Result = TypedSearchResponse<
			{
				index: "docs";
				aggs: {
					by_state: { terms: { field: "active" } };
					verified: { terms: { field: "verified" } };
				};
			},
			{ docs: { active: boolean; verified: true } }
		>["aggregations"];
		type State = Result["by_state"]["buckets"][number];
		expectTypeOf<
			Extract<State, { key: 0 }>["key_as_string"]
		>().toEqualTypeOf<"false">();
		expectTypeOf<
			Extract<State, { key: 1 }>["key_as_string"]
		>().toEqualTypeOf<"true">();
		expectTypeOf<Result["verified"]["buckets"][number]>().toEqualTypeOf<{
			key: 1;
			key_as_string: "true";
			doc_count: number;
		}>();
	});

	test("allows epoch keys for ISO strings and numeric keys for booleans", () => {
		type Result = TypedSearchResponse<
			{
				index: "docs";
				aggs: {
					days: { terms: { field: "date" } };
					enabled: { terms: { field: "active" } };
				};
			},
			{ docs: { active: boolean; date: string } }
		>["aggregations"];
		type Day = Result["days"]["buckets"][number];
		expectTypeOf<Day["key"]>().toEqualTypeOf<string | number>();
		expectTypeOf<Day["key_as_string"]>().toEqualTypeOf<string | undefined>();
		expectTypeOf<Result["enabled"]["buckets"][number]["key"]>().toEqualTypeOf<
			0 | 1
		>();
	});

	describe("bucket keys and document counts", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				states: {
					terms: {
						field: "status";
						missing: "unknown";
						show_term_doc_count_error: true;
					};
				};
				dynamic: { terms: { field: string } };
				scripted: { terms: { script: "return 'tag'" } };
			}
		>["aggregations"];

		type State = Aggregations["states"]["buckets"][number];

		test("includes the missing value in the status key union", () => {
			expectTypeOf<State["key"]>().toEqualTypeOf<
				CustomIndexes["orders"]["status"] | "unknown"
			>();
		});

		test("includes the per-bucket error bound when requested", () => {
			expectTypeOf<
				State["doc_count_error_upper_bound"]
			>().toEqualTypeOf<number>();
		});

		test("allows string or number keys for a dynamic field name", () => {
			expectTypeOf<
				Aggregations["dynamic"]["buckets"][number]["key"]
			>().toEqualTypeOf<string | number>();
		});

		test("allows string or number keys for a script", () => {
			expectTypeOf<
				Aggregations["scripted"]["buckets"][number]["key"]
			>().toEqualTypeOf<string | number>();
		});
	});

	test("infers scalar keys for numeric, array and enum fields", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				number_agg: {
					terms: {
						field: "user_id";
					};
				};
				string_agg: {
					terms: {
						field: "product_ids";
					};
				};
				string_enum_agg: {
					terms: {
						field: "status";
						size: 10;
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			number_agg: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: number;
					key_as_string?: string;
					doc_count: number;
				}>;
			};
			string_agg: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
				}>;
			};
			string_enum_agg: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: "pending" | "completed" | "cancelled";
					doc_count: number;
				}>;
			};
		}>();
	});

	test("returns epoch keys and formatted labels for dates", () => {
		type Bucket = TestAggregationOutput<
			"test_types",
			{ dates: { terms: { field: "timestamp" } } }
		>["aggregations"]["dates"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				terms_agg: {
					terms: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			terms_agg: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["terms_agg"]
			>;
		}>();
	});

	describe("fields on different variants of a document", () => {
		type Aggregations = TypedSearchResponse<
			{
				index: "events";
				aggs: {
					by_tag: { terms: { field: "payload.tags" } };
					views: { sum: { field: "payload.views" } };
				};
			},
			{
				events: {
					payload: { tags: readonly ("news" | "sport")[] } | { views: number };
				};
			}
		>["aggregations"];

		test("infers literal bucket keys from the tags array", () => {
			expectTypeOf<
				Aggregations["by_tag"]["buckets"][number]["key"]
			>().toEqualTypeOf<"news" | "sport">();
		});

		test("infers a numeric sum from the views field", () => {
			expectTypeOf<Aggregations["views"]["value"]>().toEqualTypeOf<number>();
		});
	});

	test("reports zero error for the aggregation and each bucket ordered by key", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				by_key: {
					terms: {
						field: "status";
						order: { _key: "desc" };
						show_term_doc_count_error: true;
					};
				};
			}
		>["aggregations"]["by_key"];
		expectTypeOf<Result["doc_count_error_upper_bound"]>().toEqualTypeOf<0>();
		expectTypeOf<
			Result["buckets"][number]["doc_count_error_upper_bound"]
		>().toEqualTypeOf<0>();
	});

	test("includes a label for each formatted numeric terms key", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				scores: { terms: { field: "score"; format: "000" } };
			}
		>["aggregations"]["scores"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});
});
