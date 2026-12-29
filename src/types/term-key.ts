import type { ElasticsearchIndexes, TypeOfField } from "../lib";
import type { ArrayItem, IsNever } from "./helpers";

type TermKind = "terms" | "composite" | "multi_terms";

// NOTE: A string in `_source` can be mapped as a date.
type DateKey<Kind> = Kind extends "multi_terms" ? string : number;

type ScalarKey<T, Kind extends TermKind> = T extends boolean
	? Kind extends "terms"
		? T extends true
			? 1
			: 0
		: T
	: T extends Date
		? DateKey<Kind>
		: string extends T
			? string | DateKey<Kind>
			: T extends string | number
				? T
				: string | number;

export type TermKey<
	E extends ElasticsearchIndexes,
	Index extends string,
	Source,
	Kind extends TermKind = "terms",
	Value = Source extends { field: infer F extends string }
		? NonNullable<ArrayItem<TypeOfField<F, E, Index>>>
		: never,
> =
	| (Source extends { script: unknown }
			? string | number
			: IsNever<Value> extends true
				? string | number
				: ScalarKey<Value, Kind>)
	| (Source extends { missing: infer M } ? ScalarKey<M, Kind> : never);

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
	: true extends Options[keyof Options & "show_term_doc_count_error"]
		? { doc_count_error_upper_bound?: TermErrorBound<Options> }
		: {};
