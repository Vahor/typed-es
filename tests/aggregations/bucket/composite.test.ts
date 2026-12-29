import { describe, expectTypeOf, test } from "bun:test";
import { typedEs } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import {
	type CustomIndexes,
	client,
	type TestAggregationOutput,
} from "../../shared";

describe("Composite Aggregations", () => {
	test("keeps the tile zoom and missing values in both keys and cursors", () => {
		type Page = TestAggregationOutput<
			"orders",
			{
				page: {
					composite: {
						sources: [
							{
								tile: {
									geotile_grid: {
										field: "shipping_address.geo_point";
										precision: 8;
										missing_bucket?: true;
									};
								};
							},
							{
								overview: {
									geotile_grid: { field: "shipping_address.geo_point" };
								};
							},
						];
					};
				};
			}
		>["aggregations"]["page"];
		type Key = {
			tile: `8/${number}/${number}` | null;
			overview: `7/${number}/${number}`;
		};
		expectTypeOf<Page["buckets"][number]["key"]>().toEqualTypeOf<Key>();
		expectTypeOf<Page["after_key"]>().toEqualTypeOf<Key | undefined>();
	});

	test("keeps boolean cursors and allows null for dynamic missing buckets", () => {
		type Page = TypedSearchResponse<
			{
				index: "docs";
				aggs: {
					page: {
						composite: {
							sources: [
								{ active: { terms: { field: "active" } } },
								{ date: { terms: { field: "date"; missing_bucket: boolean } } },
							];
						};
					};
				};
			},
			{ docs: { active: boolean; date: string } }
		>["aggregations"]["page"];
		type Key = { active: boolean; date: string | number | null };
		expectTypeOf<Page["buckets"][number]["key"]>().toEqualTypeOf<Key>();
		expectTypeOf<Page["after_key"]>().toEqualTypeOf<Key | undefined>();
	});

	test("infers source field types for bucket keys and optional after_key", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				page: {
					composite: {
						size: 10;
						sources: [
							{ entity: { terms: { field: "entity_id" } } },
							{ key2: { terms: { field: "score" } } },
						];
					};
					aggs: {
						daily: {
							date_histogram: {
								field: "date";
								calendar_interval: "day";
							};
							aggs: {
								score_value: { sum: { field: "score" } };
							};
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			page: {
				after_key?: { entity: string | number; key2: number };
				buckets: Array<{
					key: { entity: string | number; key2: number };
					doc_count: number;
					daily: {
						buckets: Array<{
							key_as_string: string;
							key: number;
							doc_count: number;
							score_value: {
								value: number;
								value_as_string?: string;
							};
						}>;
					};
				}>;
			};
		}>();
	});

	test("preserves min, max and terms results in each composite bucket", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				pagination: {
					composite: {
						sources: [
							{ entity: { terms: { field: "entity_id" } } },
							{ key2: { terms: { field: "score" } } },
						];
					};
					aggs: {
						max_date: {
							max: { field: "created_at" };
						};
						min_date: {
							min: { field: "created_at" };
						};
						terms_field: {
							terms: { field: "product_ids" };
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			pagination: {
				after_key?: { entity: string | number; key2: string | number };
				buckets: Array<{
					key: { entity: string | number; key2: string | number };
					doc_count: number;
					max_date: {
						value: number | null;
						value_as_string?: string;
					};
					min_date: {
						value: number | null;
						value_as_string?: string;
					};
					terms_field: {
						doc_count_error_upper_bound: number;
						sum_other_doc_count: number;
						buckets: Array<{
							key: string | number;
							key_as_string?: string;
							doc_count: number;
						}>;
					};
				}>;
			};
		}>();
	});

	test("infers a metric or top_hits result in each bucket", () => {
		const fn = "" as "min" | "max" | "sum" | "avg" | "last";
		const query = typedEs(client, {
			index: "orders",
			_source: false,
			rest_total_hits_as_int: true,
			aggs: {
				pagination: {
					composite: {
						sources: [
							{ entity: { terms: { field: "entity_id" } } },
							{ key2: { terms: { field: "score" } } },
						],
					},
					aggs: {
						value: {
							...(fn === "last"
								? {
										top_hits: {
											_source: ["total"],
											size: 1,
										} as const,
									}
								: { [fn as "min"]: { field: "total" } }),
						},
					},
				},
			},
		});
		type Output = TypedSearchResponse<typeof query, CustomIndexes>;
		type Aggregations = Output["aggregations"];

		expectTypeOf<Aggregations>().toEqualTypeOf<{
			pagination: {
				after_key?: { entity: string | number; key2: string | number };
				buckets: Array<{
					key: { entity: string | number; key2: string | number };
					doc_count: number;
					value:
						| {
								value: number | null;
								value_as_string?: string;
						  }
						| {
								hits: {
									total: number;
									max_score: number | null;
									hits: Array<{
										_index: "orders";
										_id: string;
										_source: {
											total: number;
										};
										sort: undefined;
										_score: number | null;
									}>;
								};
						  };
				}>;
			};
		}>();
	});

	describe("composite keys with missing and formatted values", () => {
		type Page = TestAggregationOutput<
			"orders",
			{
				page: {
					composite: {
						sources: readonly [
							{ state: { terms: { field: "status"; missing_bucket: true } } },
							{
								month: {
									date_histogram: {
										field: "created_at";
										calendar_interval: "month";
										format: "yyyy-MM";
									};
								};
							},
							{ amount: { histogram: { field: "total"; interval: 10 } } },
						];
					};
				};
			}
		>["aggregations"]["page"];

		test("keeps nullable terms and year-month labels in the bucket key", () => {
			expectTypeOf<Page["buckets"][number]["key"]>().toEqualTypeOf<{
				state: CustomIndexes["orders"]["status"] | null;
				month: `${number}-${number}`;
				amount: number;
			}>();
		});

		test("uses the bucket key type for after_key when present", () => {
			expectTypeOf<Page["after_key"]>().toEqualTypeOf<
				Page["buckets"][number]["key"] | undefined
			>();
		});
	});
	test("keeps the same formatted date in composite buckets and pagination keys", () => {
		type Page = TestAggregationOutput<
			"demo",
			{
				dates: {
					composite: {
						sources: [
							{
								day: {
									date_histogram: {
										field: "date";
										calendar_interval: "day";
										format: "epoch_millis";
									};
								};
							},
						];
					};
				};
			}
		>["aggregations"]["dates"];
		expectTypeOf<
			Page["buckets"][number]["key"]["day"]
		>().toEqualTypeOf<`${number}`>();
		expectTypeOf<Page["after_key"]>().toEqualTypeOf<
			{ day: `${number}` } | undefined
		>();
	});
});
