import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("formatted ranges with open endpoints", () => {
	const q = typedEs(client, {
		index: "demo",
		aggs: {
			prices: {
				range: {
					field: "price",
					format: "0.00",
					ranges: [
						{ from: null, to: 100 },
						{ from: 100, key: "large" },
					],
				},
			},
		},
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["prices"]["buckets"][0]>().toEqualTypeOf<{
		key: string;
		doc_count: number;
		to: 100;
		to_as_string: string;
	}>();
	expectTypeOf<A["prices"]["buckets"][1]["key"]>().toEqualTypeOf<"large">();
});
