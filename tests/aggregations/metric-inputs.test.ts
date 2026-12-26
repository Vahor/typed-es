import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("metrics read scripts, arrays and nullable inputs", () => {
	const q = typedEs(client, {
		index: "demo",
		aggs: {
			computed: { avg: { script: { source: "return 1" } } },
			array: { stats: { field: "score_array" } },
			nullable: { percentiles: { field: "nullable", percents: [95] } },
		},
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["computed"]["value"]>().toEqualTypeOf<number>();
	expectTypeOf<A["array"]["count"]>().toEqualTypeOf<number>();
	expectTypeOf<keyof A["nullable"]["values"]>().toEqualTypeOf<"95.0">();
});
