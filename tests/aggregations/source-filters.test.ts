import { expectTypeOf, test } from "bun:test";
import { typedEs } from "../../src";
import { client } from "../shared";

test("scalar source filters respect nested exclusions", () => {
	const query = typedEs(client, {
		index: "orders",
		_source: {
			includes: "shipping_address.*",
			excludes: "shipping_address.again*",
		},
	});
	type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
	type Address = Result["hits"]["hits"][number]["_source"]["shipping_address"];
	expectTypeOf<keyof Address>().toEqualTypeOf<
		Exclude<
			keyof import("../shared").CustomIndexes["orders"]["shipping_address"],
			"again"
		>
	>();
	const scalar = typedEs(client, { index: "demo", _source: "score" });
	type Response = Awaited<ReturnType<typeof client.search<typeof scalar>>>;
	expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<{
		score: number;
	}>();
	typedEs(client, {
		index: "demo",
		// @ts-expect-error Unknown scalar source field
		_source: "typo",
	});
});
