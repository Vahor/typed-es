import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Min Bucket Pipeline Aggregation", () => {
	test("keeps adjacency matrix keys with the default separator", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				groups: {
					adjacency_matrix: {
						filters: {
							paid: { term: { status: "completed" } };
							large: { range: { total: { gte: 100 } } };
						};
					};
				};
				result: { min_bucket: { buckets_path: "groups>_count" } };
			}
		>["aggregations"]["result"];

		expectTypeOf<Result["keys"]>().toEqualTypeOf<
			("paid" | "large" | "large&paid")[]
		>();
	});

	test("keeps year-month keys for both yyyy-MM and strict_year_month", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				months: {
					date_histogram: {
						field: "created_at";
						calendar_interval: "month";
						format: "yyyy-MM" | "strict_year_month";
					};
					aggs: { sales: { sum: { field: "total" } } };
				};
				lowest: { min_bucket: { buckets_path: "months>sales" } };
			}
		>["aggregations"]["lowest"];
		expectTypeOf<Result["keys"]>().toEqualTypeOf<`${number}-${number}`[]>();
	});

	test("falls back to string keys for a dynamic bucket path", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				lowest: { min_bucket: { buckets_path: string } };
			}
		>["aggregations"]["lowest"];
		expectTypeOf<Result["keys"]>().toEqualTypeOf<string[]>();
	});

	test("keeps the keys of the referenced filters aggregation", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				by_group: {
					filters: {
						filters: {
							done: { term: { status: "completed" } };
							open: { term: { status: "pending" } };
						};
						other_bucket_key: "remaining";
					};
					aggs: { sales: { sum: { field: "total" } } };
				};
				result: { min_bucket: { buckets_path: "by_group>sales" } };
			}
		>["aggregations"]["result"];
		expectTypeOf<Result["keys"]>().toEqualTypeOf<
			("open" | "done" | "remaining")[]
		>();
	});

	test("docs example: min monthly sales", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				min_monthly_sales: {
					min_bucket: { buckets_path: "sales_per_month>sales" };
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_per_month: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					sales: { value: number; value_as_string?: string };
				}>;
			};
			min_monthly_sales: {
				value: number | null;
				value_as_string?: string;
				keys: string[];
			};
		}>();
	});

	test("omits the min_bucket label when there are no values", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				result: {
					min_bucket: { buckets_path: "months>sales"; format: "0.00" };
				};
			}
		>["aggregations"]["result"];
		expectTypeOf<Result>().toEqualTypeOf<
			| { keys: string[]; value: number; value_as_string: string }
			| { keys: string[]; value: null; value_as_string?: never }
		>();
	});
});
