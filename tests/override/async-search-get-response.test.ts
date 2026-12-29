import { describe, expectTypeOf, test } from "bun:test";
import type { TypedAsyncSearchGetResponse } from "../../src/override/async-search-get-response";
import type { CustomIndexes, testQueries } from "../shared";

describe("Should return the correct type", () => {
	test("keeps the submitted source filter alongside stored fields", () => {
		type Hit = TypedAsyncSearchGetResponse<
			{ index: "orders"; stored_fields: "total"; _source: ["id"] },
			CustomIndexes
		>["response"]["hits"]["hits"][number];
		expectTypeOf<Hit["_source"]>().toEqualTypeOf<{ id: string }>();
		expectTypeOf<Hit["fields"]>().toEqualTypeOf<
			{ total?: number[] } | undefined
		>();
	});

	test("response is a TypedSearchResponse", () => {
		expectTypeOf<
			TypedAsyncSearchGetResponse<
				typeof testQueries.invalidSourceQuery,
				CustomIndexes
			>["response"]["~type"]
		>().toEqualTypeOf<"TypedSearchResponse">();
	});
});
