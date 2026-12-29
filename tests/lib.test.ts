import { describe, expectTypeOf, test } from "bun:test";
import type { TestAggregationOutput } from "./shared";

describe("AggregationOutput", () => {
	test("metadata preserves missing derivative results", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				change: {
					derivative: { buckets_path: "total" };
					meta: { unit: "EUR" };
				};
			}
		>["aggregations"]["change"];
		expectTypeOf<Extract<Result, undefined>>().toEqualTypeOf<undefined>();
		expectTypeOf<NonNullable<Result>["meta"]>().toEqualTypeOf<{
			unit: "EUR";
		}>();
	});

	test("keeps a diagnostic readable when the aggregation requests metadata", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				prices: { stats: { field: "cost" }; meta: { unit: "EUR" } };
				revenue: { sum: { field: "price" }; meta: { unit: "EUR" } };
			}
		>["aggregations"];

		expectTypeOf<
			Result["prices"]
		>().toEqualTypeOf<"Unknown or non-leaf field 'cost' in 'demo'.">();
		expectTypeOf<Result["revenue"]["meta"]>().toEqualTypeOf<{ unit: "EUR" }>();
	});

	test("keeps each metadata tag paired with its aggregation", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				summary:
					| { sum: { field: "price" }; meta: { kind: "revenue" } }
					| { filter: { match_all: {} }; meta: { kind: "orders" } };
			}
		>["aggregations"]["summary"];
		expectTypeOf<
			Extract<Result, { meta: { kind: "orders" } }>
		>().toMatchTypeOf<{ doc_count: number }>();
		expectTypeOf<
			Extract<Result, { meta: { kind: "revenue" } }>
		>().toMatchTypeOf<{ value: number }>();
	});

	type Aggregations = TestAggregationOutput<
		"demo",
		{
			revenue: { sum: { field: "price" }; meta: { unit: "EUR" } };
			summary: { avg: { field: "score" } } | { filter: { match_all: {} } };
		}
	>["aggregations"];

	test("preserves the literal type of meta.unit on a sum result", () => {
		expectTypeOf<
			Aggregations["revenue"]["meta"]["unit"]
		>().toEqualTypeOf<"EUR">();
	});

	test("infers the union of avg and filter results for the same key", () => {
		expectTypeOf<Aggregations["summary"]>().toEqualTypeOf<
			{ value: number | null; value_as_string?: string } | { doc_count: number }
		>();
	});
});

describe("SearchRequest", () => {
	type SearchRequest = import("../src").SearchRequest;

	test("accepts format on metric and bucket options missing from the client types", () => {
		const query = {
			aggs: {
				route: {
					geo_line: {
						point: { field: "point" },
						sort: { field: "date" },
						format: "0.0",
					},
				},
				covariance: {
					matrix_stats: { fields: ["score", "price"], format: "0.0" },
				},
				absent: { missing: { field: "score", format: "0.0" } },
				lengths: { string_stats: { script: "return 'hello'", format: "0.0" } },
				plot: { boxplot: { field: "score", format: "0.0" } },
				comparison: {
					t_test: {
						a: { field: "price" },
						b: { field: "score" },
						type: "paired",
						format: "0.00",
					},
				},
				prices: {
					variable_width_histogram: {
						field: "price",
						buckets: 5,
						format: "0.00",
					},
				},
				grouped: {
					multi_terms: {
						terms: [{ field: "score", format: "000" }, { field: "entity_id" }],
					},
					aggs: {
						rare: { rare_terms: { field: "score", format: "000" } },
						significant: {
							significant_terms: { field: "score", format: "000" },
						},
					},
				},
			},
		} as const satisfies SearchRequest;
		expectTypeOf(query).toMatchTypeOf<SearchRequest>();
	});
});
