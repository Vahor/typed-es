import { describe, expectTypeOf, test } from "bun:test";
import type { InvalidFieldInAggregation } from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Geo Centroid Aggregation", () => {
	test("keeps count required when the lat/lon location is absent", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				centroid: {
					geo_centroid: {
						field: "shipping_address.geo_point";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			centroid: {
				location?: {
					lat: number;
					lon: number;
				};
				count: number;
			};
		}>();
	});

	test("includes a centroid and point count in each city bucket", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				cities: {
					terms: { field: "shipping_address.city" };
					aggs: {
						centroid: {
							geo_centroid: { field: "shipping_address.geo_point" };
						};
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			cities: {
				doc_count_error_upper_bound: number;
				sum_other_doc_count: number;
				buckets: Array<{
					key: string | number;
					key_as_string?: string;
					doc_count: number;
					centroid: {
						location?: {
							lat: number;
							lon: number;
						};
						count: number;
					};
				}>;
			};
		}>();
	});

	test("accepts a GeoJSON geometry collection", () => {
		type Aggregations = TypedSearchResponse<
			{
				index: "places";
				aggs: { result: { geo_centroid: { field: "geometry" } } };
			},
			{
				places: {
					geometry: {
						type: "GeometryCollection";
						geometries: { type: "Point"; coordinates: number[] }[];
					};
				};
			}
		>["aggregations"];

		expectTypeOf<Aggregations["result"]>().toEqualTypeOf<{
			location?: { lat: number; lon: number };
			count: number;
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				centroid: {
					geo_centroid: {
						field: "invalid";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			centroid: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["centroid"]
			>;
		}>();
	});
});
