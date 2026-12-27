import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Reverse Nested Aggregations", () => {
	test("reverse_nested without sub-aggregations", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				rev: {
					reverse_nested: {
						path: "shipping_address";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rev: {
				doc_count: number;
			};
		}>();
	});

	test("preserves country keys and literal status keys", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				rev: {
					reverse_nested: {
						path: "shipping_address";
					};
					aggs: {
						by_country: {
							terms: {
								field: "shipping_address.country";
								size: 5;
							};
						};
						by_status: {
							terms: {
								field: "status";
								size: 10;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rev: {
				doc_count: number;
				by_country: {
					doc_count_error_upper_bound: number;
					sum_other_doc_count: number;
					buckets: Array<{
						key: string | number;
						key_as_string?: string;
						doc_count: number;
					}>;
				};
				by_status: {
					doc_count_error_upper_bound: number;
					sum_other_doc_count: number;
					buckets: Array<{
						key: "pending" | "completed" | "cancelled";
						doc_count: number;
					}>;
				};
			};
		}>();
	});

	test("reverse_nested with default path", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				rev: {
					reverse_nested: {};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			rev: {
				doc_count: number;
			};
		}>();
	});

	test("infers term keys for comment authors and parent issue tags", () => {
		type Aggregations = TestAggregationOutput<
			"issues",
			{
				comments: {
					nested: {
						path: "comments";
					};
					aggs: {
						top_usernames: {
							terms: {
								field: "comments.username";
							};
							aggs: {
								comment_to_issue: {
									reverse_nested: {};
									aggs: {
										top_tags: {
											terms: {
												field: "tags";
											};
										};
									};
								};
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toMatchTypeOf<{
			comments: {
				doc_count: number;
				top_usernames: {
					buckets: Array<{
						key: string | number;
						key_as_string?: string;
						doc_count: number;
						comment_to_issue: {
							doc_count: number;
							top_tags: {
								buckets: Array<{
									key: string | number;
									key_as_string?: string;
									doc_count: number;
								}>;
							};
						};
					}>;
				};
			};
		}>();
	});
});
