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

			describe("implicit source selection", () => {
				type Source<Options> = TypedSearchResponse<
					{ index: "orders" } & Options,
					CustomIndexes
				>["hits"]["hits"][number]["_source"];

				test("stored fields disable implicit source loading", () => {
					const request = typedEs(client, {
						index: "orders",
						stored_fields: ["status"],
					});
					expectTypeOf<Source<typeof request>>().toBeUndefined();
					expectTypeOf<Source<{ stored_fields: [] }>>().toBeUndefined();
				});

				test("a single stored field can request the source by name", () => {
					const request = typedEs(client, {
						index: "orders",
						stored_fields: "_source",
					});
					expectTypeOf<Source<typeof request>>().toEqualTypeOf<
						CustomIndexes["orders"]
					>();
				});

				test("one stored field leaves out the source", () => {
					const request = typedEs(client, {
						index: "orders",
						stored_fields: "status",
					});
					expectTypeOf<Source<typeof request>>().toBeUndefined();
				});

				test("stored fields with _source keep the document", () => {
					const request = typedEs(client, {
						index: "orders",
						stored_fields: ["_source", "status"],
					});
					expectTypeOf<Source<typeof request>>().toEqualTypeOf<
						CustomIndexes["orders"]
					>();
				});

				test("a dynamic list of stored fields can include the source", () => {
					expectTypeOf<Source<{ stored_fields: string[] }>>().toEqualTypeOf<
						CustomIndexes["orders"] | undefined
					>();
				});

				test("a list of known stored fields can be empty", () => {
					expectTypeOf<
						Source<{ stored_fields: ("status" | "_source")[] }>
					>().toEqualTypeOf<CustomIndexes["orders"] | undefined>();
				});

				test("a choice between a stored field and the source can omit the document", () => {
					expectTypeOf<
						Source<{ stored_fields: "status" | "_source" }>
					>().toEqualTypeOf<CustomIndexes["orders"] | undefined>();
				});

				test("a source filter still applies alongside stored fields", () => {
					expectTypeOf<
						Source<{ stored_fields: "status"; _source: ["id"] }>
					>().toEqualTypeOf<{ id: string }>();
				});

				test("an empty script map keeps the full document", () => {
					expectTypeOf<Source<{ script_fields: {} }>>().toEqualTypeOf<
						CustomIndexes["orders"]
					>();
				});

				test("a dynamic script map may be empty", () => {
					expectTypeOf<
						Source<{ script_fields: Record<string, { script: string }> }>
					>().toEqualTypeOf<CustomIndexes["orders"] | undefined>();
				});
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

			describe("multi-fields in source filtering", () => {
				describe("top-level fields", () => {
					test("returns `entity_id.keyword` in `fields` and leaves `_source` empty", () => {
						const query = typedEs(client, {
							index: "demo",
							_source: ["entity_id.keyword"],
							fields: ["entity_id.keyword", "score.some_format"],
						});
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						type OutputFields = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["fields"];
						type ExpectedFields = {
							"entity_id.keyword": unknown[];
							"score.some_format": unknown[];
						};
						expectTypeOf<OutputSource>().toBeObject();
						expectTypeOf<keyof OutputSource>().toEqualTypeOf<never>();
						expectTypeOf<OutputFields>().toEqualTypeOf<ExpectedFields>();
					});

					test("preserves the source field when its multi-field is also requested", () => {
						const query = typedEs(client, {
							index: "demo",
							_source: ["entity_id", "entity_id.keyword"],
						});
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][number]["_source"];
						expectTypeOf<OutputSource>().toEqualTypeOf<{ entity_id: string }>();
					});

					test("returns an empty source for a multi-field and an unknown field", () => {
						const query = {
							index: "demo",
							_source: ["entity_id.keyword", "invalid"],
						} as const satisfies SearchRequest;
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						expectTypeOf<OutputSource>().toBeObject();
						expectTypeOf<keyof OutputSource>().toEqualTypeOf<never>();
					});
				});

				describe("nested fields", () => {
					test("keeps the selected sibling of a nested multi-field", () => {
						const query = typedEs(client, {
							index: "orders",
							_source: [
								"shipping_address.street",
								"shipping_address.postal_code.keyword",
							],
						});
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][number]["_source"];
						expectTypeOf<OutputSource>().toEqualTypeOf<{
							shipping_address: { street: string };
						}>();
					});

					test("omits the parent when only a nested multi-field is requested", () => {
						const query = typedEs(client, {
							index: "orders",
							_source: ["shipping_address.postal_code.keyword"],
						});
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						expectTypeOf<OutputSource>().toBeObject();
						expectTypeOf<keyof OutputSource>().toEqualTypeOf<never>();
					});

					test("does not create an object for an unknown child path", () => {
						const query = {
							index: "orders",
							_source: ["shipping_address.keyword"],
						} as const satisfies SearchRequest;
						type OutputSource = TypedSearchResponse<
							typeof query,
							CustomIndexes
						>["hits"]["hits"][0]["_source"];
						expectTypeOf<OutputSource>().toBeObject();
						expectTypeOf<keyof OutputSource>().toEqualTypeOf<never>();
					});

					test("omits the parent when neither requested path exists in the source", () => {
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
						expectTypeOf<OutputSource>().toBeObject();
						expectTypeOf<keyof OutputSource>().toEqualTypeOf<never>();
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
				test("selecting `shipping_address` returns the entire address without exclusions", () => {
					const query = typedEs(client, {
						index: "orders",
						_source: ["shipping_address"],
					});
					type Source = TypedSearchResponse<
						typeof query,
						CustomIndexes
					>["hits"]["hits"][number]["_source"];

					expectTypeOf<Source>().toEqualTypeOf<{
						shipping_address: CustomIndexes["orders"]["shipping_address"];
					}>();
				});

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
			test("returns undefined when no fields are requested", () => {
				type Hit = TypedSearchResponse<
					{ index: "orders" },
					CustomIndexes
				>["hits"]["hits"][number];

				expectTypeOf<Hit["fields"]>().toEqualTypeOf<undefined>();
			});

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
			test("nonempty scripts disable implicit source loading", () => {
				const query = typedEs(client, { index: "orders", script_fields });
				type Hit = TypedSearchResponse<
					typeof query,
					CustomIndexes
				>["hits"]["hits"][number];

				expectTypeOf<Hit["_source"]>().toBeUndefined();
			});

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
