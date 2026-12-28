import type { InvalidPropertyTypeInAggregation } from "../lib";
import type { Prettify } from "./helpers";

type Stats<Value> = {
	count: number;
	min: Value;
	max: Value;
	avg: Value;
	sum: number;
};

type Bounds<Value, Sample = Value> = {
	upper: Value;
	lower: Value;
	upper_population: Value;
	lower_population: Value;
	upper_sampling: Sample;
	lower_sampling: Sample;
};

type ExtendedStats<Value, Sample = Value> = Stats<Value> & {
	sum_of_squares: Value;
	variance: Value;
	variance_population: Value;
	variance_sampling: Sample;
	std_deviation: Value;
	std_deviation_population: Value;
	std_deviation_sampling: Sample;
	std_deviation_bounds: Bounds<Value, Sample>;
};

type Labels<Values> = {
	[K in Exclude<
		keyof Values & string,
		"count"
	> as `${K}_as_string`]: K extends "std_deviation_bounds"
		? Bounds<string>
		: string;
};

// Empty statistics omit every label, including the label for the zero sum.
type Formatted<Values, Empty> =
	| Prettify<Values & Labels<Values>>
	| Prettify<
			Empty & { count: 0; sum: 0 } & { [K in keyof Labels<Values>]?: never }
	  >;

type Unformatted<Values> = Prettify<Values & Partial<Labels<Values>>>;

export type Statistics<Options> = Options extends { format: string }
	? Formatted<Stats<number>, Stats<null>>
	: Unformatted<Stats<number | null>>;

export type ExtendedStatsResult<
	Agg,
	Sigma extends number,
	Options,
> = `${Sigma}` extends `-${string}`
	? InvalidPropertyTypeInAggregation<"sigma", Agg, Sigma, "sigma >= 0">
	: Options extends { format: string }
		? // Elasticsearch serializes sample statistics as "NaN" for a single value.
			Formatted<ExtendedStats<number, number | "NaN">, ExtendedStats<null>>
		: Unformatted<ExtendedStats<number | null>>;
