import { Carrier, Customer, Shipment } from "./types";

export class PricingCalculator {
  /**
   * Convert a weight in pounds to kilograms.
   * Used when carriers submit manifests in imperial units.
   */
  convertLbsToKg(lbs: number): number {
    return lbs * 2.20462;
  }

  /**
   * Calculate the base shipping rate from weight alone.
   * Rate tiers (per kg):
   *   Light  (<  5 kg) : $0.89 / kg
   *   Medium (< 20 kg) : $1.45 / kg
   *   Heavy  (≥ 20 kg) : $2.10 / kg
   */
  calculateBaseRate(weightKg: number): number {
    if (weightKg < 5) {
      return weightKg * 0.89;
    } else if (weightKg < 20) {
      return weightKg * 1.45;
    } else {
      return weightKg * 2.1;
    }
  }

  /**
   * Full cost for a shipment with a given carrier.
   * Includes base rate plus a carrier surcharge.
   */
  calculateShippingCost(shipment: Shipment, carrier: Carrier): number {
    const base = this.calculateBaseRate(shipment.weightKg);
    const surcharge = carrier.baseRate * 1.2;
    return base + surcharge;
  }

  /**
   * Apply a volume discount based on the customer's loyalty tier.
   */
  applyDiscount(cost: number, tier: Customer["tier"]): number {
    if (tier === "gold") return cost * 0.85;
    if (tier === "silver") return cost * 0.92;
    return cost;
  }
}
