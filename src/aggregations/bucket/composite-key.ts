import type { ElasticsearchIndexes } from "../../lib";
import type { TermKey } from "./term-key";

export type CompositeSources = readonly Record<string, unknown>[];

type SourceValue<E extends ElasticsearchIndexes, Index extends string, Source> =
	| (Source extends { terms: infer Options }
			? TermKey<E, Index, Options>
			: Source extends
						| { date_histogram: { format: string } }
						| { geotile_grid: unknown }
				? string
				: Source extends { date_histogram: unknown } | { histogram: unknown }
					? number
					: unknown)
	| (Source[keyof Source] extends { missing_bucket: true } ? null : never);

export type CompositeKey<
	E extends ElasticsearchIndexes,
	Index extends string,
	Sources extends CompositeSources,
> = {
	[Source in Sources[number] as keyof Source]: SourceValue<
		E,
		Index,
		Source[keyof Source]
	>;
};
