import type { ArrayItem } from "./helpers";

export type Primitive =
	string | number | boolean | bigint | symbol | null | undefined;

export type DotNotationLeaf = Primitive | Date | Function;

// NOTE: An open dictionary already accepts every remaining path.
// Infer `Child` before recursing so TypeScript can defer generic field lookups.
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
							| (ArrayItem<T[K]> extends infer Child
									? JoinKeys<Child, OnlyLeaf, `${Prefix}${K}.`>
									: never);
			}[keyof T & string]
	: never;

// Inverse steps

export type RecursiveDotNotation<T, Path extends string> = T extends unknown
	? Path extends keyof T
		? T[Path]
		: Path extends `${infer Key}.${infer Rest}`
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
