import type { IsNever } from "./helpers";

type ReplaceStarWithString<T extends string> =
	T extends `${infer Left}*${infer Right}`
		? `${Left}${string}${ReplaceStarWithString<Right>}`
		: T;
export type WildcardSearch<Words, Search> = Extract<
	Words,
	ReplaceStarWithString<Extract<Search, string>>
>;

// Return search if it doesn't match any words
export type InverseWildcardSearch<Words, Search> =
	Search extends infer S extends string
		? IsNever<WildcardSearch<Words, S>> extends true
			? S
			: never
		: never;
