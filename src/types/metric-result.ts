// Elasticsearch omits the formatted field when the result is null.
export type MetricResult<
	Options,
	Value extends number | null = number | null,
> = Options extends { format: string }
	? Value extends null
		? { value: null; value_as_string?: never }
		: { value: Value; value_as_string: string }
	: { value: Value; value_as_string?: string };
