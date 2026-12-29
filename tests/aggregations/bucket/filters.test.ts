import { describe, expectTypeOf, test } from "bun:test";
import { typedEs } from "../../../src/index";
import type { RangeInclusive } from "../../../src/types/helpers";
import { client, type TestAggregationOutput } from "../../shared";

describe("Filters Aggregations", () => {
	test("falls back to the known filter keys for large objects", () => {
		type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
		type Name = `filter-${Digit}${Digit}`;
		type Buckets = TestAggregationOutput<
			"orders",
			{
				categories: {
					filters: { keyed: false; filters: Record<Name, { match_all: {} }> };
				};
			}
		>["aggregations"]["categories"]["buckets"];
		expectTypeOf<Buckets>().toEqualTypeOf<{ key: Name; doc_count: number }[]>();
	});

	test("orders shared prefixes and keeps sub-aggregations at each position", () => {
		type Buckets = TestAggregationOutput<
			"orders",
			{
				categories: {
					filters: {
						keyed: false;
						filters: {
							batch: { match_all: {} };
							b: { match_all: {} };
							a: { match_all: {} };
						};
					};
					aggs: { total: { sum: { field: "total" } } };
				};
			}
		>["aggregations"]["categories"]["buckets"];
		expectTypeOf<Buckets[0]["key"]>().toEqualTypeOf<"a">();
		expectTypeOf<Buckets[1]["key"]>().toEqualTypeOf<"b">();
		expectTypeOf<Buckets[2]["key"]>().toEqualTypeOf<"batch">();
		expectTypeOf<Buckets[2]["total"]["value"]>().toEqualTypeOf<number>();
	});

	test("keeps dynamic filter names as an array", () => {
		type Buckets = TestAggregationOutput<
			"orders",
			{
				names: {
					filters: { keyed: false; filters: Record<string, { match_all: {} }> };
				};
			}
		>["aggregations"]["names"]["buckets"];
		expectTypeOf<Buckets>().toEqualTypeOf<
			{ key: string; doc_count: number }[]
		>();
	});

	type Bucket = { doc_count: number };

	test("appends the anonymous other bucket unless explicitly disabled", () => {
		type Filters = readonly [{ match_all: {} }];
		type A = TestAggregationOutput<
			"orders",
			{
				implicit: {
					filters: { filters: Filters; other_bucket_key: "remaining" };
				};
				disabled: {
					filters: {
						filters: Filters;
						other_bucket_key: "remaining";
						other_bucket: false;
					};
				};
				dynamic: { filters: { filters: Filters; other_bucket: boolean } };
			}
		>["aggregations"];
		expectTypeOf<A["implicit"]["buckets"]>().toEqualTypeOf<[Bucket, Bucket]>();
		expectTypeOf<A["disabled"]["buckets"]["length"]>().toEqualTypeOf<1>();
		expectTypeOf<A["dynamic"]["buckets"]["length"]>().toEqualTypeOf<1 | 2>();
	});

	test("keeps dynamic filter arrays open and respects a bucket sort limit", () => {
		type A = TestAggregationOutput<
			"orders",
			{
				dynamic: { filters: { filters: { match_all: {} }[] } };
				limited: {
					filters: { filters: [{ match_all: {} }, { match_all: {} }] };
					aggs: { limit: { bucket_sort: { size: 1 } } };
				};
			}
		>["aggregations"];
		expectTypeOf<A["dynamic"]["buckets"]>().toEqualTypeOf<
			{ doc_count: number }[]
		>();
		expectTypeOf<A["limited"]["buckets"]["length"]>().toEqualTypeOf<0 | 1>();
	});

	test("accepts the same readonly filters in query, post_filter and aggs", () => {
		const filters = [
			{ terms: { status: ["pending", "completed"] } },
			{ range: { total: { gte: 100 } } },
		] as const;

		const query = typedEs(client, {
			index: "orders",
			query: { bool: { filter: filters } },
			post_filter: { bool: { should: filters } },
			aggs: {
				states: {
					filters: { filters },
					aggs: {
						limit: { bucket_sort: { size: 2 } },
						cost: { sum: { field: "total" } },
					},
				},
			},
		});

		type Aggregations = Awaited<
			ReturnType<typeof client.search<typeof query>>
		>["aggregations"];
		expectTypeOf<Aggregations["states"]["buckets"][number]>().toEqualTypeOf<{
			doc_count: number;
			cost: { value: number; value_as_string?: string };
		}>();
	});

	test("returns one bucket per anonymous filter", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				messages: {
					filters: {
						filters: [
							{ match: { body: "error" } },
							{ match: { body: "warning" } },
						];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			messages: {
				buckets: [Bucket, Bucket];
			};
		}>();
	});

	test("with named filters", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				messages: {
					filters: {
						filters: {
							warnings: { match: { body: "warning" } };
							errors: { match: { body: "error" } };
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			messages: {
				buckets: {
					errors: {
						doc_count: number;
					};
					warnings: {
						doc_count: number;
					};
				};
			};
		}>();
	});

	test("with named filters and other_bucket_key", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				messages: {
					filters: {
						filters: {
							warnings: { match: { body: "warning" } };
						};
						other_bucket_key: "another_key";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			messages: {
				buckets: {
					another_key: {
						doc_count: number;
					};
					warnings: {
						doc_count: number;
					};
				};
			};
		}>();
	});

	test("sorts unkeyed named filters by key and appends the other bucket last", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				messages: {
					filters: {
						filters: {
							warnings: { match: { body: "warning" } };
							errors: { match: { body: "error" } };
						};
						other_bucket_key: "another_key";
						keyed: false;
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			messages: {
				buckets: [
					{ key: "errors"; doc_count: number },
					{ key: "warnings"; doc_count: number },
					{ key: "another_key"; doc_count: number },
				];
			};
		}>();
	});

	test("allows a bucket sort to override the filter key order", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				the_filter: {
					filters: {
						keyed: false;
						filters: {
							"t-shirt": { term: { type: "t-shirt" } };
							hat: { term: { type: "hat" } };
						};
					};
					aggs: {
						avg_price: { avg: { field: "score" } };
						sort_by_avg_price: {
							bucket_sort: { sort: { avg_price: "asc" } };
						};
					};
				};
			}
		>;
		type Buckets = Aggregations["aggregations"]["the_filter"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1 | 2>();
		expectTypeOf<Buckets[number]["key"]>().toEqualTypeOf<"t-shirt" | "hat">();
		expectTypeOf<Buckets[number]["avg_price"]>().toEqualTypeOf<{
			value: number | null;
			value_as_string?: string;
		}>();
	});

	test("other_bucket adds the default key with the same sub-aggregations", () => {
		type A = TestAggregationOutput<
			"orders",
			{
				by_status: {
					filters: {
						filters: { done: { term: { status: "completed" } } };
						other_bucket: true;
					};
					aggregations: { total: { sum: { field: "total" } } };
				};
			}
		>["aggregations"]["by_status"]["buckets"];
		expectTypeOf<keyof A>().toEqualTypeOf<"done" | "_other_">();
		expectTypeOf<A["_other_"]["total"]["value"]>().toEqualTypeOf<number>();
	});
	test("dynamic other_bucket and non-keyed named filters", () => {
		type A = TestAggregationOutput<
			"demo",
			{
				by_name: {
					filters: { filters: { a: { match_all: {} } }; other_bucket: boolean };
				};
				list: {
					filters: {
						filters: { a: { match_all: {} } };
						other_bucket: true;
						keyed: false;
					};
				};
			}
		>["aggregations"];
		expectTypeOf<A["by_name"]["buckets"]["_other_"]>().toEqualTypeOf<
			{ doc_count: number } | undefined
		>();
		expectTypeOf<A["list"]["buckets"][number]["key"]>().toEqualTypeOf<
			"a" | "_other_"
		>();
	});

	test("keeps numeric filter names as strings above the tuple limit", () => {
		type Name = RangeInclusive<1, 17>;
		type Buckets = TestAggregationOutput<
			"orders",
			{
				groups: {
					filters: { keyed: false; filters: Record<Name, { match_all: {} }> };
				};
			}
		>["aggregations"]["groups"]["buckets"];

		expectTypeOf<Buckets[number]["key"]>().toEqualTypeOf<`${Name}`>();
	});
});
