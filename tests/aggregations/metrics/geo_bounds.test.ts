import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { EsPoint, EsShape } from "../../../src/types/fields";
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

	test("fails when using an invalid field type", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				invalid_stats: {
					geo_bounds: {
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
