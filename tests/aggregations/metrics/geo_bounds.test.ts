import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("GeoBounds Aggregation", () => {
	test("infers optional bounds with lat/lon corners", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				viewport: {
					geo_bounds: {
						field: "shipping_address.geo_point";
						wrap_longitude: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			viewport: {
				bounds?: {
					top_left: {
						lat: number;
						lon: number;
					};
					bottom_right: {
						lat: number;
						lon: number;
					};
				};
			};
		}>();
	});

	test("accepts a shape field containing WKT and GeoJSON polygons", () => {
		type Aggregations = TypedSearchResponse<
			{
				index: "places";
				aggs: { result: { geo_bounds: { field: "geometry" } } };
			},
			{
				places: {
					geometry: string | { type: "Polygon"; coordinates: number[][][] };
				};
			}
		>["aggregations"];

		expectTypeOf<Aggregations["result"]>().toEqualTypeOf<{
			bounds?: {
				top_left: { lat: number; lon: number };
				bottom_right: { lat: number; lon: number };
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				viewport: {
					geo_bounds: {
						field: "invalid";
						wrap_longitude: true;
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
