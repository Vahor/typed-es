import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Multi Terms Aggregations", () => {
	test("retains a status enum after a numeric field", () => {
		type Bucket = TestAggregationOutput<
			"orders",
			{
				pairs: {
					multi_terms: { terms: [{ field: "user_id" }, { field: "status" }] };
				};
			}
		>["aggregations"]["pairs"]["buckets"][number];
		expectTypeOf<
			Bucket["key_as_string"]
		>().toEqualTypeOf<`${number}|${"pending" | "completed" | "cancelled"}`>();
	});

	test("keeps all four enum keys without expanding every combination in the label", () => {
		type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
		type Code = `x${Digit}${Digit}`;
		type Term = { field: "code" };
		type Bucket = TypedSearchResponse<
			{
				index: "log";
				aggs: { a: { multi_terms: { terms: [Term, Term, Term, Term] } } };
			},
			{ log: { code: Code } }
		>["aggregations"]["a"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<[Code, Code, Code, Code]>();
		expectTypeOf<
			Bucket["key_as_string"]
		>().toEqualTypeOf<`${Code}|${string}|${string}|${string}`>();
	});

	test("returns formatted numeric parts as strings and preserves raw numeric parts", () => {
		type Bucket = TestAggregationOutput<
			"orders",
			{
				pairs: {
					multi_terms: {
						terms: [{ field: "total"; format: "000.00" }, { field: "user_id" }];
					};
				};
			}
		>["aggregations"]["pairs"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<[string, number]>();
		expectTypeOf<
			Bucket["key_as_string"]
		>().toEqualTypeOf<`${string}|${number}`>();
	});

	test("keeps dynamic term lists open", () => {
		type Bucket = TestAggregationOutput<
			"orders",
			{
				pairs: { multi_terms: { terms: { field: "total" }[] } };
			}
		>["aggregations"]["pairs"]["buckets"][number];
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<string>();
	});

	test("preserves booleans and formatted dates in the key tuple", () => {
		type Result = TypedSearchResponse<
			{
				index: "docs";
				aggs: {
					pairs: {
						multi_terms: { terms: [{ field: "active" }, { field: "date" }] };
					};
				};
			},
			{ docs: { active: boolean; date: Date } }
		>["aggregations"]["pairs"];
		expectTypeOf<Result["buckets"][number]["key"]>().toEqualTypeOf<
			[boolean, string]
		>();
		expectTypeOf<
			Result["buckets"][number]["key_as_string"]
		>().toEqualTypeOf<`${boolean}|${string}`>();
	});

	test("infers the status and user ID tuple in request order", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				status_and_user: {
					multi_terms: {
						terms: [{ field: "status" }, { field: "user_id" }];
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			status_and_user: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: ["pending" | "completed" | "cancelled", number];
					key_as_string: `${"pending" | "completed" | "cancelled"}|${number}`;
					doc_count: number;
				}>;
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				multi_terms_agg: {
					multi_terms: {
						terms: [{ field: "invalid" }, { field: "user_id" }];
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			multi_terms_agg: InvalidFieldInAggregation<
				"user_id" | "invalid",
				"demo",
				Aggregations["input"]["multi_terms_agg"]
			>;
		}>();
	});

	test("keeps the ordered key tuple alongside the sum in each bucket", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				status_and_user: {
					multi_terms: {
						terms: [{ field: "status" }, { field: "user_id" }];
					};
					aggs: {
						total_quantity: {
							sum: {
								field: "total";
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			status_and_user: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: ["pending" | "completed" | "cancelled", number];
					key_as_string: `${"pending" | "completed" | "cancelled"}|${number}`;
					doc_count: number;
					total_quantity: {
						value: number;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("only reports the invalid field", () => {
		type Error = TestAggregationOutput<
			"orders",
			{
				bad: {
					multi_terms: {
						terms: [{ field: "total" }, { field: "typo" }];
					};
				};
			}
		>["aggregations"]["bad"];
		expectTypeOf<Error>().toEqualTypeOf<"Unknown or non-leaf field 'typo' in 'orders'.">();
	});

	test("makes the per-bucket error optional for a dynamic `show_term_doc_count_error`", () => {
		type Bucket = TestAggregationOutput<
			"orders",
			{
				result: {
					multi_terms: {
						terms: [{ field: "status" }, { field: "total" }];
						show_term_doc_count_error?: boolean;
					};
				};
			}
		>["aggregations"]["result"]["buckets"][number];
		expectTypeOf<Pick<Bucket, "doc_count_error_upper_bound">>().toEqualTypeOf<{
			doc_count_error_upper_bound?: number;
		}>();
	});

	test("reports zero error for the aggregation and each bucket ordered by key", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				by_key: {
					multi_terms: {
						terms: [{ field: "status" }, { field: "total" }];
						order: [{ _key: "asc" }];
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
});
