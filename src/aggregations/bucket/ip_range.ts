import type {
	AppendSubAggs,
	ElasticsearchIndexes,
	InvalidPropertyTypeInAggregation,
	SearchRequest,
} from "../..";
import type {
	AtLeastOneOf,
	Ipv4,
	KeyedArrayToObject,
	PipelineBuckets,
	Prettify,
} from "../../types/helpers";
import type { SortByBounds } from "../../types/sort-numbers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

type IpRangeSpec =
	| AtLeastOneOf<
			{
				from?: string | null;
				to?: string | null;
				key?: string;
			},
			"from" | "to"
	  >
	| {
			mask: string;
			key?: string;
	  };

type FormatToKey<S> = S extends string ? S : "*";

type RangeBound<
	Key extends "from" | "to",
	Value,
	Address = Extract<Value, string>,
> = [Address] extends [never]
	? {}
	: null extends Value
		? Partial<Record<Key, Address>>
		: Record<Key, Address>;

type PadOctet<S extends string> = S extends `${infer _}${infer _}${infer Rest}`
	? Rest extends ""
		? `0${S}`
		: S
	: `00${S}`;

// NOTE: The leading digit keeps zero-padded addresses valid numeric literals.
type AddressOrder<S> = S extends null | undefined
	? null
	: S extends `${infer A}.${infer B}.${infer C}.${infer D}`
		? `1${PadOctet<A>}${PadOctet<B>}${PadOctet<C>}${PadOctet<D>}` extends `${infer N extends number}`
			? N
			: number
		: number;

type IpBounds<Ranges extends readonly IpRangeSpec[]> = {
	[K in keyof Ranges]: Ranges[K] extends { mask: string }
		? { from: number; to: number }
		: {
				from: Ranges[K] extends { from: infer F } ? AddressOrder<F> : null;
				to: Ranges[K] extends { to: infer T } ? AddressOrder<T> : null;
			};
};

type NetworkAddress<
	Address extends Ipv4,
	Prefix,
> = Address extends `${infer A}.${infer B}.${infer C}.${string}`
	? Prefix extends "8"
		? `${A}.0.0.0`
		: Prefix extends "16"
			? `${A}.${B}.0.0`
			: Prefix extends "24"
				? `${A}.${B}.${C}.0`
				: Prefix extends "32"
					? Address
					: Ipv4
	: Ipv4;

// NOTE: IPv4 is embedded in the IPv6 address space. The upper bound is exclusive.
type MaskBounds<Mask> = Mask extends `${Ipv4}/0`
	? { from: "0.0.0.0"; to: "::1:0:0:0" }
	: Mask extends `${infer Address extends Ipv4}/${infer Prefix}`
		? { from: NetworkAddress<Address, Prefix>; to: Ipv4 | "::1:0:0:0" }
		: Mask extends `${string}:${string}/0`
			? {}
			: Mask extends `::/${number}`
				? { to: string }
				: { from?: string; to?: string };

type IpRangeOutput<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
	Ranges extends readonly IpRangeSpec[],
> = {
	-readonly [index in keyof Ranges]: Ranges[index] extends {
		from?: infer F;
		to?: infer T;
		mask?: infer M;
		key?: infer K;
	}
		? Prettify<
				KeyedBucketBase<
					K extends string
						? K
						: M extends string
							? M
							: `${FormatToKey<F>}-${FormatToKey<T>}`
				> &
					(M extends string
						? MaskBounds<M>
						: RangeBound<"from", F> & RangeBound<"to", T>) &
					AppendSubAggs<BaseQuery, E, Index, Agg>
			>
		: never;
};

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-iprange-aggregation
 */
export type IpRange<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	ip_range: {
		field: infer Field extends string;
		keyed?: infer Keyed;
		ranges: infer Ranges;
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string,
			Ranges extends readonly IpRangeSpec[]
				? {
						buckets: PipelineBuckets<
							Agg,
							Keyed extends true
								? KeyedArrayToObject<
										IpRangeOutput<BaseQuery, E, Index, Agg, Ranges>
									>
								: SortByBounds<
										IpRangeOutput<BaseQuery, E, Index, Agg, Ranges>,
										IpBounds<Ranges>
									>
						>;
					}
				: InvalidPropertyTypeInAggregation<
						"ranges",
						Agg,
						Ranges,
						Array<IpRangeSpec>
					>,
			Field
		>
	: never;
