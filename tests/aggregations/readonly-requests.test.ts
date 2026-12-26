import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("reusable readonly filters work in all three request positions", () => {
	const filters = [
		{ terms: { status: ["pending", "completed"] } },
		{ term: { status: "cancelled" } },
	] as const;
	const q = typedEs(client, {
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
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["states"]["buckets"][number]>().toEqualTypeOf<{
		doc_count: number;
		cost: { value: number; value_as_string?: string };
	}>();
});
