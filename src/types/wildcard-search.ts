type ReplaceStarWithString<T> = T extends `${infer Left}*${infer Right}`
	? `${Left}${string}${ReplaceStarWithString<Right>}`
	: T extends string
		? T
		: never;

export type WildcardSearch<Words, Search> = Extract<
	Words,
	ReplaceStarWithString<Search>
>;

// Keep each search pattern that matches no field.
export type InverseWildcardSearch<Words, Search> = Search extends string
	? [WildcardSearch<Words, Search>] extends [never]
		? Search
		: never
	: never;
