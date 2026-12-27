import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "./shared";

describe("AggregationOutput", () => {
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
			{ value: number; value_as_string?: string } | { doc_count: number }
		>();
	});
});
