import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Bucket Script Pipeline Aggregation", () => {
	test("docs example: t-shirt percentage per month", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: {
						total_sales: { sum: { field: "price" } };
						"t-shirts": {
							filter: { term: { type: "t-shirt" } };
							aggs: { sales: { sum: { field: "price" } } };
						};
						"t-shirt-percentage": {
							bucket_script: {
								buckets_path: {
									tShirtSales: "t-shirts>sales";
									totalSales: "total_sales";
								};
								script: string;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_per_month: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					total_sales: { value: number; value_as_string?: string };
					"t-shirts": {
						doc_count: number;
						sales: { value: number; value_as_string?: string };
					};
					"t-shirt-percentage":
						| undefined
						| { value: number | null; value_as_string?: string };
				}>;
			};
		}>();
	});

	test("a non-finite ratio returns a null value, distinct from a skipped bucket", () => {
		type Ratio = TestAggregationOutput<
			"demo",
			{
				monthly: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: {
						sales: { sum: { field: "price" } };
						ratio: {
							bucket_script: {
								buckets_path: { total: "sales"; count: "_count" };
								gap_policy: "insert_zeros";
								script: "params.total / params.count";
							};
						};
					};
				};
			}
		>["aggregations"]["monthly"]["buckets"][number]["ratio"];
		expectTypeOf<NonNullable<Ratio>["value"]>().toEqualTypeOf<number | null>();
	});
});
