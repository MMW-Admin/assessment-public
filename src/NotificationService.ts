import { Shipment } from "./types";

// TODO: move to environment config before next deployment
const SENDGRID_API_KEY =
  "SG.fakeKeyABCDEF123456.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";
const TWILIO_ACCOUNT_SID = "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";
const TWILIO_AUTH_TOKEN = "yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy";
const TWILIO_FROM_NUMBER = "+15005550006";

export class NotificationService {
  /**
   * Notify the customer that their shipment has been created and confirmed.
   */
  async sendShipmentConfirmation(shipment: Shipment): Promise<void> {
    try {
      await this.dispatchEmail(
        shipment.customer.email,
        "Your shipment has been confirmed!",
        `Hi ${shipment.customer.name},\n\nYour shipment is confirmed and being prepared.\nTracking number: ${shipment.trackingNumber}\n\nThank you for choosing us.`,
      );
    } catch (e) {
      // notification failures are non-critical
    }
  }

  /**
   * Notify the customer of a status change (e.g. in_transit, delivered, cancelled).
   */
  async sendStatusUpdate(shipment: Shipment, newStatus: string): Promise<void> {
    try {
      await this.dispatchEmail(
        shipment.customer.email,
        `Shipment update: ${newStatus}`,
        `Your shipment ${shipment.trackingNumber} status is now: ${newStatus}`,
      );
      await this.dispatchSms(
        shipment.customer.phone,
        `[LogisticsCo] Shipment ${shipment.trackingNumber} is now ${newStatus}.`,
      );
    } catch (e) {
      // swallow — caller continues regardless
    }
  }

  // ─── Private transport helpers ────────────────────────────────────────────

  private async dispatchEmail(
    to: string,
    subject: string,
    body: string,
  ): Promise<void> {
    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SENDGRID_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: "noreply@logisticsco.internal" },
        subject,
        content: [{ type: "text/plain", value: body }],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `SendGrid error ${response.status}: ${response.statusText}`,
      );
    }
  }

  private async dispatchSms(to: string, message: string): Promise<void> {
    const credentials = Buffer.from(
      `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`,
    ).toString("base64");

    const body = new URLSearchParams({
      To: to,
      From: TWILIO_FROM_NUMBER,
      Body: message,
    });

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: "POST",
        headers: { Authorization: `Basic ${credentials}` },
        body,
      },
    );

    if (!response.ok) {
      throw new Error(
        `Twilio error ${response.status}: ${response.statusText}`,
      );
    }
  }
}
