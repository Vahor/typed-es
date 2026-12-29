import { describe, expectTypeOf, test } from "bun:test";
import type { MetricAggregations } from "../../../src";
import type { CustomIndexes, TestAggregationOutput } from "../../shared";

describe("top_metrics Aggregations", () => {
	test("allows up to three hits when the requested size is 1 or 3", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				prices: {
					top_metrics: {
						metrics: { field: "price" };
						sort: "_score";
						size: 1 | 3;
					};
				};
			}
		>["aggregations"]["prices"]["top"];

		expectTypeOf<Result["length"]>().toEqualTypeOf<0 | 1 | 2 | 3>();
	});

	test("returns scalar array values, formatted dates and booleans, and null for a missing metric", () => {
		type Entry = MetricAggregations.TopMetrics<
			{ logs: { active: boolean; at: Date; prices: number[]; note?: string } },
			"logs",
			{
				top_metrics: {
					sort: "at";
					metrics: readonly [
						{ field: "active" },
						{ field: "at" },
						{ field: "prices" },
						{ field: "note" },
					];
				};
			}
		>["top"][number];
		expectTypeOf<Entry>().toEqualTypeOf<{
			sort: [string];
			metrics: {
				active: "true" | "false";
				at: string;
				prices: number;
				note: string | null;
			};
		}>();
	});

	test("infers a single numeric score and the status literal for each result", () => {
		type Entry = TestAggregationOutput<
			"orders",
			{
				latest: {
					top_metrics: { sort: "_score"; metrics: { field: "status" } };
				};
			}
		>["aggregations"]["latest"]["top"][number];
		expectTypeOf<Entry>().toEqualTypeOf<{
			sort: [number];
			metrics: { status: CustomIndexes["orders"]["status"] };
		}>();
	});

	test("infers unknown metric values for a dynamic field name", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				summary: {
					top_metrics: { metrics: { field: string }; sort: { total: "desc" } };
				};
			}
		>["aggregations"];

		expectTypeOf<
			Aggregations["summary"]["top"][number]["metrics"][string]
		>().toEqualTypeOf<unknown>();
	});

	test("accepts a union of object and array metric forms", () => {
		type Output = MetricAggregations.TopMetrics<
			CustomIndexes,
			"demo",
			{
				top_metrics: {
					metrics: { field: "score" } | readonly [{ field: "score" }];
				};
			}
		>;
		expectTypeOf<Output>().toEqualTypeOf<{
			top: [] | [{ sort: unknown[]; metrics: { score: number } }];
		}>();
	});

	test("docs example with a single metric", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				tm: {
					top_metrics: {
						metrics: { field: "score" };
						sort: { latency: "desc" };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			tm: {
				top: [] | [{ sort: [number]; metrics: { score: number } }];
			};
		}>();
	});

	test("readonly metric lists retain each field's type", () => {
		type Output = MetricAggregations.TopMetrics<
			CustomIndexes,
			"demo",
			{
				top_metrics: {
					metrics: readonly [{ field: "score" }, { field: "entity_id" }];
				};
			}
		>;
		expectTypeOf<Output>().toEqualTypeOf<{
			top:
				| []
				| [
						{
							sort: unknown[];
							metrics: { score: number; entity_id: string };
						},
				  ];
		}>();
	});

	test("returns at most ten metrics with a single numeric sort value", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				max_score: {
					max: {
						field: "total";
					};
				};
				top_scores: {
					top_metrics: {
						sort: [
							{
								total: {
									order: "desc";
								};
							},
						];
						metrics: [
							{
								field: "total";
							},
						];
						size: 10;
					};
				};
			}
		>;
		type Top = Aggregations["aggregations"]["top_scores"]["top"];
		expectTypeOf<Aggregations["aggregations"]["max_score"]>().toEqualTypeOf<{
			value: number | null;
			value_as_string?: string;
		}>();
		expectTypeOf<Top[number]>().toEqualTypeOf<{
			sort: [number];
			metrics: { total: number };
		}>();
		expectTypeOf<Top["length"]>().toEqualTypeOf<
			0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
		>();
	});
});
