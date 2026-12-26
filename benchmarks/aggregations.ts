import { type TypedClient, typedEs } from "../src";

type Doc = {
	id: string;
	amount: number;
	tags: string[];
	status: "a" | "b";
	time: string;
	user: { id: string; active: boolean };
};
declare const client: TypedClient<{ data: Doc }>;
const q = typedEs(client, {
	index: "data",
	_source: false,
	aggs: {
		matched: {
			filter: { term: { status: "a" } },
			aggs: {
				per_day: {
					date_histogram: { field: "time", calendar_interval: "day" },
					aggs: {
						by_tag: {
							terms: { field: "tags" },
							aggs: { cost: { avg: { field: "amount" } } },
						},
					},
				},
			},
		},
		pairs: {
			adjacency_matrix: {
				filters: {
					a: { match_all: {} },
					b: { match_all: {} },
					c: { match_all: {} },
					d: { match_all: {} },
					e: { match_all: {} },
				},
			},
		},
	},
});
const response = await client.search(q);
export const price: number | undefined =
	response.aggregations.matched.per_day.buckets[0]?.by_tag.buckets[0]?.cost
		.value;
export const key: string | undefined =
	response.aggregations.pairs.buckets[0]?.key;
