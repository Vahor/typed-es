import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { EsPoint, EsShape } from "../../../src/types/fields";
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

	test("fails when using an invalid field type", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					geo_centroid: {
						field: "score";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			invalid_stats: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["invalid_stats"],
				number,
				EsPoint | EsShape
			>;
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
