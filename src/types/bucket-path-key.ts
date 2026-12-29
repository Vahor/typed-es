import type { AdjacencyMatrix } from "../aggregations/bucket/adjacency_matrix";
import type { Filters } from "../aggregations/bucket/filters";
import type { ElasticsearchIndexes } from "../lib";
import type { DateKey } from "./helpers";
import type { TermKey } from "./term-key";

type FilterKey<Buckets> = Buckets extends readonly (infer Bucket)[]
	? Bucket extends { key: infer Key extends string }
		? Key
		: string
	: Extract<keyof Buckets, string>;

type PathSource<Agg> = Agg extends
	| { min_bucket: infer Options }
	| { max_bucket: infer Options }
	? Options extends { buckets_path: `${infer Name}>${string}` }
		? Name
		: never
	: never;

type SourceKey<
	Source,
	E extends ElasticsearchIndexes,
	Index extends string,
> = Source extends { terms: infer Options }
	? TermKey<E, Index, Options> extends infer Key extends string
		? Key
		: string
	: Source extends
				| { date_histogram: infer Options }
				| { auto_date_histogram: infer Options }
		? DateKey<Options>
		: Source extends { filters: infer Options }
			? FilterKey<Filters<{}, E, Index, { filters: Options }>["buckets"]>
			: Source extends
						| { range: infer Options }
						| { date_range: infer Options }
						| { ip_range: infer Options }
				? Options extends {
						ranges: readonly { key: infer Key extends string }[];
					}
					? Key
					: string
				: Source extends { adjacency_matrix: infer Options }
					? FilterKey<
							AdjacencyMatrix<
								{},
								E,
								Index,
								{ adjacency_matrix: Options }
							>["buckets"]
						>
					: string;

export type BucketPathKey<
	Siblings,
	E extends ElasticsearchIndexes,
	Index extends string,
	Agg,
	Name = PathSource<Agg>,
> = [Name] extends [never]
	? string
	: Name extends keyof Siblings
		? SourceKey<Siblings[Name], E, Index>
		: string;
