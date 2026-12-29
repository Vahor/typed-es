import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidPropertyTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { RangeInclusive } from "../../../src/types/helpers";
import type { TestAggregationOutput } from "../../shared";

describe("Geotile Aggregations", () => {
	test("allows the default zoom when precision is optional", () => {
		type Bucket = TestAggregationOutput<
			"orders",
			{
				grid: {
					geotile_grid: { field: "shipping_address.geo_point"; precision?: 8 };
				};
			}
		>["aggregations"]["grid"]["buckets"][number];
		expectTypeOf<
			Bucket["key"]
		>().toEqualTypeOf<`${7 | 8}/${number}/${number}`>();
	});

	test("infers tile keys at the requested precision for lat/lon objects", () => {
		type Aggregations = TypedSearchResponse<
			{
				index: "places";
				aggs: { grid: { geotile_grid: { field: "point"; precision: 6 } } };
			},
			{ places: { point: { lat: number; lon: number } } }
		>["aggregations"];

		expectTypeOf<
			Aggregations["grid"]["buckets"][number]["key"]
		>().toEqualTypeOf<`6/${number}/${number}`>();
	});

	test("with default values", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				"large-grid": {
					geotile_grid: {
						field: "shipping_address.geo_point";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			"large-grid": {
				buckets: Array<{
					key: `7/${number}/${number}`;
					doc_count: number;
				}>;
			};
		}>();
	});

	test("with higher precision", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				"large-grid": {
					geotile_grid: {
						field: "shipping_address.geo_point";
						precision: 22;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			"large-grid": {
				buckets: Array<{
					key: `22/${number}/${number}`;
					doc_count: number;
				}>;
			};
		}>();
	});

	test("supports nested sub-aggregations in buckets", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				grid: {
					geotile_grid: { field: "shipping_address.geo_point"; precision: 8 };
					aggs: {
						by_status: { terms: { field: "status" } };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			grid: {
				buckets: Array<{
					key: `8/${number}/${number}`;
					doc_count: number;
					by_status: {
						doc_count_error_upper_bound: number;
						sum_other_doc_count: number;
						buckets: Array<{
							key: "pending" | "completed" | "cancelled";
							doc_count: number;
						}>;
					};
				}>;
			};
		}>();
	});

	test("reports the valid precision range in one message", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				invalid_stats: {
					geotile_grid: {
						field: "shipping_address.geo_point";
						precision: 30;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidPropertyTypeInAggregation<
				"precision",
				Aggregations["input"]["invalid_stats"],
				30,
				RangeInclusive<0, 29>,
				"an integer from 0 to 29"
			>;
		}>();
		expectTypeOf<
			Aggregations["aggregations"]["invalid_stats"]
		>().toEqualTypeOf<"Property 'precision' expects an integer from 0 to 29, got 30">();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					geotile_grid: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["invalid_stats"]
			>;
		}>();
	});
});
