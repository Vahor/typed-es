import { describe, expectTypeOf, test } from "bun:test";
import type { SortNumbers } from "../src/types/sort-numbers";

describe("SortNumbers", () => {
	test("orders signed decimal values and keeps duplicates", () => {
		expectTypeOf<SortNumbers<[10, -2, 1.25, 1.2, 0, -12, 1.2]>>().toEqualTypeOf<
			[-12, -2, 0, 1.2, 1.2, 1.25, 10]
		>();
	});

	test("preserves input order for equal range bounds", () => {
		type First = { from: 1; to: 3; key: "z" };
		type Second = { from: 1; to: 3; key: "a" };
		expectTypeOf<SortNumbers<[First, Second]>>().toEqualTypeOf<
			[First, Second]
		>();
	});

	test("keeps all possible keys when a position is unknown", () => {
		expectTypeOf<SortNumbers<[1 | 3, 2]>>().toEqualTypeOf<
			[1 | 2 | 3, 1 | 2 | 3]
		>();
		expectTypeOf<SortNumbers<[number, 2]>>().toEqualTypeOf<[number, number]>();
	});

	test("avoids guessing positions for exponential notation", () => {
		expectTypeOf<SortNumbers<[1e-8, 1]>>().toEqualTypeOf<
			[1e-8 | 1, 1e-8 | 1]
		>();
	});

	test("retains length and possible keys beyond the sort limit", () => {
		type Input = [17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
		type Result = SortNumbers<Input>;
		expectTypeOf<Result["length"]>().toEqualTypeOf<17>();
		expectTypeOf<Result[0]>().toEqualTypeOf<Input[number]>();
	});
});
