import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("disabled top hit sources and selected fields", () => {
	const q = typedEs(client, {
		index: "orders",
		aggs: {
			docs: { top_hits: { _source: false, fields: ["total"] } },
			metrics: {
				top_metrics: {
					metrics: { field: "total" as string },
					sort: { total: "desc" },
				},
			},
		},
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	type Hit = A["docs"]["hits"]["hits"][number];
	expectTypeOf<Hit["_source"]>().toEqualTypeOf<undefined>();
	expectTypeOf<Hit["fields"]>().toEqualTypeOf<{ total: number[] }>();
	expectTypeOf<
		A["metrics"]["top"][number]["metrics"][string]
	>().toEqualTypeOf<unknown>();
});
