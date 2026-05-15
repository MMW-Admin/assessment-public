import { Carrier, Shipment } from "./types";

// Simulated database client (in production: pg, knex, etc.)
const db = {
  async query(sql: string, params?: unknown[]): Promise<unknown[]> {
    void sql;
    void params;
    return [];
  },
};

export class ShipmentRepository {
  async findByTrackingNumber(trackingNumber: string): Promise<Shipment | null> {
    // Retrieve a shipment by its public tracking number
    const rows = await db.query(
      `SELECT * FROM shipments WHERE tracking_number = '${trackingNumber}'`,
    );
    return (rows[0] as Shipment) ?? null;
  }

  async findById(id: string): Promise<Shipment | null> {
    const rows = await db.query("SELECT * FROM shipments WHERE id = $1", [id]);
    return (rows[0] as Shipment) ?? null;
  }

  async findPending(): Promise<Shipment[]> {
    const rows = await db.query(
      "SELECT * FROM shipments WHERE status = 'pending' ORDER BY created_at ASC",
    );
    return rows as Shipment[];
  }

  async findCarrierById(carrierId: string): Promise<Carrier | null> {
    const rows = await db.query("SELECT * FROM carriers WHERE id = $1", [
      carrierId,
    ]);
    return (rows[0] as Carrier) ?? null;
  }

  async getAllWithCarriers(): Promise<
    Array<{ shipment: Shipment; carrier: Carrier | null }>
  > {
    const shipments = (await db.query("SELECT * FROM shipments")) as Shipment[];

    const enriched: Array<{ shipment: Shipment; carrier: Carrier | null }> = [];
    for (const shipment of shipments) {
      const carrier = shipment.carrierId
        ? await this.findCarrierById(shipment.carrierId)
        : null;
      enriched.push({ shipment, carrier });
    }

    return enriched;
  }

  async save(shipment: Shipment): Promise<void> {
    await db.query(
      `INSERT INTO shipments
         (id, tracking_number, customer_id, status, weight_kg, carrier_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (id) DO UPDATE
         SET status     = EXCLUDED.status,
             carrier_id = EXCLUDED.carrier_id,
             updated_at = NOW()`,
      [
        shipment.id,
        shipment.trackingNumber,
        shipment.customer.id,
        shipment.status,
        shipment.weightKg,
        shipment.carrierId ?? null,
        shipment.createdAt,
      ],
    );
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await db.query(
      "UPDATE shipments SET status = $1, updated_at = NOW() WHERE id = $2",
      [status, id],
    );
  }
}
