import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { CustomIndexes, TestAggregationOutput } from "../../shared";

describe("Terms Aggregations", () => {
	test("preserve missing values, errors and dynamic keys", () => {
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
		expectTypeOf<State["key"]>().toEqualTypeOf<
			CustomIndexes["orders"]["status"] | "unknown"
		>();
		expectTypeOf<
			State["doc_count_error_upper_bound"]
		>().toEqualTypeOf<number>();
		expectTypeOf<
			Aggregations["dynamic"]["buckets"][number]["key"]
		>().toEqualTypeOf<string | number>();
		expectTypeOf<
			Aggregations["scripted"]["buckets"][number]["key"]
		>().toEqualTypeOf<string | number>();
	});

	test("without other aggs", () => {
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
					doc_count: number;
				}>;
			};
			string_agg: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: string;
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

	test("preserve key types across alternative document shapes", () => {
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

		expectTypeOf<
			Aggregations["by_tag"]["buckets"][number]["key"]
		>().toEqualTypeOf<"news" | "sport">();
		expectTypeOf<Aggregations["views"]["value"]>().toEqualTypeOf<number>();
	});
});
