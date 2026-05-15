# Logistics Platform

Internal microservice for the B2B freight operations team. Handles the full lifecycle of a shipment: creation, carrier assignment, route planning, cost calculation, and customer notifications.

## Domain Overview

### Shipments

A **Shipment** represents a parcel moving from an origin address to a destination address. Each shipment is created for a **Customer** (who has a loyalty tier: standard, silver, or gold), carries a weight in kilograms, and moves through the following statuses:

```
pending → in_transit → delivered
                     ↘ cancelled
```

Shipments are identified externally by a `trackingNumber` (e.g. `TRK-1715000000000`).

### Carriers

The platform works with a fixed set of third-party **Carriers** (e.g. FastFreight, GlobalShip, EcoDeliver). Each carrier has:

- A maximum weight capacity (`maxWeightKg`)
- A set of supported destination countries
- A base rate used to compute surcharges

The **CarrierSelector** filters carriers by eligibility (weight + country) and picks the cheapest option for a given shipment.

### Pricing

The **PricingCalculator** applies a tiered per-kg base rate, adds a carrier-specific surcharge, and applies a loyalty discount based on the customer's tier.

Weight tiers (per kg):

| Tier   | Weight    | Rate     |
| ------ | --------- | -------- |
| Light  | ≤ 5 kg    | $0.89/kg |
| Medium | 5 – 20 kg | $1.45/kg |
| Heavy  | > 20 kg   | $2.10/kg |

### Routing

The **RouteOptimizer** builds a `Route` from an ordered list of city waypoints. A route is composed of sequential **RouteSegments**, each with a distance and estimated travel time. The optimizer scores candidate routes by penalising total distance and long individual legs.

### Notifications

When a shipment is created or changes status, the **NotificationService** dispatches an email via SendGrid and an SMS via Twilio to the customer.

### Batch Processing

`ShipmentService.processAllPending()` is invoked by a scheduler. It fetches all `pending` shipments, assigns a route and carrier to each, transitions them to `in_transit`, and fires a notification.

## Project Structure

```
src/
  types.ts               — domain interfaces and shared types
  ShipmentRepository.ts  — database access layer
  PricingCalculator.ts   — cost calculation
  RouteOptimizer.ts      — route building and scoring
  CarrierSelector.ts     — carrier eligibility and selection
  NotificationService.ts — email and SMS dispatch
  ShipmentService.ts     — orchestrator / public API entry point
```

## Setup

```bash
npm install
npm run typecheck
```

Node ≥ 18 required.
