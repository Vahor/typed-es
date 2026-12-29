import { describe, expectTypeOf, test } from "bun:test";
import { typedEs } from "../src/index";
import { client } from "./shared";

const query = typedEs(client, {
	index: "demo",
	_source: false,
});

describe("Client", () => {
	test("async submit rejects scroll while regular search supports it", () => {
		const scrollQuery = typedEs(client, { index: "demo", scroll: "1m" });
		const search = () => client.search(scrollQuery);
		expectTypeOf(search).returns.resolves.toHaveProperty("hits");

		const _invalid = () => {
			// @ts-expect-error Async search does not support scrolling.
			client.asyncSearch.submit(scrollQuery);
			// @ts-expect-error Reject `scroll` on inline requests as well.
			client.asyncSearch.submit({ index: "demo", scroll: "1m" });
		};
	});

	test("async submit accepts regular requests and async options", () => {
		const submit = () => client.asyncSearch.submit(query);
		expectTypeOf(submit).returns.resolves.toHaveProperty("response");
		const inline = () =>
			client.asyncSearch.submit({
				index: "demo",
				wait_for_completion_timeout: "1s",
				keep_on_completion: true,
				_source: ["price"],
			} as const);
		type Result = Awaited<ReturnType<typeof inline>>;
		expectTypeOf<
			Result["response"]["hits"]["hits"][number]["_source"]
		>().toEqualTypeOf<{ price: number }>();
	});

	describe("transport options are respected", () => {
		describe("search", () => {
			test("with meta", () => {
				type Result = Awaited<
					ReturnType<typeof client.search<typeof query, { meta: true }>>
				>;
				expectTypeOf<Result>().toHaveProperty("body");
				expectTypeOf<Result>().toHaveProperty("statusCode");
				expectTypeOf<Result>().toHaveProperty("headers");
			});
			test("without meta", () => {
				type Result = Awaited<
					ReturnType<typeof client.search<typeof query, { meta: false }>>
				>;
				expectTypeOf<Result>().not.toHaveProperty("body");
				expectTypeOf<Result>().not.toHaveProperty("statusCode");
				expectTypeOf<Result>().not.toHaveProperty("headers");
			});
			test("without explicit options", () => {
				type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
				expectTypeOf<Result>().not.toHaveProperty("body");
				expectTypeOf<Result>().not.toHaveProperty("statusCode");
				expectTypeOf<Result>().not.toHaveProperty("headers");
			});
		});

		describe("asyncSearch.get", () => {
			test("with meta", () => {
				type Result = Awaited<
					ReturnType<
						typeof client.asyncSearch.get<typeof query, { meta: true }>
					>
				>;
				expectTypeOf<Result>().toHaveProperty("body");
				expectTypeOf<Result>().toHaveProperty("statusCode");
				expectTypeOf<Result>().toHaveProperty("headers");
			});
			test("without meta", () => {
				type Result = Awaited<
					ReturnType<
						typeof client.asyncSearch.get<typeof query, { meta: false }>
					>
				>;
				expectTypeOf<Result>().not.toHaveProperty("body");
				expectTypeOf<Result>().not.toHaveProperty("statusCode");
				expectTypeOf<Result>().not.toHaveProperty("headers");
			});
			test("without explicit options", () => {
				type Result = Awaited<
					ReturnType<typeof client.asyncSearch.get<typeof query>>
				>;
				expectTypeOf<Result>().not.toHaveProperty("body");
				expectTypeOf<Result>().not.toHaveProperty("statusCode");
				expectTypeOf<Result>().not.toHaveProperty("headers");
			});
		});

		describe("asyncSearch.submit", () => {
			test("with meta", () => {
				type Result = Awaited<
					ReturnType<
						typeof client.asyncSearch.submit<typeof query, { meta: true }>
					>
				>;
				expectTypeOf<Result>().toHaveProperty("body");
				expectTypeOf<Result>().toHaveProperty("statusCode");
				expectTypeOf<Result>().toHaveProperty("headers");
			});
			test("without meta", () => {
				type Result = Awaited<
					ReturnType<
						typeof client.asyncSearch.submit<typeof query, { meta: false }>
					>
				>;
				expectTypeOf<Result>().not.toHaveProperty("body");
				expectTypeOf<Result>().not.toHaveProperty("statusCode");
				expectTypeOf<Result>().not.toHaveProperty("headers");
			});
			test("without explicit options", () => {
				type Result = Awaited<
					ReturnType<typeof client.asyncSearch.submit<typeof query>>
				>;
				expectTypeOf<Result>().not.toHaveProperty("body");
				expectTypeOf<Result>().not.toHaveProperty("statusCode");
				expectTypeOf<Result>().not.toHaveProperty("headers");
			});
		});
	});

	describe("direct client requests", () => {
		const request = {
			index: "demo",
			_source: ["score"],
			aggregations: { entities: { terms: { field: "entity_id" } } },
		} as const;

		const search = () => client.search(request);
		type SearchResult = Awaited<ReturnType<typeof search>>;

		test("search infers selected fields and term buckets", () => {
			expectTypeOf<
				SearchResult["hits"]["hits"][number]["_source"]
			>().toEqualTypeOf<{
				score: number;
			}>();
			expectTypeOf<
				SearchResult["aggregations"]["entities"]["buckets"][number]["key"]
			>().toEqualTypeOf<string | number>();
		});

		test("asyncSearch.get uses the original request for hits and aggregations", () => {
			const get = () => client.asyncSearch.get<typeof request>({ id: "abc" });
			type Response = Awaited<ReturnType<typeof get>>["response"];

			expectTypeOf<Response>().toEqualTypeOf<SearchResult>();
		});

		test("asyncSearch.submit infers hits and aggregations from the request", () => {
			const submit = () => client.asyncSearch.submit(request);
			type Response = Awaited<ReturnType<typeof submit>>["response"];

			expectTypeOf<Response>().toEqualTypeOf<SearchResult>();
		});
	});
});
