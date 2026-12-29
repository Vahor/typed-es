import type { ExtractAggs } from "../lib";

export type Prettify<T> = {
	[K in keyof T]: T[K];
} & {};

export type PrettyArray<T> = Array<Prettify<T>>;

export type RArray<T> = readonly T[] | T[];

// NOTE: Elasticsearch expects mutable arrays even in nested filters.
export type ReadonlyRequest<T> = T extends object
	? { readonly [K in keyof T]: ReadonlyRequest<T[K]> }
	: T;

export type BucketsPath = string | readonly string[] | Record<string, string>;

export type ArrayItem<T> =
	NonNullable<T> extends ReadonlyArray<infer Item> ? Item : NonNullable<T>;

export type ArrayObjectItem<T> =
	NonNullable<T> extends ReadonlyArray<infer Item>
		? NonNullable<Item> extends object
			? NonNullable<Item> extends Date | Function
				? never
				: NonNullable<Item>
			: never
		: never;

export type MergeProperties<
	A,
	B,
	Properties extends keyof A & keyof B,
> = Prettify<
	Omit<A, Properties> & {
		[K in Properties]: A[K] & B[K];
	}
>;

// https://stackoverflow.com/a/73641837/12903953
export type UnionToIntersection<U> = (
	U extends any
		? (k: U) => void
		: never
) extends (k: infer I) => void
	? Prettify<I>
	: never;

export type IsNever<T> = [T] extends [never] ? true : false;

export type IsNumericLiteral<T> = T extends number
	? number extends T
		? false // it's just "number"
		: true // it's a literal
	: false;

export type IsFloatLiteral<T> =
	IsNumericLiteral<T> extends true
		? T extends number // only here to make type narrowing work
			? `${T}` extends `${string}.${string}`
				? true
				: false
			: false
		: false;

export type IsStringLiteral<T> = T extends string
	? string extends T
		? false // it's just "string"
		: true // it's a literal
	: false;

export type AnyString = string & {};

export type OrLowercase<T extends string> = Lowercase<T> | T;

export type ToString<T> = T extends string | number | boolean | undefined | null
	? `${T}`
	: T extends Function
		? "function"
		: T extends Array<any>
			? `Array`
			: T extends object
				? "object"
				: T extends any
					? "any"
					: "unknown";

export type IsSomeSortOf<T, U, AllowNever = true> =
	IsNever<T> extends true
		? AllowNever
		: T extends U
			? true
			: U extends T
				? true
				: false;

export type ToDecimal<N> =
	IsFloatLiteral<N> extends true
		? ToString<N>
		: IsNumericLiteral<N> extends true
			? `${ToString<N>}.0`
			: never;

export type Enumerate<T extends number, Acc extends number[] = []> = T extends 0
	? Acc
	: Acc["length"] extends T
		? Acc[number]
		: Enumerate<T, [...Acc, Acc["length"]]>;

export type RangeInclusive<T extends number, U extends number> =
	U | Exclude<Enumerate<U>, Enumerate<T>>;

export type AtLeastOneOf<
	T,
	Keys extends keyof T = keyof T,
> = Keys extends unknown
	? Required<Pick<T, Keys>> & Partial<Omit<T, Keys>>
	: never;

export type DateKey<Options> = Options extends {
	format: "epoch_millis" | "epoch_second" | "yyyy";
}
	? `${number}`
	: Options extends { format: "yyyy-MM" }
		? `${number}-${number}`
		: Options extends { format: "yyyy-MM-dd" | "strict_date" }
			? `${number}-${number}-${number}`
			: string;

export type Ipv4 = `${number}.${number}.${number}.${number}`;
export type CidrIpv4<T extends number = number> = `${Ipv4}/${T}`;
export type Ipv6 = string;
export type CidrIpv6<T extends number = number> = `${Ipv6}/${T}`;

type BucketSortSize<Children> = {
	[K in keyof Children]-?: Children[K] extends {
		bucket_sort: { size: infer Size extends number };
	}
		? Size
		: never;
}[keyof Children];

// NOTE: `AtMostN` stops at the first literal limit it reaches.
type SortedBuckets<Buckets extends readonly unknown[], Size extends number> = [
	Size,
] extends [never]
	? AtMostN<Buckets[number], Buckets["length"]>
	: Size extends number
		? AtMostN<
				Buckets[number],
				number extends Size
					? Buckets["length"]
					: number extends Buckets["length"]
						? Size
						: Size | Buckets["length"]
			>
		: never;

// NOTE: Both pipelines can remove buckets, and `bucket_sort` can reorder them.
export type PipelineBuckets<
	Agg,
	Buckets,
	Children = ExtractAggs<Agg>,
	Pipeline = Extract<
		Children[keyof Children],
		{ bucket_sort: unknown } | { bucket_selector: unknown }
	>,
> = [Pipeline] extends [never]
	? Buckets
	: Buckets extends readonly unknown[]
		? SortedBuckets<Buckets, BucketSortSize<Children>>
		: Partial<Buckets>;

export type KeyedArrayToObject<O> = O extends readonly { key: string }[]
	? {
			[K in O[number] as K["key"]]: Omit<K, "key">;
		}
	: never;

export type And<A, B> = A extends true
	? B extends true
		? true
		: false
	: false;

export type Not<A> = A extends true ? false : true;

// NOTE: Large tuples can exceed the compiler’s recursion limit.
export type AtMostN<
	T,
	N extends number,
	R extends T[] = [],
	Result = never,
> = number extends N
	? T[]
	: R["length"] extends N
		? Result | R
		: R["length"] extends 64
			? T[]
			: AtMostN<T, N, [T, ...R], Result | R>;

// NOTE: Distribute over target counts before building each bounded tuple.
export type HistogramBuckets<Bucket, Target> = Target extends number
	? AtMostN<Bucket, Target>
	: AtMostN<Bucket, 10>;

export type SeparatedString<
	Sep extends string,
	Amount extends number,
	Cur extends any[] = [0],
> = Amount extends 0
	? string
	: Cur["length"] extends Amount | 32
		? string
		: `${string}${Sep}${SeparatedString<Sep, Amount, [...Cur, any]>}`;

type DeepPickValue<T, Path extends string> = [ArrayObjectItem<T>] extends [
	never,
]
	? DeepPickOne<NonNullable<T>, Path>
	: Array<DeepPickOne<ArrayObjectItem<T>, Path>>;

type DeepPickOne<
	T,
	Path extends string,
> = Path extends `${infer K}.${infer Rest}`
	? K extends keyof T
		? { [Q in K]: DeepPickValue<T[K], Rest> }
		: {}
	: Path extends keyof T
		? Pick<T, Path>
		: unknown;

export type DeepPickPaths<T, Paths extends string> = Prettify<
	UnionToIntersection<Paths extends any ? DeepPickOne<T, Paths> : never>
>;

// NOTE: Allow either order for characters outside printable ASCII.
type PrintableAscii =
	" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";

export type ComesBefore<
	A extends string,
	B extends string,
> = A extends `${infer First}${infer Rest}`
	? B extends `${infer Other}${infer Tail}`
		? First extends Other
			? ComesBefore<Rest, Tail>
			: PrintableAscii extends `${string}${Other}${string}${First}${string}`
				? false
				: true
		: false
	: true;

export type SortedPairs<
	A extends string,
	Sep extends string,
	B extends string = A,
> = A extends unknown
	? B extends unknown
		? A extends B
			? never
			: ComesBefore<A, B> extends true
				? `${A}${Sep}${B}`
				: never
		: never
	: never;

export type AlternatingPair<
	T1,
	T2,
	Current extends any[] = [T1, T2],
	Max extends number = 20,
> = Current["length"] extends Max
	? Current
	: Current | AlternatingPair<T1, T2, [...Current, T1, T2], Max>;

export type Optional<T, B extends boolean = true> = B extends true
	? T | undefined
	: T;

export type IsOptional<T> = undefined extends T ? true : false;
