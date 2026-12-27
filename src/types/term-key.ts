import type { ElasticsearchIndexes, TypeOfField } from "../lib";
import type { ArrayItem, IsNever } from "./helpers";

type ScalarKey<T> = T extends string | number
	? T
	: T extends boolean
		? 0 | 1
		: T extends Date
			? number
			: string | number;

export type TermKey<
	E extends ElasticsearchIndexes,
	Index extends string,
	Source,
	Value = Source extends { field: infer F extends string }
		? NonNullable<ArrayItem<TypeOfField<F, E, Index>>>
		: never,
> =
	| (Source extends { script: unknown }
			? string | number
			: IsNever<Value> extends true
				? string | number
				: ScalarKey<Value>)
	| (Source extends { missing: infer M } ? ScalarKey<M> : never);

type KeyOrder = { _key: "asc" | "desc" };

export type TermErrorBound<Options> = Options extends {
	order: KeyOrder | readonly [KeyOrder, ...unknown[]];
}
	? 0
	: number;

export type TermError<Options> = Options extends {
	show_term_doc_count_error: true;
}
	? { doc_count_error_upper_bound: TermErrorBound<Options> }
	: {};
