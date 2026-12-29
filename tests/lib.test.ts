import { describe, expectTypeOf, test } from "bun:test";
import { typedEs } from "../src";
import type { TypedSearchResponse } from "../src/override/search-response";
import {
	type CustomIndexes,
	client,
	type TestAggregationOutput,
} from "./shared";

describe("AggregationOutput", () => {
	test("resolves runtime fields in nested aggregations without changing _source", () => {
		const request = typedEs(client, {
			index: "orders",
			runtime_mappings: {
				"status.length": {
					type: "long",
					script: "emit(doc['status'].value.length())",
				},
				high_value: {
					type: "boolean",
					script: "emit(doc['total'].value > 100)",
				},
			},
			aggs: {
				groups: {
					terms: { field: "high_value" },
					aggs: {
						lengths: { terms: { field: "status.length" } },
						examples: { top_hits: {} },
					},
				},
			},
		});
		type Result = TypedSearchResponse<typeof request, CustomIndexes>;
		type Bucket = Result["aggregations"]["groups"]["buckets"][number];
		expectTypeOf<Bucket["key"]>().toEqualTypeOf<0 | 1>();
		expectTypeOf<
			Bucket["lengths"]["buckets"][number]["key"]
		>().toEqualTypeOf<number>();
		expectTypeOf<
			Bucket["examples"]["hits"]["hits"][number]["_source"]
		>().toEqualTypeOf<CustomIndexes["orders"]>();
	});

	test("metadata preserves missing derivative results", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				change: {
					derivative: { buckets_path: "total" };
					meta: { unit: "EUR" };
				};
			}
		>["aggregations"]["change"];
		expectTypeOf<Extract<Result, undefined>>().toEqualTypeOf<undefined>();
		expectTypeOf<NonNullable<Result>["meta"]>().toEqualTypeOf<{
			unit: "EUR";
		}>();
	});

	test("keeps a diagnostic readable when the aggregation requests metadata", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				prices: { stats: { field: "cost" }; meta: { unit: "EUR" } };
				revenue: { sum: { field: "price" }; meta: { unit: "EUR" } };
			}
		>["aggregations"];

		expectTypeOf<
			Result["prices"]
		>().toEqualTypeOf<"Unknown or non-leaf field 'cost' in 'demo'.">();
		expectTypeOf<Result["revenue"]["meta"]>().toEqualTypeOf<{ unit: "EUR" }>();
	});

	test("keeps each metadata tag paired with its aggregation", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				summary:
					| { sum: { field: "price" }; meta: { kind: "revenue" } }
					| { filter: { match_all: {} }; meta: { kind: "orders" } };
			}
		>["aggregations"]["summary"];
		expectTypeOf<
			Extract<Result, { meta: { kind: "orders" } }>
		>().toMatchTypeOf<{ doc_count: number }>();
		expectTypeOf<
			Extract<Result, { meta: { kind: "revenue" } }>
		>().toMatchTypeOf<{ value: number }>();
	});

	type Aggregations = TestAggregationOutput<
		"demo",
		{
			revenue: { sum: { field: "price" }; meta: { unit: "EUR" } };
			summary: { avg: { field: "score" } } | { filter: { match_all: {} } };
		}
	>["aggregations"];

	test("preserves the literal type of meta.unit on a sum result", () => {
		expectTypeOf<
			Aggregations["revenue"]["meta"]["unit"]
		>().toEqualTypeOf<"EUR">();
	});

	test("infers the union of avg and filter results for the same key", () => {
		expectTypeOf<Aggregations["summary"]>().toEqualTypeOf<
			{ value: number | null; value_as_string?: string } | { doc_count: number }
		>();
	});
});
