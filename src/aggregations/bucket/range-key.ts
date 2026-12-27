import type { IsNever, ToDecimal, ToString } from "../../types/helpers";

type RangeEndpoint<N> =
	IsNever<ToDecimal<N>> extends false
		? ToDecimal<N>
		: null extends N
			? "*"
			: ToString<N>;

export type RangeKey<Agg, Key, From, To> = Key extends string
	? Key
	: Agg extends { range: { format: string } }
		? string
		: `${RangeEndpoint<From>}-${RangeEndpoint<To>}`;
