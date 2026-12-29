import type {
	ElasticsearchIndexes,
	PossibleFields,
	RequestedIndex,
} from "../lib";
import type { IsNever } from "./helpers";
import type { SourceFilterKey } from "./requested-fields";
import type { WildcardSearch } from "./wildcard-search";

export type InvalidSourceField<
	Field extends string,
	Index extends string,
> = Field & {
	readonly "~error": `\`${Field}\` is not a valid field for index \`${Index}\``;
};

type ValidateSourceField<
	Field,
	Index extends string,
	Indexes extends ElasticsearchIndexes,
> = Field extends string
	? string extends Field
		? Field
		: Field extends PossibleFields<Index, Indexes, false, true>
			? Field
			: Field extends `${string}*${string}`
				? IsNever<
						WildcardSearch<PossibleFields<Index, Indexes>, Field>
					> extends true
					? InvalidSourceField<Field, Index>
					: Field
				: InvalidSourceField<Field, Index>
	: Field;

type ValidateSource<
	Source,
	Index extends string,
	Indexes extends ElasticsearchIndexes,
> = Source extends readonly unknown[]
	? {
			[K in keyof Source]: K extends number | `${number}`
				? ValidateSourceField<Source[K], Index, Indexes>
				: Source[K];
		}
	: Source extends object
		? {
				[K in keyof Source]: K extends SourceFilterKey
					? ValidateSource<Source[K], Index, Indexes>
					: Source[K];
			}
		: ValidateSourceField<Source, Index, Indexes>;

export type ValidateTypedSearchRequest<
	Indexes extends ElasticsearchIndexes,
	Query,
> = Query extends { _source: infer Source }
	? {
			_source: ValidateSource<Source, RequestedIndex<Query>, Indexes>;
		}
	: unknown;
