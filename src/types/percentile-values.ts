import type { ToDecimal } from "./helpers";
import type { SortNumbers } from "./sort-numbers";

type DefaultPercents = [1, 5, 25, 50, 75, 95, 99];

type UnkeyedValues<Keys> = {
	-readonly [K in keyof Keys]: {
		key: Keys[K];
		value: number | null;
		value_as_string?: string;
	};
};

export type PercentileValues<
	P,
	Keyed,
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
					: DefaultPercents
		>
	: {
			[N in Values[number] as number extends N ? `${number}` : ToDecimal<N>]:
				| number
				| null;
		};
