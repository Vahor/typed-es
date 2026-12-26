import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("Date fields produce numeric histogram keys", () => {
	const q = typedEs(client, {
		index: "test_types",
		aggs: {
			days: {
				date_histogram: { field: "timestamp", calendar_interval: "day" },
			},
		},
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["days"]["buckets"][number]["key"]>().toEqualTypeOf<number>();
});
