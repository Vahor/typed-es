import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Rate Aggregations", () => {
	test("defaults to the date histogram interval when unit is omitted", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				by_date: {
					date_histogram: { field: "date"; calendar_interval: "month" };
					aggs: {
						sales: { rate: {} };
						revenue: { rate: { field: "price" } };
					};
				};
			}
		>["aggregations"]["by_date"]["buckets"][number];
		expectTypeOf<Bucket["sales"]>().toEqualTypeOf<{
			value: number;
			value_as_string?: string;
		}>();
		expectTypeOf<Bucket["revenue"]>().toEqualTypeOf<Bucket["sales"]>();
	});

	test("supports ordinary histogram fields for value counts", () => {
		type Bucket = TypedSearchResponse<
			{
				index: "latency";
				aggs: {
					by_date: {
						date_histogram: { field: "date"; calendar_interval: "day" };
						aggs: {
							hits: {
								rate: { field: "load_time"; mode: "value_count"; unit: "hour" };
							};
							invalid: { rate: { field: "duration" } };
						};
					};
				};
			},
			{
				latency: {
					date: Date;
					load_time: { values: number[]; counts: number[] };
					duration: {
						scale: number;
						positive: { indices: number[]; counts: number[] };
					};
				};
			}
		>["aggregations"]["by_date"]["buckets"][number];
		expectTypeOf<Bucket["hits"]["value"]>().toEqualTypeOf<number>();
		expectTypeOf<Bucket["invalid"]>().toMatchTypeOf<
			InvalidFieldInAggregation<"duration", "latency", unknown>
		>();
	});

	test("default", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				by_date: {
					date_histogram: {
						field: "date";
						calendar_interval: "month";
					};
					aggs: {
						my_rate: {
							rate: {
								unit: "year";
							};
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			by_date: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					my_rate: {
						value: number;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("with custom field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				by_date: {
					date_histogram: {
						field: "date";
						calendar_interval: "month";
					};
					aggs: {
						avg_price: {
							rate: {
								field: "price";
								unit: "day";
							};
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			by_date: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					avg_price: {
						value: number;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("infers a rate and numeric month key per composite bucket", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				buckets: {
					composite: {
						sources: [
							{
								month: {
									date_histogram: {
										field: "date";
										calendar_interval: "month";
									};
								};
							},
							{
								type: {
									terms: {
										field: "type";
									};
								};
							},
						];
					};
					aggs: {
						avg_price: {
							rate: {
								field: "price";
								unit: "day";
							};
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			buckets: {
				after_key?: { month: number; type: string | number };
				buckets: Array<{
					key: { month: number; type: string | number };
					doc_count: number;
					avg_price: {
						value: number;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("fails when using an invalid field type", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					rate: {
						field: "entity_id";
						unit: "day";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldTypeInAggregation<
				"entity_id",
				"demo",
				Aggregations["input"]["invalid_stats"],
				string,
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					rate: {
						field: "invalid_field";
						unit: "day";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldInAggregation<
				"invalid_field",
				"demo",
				Aggregations["input"]["invalid_stats"]
			>;
		}>();
	});

	test("formats field and script rates but leaves document counts numeric", () => {
		type Rates = TestAggregationOutput<
			"demo",
			{
				sales: { rate: { field: "price"; format: "0.00" } };
				computed: { rate: { script: "1.0"; format: "0.00" } };
				documents: { rate: { format: "0.00" } };
			}
		>["aggregations"];
		expectTypeOf<Rates["sales"]>().toEqualTypeOf<{
			value: number;
			value_as_string: string;
		}>();
		expectTypeOf<Rates["computed"]>().toEqualTypeOf<Rates["sales"]>();
		expectTypeOf<Rates["documents"]>().toEqualTypeOf<{ value: number }>();
	});
});
