import { describe, expectTypeOf, test } from "bun:test";
import type { TypeOfField } from "../src/index";
import type { CustomIndexes } from "./shared";

describe("TypeOfField", () => {
	test("look up a field present in only one document shape", () => {
		type Indexes = {
			events: {
				payload: { tags: readonly ("news" | "sport")[] } | { views: number };
			};
		};
		expectTypeOf<
			TypeOfField<"payload.views", Indexes, "events">
		>().toEqualTypeOf<number>();
	});

	test("handle simple fields", () => {
		type Value = TypeOfField<"id", CustomIndexes, "orders">;
		type Expected = CustomIndexes["orders"]["id"];
		expectTypeOf<Value>().toEqualTypeOf<Expected>();
	});

	test("handle object fields", () => {
		type Value = TypeOfField<"shipping_address", CustomIndexes, "orders">;
		type Expected = CustomIndexes["orders"]["shipping_address"];
		expectTypeOf<Value>().toEqualTypeOf<Expected>();
	});

	test("handle nested fields", () => {
		type Value = TypeOfField<
			"shipping_address.street",
			CustomIndexes,
			"orders"
		>;
		type Expected = CustomIndexes["orders"]["shipping_address"]["street"];
		expectTypeOf<Value>().toEqualTypeOf<Expected>();
	});

	test("return never if the field is not found", () => {
		type Value = TypeOfField<"invalid", CustomIndexes, "orders">;
		type Expected = never;
		expectTypeOf<Value>().toEqualTypeOf<Expected>();
	});
});
