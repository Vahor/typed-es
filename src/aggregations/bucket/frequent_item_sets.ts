import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	SearchRequest,
	TypeOfField,
} from "../..";
import type {
	ArrayItem,
	AtLeastOneOf,
	Prettify,
	PrettyArray,
} from "../../types/helpers";
import type { KeyedBucketBase } from "../helpers";

// NOTE: Fields outside the source schema, such as runtime fields, may also
// return multiple values.
type ArrayFields<Values> = {
	[K in keyof Values]: [Values[K]] extends [never]
		? K
		: Extract<Values[K], readonly unknown[]> extends never
			? never
			: K;
}[keyof Values];

// NOTE: `minimum_set_size` counts items. When it reaches the number of fields,
// a set needs every scalar field or at least one multi-valued field.
type ItemSetKey<
	Fields extends readonly unknown[],
	Minimum extends number,
	Values,
	Key extends Record<keyof Values, unknown> = {
		[K in keyof Values]: ArrayItem<Values[K]>[];
	},
> = number extends Minimum | Fields["length"]
	? Prettify<AtLeastOneOf<Key>>
	: [Extract<`${Minimum}`, keyof Fields>] extends [never]
		? [ArrayFields<Values>] extends [never]
			? Key
			: Prettify<AtLeastOneOf<Key, ArrayFields<Values>>>
		: Prettify<AtLeastOneOf<Key>>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-frequent-item-sets-aggregation
 */
export type FrequentItemSets<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	frequent_item_sets: {
		fields: infer Fields extends readonly { field: string }[];
		minimum_set_size?: infer Minimum extends number;
	};
}
	? {
			buckets: PrettyArray<
				KeyedBucketBase<
					ItemSetKey<
						Fields,
						Minimum,
						{
							[K in Fields[number]["field"]]: TypeOfField<K, E, Index>;
						}
					>
				> & {
					support: number;
				} & AppendSubAggs<BaseQuery, E, Index, Agg>
			>;
		}
	: never;
