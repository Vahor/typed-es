import type { ArrayItem } from "./helpers";

export type Primitive =
	| string
	| number
	| boolean
	| bigint
	| symbol
	| null
	| undefined;

export type DotNotationLeaf = Primitive | Date | Function;

// An open dictionary already accepts every suffix. Avoid expanding generic schemas recursively.
export type JoinKeys<
	T,
	OnlyLeaf = false,
	Prefix extends string = "",
> = T extends unknown
	? string extends keyof T
		? `${Prefix}${string}`
		: {
				[K in keyof T & string]-?: T[K] extends
					| DotNotationLeaf
					| ReadonlyArray<DotNotationLeaf>
					? `${Prefix}${K}`
					:
							| (OnlyLeaf extends true ? never : `${Prefix}${K}`)
							| JoinKeys<ArrayItem<T[K]>, OnlyLeaf, `${Prefix}${K}.`>;
			}[keyof T & string]
	: never;

// Inverse steps

export type RecursiveDotNotation<T, Path extends string> = T extends unknown
	? Path extends `${infer Key}.${infer Rest}`
		? Key extends keyof T
			? RecursiveDotNotation<ArrayItem<T[Key]>, Rest>
			: never
		: Path extends keyof T
			? T[Path]
			: never
	: never;

export type FLAT_UNKNOWN = "FLAT_UNKNOWN";

export type RemoveLastDot<T> = T extends `${infer Prefix}.${infer Rest}`
	? Rest extends `${string}.${string}`
		? `${Prefix}.${RemoveLastDot<Rest>}`
		: Prefix
	: T;
