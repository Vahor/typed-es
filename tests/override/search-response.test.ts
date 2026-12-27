import { describe, expectTypeOf, test } from "bun:test";
import { type SearchRequest, typedEs } from "../../src";
import type { TypedSearchResponse } from "../../src/override/search-response";
import { type CustomIndexes, client, type testQueries } from "../shared";

describe("Should return the correct type", () => {
	describe("hits", () => {
		describe("_source", () => {
			test("with _source", () => {
				expectTypeOf<
					TypedSearchResponse<
						typeof testQueries.invalidSourceQuery,
						CustomIndexes
					>["hits"]["hits"][0]["_source"]["score"]
				>().toEqualTypeOf<number>();
			});

			test("without _source", () => {
				type Output = TypedSearchResponse<
					typeof testQueries.queryWithoutSource,
					CustomIndexes
				>["hits"]["hits"][0]["_source"];

				expectTypeOf<Output>().toEqualTypeOf<CustomIndexes["demo"]>();
			});

			test("with _all index", () => {
				const query = typedEs(client, {
					index: "_all",
				});
				type Output = TypedSearchResponse<
					typeof query,
					CustomIndexes
				>["hits"]["hits"][0]["_source"];

				expectTypeOf<Output>().toEqualTypeOf<
					CustomIndexes[keyof CustomIndexes]
				>();
			});

			test("with index list", () => {
				const query = typedEs(client, {
					index: ["demo", "orders"],
				});
				type Output = TypedSearchResponse<
					typeof query,
					CustomIndexes
				>["hits"]["hits"][0]["_source"];

				expectTypeOf<Output>().toEqualTypeOf<
					CustomIndexes["demo"] | CustomIndexes["orders"]
				>();
			});

			test("with index list and selected _source fields", () => {
				const query = typedEs(client, {
					index: ["demo", "orders"],
					_source: ["score", "status"],
				});
				type Output = TypedSearchResponse<
					typeof query,
					CustomIndexes
				>["hits"]["hits"][0]["_source"];

				expectTypeOf<Output>().toEqualTypeOf<
					| { score: CustomIndexes["demo"]["score"] }
					| { status: CustomIndexes["orders"]["status"] }
				>();
			});

			test("with index list and shared selected _source field", () => {
				const query = typedEs(client, {
					index: ["orders", "issues"],
					_source: ["id"],
				});
				type Output = TypedSearchResponse<
					typeof query,
					CustomIndexes
				>["hits"]["hits"][0]["_source"];

				expectTypeOf<Output>().toEqualTypeOf<{
					id: string;
				}>();
			});

			describe("handle custom fields", () => {
				describe("on direct values", () => {
					// not an object
					test("on an existing field but with .keyword at the end", () => {
						const query = typedEs(client, {
							index: "demo",
							_source: ["entity_id.keyword"],
							fields: ["score.some_format"],
						});
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						type OutputFields = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["fields"];
						type ExpectedSource = {
							entity_id: unknown;
						};
						type ExpectedFields = {
							"score.some_format": unknown[];
						};
						expectTypeOf<OutputSource>().toEqualTypeOf<ExpectedSource>();
						expectTypeOf<OutputFields>().toEqualTypeOf<ExpectedFields>();
					});

					test("on an unknown field", () => {
						const query = {
							index: "demo",
							_source: ["entity_id.keyword", "invalid"],
						} as const satisfies SearchRequest;
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						type Expected = {
							entity_id: unknown;
						};
						expectTypeOf<OutputSource>().toEqualTypeOf<Expected>();
					});
				});

				describe("on objects", () => {
					test("on a leaf field", () => {
						const query = typedEs(client, {
							index: "orders",
							_source: ["shipping_address.postal_code.keyword"],
						});
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						type Expected = {
							shipping_address: {
								postal_code: unknown;
							};
						};
						expectTypeOf<OutputSource>().toEqualTypeOf<Expected>();
					});

					test("on the object itself", () => {
						const query = {
							index: "orders",
							_source: ["shipping_address.keyword"],
						} as const satisfies SearchRequest;
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						type Expected = {};
						expectTypeOf<OutputSource>().toEqualTypeOf<Expected>();
					});

					test("on the object itself, but also querying for a leaf field", () => {
						const query = {
							index: "orders",
							_source: [
								"shipping_address.keyword",
								"shipping_address.postal_code.keyword",
							],
						} as const satisfies SearchRequest;
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						type Expected = {
							shipping_address: {
								postal_code: unknown;
							};
						};
						expectTypeOf<OutputSource>().toEqualTypeOf<Expected>();
					});
				});
			});

			test("with _source set to false", () => {
				type Query = typeof testQueries.queryWithoutSource & { _source: false };
				expectTypeOf<
					TypedSearchResponse<
						Query,
						CustomIndexes
					>["hits"]["hits"][0]["_source"]
				>().toBeUndefined();
			});

			describe("handle nested fields", () => {
				test("with one field", () => {
					const query = typedEs(client, {
						index: "orders",
						_source: ["shipping_address.street"],
					});
					type OutputSource = TypedSearchResponse<
						typeof query,
						CustomIndexes
					>["hits"]["hits"][0]["_source"];
					type Expected = {
						shipping_address: {
							street: CustomIndexes["orders"]["shipping_address"]["street"];
						};
					};
					expectTypeOf<OutputSource>().toEqualTypeOf<Expected>();
				});
				test("with two fields", () => {
					const query = typedEs(client, {
						index: "orders",
						_source: ["shipping_address.street", "shipping_address.city"],
					});
					type OutputSource = TypedSearchResponse<
						typeof query,
						CustomIndexes
					>["hits"]["hits"][0]["_source"];
					type Expected = {
						shipping_address: {
							street: string;
							city: string;
						};
					};
					expectTypeOf<
						OutputSource["shipping_address"]["street"]
					>().toEqualTypeOf<Expected["shipping_address"]["street"]>();
					expectTypeOf<
						OutputSource["shipping_address"]["city"]
					>().toEqualTypeOf<Expected["shipping_address"]["city"]>();
				});
				test("with a deeply nested field", () => {
					const query = typedEs(client, {
						index: "orders",
						_source: ["shipping_address.again.and_again.last_time"],
					});
					type OutputSource = TypedSearchResponse<
						typeof query,
						CustomIndexes
					>["hits"]["hits"][0]["_source"];
					type Expected = {
						shipping_address: {
							again: {
								and_again: {
									last_time: string;
								};
							};
						};
					};
					expectTypeOf<OutputSource>().toEqualTypeOf<Expected>();
				});
			});

			describe("support wildcards", () => {
				test("with _source set to *", () => {
					const query = {
						index: "demo",
						_source: ["*"],
					} as const satisfies SearchRequest;
					type Output = TypedSearchResponse<typeof query, CustomIndexes>;
					type Hits = Output["hits"]["hits"][0];
					expectTypeOf<Hits["_source"]>().toEqualTypeOf<
						CustomIndexes["demo"]
					>();
				});
				test("with before wildcard", () => {
					const query = {
						index: "demo",
						_source: ["*core"],
					} as const satisfies SearchRequest;
					type Output = TypedSearchResponse<typeof query, CustomIndexes>;
					type Hits = Output["hits"]["hits"][0];
					expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
						score: number;
					}>();
				});

				test("with after wildcard", () => {
					const query = {
						index: "demo",
						_source: ["sc*"],
					} as const satisfies SearchRequest;
					type Output = TypedSearchResponse<typeof query, CustomIndexes>;
					type Hits = Output["hits"]["hits"][0];
					expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
						score: number;
						score_array: number[];
					}>();
				});

				test("with before and after wildcard", () => {
					const query = {
						index: "demo",
						_source: ["*cor*"],
					} as const satisfies SearchRequest;
					type Output = TypedSearchResponse<typeof query, CustomIndexes>;
					type Hits = Output["hits"]["hits"][0];
					expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
						score: number;
						score_array: number[];
					}>();
				});
				test("can use wildcard and non-wildcard", () => {
					const query = {
						index: "demo",
						_source: ["*core", "entity_id"],
					} as const satisfies SearchRequest;
					type Output = TypedSearchResponse<typeof query, CustomIndexes>;
					type Hits = Output["hits"]["hits"][0];
					expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
						score: number;
						entity_id: string;
					}>();
				});
			});
		});

		describe("fields", () => {
			test("with fields", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: false,
					fields: ["shipping_address.street"],
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					"shipping_address.street": string[];
				}>();
			});

			test("with fields and _source", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: ["shipping_address.street"],
					fields: ["shipping_address.city"],
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					"shipping_address.city": string[];
				}>();
				expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
					shipping_address: {
						street: string;
					};
				}>();
			});

			test("with fields and wildcard", () => {
				const query = {
					index: "orders",
					_source: false,
					fields: [
						"shipping_address.str*",
						{ field: "*at", format: "yyyy-MM-dd" },
					],
				} as const satisfies SearchRequest;
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					"shipping_address.street": string[];
					created_at: string[];
				}>();
			});
		});

		describe("docvalue_fields", () => {
			test("with docvalue_fields", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: false,
					docvalue_fields: ["shipping_address.street"],
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					"shipping_address.street": string[];
				}>();
			});

			test("with docvalue_fields and _source", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: ["shipping_address.street"],
					docvalue_fields: ["shipping_address.city"],
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					"shipping_address.city": string[];
				}>();
				expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
					shipping_address: {
						street: string;
					};
				}>();
			});

			test("with docvalue_fields and fields and _source and wildcard", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: ["*_at"],
					docvalue_fields: ["shipping_address.city"],
					fields: ["shipping_address.street"],
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					"shipping_address.street": string[];
					"shipping_address.city": string[];
				}>();
				expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
					created_at: string;
				}>();
			});
		});

		describe("script_fields", () => {
			const script_fields = {
				test1: {
					script: {
						lang: "painless",
						source: "doc['price'].value * 2",
					},
				},
				test2: {
					script: {
						lang: "painless",
						source: "doc['price'].value * params.factor",
						params: {
							factor: 2.0,
						},
					},
				},
			};
			test("with script_fields", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: false,
					script_fields: script_fields,
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					test1: unknown;
					test2: unknown;
				}>();
			});

			test("with script_fields and _source", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: ["*_at"],
					script_fields: script_fields,
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					test1: unknown;
					test2: unknown;
				}>();
				expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
					created_at: string;
				}>();
			});

			test("with script_fields and fields and _source and wildcard", () => {
				const query = typedEs(client, {
					index: "orders",
					_source: ["*_at"],
					script_fields: script_fields,
					fields: ["shipping_address.street"],
				});
				type Output = TypedSearchResponse<typeof query, CustomIndexes>;
				type Hits = Output["hits"]["hits"][0];
				expectTypeOf<Hits["fields"]>().toEqualTypeOf<{
					test1: unknown;
					test2: unknown;
					"shipping_address.street": string[];
				}>();
				expectTypeOf<Hits["_source"]>().toEqualTypeOf<{
					created_at: string;
				}>();
			});
		});
	});

	describe("aggregations", () => {
		test("with no aggregations", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: false,
				size: 0,
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["aggregations"]>().toBeUndefined();
		});

		test("with aggregations", () => {
			const query = typedEs(client, {
				index: "demo",
				_source: false,
				size: 0,
				aggs: {
					name: {
						terms: {
							field: "entity_id",
						},
					},
				},
			});
			type Output = TypedSearchResponse<typeof query, CustomIndexes>;
			expectTypeOf<Output["aggregations"]>().not.toBeUndefined();
		});
	});
});
