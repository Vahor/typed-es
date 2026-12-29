import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("Top Hits Aggregations", () => {
	test("requesting stored fields alone leaves the hit source out", () => {
		type Docs = TestAggregationOutput<
			"orders",
			{ docs: { top_hits: { stored_fields: ["status"] } } }
		>["aggregations"]["docs"];
		expectTypeOf<Docs["hits"]["hits"][number]["_source"]>().toBeUndefined();
	});

	test("allows a single sort object to expand into several sort values", () => {
		type Entry = TestAggregationOutput<
			"orders",
			{
				results: { top_hits: { sort: { total: "asc"; user_id: "desc" } } };
			}
		>["aggregations"]["results"]["hits"]["hits"][number];
		expectTypeOf<Entry["sort"]>().toEqualTypeOf<unknown[] | undefined>();
	});

	test("keeps sort values in request order for fields and scores", () => {
		type Hits = TestAggregationOutput<
			"orders",
			{
				results: {
					top_hits: { sort: readonly [{ total: "asc" }, "status", "_score"] };
				};
			}
		>["aggregations"]["results"]["hits"]["hits"];
		expectTypeOf<Hits[number]["sort"]>().toEqualTypeOf<
			[number, "completed" | "pending" | "cancelled", number]
		>();
	});

	test("distinguishes raw date sorts from formatted date sorts", () => {
		type A = TestAggregationOutput<
			"test_types",
			{
				raw: { top_hits: { sort: "timestamp" } };
				formatted: {
					top_hits: {
						sort: { timestamp: { format: "yyyy-MM-dd"; order: "desc" } };
					};
				};
				asc: { top_hits: { sort: { _score: { order: "asc" } } } };
			}
		>["aggregations"];
		expectTypeOf<A["raw"]["hits"]["hits"][number]["sort"]>().toEqualTypeOf<
			[number]
		>();
		expectTypeOf<
			A["formatted"]["hits"]["hits"][number]["sort"]
		>().toEqualTypeOf<[string]>();
		expectTypeOf<A["asc"]["hits"]["hits"][number]["sort"]>().toEqualTypeOf<
			[number]
		>();
	});

	test("allows a missing fields object and keeps the requested multi-field name", () => {
		type Docs = TestAggregationOutput<
			"orders",
			{ docs: { top_hits: { fields: ["status.raw", "total"] } } }
		>["aggregations"]["docs"];
		expectTypeOf<Docs["hits"]["hits"][number]["fields"]>().toEqualTypeOf<
			{ "status.raw"?: unknown[]; total?: number[] } | undefined
		>();
	});
	test("omits sort values for default descending score order", () => {
		type Docs = TestAggregationOutput<
			"orders",
			{ docs: { top_hits: { sort: ["_score"] } } }
		>["aggregations"]["docs"];
		expectTypeOf<
			Docs["hits"]["hits"][number]["sort"]
		>().toEqualTypeOf<undefined>();
	});

	test("keeps the selected street and sort values per product", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				top_tags: {
					terms: {
						field: "product_ids";
						size: 3;
					};
					aggs: {
						top_sales_hits: {
							top_hits: {
								sort: [
									{
										created_at: {
											order: "desc";
										};
									},
								];
								_source: {
									includes: ["shipping_address.street"];
								};
								size: 1;
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			top_tags: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
					top_sales_hits: {
						hits: {
							total: number;
							max_score: number | null;
							hits: Array<{
								_index: "orders";
								_id: string;
								_source: {
									shipping_address: {
										street: string;
									};
								};
								sort: [string | number];
								_score: number | null;
							}>;
						};
					};
				}>;
			};
		}>();
	});

	describe("when _source is false", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{ docs: { top_hits: { _source: false; fields: ["total"] } } }
		>["aggregations"];

		type Hit = Aggregations["docs"]["hits"]["hits"][number];

		test("types the hit source as undefined", () => {
			expectTypeOf<Hit["_source"]>().toEqualTypeOf<undefined>();
		});

		test("keeps the requested total field as an array of numbers", () => {
			expectTypeOf<Hit["fields"]>().toEqualTypeOf<
				{ total?: number[] } | undefined
			>();
		});
	});
});
