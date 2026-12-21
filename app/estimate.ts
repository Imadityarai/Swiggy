import { DELIVERY } from "./model.ts";
export function estimate(count: number, food: number, rider: number) {
  const commission = (food * 18) / 100,
    fees = count * DELIVERY,
    cost = count * 3 + (food * 3) / 100;
  return {
    commission,
    fees,
    cost,
    margin: Math.round((commission + fees - cost - rider) * 100) / 100,
  };
}
