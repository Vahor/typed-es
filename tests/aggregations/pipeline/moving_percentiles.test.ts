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

	test("inherits numeric keys when the source sets keyed to false", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				my_date_histo: {
					date_histogram: { field: "date"; calendar_interval: "1M" };
					aggs: {
						the_percentile: {
							percentiles: {
								field: "price";
								percents: [1.0, 99.0];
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
							{ key: 1 | 99; value: number | null; value_as_string?: string },
							{ key: 1 | 99; value: number | null; value_as_string?: string },
						];
					};
					the_movperc:
						| {
								values: [
									{
										key: 1 | 99;
										value: number | null;
										value_as_string?: string;
									},
									{
										key: 1 | 99;
										value: number | null;
										value_as_string?: string;
									},
								];
						  }
						| undefined;
				}>;
			};
		}>();
	});
});
