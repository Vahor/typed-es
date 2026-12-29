import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("CartesianBounds Aggregation", () => {
	test("infers optional bounds with x/y corners", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				viewport: {
					cartesian_bounds: {
						field: "shipping_address.geo_point";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			viewport: {
				bounds?: {
					top_left: {
						x: number;
						y: number;
					};
					bottom_right: {
						x: number;
						y: number;
					};
				};
			};
		}>();
	});

	test("accepts a shape field containing WKT and GeoJSON polygons", () => {
		type Aggregations = TypedSearchResponse<
			{
				index: "places";
				aggs: { result: { cartesian_bounds: { field: "geometry" } } };
			},
			{
				places: {
					geometry: string | { type: "Polygon"; coordinates: number[][][] };
				};
			}
		>["aggregations"];

		expectTypeOf<Aggregations["result"]>().toEqualTypeOf<{
			bounds?: {
				top_left: { x: number; y: number };
				bottom_right: { x: number; y: number };
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				viewport: {
					cartesian_bounds: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			viewport: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["viewport"]
			>;
		}>();
	});
});
