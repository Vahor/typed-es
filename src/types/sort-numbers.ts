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

export type NumericRange = {
	from?: number | null;
	to?: number | null;
};

type Lower<T> = T extends number
	? T
	: T extends { from: infer N extends number | null }
		? N
		: null;

type Upper<T> = T extends { to: infer N extends number | null } ? N : null;

// NOTE: An open upper bound sorts after every finite upper bound.
type UpperInOrder<A, B> =
	Upper<B> extends null
		? true
		: Upper<A> extends null
			? false
			: Before<`${Upper<A>}`, `${Upper<B>}`>;

type InOrder<A, B, FromA = Lower<A>, FromB = Lower<B>> = FromA extends FromB
	? UpperInOrder<A, B>
	: FromA extends number
		? FromB extends number
			? Before<`${FromA}`, `${FromB}`>
			: false
		: true;

type Insert<N, Sorted extends unknown[]> = Sorted extends [
	infer Head,
	...infer Tail,
]
	? InOrder<N, Head> extends true
		? [N, ...Sorted]
		: [Head, ...Insert<N, Tail>]
	: [N];

type Sort<Values extends readonly unknown[]> = Values extends readonly [
	infer Head,
	...infer Tail,
]
	? Insert<Head, Sort<Tail>>
	: [];

type IsFixedDecimal<N extends number | null, Whole = N> = number extends N
	? false
	: N extends unknown
		? [Whole] extends [N]
			? `${N}` extends `${string}e${string}`
				? false
				: true
			: false
		: never;

type PossibleValues<Values extends readonly unknown[]> = {
	[K in keyof Values]: Values[number];
};

type Sortable<T> = IsFixedDecimal<Lower<T>> | IsFixedDecimal<Upper<T>>;

// NOTE: Limit insertion sort to 16 elements.
export type SortNumbers<Values extends readonly (number | NumericRange)[]> =
	number extends Values["length"]
		? PossibleValues<Values>
		: Values extends { 16: unknown }
			? PossibleValues<Values>
			: false extends { [K in keyof Values]: Sortable<Values[K]> }[number]
				? PossibleValues<Values>
				: Sort<Values>;

type OrderedIndexes<Bounds extends readonly NumericRange[]> =
	Bounds extends readonly [{ from: null }, { from: number }]
		? [0, 1]
		: Bounds extends readonly [{ from: number }, { from: null }]
			? [1, 0]
			: SortNumbers<{
						[K in keyof Bounds]: Bounds[K] & { index: K };
					}> extends infer Sorted extends readonly { index: unknown }[]
				? { [K in keyof Sorted]: Sorted[K]["index"] }
				: never;

export type SortByBounds<
	Buckets,
	Bounds extends readonly NumericRange[],
	Order = OrderedIndexes<Bounds>,
> = {
	-readonly [K in keyof Order]: Buckets[Order[K] & keyof Buckets];
};
