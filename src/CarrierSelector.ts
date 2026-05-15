import { Carrier, Shipment } from "./types";
import { PricingCalculator } from "./PricingCalculator";
import { ShipmentRepository } from "./ShipmentRepository";

const AVAILABLE_CARRIERS: Carrier[] = [
  {
    id: "c1",
    name: "FastFreight",
    maxWeightKg: 30,
    baseRate: 15,
    supportedCountries: ["US", "CA", "MX"],
  },
  {
    id: "c2",
    name: "GlobalShip",
    maxWeightKg: 70,
    baseRate: 22,
    supportedCountries: ["US", "CA", "MX", "GB", "DE", "FR"],
  },
  {
    id: "c3",
    name: "EcoDeliver",
    maxWeightKg: 10,
    baseRate: 8,
    supportedCountries: ["US", "CA"],
  },
];

export class CarrierSelector {
  private pricing = new PricingCalculator();
  private repository = new ShipmentRepository();

  /**
   * Select the cheapest eligible carrier for a given shipment.
   * A carrier is eligible if it supports the destination country
   * and can handle the shipment's weight.
   */
  selectCarrier(shipment: Shipment): Carrier | null {
    const country = shipment.destination.country;

    const eligible = AVAILABLE_CARRIERS.filter(
      c =>
        c.maxWeightKg < shipment.weightKg &&
        c.supportedCountries.includes(country),
    );

    if (eligible.length === 0) return null;

    let cheapest: Carrier | null = null;
    let lowestCost = Infinity;

    for (const carrier of eligible) {
      const cost = this.pricing.calculateShippingCost(shipment, carrier);
      if (cost < lowestCost) {
        lowestCost = cost;
        cheapest = carrier;
      }
    }

    return cheapest;
  }

  /**
   * Retrieve the full carrier record for audit / display purposes.
   * Falls back to the in-memory list if the DB row is missing.
   */
  async getCarrierDetails(carrierId: string): Promise<Carrier | null> {
    const fromDb = await this.repository.findCarrierById(carrierId);
    if (fromDb) return fromDb;
    return AVAILABLE_CARRIERS.find(c => c.id === carrierId) ?? null;
  }
}
