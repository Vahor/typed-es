import type { CanBeUsedInAggregation, ElasticsearchIndexes } from "../lib";
import type { ToString } from "./helpers";

export type FieldTypeName<T> = T extends string
	? "string"
	: T extends number
		? "number"
		: T extends boolean
			? "boolean"
			: T extends Date
				? "Date"
				: T extends readonly (infer Element)[]
					? `${FieldTypeName<Element>}[]`
					: ToString<T>;

export type InvalidFields<
	Field extends string,
	Index extends string,
	E extends ElasticsearchIndexes,
> = Field extends unknown
	? CanBeUsedInAggregation<Field, Index, E> extends true
		? never
		: Field
	: never;
