import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("DateRange Aggregations", () => {
	test("includes numeric and formatted endpoints for Date bounds", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_range: { field: "date"; ranges: [{ from: Date }, { to: Date }] };
				};
			}
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets>().toEqualTypeOf<
			[
				{
					key: `*-${string}`;
					to: number;
					to_as_string: string;
					doc_count: number;
				},
				{
					key: `${string}-*`;
					from: number;
					from_as_string: string;
					doc_count: number;
				},
			]
		>();
	});

	test("does not sort custom day-first dates as ISO dates", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_range: {
						field: "date";
						format: "dd-MM-yyyy";
						ranges: [
							{ from: "20-01-2024"; key: "jan" },
							{ from: "10-02-2024"; key: "feb" },
						];
					};
				};
			}
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets[0]["key"]>().toEqualTypeOf<"jan" | "feb">();
	});

	test("keeps the possible keys at each position when date math determines the order", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_range: {
						field: "date";
						ranges: [
							{ from: "now/d"; key: "today" },
							{ from: "2026-01-01"; key: "fixed" },
						];
					};
				};
			}
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<2>();
		expectTypeOf<Buckets[0]["key"]>().toEqualTypeOf<"today" | "fixed">();
	});

	test("orders epoch milliseconds by bound and keeps generated keys", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_range: {
						field: "date";
						format: "epoch_millis";
						ranges: readonly [
							{ from: 1000 },
							{ to: "-5" },
							{ from: -5; to: 1000; key: "middle" },
						];
					};
				};
			}
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets[0]>().toEqualTypeOf<{
			to: -5;
			to_as_string: "-5";
			key: "*--5";
			doc_count: number;
		}>();
		expectTypeOf<Buckets[1]>().toEqualTypeOf<{
			from: -5;
			from_as_string: "-5";
			to: 1000;
			to_as_string: "1000";
			key: "middle";
			doc_count: number;
		}>();
		expectTypeOf<Buckets[2]["key"]>().toEqualTypeOf<"1000-*">();
	});

	test("uses milliseconds for numeric bounds and seconds for formatted values", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_range: {
						field: "date";
						format: "epoch_second";
						keyed: true;
						ranges: [{ from: "-12"; to: 0 }, { from: 10 }];
					};
				};
			}
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets["-12-0"]>().toEqualTypeOf<{
			from: -12000;
			from_as_string: "-12";
			to: 0;
			to_as_string: "0";
			doc_count: number;
		}>();
		expectTypeOf<Buckets["10-*"]["from"]>().toEqualTypeOf<10000>();
	});

	test("keeps dynamic and fractional epoch bounds numeric", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				dates: {
					date_range: {
						field: "date";
						format: "epoch_millis";
						ranges: [{ from: number; to: 0.5 }];
					};
				};
			}
		>["aggregations"]["dates"]["buckets"];
		expectTypeOf<Buckets[0]["from"]>().toEqualTypeOf<number>();
		expectTypeOf<Buckets[0]["to"]>().toEqualTypeOf<number>();
	});

	test("allows `bucket_sort` to truncate and reorder the range buckets", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				groups: {
					date_range: {
						field: "date";
						ranges: [{ to: "now"; key: "early" }, { from: "now"; key: "late" }];
					};
					aggs: {
						most: { bucket_sort: { sort: [{ _count: "desc" }]; size: 1 } };
					};
				};
			}
		>["aggregations"]["groups"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1>();
		expectTypeOf<Buckets[number]["key"]>().toEqualTypeOf<"early" | "late">();
	});

	test("orders ISO dates by resolved bounds and keeps the formatted endpoints", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				range: {
					date_range: {
						field: "date";
						format: "yyyy-MM-dd";
						ranges: [
							{ from: "2017-01-01" },
							{ from: "2016-02-01"; to: "2017-01-01" },
							{ to: "2016-02-01" },
						];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			range: {
				buckets: [
					{
						to: number;
						to_as_string: "2016-02-01";
						doc_count: number;
						key: "*-2016-02-01";
					},
					{
						from: number;
						from_as_string: "2016-02-01";
						to: number;
						to_as_string: "2017-01-01";
						doc_count: number;
						key: "2016-02-01-2017-01-01";
					},
					{
						from: number;
						from_as_string: "2017-01-01";
						doc_count: number;
						key: "2017-01-01-*";
					},
				];
			};
		}>();
	});

	test("with keyed", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				range: {
					date_range: {
						field: "date";
						format: "MM-yyy";
						ranges: [{ to: "now-10M/M" }, { from: "now-10M/M" }];
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			range: {
				buckets: {
					[x: `*-${string}`]: {
						doc_count: number;
						to: number;
						to_as_string: string;
					};
					[x: `${string}-*`]: {
						doc_count: number;
						from: number;
						from_as_string: string;
					};
				};
			};
		}>();
	});

	test("with keyed and custom key", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				range: {
					date_range: {
						field: "date";
						format: "MM-yyy";
						ranges: [
							{ from: "01-2015"; to: "03-2015"; key: "quarter_01" },
							{ from: "03-2015"; to: "06-2015"; key: "quarter_02" },
							{ from: "06-2015"; key: "quarter_03_to_now" },
						];
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			range: {
				buckets: {
					quarter_01: {
						doc_count: number;
						from: number;
						from_as_string: string;
						to: number;
						to_as_string: string;
					};
					quarter_02: {
						doc_count: number;
						to: number;
						to_as_string: string;
						from: number;
						from_as_string: string;
					};
					quarter_03_to_now: {
						doc_count: number;
						from: number;
						from_as_string: string;
					};
				};
			};
		}>();
	});

	test("fails when using a non-date field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				range: {
					date_range: {
						field: "score";
						format: "MM-yyy";
						ranges: [{ from: "01-2015"; to: "03-2015"; key: "quarter_01" }];
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			range: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["range"],
				number,
				string | Date
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				range: {
					date_range: {
						field: "invalid";
						format: "MM-yyy";
						ranges: [{ from: "01-2015"; to: "03-2015"; key: "quarter_01" }];
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			range: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["range"]
			>;
		}>();
	});
});
