// NOTE: Allow either order for characters outside printable ASCII.
type PrintableAscii =
	" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";

type ComesBefore<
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

type SortedPairs<
	A extends string,
	B extends string,
	Sep extends string,
> = A extends unknown
	? B extends unknown
		? A extends B
			? never
			: ComesBefore<A, B> extends true
				? `${A}${Sep}${B}`
				: never
		: never
	: never;

export type AdjacencyMatrixKey<Keys extends string, Separator> =
	| Keys
	| SortedPairs<Keys, Keys, Separator extends string ? Separator : "&">;
