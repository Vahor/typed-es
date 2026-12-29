import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
	InvalidPropertyTypeInAggregation,
} from "../../../src/index";
import type { TypedSearchResponse } from "../../../src/override/search-response";
import type { TestAggregationOutput } from "../../shared";

describe("Significant Text Aggregations", () => {
	test("basic use", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_products: {
					significant_text: {
						field: "entity_id";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			significant_products: {
				doc_count: number;
				bg_count?: number;
				buckets: Array<{
					key: string;
					doc_count: number;
					score: number;
					bg_count: number;
				}>;
			};
		}>();
	});

	test("reads text from `source_fields` for a `copy_to` target absent from the source", () => {
		type Result = TypedSearchResponse<
			{
				index: "news";
				aggs: {
					tags: {
						significant_text: {
							field: "custom_all";
							source_fields: readonly ["content", "title"];
						};
					};
				};
			},
			{ news: { content: string; title: string } }
		>["aggregations"]["tags"];
		expectTypeOf<Result["buckets"][number]["key"]>().toEqualTypeOf<string>();
	});

	test("reports an unknown field in `source_fields`", () => {
		type Result = TestAggregationOutput<
			"issues",
			{
				tags: {
					significant_text: {
						field: "custom_all";
						source_fields: ["title", "typo"];
					};
				};
			}
		>;
		expectTypeOf<Result["aggregations"]["tags"]>().toEqualTypeOf<
			InvalidFieldInAggregation<"typo", "issues", Result["input"]["tags"]>
		>();
	});

	test("reports unsupported child aggregations", () => {
		type Result = TestAggregationOutput<
			"demo",
			{
				tags: {
					significant_text: { field: "entity_id" };
					aggs: { average: { avg: { field: "score" } } };
				};
			}
		>;
		type Tags = Result["input"]["tags"];
		expectTypeOf<Result["aggregations"]["tags"]>().toEqualTypeOf<
			InvalidPropertyTypeInAggregation<
				"aggs",
				Tags,
				Tags["aggs"],
				undefined,
				"no child aggregations"
			>
		>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_text_agg: {
					significant_text: {
						field: "invalid_field";
					};
				};
			}
		>;

		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			significant_text_agg: InvalidFieldInAggregation<
				"invalid_field",
				"demo",
				Aggregations["input"]["significant_text_agg"]
			>;
		}>();
	});

	test("failed when using a field that is not a string", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				significant_text_agg: {
					significant_text: {
						field: "score";
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			significant_text_agg: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["significant_text_agg"],
				number,
				string
			>;
		}>();
	});
});
