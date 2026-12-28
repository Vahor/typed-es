import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Sum Bucket Pipeline Aggregation", () => {
	test("docs example: sum monthly sales", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				sum_monthly_sales: {
					sum_bucket: { buckets_path: "sales_per_month>sales" };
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
			sum_monthly_sales: { value: number | null; value_as_string?: string };
		}>();
	});

	test("formats finite sums including zero and omits the label on overflow", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				sum_monthly_sales: {
					sum_bucket: {
						buckets_path: "sales_per_month>sales";
						format: "#,##0.00";
					};
				};
			}
		>["aggregations"]["sum_monthly_sales"];

		expectTypeOf<Result>().toEqualTypeOf<
			| { value: number; value_as_string: string }
			| { value: null; value_as_string?: never }
		>();
	});

	test("keeps the label optional when the format is optional", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				total: {
					sum_bucket: { buckets_path: "months>sales"; format?: string };
				};
			}
		>["aggregations"]["total"];
		expectTypeOf<Result["value_as_string"]>().toEqualTypeOf<
			string | undefined
		>();
	});
});
