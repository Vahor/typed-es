import type { ToDecimal } from "../types/helpers";

type DefaultPercents = [1, 5, 25, 50, 75, 95, 99];

// Object properties use decimal strings. Array entries contain JSON numbers.
export type PercentileValues<
	P,
	Keyed,
	Values extends readonly number[] = P extends readonly number[]
		? P
		: DefaultPercents,
> = Keyed extends false
	? {
			-readonly [K in keyof Values]: {
				key: Values[K];
				value: number | null;
				value_as_string?: string;
			};
		}
	: {
			[N in Values[number] as number extends N ? `${number}` : ToDecimal<N>]:
				| number
				| null;
		};
