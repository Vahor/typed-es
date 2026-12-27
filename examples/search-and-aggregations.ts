import { Client } from "@elastic/elasticsearch";
import { type TypedClient, typedEs } from "@vahor/typed-es";

type Indexes = {
	products: {
		id: string;
		name: string;
		category: string;
		tags: string[];
		price: number;
		created_at: string;
	};
};

const client = new Client({
	node: "http://localhost:9200",
}) as unknown as TypedClient<Indexes>;

const query = typedEs(client, {
	index: "products",
	_source: ["id", "name", "*_at"],
	track_total_hits: true,
	rest_total_hits_as_int: true,
	aggs: {
		categories: {
			terms: { field: "category" },
		},
		tag_overlap: {
			adjacency_matrix: {
				filters: {
					sale: { term: { tags: "sale" } },
					featured: { term: { tags: "featured" } },
					new: { term: { tags: "new" } },
					eco: { term: { tags: "eco" } },
					local: { term: { tags: "local" } },
				},
			},
			aggs: {
				price_stats: { stats: { field: "price" } },
			},
		},
	},
});

const result = await client.search(query);

const total = result.hits.total;
//    ^? number

const source = result.hits.hits[0]?._source;
//    ^? { id: string; name: string; created_at: string } | undefined

console.log(total, source);

const categories = result.aggregations.categories.buckets;
//    ^? Array<{ key: string | number; key_as_string?: string; doc_count: number }>

for (const bucket of categories) {
	console.log(bucket.key, bucket.doc_count);
}

for (const bucket of result.aggregations.tag_overlap.buckets) {
	console.log(bucket.key, bucket.doc_count, bucket.price_stats.avg);
}
