import type { AppendSubAggs, ElasticsearchIndexes, SearchRequest } from "../..";
import type {
	CidrIpv4,
	CidrIpv6,
	Ipv4,
	Ipv6,
	KeyedArrayToObject,
	PrettyArray,
} from "../../types/helpers";
import type { AggregationFieldTypeResult, KeyedBucketBase } from "../helpers";

type PartialOctet<Before extends string, After extends string> = [
	`${Before}0${After}`,
	`${Before}128${After}`,
	`${Before}192${After}`,
	`${Before}224${After}`,
	`${Before}240${After}`,
	`${Before}248${After}`,
	`${Before}252${After}`,
	`${Before}254${After}`,
];
type Netmasks = [
	...PartialOctet<"", ".0.0.0">,
	...PartialOctet<"255.", ".0.0">,
	...PartialOctet<"255.255.", ".0">,
	...PartialOctet<"255.255.255.", "">,
	"255.255.255.255",
];
type Netmask<Length extends number> = number extends Length
	? Ipv4
	: Netmasks[Length];

type IpPrefixOutput<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg extends Record<string, unknown>,
	//
	AppendPrefixLength,
	PrefixLength extends number,
	IsIpv6,
> = PrettyArray<
	KeyedBucketBase<
		AppendPrefixLength extends true
			? IsIpv6 extends true
				? CidrIpv6<PrefixLength>
				: CidrIpv4<PrefixLength>
			: IsIpv6 extends true
				? Ipv6
				: Ipv4
	> & {
		is_ipv6: IsIpv6 extends true ? true : false;
		prefix_length: PrefixLength;
	} & {
		[K in "netmask" as IsIpv6 extends true ? never : K]: Netmask<PrefixLength>;
	} & AppendSubAggs<BaseQuery, E, Index, Agg>
>;

/**
 * @see https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-ipprefix-aggregation
 */
export type IpPrefix<
	BaseQuery extends SearchRequest,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
> = Agg extends {
	ip_prefix: {
		field: infer Field extends string;
		prefix_length: infer PrefixLength extends number;
		is_ipv6?: infer IsIpv6; // default: false
		keyed?: infer Keyed; // default: false
		append_prefix_length?: infer AppendPrefixLength; // default: false
	};
}
	? AggregationFieldTypeResult<
			E,
			Index,
			Agg,
			string,
			Keyed extends true
				? {
						buckets: KeyedArrayToObject<
							IpPrefixOutput<
								BaseQuery,
								E,
								Index,
								Agg,
								AppendPrefixLength,
								PrefixLength,
								IsIpv6
							>
						>;
					}
				: {
						// array default (keyed: false)
						buckets: IpPrefixOutput<
							BaseQuery,
							E,
							Index,
							Agg,
							AppendPrefixLength,
							PrefixLength,
							IsIpv6
						>;
					},
			Field
		>
	: never;
