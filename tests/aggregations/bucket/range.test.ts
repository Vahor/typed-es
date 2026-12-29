import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Range Aggregations", () => {
	test("counts pre-aggregated histogram values in each range", () => {
		type Buckets = TypedSearchResponse<
			{
				index: "metrics_index";
				aggs: {
					latency_ranges: {
						range: {
							field: "latency_histo";
							ranges: [
								{ to: 2 },
								{ from: 2; to: 3 },
								{ from: 3; to: 10 },
								{ from: 10 },
							];
						};
					};
				};
			},
			{
				metrics_index: {
					latency_histo: { values: number[]; counts: number[] };
				};
			}
		>["aggregations"]["latency_ranges"]["buckets"];
		expectTypeOf<Buckets[1]>().toEqualTypeOf<{
			key: "2.0-3.0";
			from: 2;
			to: 3;
			doc_count: number;
		}>();
	});

	test("a bucket selector can remove a named range", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				prices: {
					range: {
						field: "price";
						keyed: true;
						ranges: [{ to: 10; key: "cheap" }];
					};
					aggregations: {
						keep: {
							bucket_selector: {
								buckets_path: { count: "_count" };
								script: "params.count > 0";
							};
						};
					};
				};
			}
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets["cheap"]>().toEqualTypeOf<
			{ to: 10; doc_count: number } | undefined
		>();
	});

	test("allows `bucket_sort` to truncate and reorder the range buckets", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				groups: {
					range: {
						field: "price";
						ranges: [{ to: 5; key: "early" }, { from: 5; key: "late" }];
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

	test("sorts open-ended buckets by their bounds", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				prices: {
					range: {
						field: "price";
						ranges: [{ from: 2; key: "large" }, { to: 2; key: "small" }];
					};
				};
			}
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets[0]>().toEqualTypeOf<{
			key: "small";
			to: 2;
			doc_count: number;
		}>();
		expectTypeOf<Buckets[1]>().toEqualTypeOf<{
			key: "large";
			from: 2;
			doc_count: number;
		}>();
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<2>();
	});

	test("sorts equal lower bounds by upper bound, with open ends last", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				prices: {
					range: {
						field: "price";
						ranges: readonly [
							{ from: -2.5; key: "open" },
							{ from: -2.5; to: 10; key: "wide" },
							{ to: 0; key: "first" },
							{ from: -2.5; to: 2; key: "narrow" },
						];
					};
				};
			}
		>["aggregations"]["prices"]["buckets"];
		expectTypeOf<Buckets[0]["key"]>().toEqualTypeOf<"first">();
		expectTypeOf<Buckets[1]["key"]>().toEqualTypeOf<"narrow">();
		expectTypeOf<Buckets[2]["key"]>().toEqualTypeOf<"wide">();
		expectTypeOf<Buckets[3]["key"]>().toEqualTypeOf<"open">();
	});

	describe("formatted ranges with open endpoints", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				prices: {
					range: {
						field: "price";
						format: "0.00";
						ranges: [{ from: null; to: 100 }, { from: 100; key: "large" }];
					};
				};
			}
		>["aggregations"];

		type Buckets = Aggregations["prices"]["buckets"];

		test("omits the null lower bound and formats the upper bound", () => {
			expectTypeOf<Buckets[0]>().toEqualTypeOf<{
				key: string;
				doc_count: number;
				to: 100;
				to_as_string: string;
			}>();
		});

		test("preserves an explicit bucket key when the upper bound is open", () => {
			expectTypeOf<Buckets[1]["key"]>().toEqualTypeOf<"large">();
		});
	});

	test("infers a bucket union when bounds widen to number", () => {
		const startRange = 100 as number;
		const midRange = 200 as number;
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					range: {
						field: "score";
						ranges: [
							{ to: typeof startRange },
							{ from: typeof startRange; to: typeof midRange },
							{ from: typeof midRange; to: 500 },
							{ from: 500.0 },
						];
					};
				};
			}
		>;
		expectTypeOf<
			Aggregations["aggregations"]["price_ranges"]["buckets"][0]
		>().toEqualTypeOf<
			| {
					key: `*-${number}`;
					to: number;
					doc_count: number;
			  }
			| {
					key: `${number}-${number}`;
					from: number;
					to: number;
					doc_count: number;
			  }
			| {
					key: `${number}-500.0`;
					from: number;
					to: 500.0;
					doc_count: number;
			  }
			| {
					key: "500.0-*";
					from: 500.0;
					doc_count: number;
			  }
		>();
	});

	test("infers an ordered bucket tuple for literal bounds", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					range: {
						field: "score";
						ranges: [
							{ to: 100.1 },
							{ from: 100.1; to: 200.0 },
							{ from: 200.0 },
						];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: {
				buckets: [
					{
						key: "*-100.1";
						to: 100.1;
						doc_count: number;
					},
					{
						key: "100.1-200.0";
						from: 100.1;
						to: 200.0;
						doc_count: number;
					},
					{
						key: "200.0-*";
						from: 200.0;
						doc_count: number;
					},
				];
			};
		}>();
	});

	test("with keyed", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					range: {
						field: "score";
						keyed: true;
						ranges: [{ to: 100 }, { from: 100; to: 200 }, { from: 200 }];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: {
				buckets: {
					"*-100.0": {
						to: 100.0;
						doc_count: number;
					};
					"100.0-200.0": {
						from: 100.0;
						to: 200.0;
						doc_count: number;
					};
					"200.0-*": {
						from: 200.0;
						doc_count: number;
					};
				};
			};
		}>();
	});

	test("with keyed and custom key", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					range: {
						field: "score";
						keyed: true;
						ranges: [
							{ key: "cheap"; to: 100 },
							{ key: "average"; from: 100; to: 200 },
							{ key: "expensive"; from: 200 },
						];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: {
				buckets: {
					cheap: {
						to: 100.0;
						doc_count: number;
					};
					average: {
						from: 100.0;
						to: 200.0;
						doc_count: number;
					};
					expensive: {
						from: 200.0;
						doc_count: number;
					};
				};
			};
		}>();
	});

	test("fails when using a non-numeric field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					range: {
						field: "entity_id";
						keyed: true;
						ranges: [{ to: 100 }, { from: 100; to: 200 }, { from: 200 }];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: InvalidFieldTypeInAggregation<
				"entity_id",
				"demo",
				Aggregations["input"]["price_ranges"],
				string,
				number
			>;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					range: {
						field: "invalid";
						keyed: true;
						ranges: [{ to: 100 }, { from: 100; to: 200 }, { from: 200 }];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["price_ranges"]
			>;
		}>();
	});

	test("supports nested sub-aggregations in buckets", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				with_sub: {
					range: { field: "total"; ranges: [{ to: 100 }] };
					aggs: {
						by_status: { terms: { field: "status" } };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			with_sub: {
				buckets: [
					{
						key: `*-100.0`;
						doc_count: number;
						to: 100.0;
						by_status: {
							doc_count_error_upper_bound: number;
							sum_other_doc_count: number;
							buckets: Array<{
								key: "pending" | "completed" | "cancelled";
								doc_count: number;
							}>;
						};
					},
				];
			};
		}>();
	});
});
