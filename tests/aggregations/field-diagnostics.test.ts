import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("diagnostics identify actual and expected field types", () => {
	const field = "entity_id" satisfies import("../../src").AggregationField<
		"demo",
		import("../shared").CustomIndexes
	>;
	const q = typedEs(client, {
		index: "demo",
		aggs: { invalid: { avg: { field } } },
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<
		A["invalid"]["error"]
	>().toEqualTypeOf<"Field 'entity_id' on index 'demo' has type 'string' but aggregation requires 'number'">();
});
