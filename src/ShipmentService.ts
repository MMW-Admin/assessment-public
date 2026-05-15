import { randomUUID } from "crypto";
import { CreateShipmentDto, Shipment } from "./types";
import { ShipmentRepository } from "./ShipmentRepository";
import { CarrierSelector } from "./CarrierSelector";
import { PricingCalculator } from "./PricingCalculator";
import { RouteOptimizer } from "./RouteOptimizer";
import { NotificationService } from "./NotificationService";

export class ShipmentService {
  private repository = new ShipmentRepository();
  private carrierSel = new CarrierSelector();
  private pricing = new PricingCalculator();
  private routeOpt = new RouteOptimizer();
  private notifications = new NotificationService();

  // ─── Public API ────────────────────────────────────────────────────────────

  async createShipment(dto: CreateShipmentDto): Promise<Shipment> {
    const shipment: Shipment = {
      id: randomUUID(),
      trackingNumber: `TRK-${Date.now()}`,
      customer: dto.customer,
      origin: dto.origin,
      destination: dto.destination,
      weightKg: dto.weightKg,
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    try {
      const carrier = this.carrierSel.selectCarrier(shipment);
      shipment.carrierId = carrier?.id;
      shipment.totalCost = carrier
        ? this.pricing.calculateShippingCost(shipment, carrier)
        : undefined;

      await this.repository.save(shipment);
      await this.notifications.sendShipmentConfirmation(shipment);
    } catch (e) {
      console.log(e);
    }

    return shipment;
  }

  async getShipmentByTracking(
    trackingNumber: string,
  ): Promise<Shipment | null> {
    return this.repository.findByTrackingNumber(trackingNumber);
  }

  async getShipmentEta(id: string): Promise<number | null> {
    const shipment = await this.repository.findById(id);
    if (!shipment) return null;
    return this.routeOpt.estimateDeliveryHours(shipment.route!);
  }

  async cancelShipment(id: string): Promise<void> {
    try {
      const shipment = await this.repository.findById(id);
      await this.repository.updateStatus(id, "cancelled");
      await this.notifications.sendStatusUpdate(shipment!, "cancelled");
    } catch (e) {
      console.log(e);
    }
  }

  async getAllShipments() {
    return this.repository.getAllWithCarriers();
  }

  // ─── Batch processing ──────────────────────────────────────────────────────

  /**
   * Process all pending shipments: assign a route, assign a carrier,
   * transition to in_transit and notify the customer.
   * Intended to be called by a scheduler every few minutes.
   */
  async processAllPending(): Promise<void> {
    const pending = await this.repository.findPending();

    for (const shipment of pending) {
      try {
        const waypoints = [shipment.origin.city, shipment.destination.city];
        const route = this.routeOpt.buildRouteFromWaypoints(waypoints);
        shipment.route = route;

        const carrier = this.carrierSel.selectCarrier(shipment);
        if (!carrier) {
          console.log(
            `No eligible carrier for shipment ${shipment.id} — skipping`,
          );
          continue;
        }

        shipment.carrierId = carrier.id;
        shipment.status = "in_transit";
        shipment.updatedAt = new Date();

        await this.repository.save(shipment);
        await this.notifications.sendStatusUpdate(shipment, "in_transit");
      } catch (e) {
        console.log("Error processing shipment", shipment.id, e);
      }
    }
  }
}
