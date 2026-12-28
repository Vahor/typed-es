import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Bucket Sort Pipeline Aggregation", () => {
	test("keeps term keys and averages without adding a sort result", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				entities: {
					terms: {
						field: "entity_id";
					};
					aggs: {
						avg_score: { avg: { field: "score" } };
						top_entities: {
							bucket_sort: {
								sort: [{ avg_score: "desc" }];
								size: 5;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			entities: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
					avg_score: { value: number | null; value_as_string?: string };
				}>;
			};
		}>();
	});

	test("should work with histogram aggregation", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				score_histogram: {
					histogram: {
						field: "score";
						interval: 10;
					};
					aggs: {
						limit_buckets: {
							bucket_sort: {
								size: 10;
								from: 5;
							};
						};
					};
				};
			}
		>;

		// `bucket_sort` doesn't appear in output
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			score_histogram: {
				buckets: Array<{
					key: number;
					doc_count: number;
				}>;
			};
		}>();
	});

	test("should work with date_histogram aggregation", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					date_histogram: {
						field: "date";
						calendar_interval: "month";
					};
					aggs: {
						total_sales: { sum: { field: "price" } };
						sort_and_limit: {
							bucket_sort: {
								sort: [{ total_sales: { order: "desc" } }];
								size: 3;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					total_sales: { value: number; value_as_string?: string };
				}>;
			};
		}>();
	});

	test("limits the result to at most one named filter bucket", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				the_filter: {
					filters: {
						keyed: false;
						filters: {
							"t-shirt": { term: { type: "t-shirt" } };
							hat: { term: { type: "hat" } };
						};
					};
					aggs: {
						avg_price: { avg: { field: "score" } };
						sort_by_avg_price: {
							bucket_sort: { sort: { avg_price: "asc" }; size: 1 };
						};
					};
				};
			}
		>;

		type Buckets = Aggregations["aggregations"]["the_filter"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1>();
		expectTypeOf<Buckets[number]["key"]>().toEqualTypeOf<"t-shirt" | "hat">();
	});

	test("a sibling bucket_selector preserves the sort limit", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				prices: {
					range: { field: "price"; ranges: [{ to: 5 }, { from: 5 }] };
					aggs: {
						keep: {
							bucket_selector: {
								buckets_path: { count: "_count" };
								script: "params.count > 0";
							};
						};
						limit: { bucket_sort: { size: 1 } };
					};
				};
			}
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1>();
	});

	test("a large size cannot add buckets to the parent", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				groups: {
					filters: { filters: [{ match_all: {} }, { match_all: {} }] };
					aggs: { limit: { bucket_sort: { size: 10 } } };
				};
			}
		>["aggregations"]["groups"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1 | 2>();
	});
});
