import { describe, expectTypeOf, test } from "bun:test";
import type {
	InvalidFieldInAggregation,
	InvalidFieldTypeInAggregation,
} from "../../../src/index";
import type { Ipv4 } from "../../../src/types/helpers";
import type { TestAggregationOutput } from "../../shared";

describe("IpRange Aggregations", () => {
	test("uses null bounds as open ends when ordering and naming ranges", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				ips: {
					ip_range: {
						field: "ip";
						ranges: [
							{ from: "10.0.0.5"; to: null },
							{ from: null; to: "10.0.0.5" },
						];
					};
				};
			}
		>["aggregations"]["ips"]["buckets"];
		expectTypeOf<Buckets>().toEqualTypeOf<
			[
				{ key: "*-10.0.0.5"; to: "10.0.0.5"; doc_count: number },
				{ key: "10.0.0.5-*"; from: "10.0.0.5"; doc_count: number },
			]
		>();
	});

	test("omits a nullable upper bound when it is open", () => {
		type Bucket = TestAggregationOutput<
			"demo",
			{
				ips: {
					ip_range: {
						field: "ip";
						keyed: true;
						ranges: [{ key: "early"; to: "10.0.0.5" | null }];
					};
				};
			}
		>["aggregations"]["ips"]["buckets"]["early"];
		expectTypeOf<Bucket>().toEqualTypeOf<{
			doc_count: number;
			to?: "10.0.0.5";
		}>();
	});

	test("distinguishes all IPv4 addresses from an open IPv6 range", () => {
		type Networks = TestAggregationOutput<
			"demo",
			{
				networks: {
					ip_range: {
						field: "ip";
						keyed: true;
						ranges: [
							{ mask: "0.0.0.0/0" },
							{ mask: "::/0" },
							{ mask: "::/64" },
						];
					};
				};
			}
		>["aggregations"]["networks"]["buckets"];
		expectTypeOf<Networks["0.0.0.0/0"]>().toEqualTypeOf<{
			from: "0.0.0.0";
			to: "::1:0:0:0";
			doc_count: number;
		}>();
		expectTypeOf<Networks["::/0"]>().toEqualTypeOf<{ doc_count: number }>();
		expectTypeOf<Networks["::/64"]>().toEqualTypeOf<{
			to: string;
			doc_count: number;
		}>();
	});

	test("clears host octets and preserves a single IPv4 address", () => {
		type Networks = TestAggregationOutput<
			"demo",
			{
				networks: {
					ip_range: {
						field: "ip";
						keyed: true;
						ranges: [
							{ mask: "10.1.1.3/24"; key: "subnet" },
							{ mask: "10.1.1.3/32"; key: "host" },
						];
					};
				};
			}
		>["aggregations"]["networks"]["buckets"];
		expectTypeOf<Networks["subnet"]["from"]>().toEqualTypeOf<"10.1.1.0">();
		expectTypeOf<Networks["host"]["from"]>().toEqualTypeOf<"10.1.1.3">();
	});

	test("orders IPv4 addresses numerically and breaks ties by upper address", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				networks: {
					ip_range: {
						field: "ip";
						ranges: readonly [
							{ from: "10.0.0.10"; key: "late" },
							{ from: "10.0.0.2"; to: "10.0.0.20"; key: "wide" },
							{ to: "10.0.0.2"; key: "first" },
							{ from: "10.0.0.2"; to: "10.0.0.3"; key: "narrow" },
						];
					};
				};
			}
		>["aggregations"]["networks"]["buckets"];
		expectTypeOf<Buckets[0]["key"]>().toEqualTypeOf<"first">();
		expectTypeOf<Buckets[1]["key"]>().toEqualTypeOf<"narrow">();
		expectTypeOf<Buckets[2]["key"]>().toEqualTypeOf<"wide">();
		expectTypeOf<Buckets[3]["key"]>().toEqualTypeOf<"late">();
	});

	test("allows `bucket_sort` to truncate and reorder the range buckets", () => {
		type Buckets = TestAggregationOutput<
			"demo",
			{
				groups: {
					ip_range: {
						field: "ip";
						ranges: [
							{ to: "10.0.0.5"; key: "early" },
							{ from: "10.0.0.5"; key: "late" },
						];
					};
					aggs: {
						most: { bucket_sort: { sort: [{ _count: "desc" }]; size: 1 } };
					};
				};
			}
		>["aggregations"]["groups"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<0 | 1>();
		expectTypeOf<Buckets[number]["key"]>().toEqualTypeOf<"early" | "late">();
	});

	test("with from-to", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ip_ranges: {
					ip_range: {
						field: "ip";
						ranges: [{ to: string }, { from: string }];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ip_ranges: {
				buckets: [
					{
						key: `*-${string}`;
						to: string;
						doc_count: number;
					},
					{
						key: `${string}-*`;
						from: string;
						doc_count: number;
					},
				];
			};
		}>();
	});

	test("with explicit from-to", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ip_ranges: {
					ip_range: {
						field: "ip";
						ranges: [
							{ to: "10.0.0.5" },
							{ from: "10.0.0.5"; to: "10.0.0.255" },
							{ from: "10.0.0.255" },
						];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ip_ranges: {
				buckets: [
					{
						key: "*-10.0.0.5";
						to: "10.0.0.5";
						doc_count: number;
					},
					{
						key: "10.0.0.5-10.0.0.255";
						from: "10.0.0.5";
						to: "10.0.0.255";
						doc_count: number;
					},
					{
						key: "10.0.0.255-*";
						from: "10.0.0.255";
						doc_count: number;
					},
				];
			};
		}>();
	});

	test("retains both mask keys when the network boundaries are unresolved", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ip_ranges: {
					ip_range: {
						field: "ip";
						ranges: [{ mask: "10.0.0.0/25" }, { mask: "10.0.0.127/25" }];
					};
				};
			}
		>;
		type Buckets = Aggregations["aggregations"]["ip_ranges"]["buckets"];
		expectTypeOf<Buckets["length"]>().toEqualTypeOf<2>();
		expectTypeOf<Buckets[number]["key"]>().toEqualTypeOf<
			"10.0.0.0/25" | "10.0.0.127/25"
		>();
		expectTypeOf<Buckets[number]["from"]>().toEqualTypeOf<Ipv4>();
		expectTypeOf<Buckets[number]["to"]>().toEqualTypeOf<Ipv4 | "::1:0:0:0">();
	});

	test("with keyed", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ip_ranges: {
					ip_range: {
						field: "ip";
						ranges: [{ to: "10.0.0.5" }, { from: "10.0.0.5" }];
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ip_ranges: {
				buckets: {
					"*-10.0.0.5": {
						to: "10.0.0.5";
						doc_count: number;
					};
					"10.0.0.5-*": {
						from: "10.0.0.5";
						doc_count: number;
					};
				};
			};
		}>();
	});
	test("with keyed and custom key", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				ip_ranges: {
					ip_range: {
						field: "ip";
						ranges: [
							{ key: "infinity"; to: "10.0.0.5" },
							{ key: "and-beyond"; from: "10.0.0.5" },
						];
						keyed: true;
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			ip_ranges: {
				buckets: {
					infinity: {
						to: "10.0.0.5";
						doc_count: number;
					};
					"and-beyond": {
						from: "10.0.0.5";
						doc_count: number;
					};
				};
			};
		}>();
	});

	test("fails when using an invalid field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					ip_range: {
						field: "invalid";
						keyed: true;
						ranges: [{ to: "10.0.0.5" }, { from: "10.0.0.5" }];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: InvalidFieldInAggregation<
				"invalid",
				"demo",
				Aggregations["input"]["price_ranges"]
			>;
		}>();
	});

	test("fails when using an invalid type field", () => {
		type Aggregations = TestAggregationOutput<
			"demo",
			{
				price_ranges: {
					ip_range: {
						field: "score";
						keyed: true;
						ranges: [{ to: "10.0.0.5" }, { from: "10.0.0.5" }];
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			price_ranges: InvalidFieldTypeInAggregation<
				"score",
				"demo",
				Aggregations["input"]["price_ranges"],
				number,
				string
			>;
		}>();
	});

	test("supports nested sub-aggregations in buckets", () => {
		type Aggregations = TestAggregationOutput<
			"orders",
			{
				with_sub: {
					ip_range: {
						field: "shipping_address.geo_point";
						ranges: [{ to: "10.0.0.5" }];
					};
					aggs: {
						by_status: { terms: { field: "status" } };
					};
				};
			}
		>;
		expectTypeOf<Aggregations["aggregations"]>().toEqualTypeOf<{
			with_sub: {
				buckets: [
					{
						key: `*-10.0.0.5`;
						doc_count: number;
						to: "10.0.0.5";
						by_status: {
							doc_count_error_upper_bound: number;
							sum_other_doc_count: number;
							buckets: Array<{
								key: "pending" | "completed" | "cancelled";
								doc_count: number;
							}>;
						};
					},
				];
			};
		}>();
	});
});
