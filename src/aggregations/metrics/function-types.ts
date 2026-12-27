type AggFunctionsCount = "value_count" | "cardinality";
export type AggFunctionsNumericField = "sum" | "avg";
type AggFunctionsNumericOrDateField = "max" | "min";

export type AggFunction =
	| AggFunctionsCount
	| AggFunctionsNumericField
	| AggFunctionsNumericOrDateField;

export type MetricValue<Fn extends AggFunction, Value> = {
	value_as_string?: string;
	value:
		| number
		| (Fn extends "avg" | "min" | "max" ? Extract<Value, null> : never);
};

export type ExtractAggField<Agg> = Agg extends unknown
	? {
			[Fn in Extract<keyof Agg, AggFunction>]: Agg[Fn] extends {
				field: infer F;
			}
				? { fn: Fn; field: F }
				: Agg[Fn] extends { script: unknown }
					? { fn: Fn; field: string }
					: never;
		}[Extract<keyof Agg, AggFunction>]
	: never;
