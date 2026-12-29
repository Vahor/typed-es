import { describe, expectTypeOf, test } from "bun:test";
import {
	type RequestedIndex,
	type TypedSearchRequest,
	typedEs,
} from "../src/index";
import type { TypedSearchResponse } from "../src/override/search-response";
import { client } from "./shared";

describe("typedEs Function", () => {
	test("preserves readonly stored field selections", () => {
		const stored_fields = ["total", "status"] as const;
		const request = typedEs(client, { index: "orders", stored_fields });
		expectTypeOf(request.stored_fields).toEqualTypeOf<typeof stored_fields>();
	});

	test("accepts reusable terms queries declared with interfaces", () => {
		interface StatusTerms {
			status: string[];
		}
		interface StatusQuery {
			terms: StatusTerms;
		}
		const query: StatusQuery = { terms: { status: ["pending"] } };
		const request = typedEs(client, { index: "orders", query });
		expectTypeOf(request.query).toEqualTypeOf<StatusQuery>();
	});

	describe("sort", () => {
		test("combines special sort keys with mapped fields", () => {
			const sort = [
				"_score",
				{ _doc: "asc" },
				{ total: "desc" },
				"_shard_doc",
			] as const;
			const query = typedEs(client, { index: "orders", sort });
			expectTypeOf(query.sort).toEqualTypeOf<typeof sort>();
		});

		test("accepts a script sort without a mapped sort field", () => {
			const query = typedEs(client, {
				index: "orders",
				sort: { _script: { type: "number", script: "doc['total'].value" } },
			});
			expectTypeOf(query.sort._script.type).toEqualTypeOf<"number">();
		});

		test("rejects unknown sort field names", () => {
			typedEs(client, {
				index: "orders",
				// @ts-expect-error The orders index has no quantity field.
				sort: "quantity",
			});
		});
	});

	describe("Should enforce correct index", () => {
		test("with valid index", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: [],
			});
			expectTypeOf<RequestedIndex<typeof query>>().toEqualTypeOf<"demo">();
		});

		test("with invalid index", () => {
			typedEs(client, {
				// @ts-expect-error: 'invalid' is not a valid index
				index: "invalid",
				_source: [],
			});
		});

		test("with _all index", () => {
			const query = typedEs(client, {
				index: "_all",
			});
			expectTypeOf<RequestedIndex<typeof query>>().toEqualTypeOf<"_all">();
		});

		test("with valid index list", () => {
			const query = typedEs(client, {
				index: ["demo", "orders"],
				_source: [],
			});
			expectTypeOf<RequestedIndex<typeof query>>().toEqualTypeOf<
				"demo" | "orders"
			>();
		});

		test("with invalid index list", () => {
			typedEs(client, {
				// @ts-expect-error: 'invalid' is not a valid index
				index: ["demo", "invalid"],
				_source: [],
			});
		});
	});

	describe("Should enforce correct _source", () => {
		test("empty", () => {
			typedEs(client, {
				index: "demo",
				_source: [],
			});
		});

		test("with invalid fields", () => {
			typedEs(client, {
				index: "demo",
				// @ts-expect-error: `invalid` is not a valid `_source` field for `demo`
				_source: ["score", "invalid"],
			});
		});

		test("with no _source", () => {
			typedEs(client, {
				index: "demo",
			});
		});

		test("with include and exclude", () => {
			typedEs(client, {
				index: "demo",
				_source: {
					includes: ["score"],
					include: ["score"],
					excludes: ["score"],
					exclude: ["score"],
				},
			});
		});
	});

	describe("should enforce correct fields", () => {
		test("accepts include_unmapped for wildcard field requests", () => {
			type Indexes = {
				logs: { session_data: { object: { some_field: string } } };
			};
			const request = {
				index: "logs",
				fields: [{ field: "session_data.object.*", include_unmapped: true }],
				_source: false,
			} as const satisfies TypedSearchRequest<Indexes>;
			type Hit = TypedSearchResponse<
				typeof request,
				Indexes
			>["hits"]["hits"][number];
			expectTypeOf<Hit["fields"]>().toEqualTypeOf<{
				"session_data.object.some_field": string[];
			}>();
		});

		test("requires a boolean include_unmapped option", () => {
			typedEs(client, {
				index: "demo",
				// @ts-expect-error `include_unmapped` requires a boolean.
				fields: [{ field: "score", include_unmapped: "yes" }],
			});
		});
		test("with valid fields", () => {
			const query = typedEs(client, {
				index: "demo",
				fields: ["score", "date"],
			});
			expectTypeOf<RequestedIndex<typeof query>>().toEqualTypeOf<"demo">();
		});

		test("with invalid fields", () => {
			typedEs(client, {
				index: "demo",
				fields: ["score", { field: "invalid", format: "yyyy-MM-dd" }],
			});
		});
		test("with an object", () => {
			typedEs(client, {
				index: "demo",
				// @ts-expect-error: should be an array
				fields: {
					includes: ["score"],
				},
			});
		});
	});

	test("preserves both branches of a conditional aggregation map", () => {
		const request = typedEs(client, {
			index: "demo",
			aggs:
				Math.random() > 0.5
					? { total: { sum: { field: "price" } } }
					: { all: { filter: { match_all: {} } } },
		});
		type Response = Awaited<ReturnType<typeof client.search<typeof request>>>;
		expectTypeOf<Response["aggregations"]>().toEqualTypeOf<{
			total: { value: number; value_as_string?: string } | undefined;
			all: { doc_count: number } | undefined;
		}>();
	});
});
