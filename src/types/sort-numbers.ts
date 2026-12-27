import type { ComesBefore } from "./helpers";

type IntegerPart<S extends string> = S extends `${infer I}.${string}` ? I : S;

// NOTE: Decimal strings sort lexically once their integer parts have equal length.
type SmallerMagnitude<
	A extends string,
	B extends string,
	Left extends string = IntegerPart<A>,
	Right extends string = IntegerPart<B>,
> = Left extends `${infer _}${infer L}`
	? Right extends `${infer _}${infer R}`
		? SmallerMagnitude<A, B, L, R>
		: false
	: Right extends ""
		? ComesBefore<A, B>
		: true;

type Before<A extends string, B extends string> = A extends `-${infer X}`
	? B extends `-${infer Y}`
		? SmallerMagnitude<Y, X>
		: true
	: B extends `-${string}`
		? false
		: SmallerMagnitude<A, B>;

type Insert<N extends number, Sorted extends number[]> = Sorted extends [
	infer Head extends number,
	...infer Tail extends number[],
]
	? Before<`${N}`, `${Head}`> extends true
		? [N, ...Sorted]
		: [Head, ...Insert<N, Tail>]
	: [N];

type Sort<Values extends readonly number[]> = Values extends readonly [
	infer Head extends number,
	...infer Tail extends number[],
]
	? Insert<Head, Sort<Tail>>
	: [];

type IsFixedDecimal<N extends number, Whole = N> = N extends unknown
	? [Whole] extends [N]
		? `${N}` extends `${string}e${string}`
			? false
			: true
		: false
	: never;

type PossibleKeys<Values extends readonly number[]> = {
	[K in keyof Values]: Values[number];
};

// NOTE: Limit insertion sort to 16 elements.
export type SortNumbers<Values extends readonly number[]> = number extends
	| Values["length"]
	| Values[number]
	? PossibleKeys<Values>
	: Values extends { 16: number }
		? PossibleKeys<Values>
		: false extends { [K in keyof Values]: IsFixedDecimal<Values[K]> }[number]
			? PossibleKeys<Values>
			: Sort<Values>;
