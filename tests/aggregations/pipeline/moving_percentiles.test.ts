import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Moving Percentiles Pipeline Aggregation", () => {
	test("preserves the source percentile keys and nullable values", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				my_date_histo: {
					date_histogram: { field: "date"; calendar_interval: "1M" };
					aggs: {
						the_percentile: {
							percentiles: { field: "price"; percents: [1.0, 99.0] };
						};
						the_movperc: {
							moving_percentiles: {
								buckets_path: "the_percentile";
								window: 10;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			my_date_histo: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					the_percentile: {
						values: { "1.0": number | null; "99.0": number | null };
					};
					the_movperc:
						| { values: { "1.0": number | null; "99.0": number | null } }
						| undefined;
				}>;
			};
		}>();
	});

	test("inherits sorted keys from unkeyed percentiles", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				my_date_histo: {
					date_histogram: { field: "date"; calendar_interval: "1M" };
					aggs: {
						the_percentile: {
							percentiles: {
								field: "price";
								percents: [99, 1];
								keyed: false;
							};
						};
						the_movperc: {
							moving_percentiles: {
								buckets_path: "the_percentile";
								window: number;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			my_date_histo: {
				buckets: Array<{
					key_as_string: string;
					key: number;
					doc_count: number;
					the_percentile: {
						values: [
							{ key: 1; value: number | null; value_as_string?: string },
							{ key: 99; value: number | null; value_as_string?: string },
						];
					};
					the_movperc:
						| {
								values: [
									{ key: 1; value: number | null; value_as_string?: string },
									{ key: 99; value: number | null; value_as_string?: string },
								];
						  }
						| undefined;
				}>;
			};
		}>();
	});

	test("inherits percentile keys through a filter bucket", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				days: {
					date_histogram: { field: "date"; calendar_interval: "day" };
					aggs: {
						selected: {
							filter: { range: { score: { gt: 0 } } };
							aggregations: {
								prices: { percentiles: { field: "price"; percents: [90] } };
							};
						};
						moving: {
							moving_percentiles: {
								buckets_path: "selected>prices";
								window: 3;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<
			Aggregations["aggregations"]["days"]["buckets"][number]["moving"]
		>().toEqualTypeOf<{ values: { "90.0": number | null } } | undefined>();
	});

	test("inherits labels from the source percentiles and skips missing windows", () => {
		type Moving = TestAggregationOutput<
			"demo",
			{
				days: {
					date_histogram: { field: "date"; calendar_interval: "day" };
					aggs: {
						prices: {
							percentiles: { field: "price"; percents: [90]; format: "0.0" };
						};
						moving: {
							moving_percentiles: { buckets_path: "prices"; window: 3 };
						};
					};
				};
			}
		>["aggregations"]["days"]["buckets"][number]["moving"];
		type Values = NonNullable<Moving>["values"];
		expectTypeOf<
			Extract<Values, { "90.0": number }>["90.0_as_string"]
		>().toEqualTypeOf<string>();
		expectTypeOf<
			Extract<Values, { "90.0": null }>["90.0_as_string"]
		>().toEqualTypeOf<undefined>();
		expectTypeOf<undefined>().toMatchTypeOf<Moving>();
	});
});
