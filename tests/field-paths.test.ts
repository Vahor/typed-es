import { expectTypeOf, test } from "bun:test";
import type { PossibleFields, TypeOfField } from "../src";

test("open dictionaries retain the parent prefix", () => {
	type Fields = PossibleFields<
		"logs",
		{ logs: { labels: Record<string, string>; id?: string } },
		true,
		true
	>;
	type Expected = "id" | `id.${string}` | `labels.${string}`;
	expectTypeOf<Exclude<Fields, Expected>>().toEqualTypeOf<never>();
	expectTypeOf<Exclude<Expected, Fields>>().toEqualTypeOf<never>();
});

test("look up fields in alternative document shapes", () => {
	type E = {
		events: {
			payload: { tags: readonly ("news" | "sport")[] } | { views: number };
		};
	};
	expectTypeOf<PossibleFields<"events", E, true>>().toEqualTypeOf<
		"payload.tags" | "payload.views"
	>();
	expectTypeOf<
		TypeOfField<"payload.views", E, "events">
	>().toEqualTypeOf<number>();
});
