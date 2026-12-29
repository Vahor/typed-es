import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Derivative Pipeline Aggregation", () => {
	test("docs example: derivative of monthly sales", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: {
						sales: { sum: { field: "price" } };
						sales_deriv: { derivative: { buckets_path: "sales" } };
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
					sales: { value: number; value_as_string?: string };
					sales_deriv:
						| undefined
						| {
								value: number | null;
								normalized_value?: number | null;
								value_as_string?: string;
						  };
				}>;
			};
		}>();
	});

	test("with unit returns normalized_value", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: {
						sales: { sum: { field: "price" } };
						sales_deriv: { derivative: { buckets_path: "sales"; unit: "day" } };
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
					sales: { value: number; value_as_string?: string };
					sales_deriv:
						| undefined
						| {
								value: number | null;
								normalized_value: number | null;
								value_as_string?: string;
						  };
				}>;
			};
		}>();
	});

	test("returns a formatted normalized value when unit and format are set", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				monthly: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: {
						sales: { sum: { field: "price" } };
						change: {
							derivative: {
								buckets_path: "sales";
								unit: "day";
								format: "0.00";
							};
						};
					};
				};
			}
		>["aggregations"]["monthly"]["buckets"][number]["change"];
		expectTypeOf<
			Extract<Result, { value: number }>["value_as_string"]
		>().toEqualTypeOf<string>();
		expectTypeOf<
			Extract<
				Result,
				{ normalized_value: number }
			>["normalized_value_as_string"]
		>().toEqualTypeOf<string>();
		expectTypeOf<
			Extract<Result, { normalized_value: null }>["normalized_value_as_string"]
		>().toEqualTypeOf<undefined>();
		expectTypeOf<undefined>().toMatchTypeOf<Result>();
	});
});
