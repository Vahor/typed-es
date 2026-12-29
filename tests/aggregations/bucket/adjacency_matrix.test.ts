import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "../../shared";

describe("adjacency_matrix aggregation", () => {
	test("basic adjacency_matrix aggregation", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				interactions: {
					adjacency_matrix: {
						filters: {
							grpA: { terms: { entity_id: ["hillary", "sidney"] } };
							grpB: { terms: { entity_id: ["donald", "mitt"] } };
							grpC: { terms: { entity_id: ["vladimir", "nigel"] } };
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]["interactions"]>().toEqualTypeOf<{
			buckets: Array<{
				key: "grpA" | "grpB" | "grpC" | "grpA&grpB" | "grpA&grpC" | "grpB&grpC";
				doc_count: number;
			}>;
		}>();
	});

	test("adjacency_matrix with nested aggregations", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				interactions: {
					adjacency_matrix: {
						filters: {
							SomeName: { terms: { entity_id: ["donald"] } };
							AnotherName: { terms: { entity_id: ["hillary"] } };
						};
					};
					aggs: {
						avg_score: {
							avg: { field: "score" };
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]["interactions"]>().toEqualTypeOf<{
			buckets: Array<{
				key: "SomeName" | "AnotherName" | "AnotherName&SomeName";
				doc_count: number;
				avg_score: {
					value: number | null;
					value_as_string?: string;
				};
			}>;
		}>();
	});

	test("with custom separator", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				matrix: {
					adjacency_matrix: {
						separator: "|";
						filters: {
							a: { terms: { entity_id: ["a"] } };
							b: { terms: { entity_id: ["b"] } };
							c: { terms: { entity_id: ["c"] } };
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]["matrix"]>().toEqualTypeOf<{
			buckets: Array<{
				key: "a" | "b" | "c" | "a|b" | "a|c" | "b|c";
				doc_count: number;
			}>;
		}>();
	});

	test("only single names and sorted pairs are possible, including shared prefixes", () => {
		type Keys = TestAggregationOutput<
			"demo",
			{
				pairs: {
					adjacency_matrix: {
						filters: Record<"a" | "ab" | "a2" | "b", { match_all: {} }>;
					};
				};
			}
		>["aggregations"]["pairs"]["buckets"][number]["key"];
		expectTypeOf<Keys>().toEqualTypeOf<
			| "a"
			| "ab"
			| "a2"
			| "b"
			| "a&a2"
			| "a&ab"
			| "a&b"
			| "a2&ab"
			| "a2&b"
			| "ab&b"
		>();
	});

	test("sorts numeric filter names as strings when joining a pair", () => {
		type Key = TestAggregationOutput<
			"demo",
			{
				pairs: {
					adjacency_matrix: {
						filters: Record<2 | 10, { match_all: {} }>;
					};
				};
			}
		>["aggregations"]["pairs"]["buckets"][number]["key"];

		expectTypeOf<Key>().toEqualTypeOf<"2" | "10" | "10&2">();
	});

	test("allows intersections of dynamic numeric filter names", () => {
		type Key = TestAggregationOutput<
			"demo",
			{
				pairs: {
					adjacency_matrix: {
						filters: Record<number, { match_all: {} }>;
					};
				};
			}
		>["aggregations"]["pairs"]["buckets"][number]["key"];

		expectTypeOf<Key>().toEqualTypeOf<`${number}` | `${number}&${number}`>();
	});
});
