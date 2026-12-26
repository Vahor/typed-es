import { expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "./shared";

test("preserve metadata and conditional aggregation results", () => {
	type Aggregations = TestAggregationOutput<
		"demo",
		{
			revenue: { sum: { field: "price" }; meta: { unit: "EUR" } };
			summary: { avg: { field: "score" } } | { filter: { match_all: {} } };
		}
	>["aggregations"];

	expectTypeOf<
		Aggregations["revenue"]["meta"]["unit"]
	>().toEqualTypeOf<"EUR">();
	expectTypeOf<Aggregations["summary"]>().toEqualTypeOf<
		{ value: number; value_as_string?: string } | { doc_count: number }
	>();
});
