import type { ToDecimal } from "./helpers";

type DefaultPercents = [1, 5, 25, 50, 75, 95, 99];

export type PercentileValues<
	P,
	Keyed,
	PreserveOrder extends boolean = false,
	Values extends readonly number[] = P extends readonly number[]
		? P
		: DefaultPercents,
> = Keyed extends false
	? {
			-readonly [K in keyof Values]: {
				key: PreserveOrder extends true
					? Values[K]
					: P extends readonly number[]
						? Values[number]
						: Values[K];
				value: number | null;
				value_as_string?: string;
			};
		}
	: {
			[N in Values[number] as number extends N ? `${number}` : ToDecimal<N>]:
				| number
				| null;
		};
