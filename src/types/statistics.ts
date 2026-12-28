import type { InvalidPropertyTypeInAggregation } from "../lib";

export type ExtendedStatsResult<
	Agg,
	Sigma extends number,
> = `${Sigma}` extends `-${string}`
	? InvalidPropertyTypeInAggregation<"sigma", Agg, Sigma, "sigma >= 0">
	: ExtendedStatistics;

export type Statistics = {
	count: number;
	min: number | null;
	max: number | null;
	avg: number | null;
	sum: number;
	min_as_string?: string;
	max_as_string?: string;
	avg_as_string?: string;
	sum_as_string?: string;
};
export interface ExtendedStatistics extends Statistics {
	sum_of_squares: number | null;
	sum_of_squares_as_string?: string;
	variance: number | null;
	variance_as_string?: string;
	variance_population: number | null;
	variance_population_as_string?: string;
	variance_sampling: number | null;
	variance_sampling_as_string?: string;
	std_deviation: number | null;
	std_deviation_as_string?: string;
	std_deviation_population: number | null;
	std_deviation_population_as_string?: string;
	std_deviation_sampling: number | null;
	std_deviation_sampling_as_string?: string;
	std_deviation_bounds: {
		upper: number | null;
		lower: number | null;
		upper_population: number | null;
		lower_population: number | null;
		upper_sampling: number | null;
		lower_sampling: number | null;
	};
	std_deviation_bounds_as_string?: {
		upper: string;
		lower: string;
		upper_population: string;
		lower_population: string;
		upper_sampling: string;
		lower_sampling: string;
	};
}
