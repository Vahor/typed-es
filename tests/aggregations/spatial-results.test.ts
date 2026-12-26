import { expectTypeOf, test } from "bun:test";
import { type TypedClient, typedEs } from "../../src";

test("spatial objects and optional sort values", () => {
	type Indexes = {
		places: { point: { lat: number; lon: number }; date: Date };
	};
	const places = undefined as unknown as TypedClient<Indexes>;
	const query = typedEs(places, {
		index: "places",
		aggs: {
			path: {
				geo_line: {
					point: { field: "point" },
					sort: { field: "date" },
					include_sort: true,
				},
			},
			grid: { geotile_grid: { field: "point", precision: 6 } },
		},
	});
	type A = Awaited<
		ReturnType<typeof places.search<typeof query>>
	>["aggregations"];
	expectTypeOf<A["path"]["properties"]["sort_values"]>().toEqualTypeOf<
		number[]
	>();
	expectTypeOf<
		A["grid"]["buckets"][number]["key"]
	>().toEqualTypeOf<`6/${number}/${number}`>();
});
