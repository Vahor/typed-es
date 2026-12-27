import { Client } from "@elastic/elasticsearch";
import { type TypedClient, typedEs } from "@vahor/typed-es";

type Indexes = {
	products: {
		name: string;
		price: number;
		location: { lat: number; lon: number };
	};
};

const client = new Client({
	node: "http://localhost:9200",
}) as unknown as TypedClient<Indexes>;

const query = typedEs(client, {
	index: "products",
	aggs: {
		by_brand: { terms: { field: "brand" } },
		avg_name: { avg: { field: "name" } },
		grid: { geotile_grid: { field: "location", precision: 35 } },
		avg_price: { avg: { field: "price" } },
	},
});

type Result = Awaited<ReturnType<typeof client.search<typeof query>>>;
type Aggregations = Result["aggregations"];

// Hover over each type name to inspect the result without sending the query.
export type UnknownField = Aggregations["by_brand"]["error"];
export type FieldHint = Aggregations["by_brand"]["hint"];
export type WrongFieldType = Aggregations["avg_name"]["error"];
export type InvalidPrecision = Aggregations["grid"]["error"];

export type AveragePrice = Aggregations["avg_price"]["value"];
