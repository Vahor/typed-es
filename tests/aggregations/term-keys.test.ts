import { expectTypeOf, test } from "bun:test";
import { type TypedClient, typedEs } from "../../src";
import { client } from "../shared";

test("terms preserve missing values, errors and dynamic keys", () => {
	const q = typedEs(client, {
		index: "orders",
		aggs: {
			states: {
				terms: {
					field: "status",
					missing: "unknown",
					show_term_doc_count_error: true,
				},
			},
			dynamic: { terms: { field: "total" as string } },
			scripted: { terms: { script: "return 'tag'" } },
		},
	});
	type A = Awaited<ReturnType<typeof client.search<typeof q>>>["aggregations"];
	expectTypeOf<A["states"]["buckets"][number]["key"]>().toEqualTypeOf<
		import("../shared").CustomIndexes["orders"]["status"] | "unknown"
	>();
	expectTypeOf<
		A["states"]["buckets"][number]["doc_count_error_upper_bound"]
	>().toEqualTypeOf<number>();
	expectTypeOf<A["dynamic"]["buckets"][number]["key"]>().toEqualTypeOf<
		string | number
	>();
	expectTypeOf<A["scripted"]["buckets"][number]["key"]>().toEqualTypeOf<
		string | number
	>();
});

test("fields in alternative document shapes keep the matching value type", () => {
	type Indexes = {
		events: {
			payload: { tags: readonly ("news" | "sport")[] } | { views: number };
		};
	};
	const events = undefined as unknown as TypedClient<Indexes>;
	const query = typedEs(events, {
		index: "events",
		aggs: {
			by_tag: { terms: { field: "payload.tags" } },
			views: { sum: { field: "payload.views" } },
		},
	});
	type A = Awaited<
		ReturnType<typeof events.search<typeof query>>
	>["aggregations"];
	expectTypeOf<A["by_tag"]["buckets"][number]["key"]>().toEqualTypeOf<
		"news" | "sport"
	>();
	expectTypeOf<A["views"]["value"]>().toEqualTypeOf<number>();
});
