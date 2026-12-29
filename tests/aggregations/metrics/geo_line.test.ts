import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("GeoLine Aggregation", () => {
	test("returns numeric sort values when include_sort is true", () => {
		type Aggregations = TypedSearchResponse<
			{
				index: "places";
				aggs: {
					path: {
						geo_line: {
							point: { field: "point" };
							sort: { field: "date" };
							include_sort: true;
						};
					};
				};
			},
			{ places: { point: { lat: number; lon: number }; date: Date } }
		>["aggregations"];

		expectTypeOf<
			Aggregations["path"]["properties"]["sort_values"]
		>().toEqualTypeOf<number[]>();
	});

	test("keeps sort values optional when include_sort can be omitted", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				line: {
					geo_line: {
						point: { field: "shipping_address.geo_point" };
						sort: { field: "created_at" };
						include_sort?: true;
					};
				};
			}
		>;
		expectTypeOf<
			Aggregations["aggregations"]["line"]["properties"]
		>().toEqualTypeOf<{
			complete: boolean;
			sort_values?: number[];
		}>();
	});

	test("returns a point for a single position and a line otherwise", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				line: {
					geo_line: {
						point: { field: "shipping_address.geo_point" };
						sort: { field: "date" };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			line: {
				type: "Feature";
				geometry:
					| { type: "Point"; coordinates: [number, number] }
					| { type: "LineString"; coordinates: Array<[number, number]> };
				properties: {
					complete: boolean;
				};
			};
		}>();
	});

	test("includes a line in each string-keyed city bucket", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				path: {
					terms: { field: "shipping_address.city" };
					aggregations: {
						museum_tour: {
							geo_line: {
								point: { field: "shipping_address.geo_point" };
								sort: { field: "date" };
							};
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			path: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
					museum_tour: {
						type: "Feature";
						geometry:
							| { type: "Point"; coordinates: [number, number] }
							| { type: "LineString"; coordinates: Array<[number, number]> };
						properties: {
							complete: boolean;
						};
					};
				}>;
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				line: {
					geo_line: {
						point: { field: "invalid" };
						sort: { field: "date" };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			line: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["line"]
			>;
		}>();
	});
});
