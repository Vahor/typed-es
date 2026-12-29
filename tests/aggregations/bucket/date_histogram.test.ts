import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Date Histogram Aggregations", () => {
	test("accepts date range fields and keeps formatted bucket labels", () => {
		type Buckets = TypedSearchResponse<
			{
				index: "sales";
				aggs: {
					days: {
						date_histogram: {
							field: "period";
							calendar_interval: "day";
							format: "yyyy-MM-dd";
						};
					};
				};
			},
			{ sales: { period: { gte: string; lt: string } } }
		>["aggregations"]["days"]["buckets"];
		expectTypeOf<Buckets[number]>().toEqualTypeOf<{
			key: number;
			key_as_string: `${number}-${number}-${number}`;
			doc_count: number;
		}>();
	});

	test("returns a numeric string for epoch milliseconds", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_histogram: {
						field: "date";
						format: "epoch_millis";
						calendar_interval: "day";
					};
				};
			}
		>["aggregations"]["dates"]["buckets"][number];
		expectTypeOf<Bucket["key_as_string"]>().toEqualTypeOf<`${number}`>();
	});

	test("infer numeric keys for Date fields", () => {
		type Aggregations = TestAggregationOutput<
			"test_types",
			{
				days: {
					date_histogram: { field: "timestamp"; calendar_interval: "day" };
				};
			}
		>["aggregations"];

		expectTypeOf<
			Aggregations["days"]["buckets"][number]["key"]
		>().toEqualTypeOf<number>();
	});

	test("with nested date_histogram", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				years: {
					date_histogram: {
						field: "date";
						calendar_interval: "year";
					};
					aggregations: {
						daily: {
							date_histogram: {
								field: "date";
								calendar_interval: "day";
							};
							aggs: {
								score_value: { sum: { field: "score" } };
							};
						};
						yearly_avg: {
							avg_bucket: {
								buckets_path: "daily>score_value";
								gap_policy: "insert_zeros";
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			years: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					daily: {
						buckets: Array<{
							key_as_string: string;
							key: number;
							doc_count: number;
							score_value: {
								value: number;
								value_as_string?: string;
							};
						}>;
					};
					yearly_avg: {
						value: number | null;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("uses the requested calendar date format for keys and labels", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					date_histogram: {
						field: "date";
						calendar_interval: "1M";
						format: "yyyy-MM-dd";
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: {
				buckets: Record<
					`${number}-${number}-${number}`,
					{
						doc_count: number;
						key: number;
						key_as_string: `${number}-${number}-${number}`;
					}
				>;
			};
		}>();
	});

	test("fails when using a non-date field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					date_histogram: {
						field: "score";
						calendar_interval: "1M";
						format: "yyyy-MM-dd";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["sales_over_time"],
				number,
				string | Date
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sales_over_time: {
					date_histogram: {
						field: "invalid";
						calendar_interval: "1M";
						format: "yyyy-MM-dd";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			sales_over_time: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["sales_over_time"]
			>;
		}>();
	});
});
