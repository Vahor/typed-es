import type { ElasticsearchIndexes } from "../lib";

type RuntimeValue<Field> = Field extends { type: infer Kind }
	? Kind extends "long" | "double"
		? number
		: Kind extends "boolean"
			? boolean
			: Kind extends "date"
				? Date
				: Kind extends "ip" | "keyword"
					? string
					: Kind extends "geo_point"
						? { lat: number; lon: number }
						: never
	: never;

type RuntimeFields<Fields> = {
	[K in keyof Fields as string extends K ? never : K]: RuntimeValue<Fields[K]>;
};

declare const sourceIndexes: unique symbol;

// NOTE: Runtime fields can shadow indexed fields without changing `_source`.
export type AggregationIndexes<
	Query,
	E extends ElasticsearchIndexes,
> = Query extends { runtime_mappings: infer Fields }
	? {
			[K in keyof E]: Omit<E[K], keyof RuntimeFields<Fields>> &
				RuntimeFields<Fields>;
		} & { [sourceIndexes]: E }
	: E;

export type SourceIndexes<E> = E extends {
	[sourceIndexes]: infer Source extends ElasticsearchIndexes;
}
	? Source
	: E;
