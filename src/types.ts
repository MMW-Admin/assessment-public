// ─── Domain Types ────────────────────────────────────────────────────────────

export type ShipmentStatus =
  | "pending"
  | "in_transit"
  | "delivered"
  | "cancelled";

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: "standard" | "silver" | "gold";
}

export interface Address {
  street: string;
  city: string;
  region: string;
  country: string;
  postalCode: string;
}

export interface Carrier {
  id: string;
  name: string;
  maxWeightKg: number;
  baseRate: number;
  supportedCountries: string[];
}

export interface RouteSegment {
  from: string;
  to: string;
  distanceKm: number;
  estimatedHours: number;
}

export interface Route {
  id: string;
  segments: RouteSegment[];
  totalDistanceKm: number;
  estimatedDeliveryHours: number;
}

export interface TrackingEvent {
  shipmentId: string;
  timestamp: Date;
  status: ShipmentStatus;
  location: string;
  notes?: string;
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  customer: Customer;
  origin: Address;
  destination: Address;
  weightKg: number;
  status: ShipmentStatus;
  carrierId?: string;
  route?: Route;
  totalCost?: number;
  createdAt: Date;
  updatedAt: Date;
}

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CreateShipmentDto {
  customer: Customer;
  origin: Address;
  destination: Address;
  weightKg: number;
}
