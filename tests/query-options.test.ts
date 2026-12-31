import { describe, expectTypeOf, test } from "bun:test";
import type { estypes } from "@elastic/elasticsearch";
import { typedEs } from "../src/index";
import type { TypedSearchResponse } from "../src/override/search-response";
import { type CustomIndexes, client } from "./shared";

describe("Query Options", () => {
	describe("track_total_hits", () => {
		test("set to true", () => {
			const query = typedEs(client, {
				index: "demo",
				track_total_hits: true,
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<
				Output["hits"]["total"]
			>().toEqualTypeOf<estypes.SearchTotalHits>();
		});
		test("omits the total when tracking is disabled", () => {
			const query = typedEs(client, {
				index: "demo",
				track_total_hits: false,
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["hits"]["total"]>().toEqualTypeOf<undefined>();
		});

		test("allows an omitted total for a dynamic tracking flag", () => {
			type Output = TypedSearchResponse<
				{ index: "demo"; track_total_hits: boolean },
				CustomIndexes
			>;
			expectTypeOf<Output["hits"]["total"]>().toEqualTypeOf<
				estypes.SearchTotalHits | undefined
			>();
		});

		test("set to undefined", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<
				Output["hits"]["total"]
			>().toEqualTypeOf<estypes.SearchTotalHits>();
		});
	});

	describe("rest_total_hits_as_int", () => {
		test("set to true", () => {
			const query = typedEs(client, {
				index: "demo",
				rest_total_hits_as_int: true,
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["hits"]["total"]>().toEqualTypeOf<number>();
		});

		test("set to false", () => {
			const query = typedEs(client, {
				index: "demo",
				rest_total_hits_as_int: false,
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<
				Output["hits"]["total"]
			>().toEqualTypeOf<estypes.SearchTotalHits>();
		});

		test("allows either total format for a dynamic integer flag", () => {
			type Output = TypedSearchResponse<
				{ index: "demo"; rest_total_hits_as_int: boolean },
				CustomIndexes
			>;
			expectTypeOf<Output["hits"]["total"]>().toEqualTypeOf<
				number | estypes.SearchTotalHits
			>();
		});

		test("set to undefined (defaults to false)", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<
				Output["hits"]["total"]
			>().toEqualTypeOf<estypes.SearchTotalHits>();
		});

		test("returns -1 for an integer total when tracking is disabled", () => {
			const query = typedEs(client, {
				index: "demo",
				track_total_hits: false,
				rest_total_hits_as_int: true,
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["hits"]["total"]>().toEqualTypeOf<-1>();
		});
		test("combined with track_total_hits: true", () => {
			const query = typedEs(client, {
				index: "demo",
				track_total_hits: true,
				rest_total_hits_as_int: true,
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["hits"]["total"]>().toEqualTypeOf<number>();
		});
	});

	describe("_source behavior", () => {
		test("false", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: false,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["hits"]["hits"][0]["_source"]>().toBeUndefined();
		});

		test("undefined", () => {
			const query = typedEs(client, {
				index: "demo",
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			type Source = Output["hits"]["hits"][0]["_source"];
			expectTypeOf<Source>().toEqualTypeOf<CustomIndexes["demo"]>();
		});

		test("an empty array returns the full source", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: [],
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			type Source = Output["hits"]["hits"][0]["_source"];
			expectTypeOf<Source>().toEqualTypeOf<CustomIndexes["demo"]>();
		});
	});

	describe("can be extended after creation", () => {
		test("timeout", () => {
			const query = typedEs(client, {
				index: "demo",
			});
			query.timeout = "10s";
		});

		test("stored_fields cannot be reassigned", () => {
			const query = typedEs(client, {
				index: "demo",
			});
			// @ts-expect-error `stored_fields` is overwritten by the lib to
			// keep the inferred `_source` in sync with the request.
			query.stored_fields = ["score"];
		});
	});
});
