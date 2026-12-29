import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
	SearchRequest,
} from "../../../src/index";
import type { TestAggregationOutput } from "../../shared";

describe("Categorize Text Aggregations", () => {
	test("basic use", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				categories: {
					categorize_text: {
						field: "entity_id";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			categories: {
				buckets: Array<{
					key: string;
					doc_count: number;
					max_matching_length: number;
					regex: string;
				}>;
			};
		}>();
	});

	test("accepts inline filters and a tokenizer in a nested categorization analyzer", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				sample: {
					sampler: {};
					aggs: {
						categories: {
							categorize_text: {
								field: "entity_id";
								categorization_analyzer: {
									char_filter: readonly [
										{ type: "pattern_replace"; pattern: "[0-9]+" },
									];
									tokenizer: { type: "pattern"; pattern: " +" };
									filter: readonly ["trim", { type: "lowercase" }];
								};
							};
						};
					};
				};
			}
		>["aggregations"];

		expectTypeOf<
			Aggregations["sample"]["categories"]["buckets"]
		>().toEqualTypeOf<
			Array<{
				key: string;
				doc_count: number;
				max_matching_length: number;
				regex: string;
			}>
		>();
	});

	test("requires a tokenizer when specifying inline filters", () => {
		type Request = {
			categories: {
				categorize_text: {
					field: "entity_id";
					categorization_analyzer: { filter: [{ type: "lowercase" }] };
				};
			};
		};
		expectTypeOf<Request>().not.toMatchTypeOf<
			NonNullable<SearchRequest["aggs"]>
		>();
	});

	test("with sub-aggregations", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				text_categories: {
					categorize_text: {
						field: "entity_id";
					};
					aggs: {
						avg_score: {
							avg: {
								field: "score";
							};
						};
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			text_categories: {
				buckets: Array<{
					key: string;
					doc_count: number;
					max_matching_length: number;
					regex: string;
					avg_score: {
						value: number | null;
						value_as_string?: string;
					};
				}>;
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				categorize_text_agg: {
					categorize_text: {
						field: "invalid_field";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			categorize_text_agg: InvalidFieldInAggregation<
				"invalid_field",
				"demo",
				Aggregations["input"]["categorize_text_agg"]
			>;
		}>();
	});

	test("fails when using a field that is not a string", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				categorize_text_agg: {
					categorize_text: {
						field: "score";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			categorize_text_agg: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["categorize_text_agg"],
				number,
				string
			>;
		}>();
	});
});
