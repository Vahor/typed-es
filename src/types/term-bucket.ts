import type { KeyedBucketBase } from "../aggregations/helpers";
import type { ArrayItem } from "./helpers";

type BucketKind = "terms" | "rare_terms" | "significant_terms";

// NOTE: Only `significant_terms` writes the formatted boolean without converting
// it to a string.
type BooleanBucket<Key, Kind> = Key extends 1
	? KeyedBucketBase<1> & {
			key_as_string: Kind extends "significant_terms" ? true : "true";
		}
	: KeyedBucketBase<0> & {
			key_as_string: Kind extends "significant_terms" ? false : "false";
		};

type LabeledBucket<Key> = KeyedBucketBase<Key> & { key_as_string: string };

export type TermBucket<
	Key,
	Field,
	Kind extends BucketKind,
	Options,
	Value = NonNullable<ArrayItem<Field>>,
> = [Value, Key] extends [boolean, 0 | 1]
	? BooleanBucket<Key, Kind>
	: Options extends { format: string }
		? LabeledBucket<Key>
		: [Value, Key] extends [Date, number]
			? LabeledBucket<Key>
			: KeyedBucketBase<Key> &
					([Extract<Key, number>] extends [never]
						? {}
						: { key_as_string?: string });
