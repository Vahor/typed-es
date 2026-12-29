import { describe, expectTypeOf, test } from "bun:test";
import type { SearchRequest } from "../../../src";
import type { TestAggregationOutput } from "../../shared";

describe("Percentiles Bucket Pipeline Aggregation", () => {
	test("preserves the requested order of unkeyed bucket percentiles", () => {
		type Values = TestAggregationOutput<
			"demo",
			{
				scores: {
					percentiles_bucket: {
						buckets_path: "sales>total";
						percents: [99, 1];
						keyed: false;
					};
				};
			}
		>["aggregations"]["scores"]["values"];
		expectTypeOf<Values[0]["key"]>().toEqualTypeOf<99>();
		expectTypeOf<Values[1]["key"]>().toEqualTypeOf<1>();
	});

	test("maps requested monthly sales percentiles to nullable values", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				percentiles_monthly_sales: {
					percentiles_bucket: {
						buckets_path: "sales_per_month>sales";
						percents: [25.0, 50.0, 75.0];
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
				}>;
			};
			percentiles_monthly_sales: {
				values: {
					"25.0": number | null;
					"50.0": number | null;
					"75.0": number | null;
				};
			};
		}>();
	});

	test("uses the default percentile keys when percents are omitted", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_per_month: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: { sales: { sum: { field: "price" } } };
				};
				percentiles_monthly_sales: {
					percentiles_bucket: {
						buckets_path: "sales_per_month>sales";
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
				}>;
			};
			percentiles_monthly_sales: {
				values: {
					"1.0": number | null;
					"5.0": number | null;
					"25.0": number | null;
					"50.0": number | null;
					"75.0": number | null;
					"95.0": number | null;
					"99.0": number | null;
				};
			};
		}>();
	});

	test("omits formatted bucket percentile labels for empty input", () => {
		type Values = TestAggregationOutput<
			"demo",
			{
				scores: {
					percentiles_bucket: {
						buckets_path: "sales>total";
						percents: [50, 99.5];
						format: "0.00";
					};
				};
			}
		>["aggregations"]["scores"]["values"];
		expectTypeOf<
			Extract<Values, { "50.0": number }>["50.0_as_string"]
		>().toEqualTypeOf<string>();
		expectTypeOf<
			Extract<Values, { "99.5": null }>["99.5_as_string"]
		>().toEqualTypeOf<undefined>();
	});

	test("uses each percentile's own formatted field in unkeyed results", () => {
		const request = {
			aggs: {
				scores: {
					percentiles_bucket: {
						buckets_path: "sales>total",
						percents: [99.5, 50],
						keyed: false,
						format: "0.00",
					},
				},
			},
		} as const satisfies SearchRequest;
		type Values = TestAggregationOutput<
			"demo",
			typeof request.aggs
		>["aggregations"]["scores"]["values"];
		expectTypeOf<Values[0]>().toEqualTypeOf<
			| { key: 99.5; value: number; "99.5_as_string": string }
			| { key: 99.5; value: null; "99.5_as_string"?: never }
		>();
		expectTypeOf<Values[1]["key"]>().toEqualTypeOf<50>();
		expectTypeOf<Values[1]["50.0_as_string"]>().toEqualTypeOf<
			string | undefined
		>();
	});
});
