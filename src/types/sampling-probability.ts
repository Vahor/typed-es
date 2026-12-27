export type ValidProbabilityRange =
	"0 < probability < 0.5 or probability === 1";

export type ValidateProbability<P> = P extends number
	? number extends P
		? true
		: `${P}` extends `-${string}`
			? false
			: `${P}` extends
						| "1"
						| `0.${0 | 1 | 2 | 3 | 4}${string}`
						| `${number}e-${number}`
				? true
				: false
	: false;
