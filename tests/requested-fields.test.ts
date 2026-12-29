import { describe, expectTypeOf, test } from "bun:test";
import {
	type ExtractQueryFields,
	type ExtractQuerySource,
	type SearchRequest,
	typedEs,
} from "../src/index";
import { type CustomIndexes, client } from "./shared";

describe("RequestedFields", () => {
	test("splits comma-separated URL source filters and excludes matching fields", () => {
		const query = typedEs(client, {
			index: "orders",
			_source_includes: "id,total,created_at,status",
			_source_excludes: "total,*_at",
		});
		expectTypeOf<
			ExtractQuerySource<typeof query, CustomIndexes>
		>().toEqualTypeOf<"id" | "created_at" | "status">();
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<
			Pick<CustomIndexes["orders"], "id" | "status">
		>();
	});

	test("undefined URL filters preserve the request body selection", () => {
		const query = {
			index: "orders",
			_source: ["id"],
			_source_includes: undefined,
			_source_excludes: undefined,
		} as const satisfies SearchRequest;
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<{
			id: string;
		}>();
	});

	test("URL source filters replace the request body selection", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: ["id"],
			_source_includes: ["total", "status"] as const,
		});
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<
			Pick<CustomIndexes["orders"], "total" | "status">
		>();
	});

	test("URL filters explicitly fetch source alongside stored fields", () => {
		const query = typedEs(client, {
			index: "orders",
			stored_fields: ["total"],
			_source_includes: "id",
		});
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<{
			id: string;
		}>();
	});

	test("dynamic URL excludes allow source fields to be absent", () => {
		const query = typedEs(client, {
			index: "orders",
			_source_excludes: "total" as string,
		});
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<
			Response["hits"]["hits"][number]["_source"]["total"]
		>().toEqualTypeOf<number | undefined>();
	});

	test("a scalar choice returns one field at a time", () => {
		const field = "price" as "price" | "version";
		const query = typedEs(client, { index: "demo", _source: field });
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<
			{ price: number } | { version: string }
		>();
	});
	test("a boolean flag can disable the entire source", () => {
		const query = typedEs(client, { index: "demo", _source: true as boolean });
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		expectTypeOf<Response["hits"]["hits"][number]["_source"]>().toEqualTypeOf<
			CustomIndexes["demo"] | undefined
		>();
	});
	test("a dynamic path can select just one nested property", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: "shipping_address.street" as string,
		});
		type Response = Awaited<ReturnType<typeof client.search<typeof query>>>;
		type Source = Response["hits"]["hits"][number]["_source"];
		expectTypeOf<Source["total"]>().toEqualTypeOf<number | undefined>();
		expectTypeOf<
			NonNullable<Source["shipping_address"]>["street"]
		>().toEqualTypeOf<string | undefined>();
	});

	test("scalar source filters respect nested exclusions", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: {
				includes: "shipping_address.*",
				excludes: "shipping_address.again*",
			},
		});
		type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
		type Address =
			Result["hits"]["hits"][number]["_source"]["shipping_address"];
		expectTypeOf<keyof Address>().toEqualTypeOf<
			Exclude<keyof CustomIndexes["orders"]["shipping_address"], "again">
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

	test("default to all fields", () => {
		const query = typedEs(client, {
			index: "orders",
		});
		type Expected = keyof CustomIndexes["orders"];

		expectTypeOf<ExtractQueryFields<typeof query>>().toEqualTypeOf<never>();
		expectTypeOf<
			ExtractQuerySource<typeof query, CustomIndexes>
		>().toEqualTypeOf<Expected>();
	});

	test("empty fields does not change anything", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: false,
			fields: [],
		});

		expectTypeOf<ExtractQueryFields<typeof query>>().toEqualTypeOf<never>();
		expectTypeOf<
			ExtractQuerySource<typeof query, CustomIndexes>
		>().toEqualTypeOf<never>();
	});

	test("handle nested fields", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: ["shipping_address.street"],
		});
		type Expected = "shipping_address.street";

		expectTypeOf<ExtractQueryFields<typeof query>>().toEqualTypeOf<never>();
		expectTypeOf<
			ExtractQuerySource<typeof query, CustomIndexes>
		>().toEqualTypeOf<Expected>();
	});

	test("handle mixed fields and _source", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: ["user_id"],
			fields: [
				{
					field: "*_at",
					format: "yyyy-MM-dd",
				},
				"shipping_address.street",
			],
		});

		expectTypeOf<ExtractQueryFields<typeof query>>().toEqualTypeOf<
			"shipping_address.street" | "*_at"
		>();
		expectTypeOf<
			ExtractQuerySource<typeof query, CustomIndexes>
		>().toEqualTypeOf<"user_id">();
	});

	test("handle fields key", () => {
		const query = typedEs(client, {
			index: "orders",
			_source: false,
			fields: ["shipping_address.street"],
		});

		type Expected = "shipping_address.street";

		expectTypeOf<ExtractQueryFields<typeof query>>().toEqualTypeOf<Expected>();
		expectTypeOf<
			ExtractQuerySource<typeof query, CustomIndexes>
		>().toEqualTypeOf<never>();
	});
});
