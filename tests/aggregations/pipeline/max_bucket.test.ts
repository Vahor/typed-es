import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Max Bucket Pipeline Aggregation", () => {
	test("omits the max_bucket label when there are no values", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				result: {
					max_bucket: { buckets_path: "months>sales"; format: "0.00" };
				};
			}
		>["aggregations"]["result"];
		expectTypeOf<Result>().toEqualTypeOf<
			| { keys: string[]; value: number; value_as_string: string }
			| { keys: string[]; value: null; value_as_string?: never }
		>();
	});

	test("preserves status literals when multiple terms tie for the maximum", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				by_state: {
					terms: { field: "status" };
					aggs: { sales: { sum: { field: "total" } } };
				};
				result: { max_bucket: { buckets_path: "by_state>sales" } };
			}
		>["aggregations"]["result"];
		expectTypeOf<Result["keys"]>().toEqualTypeOf<
			("pending" | "cancelled" | "completed")[]
		>();
	});

	test("keeps the keys of the referenced range aggregation", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				by_group: {
					range: {
						field: "total";
						ranges: [{ to: 100; key: "small" }, { from: 100; key: "large" }];
					};
					aggs: { sales: { sum: { field: "total" } } };
				};
				result: { max_bucket: { buckets_path: "by_group>sales" } };
			}
		>["aggregations"]["result"];
		expectTypeOf<Result["keys"]>().toEqualTypeOf<("small" | "large")[]>();
	});

	test("docs example: max monthly sales", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				max_monthly_sales: {
					max_bucket: { buckets_path: "sales_per_month>sales" };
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
			max_monthly_sales: {
				value: number | null;
				value_as_string?: string;
				keys: string[];
			};
		}>();
	});

	test("returns numeric filter names as strings while keeping buckets indexable", () => {
		type Result = TestAggregationOutput<
			"orders",
			{
				groups: {
					filters: { filters: Record<1 | 2, { match_all: {} }> };
					aggs: { sales: { sum: { field: "total" } } };
				};
				largest: { max_bucket: { buckets_path: "groups>sales" } };
			}
		>["aggregations"];

		expectTypeOf<
			Result["groups"]["buckets"][1]["doc_count"]
		>().toEqualTypeOf<number>();
		expectTypeOf<Result["largest"]["keys"]>().toEqualTypeOf<("1" | "2")[]>();
	});
});
