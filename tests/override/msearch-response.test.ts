import { describe, expectTypeOf, test } from "bun:test";
import type { estypes } from "@elastic/elasticsearch";
import type {
	TypedMSearchResponse,
	TypedMsearchRequest,
} from "../../src/override/msearch-response";
import { type CustomIndexes, client } from "../shared";

type SuccessfulMsearchResponse<T> = Extract<
	T,
	{ "~type": "TypedSearchResponse" }
>;

describe("msearch aggregation response types", () => {
	test("keeps successful hits for a body containing only a query", () => {
		type Response = TypedMSearchResponse<
			{ index: "demo"; searches: readonly [{}, { query: { match_all: {} } }] },
			CustomIndexes
		>["responses"][0];
		expectTypeOf<
			SuccessfulMsearchResponse<Response>["hits"]["hits"][number]["_source"]
		>().toEqualTypeOf<CustomIndexes["demo"]>();
	});

	test("preserves the client status on each successful search", () => {
		type Response = TypedMSearchResponse<
			{ index: "demo"; searches: readonly [{}, { _source: false }] },
			CustomIndexes
		>["responses"][0];

		expectTypeOf<
			Pick<SuccessfulMsearchResponse<Response>, "status">
		>().toEqualTypeOf<Pick<estypes.MsearchMultiSearchItem, "status">>();
		expectTypeOf<Response["status"]>().toEqualTypeOf<
			estypes.MsearchResponseItem["status"]
		>();
	});

	test("a failed search returns the client error and status without hits", () => {
		type Response = TypedMSearchResponse<
			{ index: "demo"; searches: readonly [{}, { _source: ["score"] }] },
			CustomIndexes
		>["responses"][0];
		type Failure = Extract<Response, { hits: undefined }>;

		expectTypeOf<Failure["error"]>().toEqualTypeOf<
			estypes.ErrorResponseBase["error"]
		>();
		expectTypeOf<Failure["status"]>().toEqualTypeOf<number>();
	});

	test("supports _all index", () => {
		const query = {
			index: "_all",
			searches: [{ index: "_all" }, {}, {}, { _source: ["score"] }],
		} as const satisfies TypedMsearchRequest<CustomIndexes>;

		type Responses = TypedMSearchResponse<
			typeof query,
			CustomIndexes
		>["responses"];

		expectTypeOf<
			SuccessfulMsearchResponse<Responses[0]>["hits"]["hits"][0]["_source"]
		>().toEqualTypeOf<CustomIndexes[keyof CustomIndexes]>();
		expectTypeOf<
			SuccessfulMsearchResponse<Responses[1]>["hits"]["hits"][0]["_source"]
		>().toEqualTypeOf<Pick<CustomIndexes["demo"], "score"> | {}>();
	});

	test("supports index lists", () => {
		const query = {
			index: ["demo", "orders"],
			searches: [{}, {}, { index: ["issues", "reviews"] }, {}],
		} as const satisfies TypedMsearchRequest<CustomIndexes>;

		type Responses = TypedMSearchResponse<
			typeof query,
			CustomIndexes
		>["responses"];

		expectTypeOf<
			SuccessfulMsearchResponse<Responses[0]>["hits"]["hits"][0]["_source"]
		>().toEqualTypeOf<CustomIndexes["demo"] | CustomIndexes["orders"]>();
		expectTypeOf<
			SuccessfulMsearchResponse<Responses[1]>["hits"]["hits"][0]["_source"]
		>().toEqualTypeOf<CustomIndexes["issues"] | CustomIndexes["reviews"]>();
	});

	test("keeps nullable stats and status buckets in separate responses", () => {
		const query = {
			index: "demo",
			searches: [
				{ index: "demo" },
				{
					_source: false,
					size: 0,
					aggregations: {
						score_stats: {
							stats: {
								field: "score",
							},
						},
					},
				},
				{ index: "orders" },
				{
					_source: false,
					size: 0,
					aggs: {
						statuses: {
							terms: {
								field: "status",
							},
						},
					},
				},
			] as const,
		} as const satisfies TypedMsearchRequest<CustomIndexes>;

		type Responses = TypedMSearchResponse<
			typeof query,
			CustomIndexes
		>["responses"];

		expectTypeOf<
			SuccessfulMsearchResponse<Responses[0]>["aggregations"]
		>().toEqualTypeOf<{
			score_stats: {
				count: number;
				min: number | null;
				min_as_string?: string;
				max: number | null;
				max_as_string?: string;
				avg: number | null;
				avg_as_string?: string;
				sum: number;
				sum_as_string?: string;
			};
		}>();
		expectTypeOf<
			SuccessfulMsearchResponse<Responses[1]>["aggregations"]
		>().toEqualTypeOf<{
			statuses: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: "pending" | "completed" | "cancelled";
					doc_count: number;
				}>;
			};
		}>();
	});
});

describe.skip("Should return the correct type", () => {
	test("with a single search", async () => {
		const response = await client.msearch({
			index: "demo",
			searches: [
				{
					index: "demo",
				},
				{
					_source: ["score"],
				},
			],
		});
		for (const search of response.responses) {
			if (search.hits) {
				const hits = search.hits;
				type Fields = (typeof hits.hits)[0]["_source"];

				expectTypeOf<Fields>().toEqualTypeOf<
					Pick<CustomIndexes["demo"], "score">
				>();
				expectTypeOf<typeof hits.total>().not.toEqualTypeOf<number>();
			}
		}
	});
	test("with multiple search", async () => {
		const response = await client.msearch({
			index: "demo",
			rest_total_hits_as_int: true,
			searches: [
				{
					index: "demo",
				},
				{
					_source: ["score", "p*"],
				},
				{
					index: "orders",
				},
				{
					_source: ["status", "product_ids"],
				},
			],
		});
		const firstResponse = response.responses[0];
		if (firstResponse.hits) {
			const hits = firstResponse.hits;
			type Fields = (typeof hits.hits)[0]["_source"];
			expectTypeOf<Fields>().toEqualTypeOf<
				Pick<CustomIndexes["demo"], "score" | "price">
			>();
			expectTypeOf<typeof hits.total>().toEqualTypeOf<number>();
		}
		const secondResponse = response.responses[1];
		if (secondResponse.hits) {
			const hits = secondResponse.hits;
			type Fields = (typeof hits.hits)[0]["_source"];
			expectTypeOf<Fields>().toEqualTypeOf<
				Pick<CustomIndexes["orders"], "status" | "product_ids">
			>();
			expectTypeOf<typeof hits.total>().toEqualTypeOf<number>();
		}
	});
	test("with multiple search - one missing index", async () => {
		const response = await client.msearch({
			index: "issues",
			searches: [
				// defaults to main index
				{},
				{
					_source: ["comments.created_at"],
					rest_total_hits_as_int: true,
				},
				{
					index: "orders",
				},
				{
					_source: ["status", "product_ids"],
					rest_total_hits_as_int: false,
				},
			],
		});
		const firstResponse = response.responses[0];
		if (firstResponse.hits) {
			const hits = firstResponse.hits;
			type Fields = (typeof hits.hits)[0]["_source"];
			expectTypeOf<Fields>().toEqualTypeOf<{
				comments: { created_at: string };
			}>();
			expectTypeOf<typeof hits.total>().toEqualTypeOf<number>();
		}
		const secondResponse = response.responses[1];
		if (secondResponse.hits) {
			const hits = secondResponse.hits;
			type Fields = (typeof hits.hits)[0]["_source"];
			expectTypeOf<Fields>().toEqualTypeOf<
				Pick<CustomIndexes["orders"], "status" | "product_ids">
			>();
			expectTypeOf<typeof hits.total>().not.toEqualTypeOf<number>();
		}
	});

	test("keeps dynamic readonly searches open and infers each result", () => {
		type Searches = readonly ({} | { _source: readonly ["status"] })[];
		type Responses = TypedMSearchResponse<
			{ index: "orders"; searches: Searches },
			CustomIndexes
		>["responses"];

		expectTypeOf<Responses["length"]>().toEqualTypeOf<number>();
		expectTypeOf<
			SuccessfulMsearchResponse<Responses[number]>["hits"]["hits"][0]["_source"]
		>().toEqualTypeOf<Pick<CustomIndexes["orders"], "status">>();
	});

	test("keeps the result count open for dynamically generated search pairs", async () => {
		const fakeQuery = ["hello", "world"];
		const response = await client.msearch({
			index: "issues",
			searches: fakeQuery.flatMap(
				(search) =>
					[
						{},
						{
							_source: ["comments.created_at"],
							query: { match: { title: search } },
							rest_total_hits_as_int: true,
						},
					] as const,
			),
		});
		expectTypeOf(response.responses.length).toEqualTypeOf<number>();
		for (const result of response.responses) {
			if (result.hits) {
				const hits = result.hits;
				type Fields = (typeof hits.hits)[0]["_source"];
				expectTypeOf<Fields>().toEqualTypeOf<{
					comments: { created_at: string };
				}>();
				expectTypeOf<typeof hits.total>().toEqualTypeOf<number>();
			}
		}
	});

	test("works even with readonly search query", async () => {
		const fakeQuery = ["hello", "world"] as const;
		const searches = fakeQuery.flatMap(
			(search) =>
				[
					{},
					{
						_source: ["comments.created_at"],
						query: { match: { title: search } },
						rest_total_hits_as_int: true,
					},
				] as const,
		);
		const response = await client.msearch({
			index: "issues",
			searches,
		});
		for (const result of response.responses) {
			if (result.hits) {
				const hits = result.hits;
				type Fields = (typeof hits.hits)[0]["_source"];
				expectTypeOf<Fields>().toEqualTypeOf<{
					comments: { created_at: string };
				}>();
				expectTypeOf<typeof hits.total>().toEqualTypeOf<number>();
			}
		}
	});
});
