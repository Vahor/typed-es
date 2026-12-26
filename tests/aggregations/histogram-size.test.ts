import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("default histogram size", () => {
	const q = typedEs(client, {
		index: "demo",
		aggs: { distribution: { variable_width_histogram: { field: "price" } } },
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["distribution"]["buckets"]["length"]>().toEqualTypeOf<
		0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
	>();
});
