import type { Prettify, ToDecimal } from "./helpers";
import type { MetricResult } from "./metric-result";
import type { SortNumbers } from "./sort-numbers";

type DefaultPercents = [1, 5, 25, 50, 75, 95, 99];
type PercentileKey<N> = N extends number
	? number extends N
		? `${number}`
		: ToDecimal<N>
	: never;

type KeyedValues<Keys extends string, Options> = Options extends {
	format: string;
}
	?
			| (Record<Keys, number> & Record<`${Keys}_as_string`, string>)
			| (Record<Keys, null> & Partial<Record<`${Keys}_as_string`, never>>)
	: { [K in Keys]: number | null };

// Even unkeyed bucket percentiles name the label after the percentile.
type BucketEntry<N, Label extends string = `${PercentileKey<N>}_as_string`> =
	| Prettify<{ key: N; value: number } & Record<Label, string>>
	| Prettify<{ key: N; value: null } & Partial<Record<Label, never>>>;

type UnkeyedValues<Keys, Options, Order> = Options extends { format: string }
	? {
			-readonly [K in keyof Keys]: Order extends "requested"
				? BucketEntry<Keys[K]>
				: Prettify<{ key: Keys[K] } & MetricResult<Options>>;
		}
	: {
			-readonly [K in keyof Keys]: {
				key: Keys[K];
				value: number | null;
				value_as_string?: string;
			};
		};

export type PercentileValues<
	P,
	Keyed,
	Options,
	Order extends "ascending" | "requested" = "ascending",
	Values extends readonly number[] = P extends readonly number[]
		? P
		: DefaultPercents,
> = Keyed extends false
	? UnkeyedValues<
			Order extends "requested"
				? Values
				: P extends readonly number[]
					? SortNumbers<P>
					: DefaultPercents,
			Options,
			Order
		>
	: KeyedValues<PercentileKey<Values[number]>, Options>;
