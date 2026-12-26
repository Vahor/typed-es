import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("metadata and conditional results", () => {
	const q = typedEs(client, {
		index: "demo",
		aggs: {
			a: { sum: { field: "price" }, meta: { unit: "EUR" } },
			b:
				Math.random() > 0.5
					? { avg: { field: "score" } }
					: { filter: { match_all: {} } },
		},
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["a"]["meta"]["unit"]>().toEqualTypeOf<"EUR">();
	expectTypeOf<A["b"]>().toEqualTypeOf<
		{ value: number; value_as_string?: string } | { doc_count: number }
	>();
});
