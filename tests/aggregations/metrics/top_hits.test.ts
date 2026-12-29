import { describe, expectTypeOf, test } from "bun:test";
import type { estypes } from "@elastic/elasticsearch";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { CustomIndexes, TestAggregationOutput } from "../../shared";

describe("Top Hits Aggregations", () => {
	test("returns the nested comment and its identity through a terms bucket", () => {
		type Comment = { username: string; comment: string };
		type Sale = { tags: string[]; comments: Comment[] };
		type Results = TypedSearchResponse<
			{
				index: "sales";
				aggs: {
					by_sale: {
						nested: { path: "comments" };
						aggs: {
							by_user: {
								terms: { field: "comments.username"; size: 1 };
								aggs: { by_nested: { top_hits: {} } };
							};
						};
					};
					root: { top_hits: {} };
				};
			},
			{ sales: Sale }
		>["aggregations"];
		type Bucket = Results["by_sale"]["by_user"]["buckets"][number];
		type Hit = Bucket["by_nested"]["hits"]["hits"][number];
		expectTypeOf<Hit["_source"]>().toEqualTypeOf<Comment>();
		expectTypeOf<Hit["_nested"]>().toEqualTypeOf<{
			field: "comments";
			offset: number;
		}>();
		type Root = Results["root"]["hits"]["hits"][number];
		expectTypeOf<Root["_source"]>().toEqualTypeOf<Sale>();
		expectTypeOf<Root>().not.toHaveProperty("_nested");
	});

	test("filters the nested source and returns to the parent or root with reverse_nested", () => {
		type Results = TestAggregationOutput<
			"orders",
			{
				child: {
					nested: { path: "shipping_address.again" };
					aggregations: {
						docs: { top_hits: { _source: false } };
						parent: {
							reverse_nested: { path: "shipping_address" };
							aggs: {
								docs: { top_hits: { _source: ["shipping_address.city"] } };
							};
						};
						root: {
							reverse_nested: {};
							aggs: { docs: { top_hits: {} } };
						};
					};
				};
			}
		>["aggregations"]["child"];
		type Child = Results["docs"]["hits"]["hits"][number];
		expectTypeOf<Child["_source"]>().toEqualTypeOf<undefined>();
		expectTypeOf<Child["_nested"]["offset"]>().toEqualTypeOf<number>();
		type Parent = Results["parent"]["docs"]["hits"]["hits"][number];
		expectTypeOf<Parent["_source"]>().toEqualTypeOf<{ city: string }>();
		expectTypeOf<
			Parent["_nested"]["field"]
		>().toEqualTypeOf<"shipping_address">();
		type Root = Results["root"]["docs"]["hits"]["hits"][number];
		expectTypeOf<Root["_source"]>().toEqualTypeOf<CustomIndexes["orders"]>();
		expectTypeOf<Root>().not.toHaveProperty("_nested");
	});

	test("exposes optional hit metadata for the requested features", () => {
		type Results = TypedSearchResponse<
			{
				index: "issues";
				query: { match: { title: { query: "brakes"; _name: "title" } } };
				aggs: {
					docs: {
						top_hits: {
							explain: true;
							highlight: { fields: { title: {} } };
							version: true;
							seq_no_primary_term: true;
						};
					};
					plain: { top_hits: { version: false; explain: false } };
				};
			},
			CustomIndexes
		>["aggregations"];
		type Hit = Results["docs"]["hits"]["hits"][number];
		type Keys =
			| "_explanation"
			| "highlight"
			| "_version"
			| "_seq_no"
			| "_primary_term"
			| "matched_queries";
		expectTypeOf<Pick<Hit, Keys>>().toEqualTypeOf<
			Pick<estypes.SearchHit, Keys>
		>();
		type Plain = Results["plain"]["hits"]["hits"][number];
		expectTypeOf<Plain>().not.toHaveProperty("_version");
		expectTypeOf<Plain>().not.toHaveProperty("_explanation");
		expectTypeOf<Plain>().not.toHaveProperty("_seq_no");
		expectTypeOf<Plain>().not.toHaveProperty("highlight");
	});

	test("merges script fields with selected fields and disables implicit source loading", () => {
		type Scripts = { doubled: { script: "doc['total'].value * 2" } };
		type Results = TestAggregationOutput<
			"orders",
			{
				docs: { top_hits: { script_fields: Scripts; fields: ["total"] } };
				selected: { top_hits: { script_fields: Scripts; _source: ["id"] } };
			}
		>["aggregations"];
		type Hit = Results["docs"]["hits"]["hits"][number];
		expectTypeOf<Hit["_source"]>().toEqualTypeOf<undefined>();
		expectTypeOf<Hit["fields"]>().toEqualTypeOf<
			{ doubled?: unknown[]; total?: number[] } | undefined
		>();
		expectTypeOf<
			Results["selected"]["hits"]["hits"][number]["_source"]
		>().toEqualTypeOf<{ id: string }>();
	});

	test("returns stored fields and only loads the source when requested", () => {
		type Results = TestAggregationOutput<
			"orders",
			{
				docs: { top_hits: { stored_fields: "total" } };
				with_source: {
					top_hits: { stored_fields: readonly ["_source", "total"] };
				};
				disabled: { top_hits: { stored_fields: "_none_" } };
			}
		>["aggregations"];
		type Hit = Results["docs"]["hits"]["hits"][number];
		expectTypeOf<Hit["_source"]>().toEqualTypeOf<undefined>();
		expectTypeOf<Hit["fields"]>().toEqualTypeOf<
			{ total?: number[] } | undefined
		>();
		type WithSource = Results["with_source"]["hits"]["hits"][number];
		expectTypeOf<WithSource["_source"]>().toEqualTypeOf<
			CustomIndexes["orders"]
		>();
		expectTypeOf<WithSource["fields"]>().toEqualTypeOf<Hit["fields"]>();
		type Disabled = Results["disabled"]["hits"]["hits"][number];
		expectTypeOf<Disabled["_source"]>().toEqualTypeOf<undefined>();
		expectTypeOf<Disabled["_id"]>().toEqualTypeOf<string | undefined>();
		expectTypeOf<Disabled>().not.toHaveProperty("fields");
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
