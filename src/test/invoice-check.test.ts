import { describe, expect, it } from "vitest";
import { invoiceVerdict, parseGatewayInvoice } from "@/lib/invoice-check";

const order = { id: "0b0e4c1a-9f2d-4a57-8c3e-1d2f3a4b5c6d", amountUsd: 28 };
const invoice = { status: "paid", amount: 28, currency: "USD", orderId: "0b0e4c1a9f2d4a578c3e1d2f3a4b5c6d" };

describe("order payment check against the gateway", () => {
  it("marks the order paid when the gateway says paid or overpaid for the same order and amount", () => {
    expect(invoiceVerdict(order, invoice)).toBe("paid");
    expect(invoiceVerdict(order, { ...invoice, status: "overpaid" })).toBe("paid");
  });

  it("keeps waiting while the payment is not fully confirmed", () => {
    expect(invoiceVerdict(order, { ...invoice, status: "pending" })).toBe("wait");
    expect(invoiceVerdict(order, { ...invoice, status: "processing" })).toBe("wait");
    expect(invoiceVerdict(order, { ...invoice, status: "underpaid" })).toBe("wait");
  });

  it("never marks paid for another order, another amount or another currency", () => {
    expect(invoiceVerdict(order, { ...invoice, orderId: "ffff" })).toBe("wait");
    expect(invoiceVerdict(order, { ...invoice, amount: 10 })).toBe("wait");
    expect(invoiceVerdict(order, { ...invoice, currency: "EUR" })).toBe("wait");
  });

  it("expires the order when the gateway says the invoice expired", () => {
    expect(invoiceVerdict(order, { ...invoice, status: "expired" })).toBe("expired");
  });

  it("reads the gateway reply and rejects one with missing fields", () => {
    expect(parseGatewayInvoice({ status: "paid", amount: "28.00", currency: "USD", order_id: "abc" })).toEqual({
      status: "paid",
      amount: 28,
      currency: "USD",
      orderId: "abc",
    });
    expect(parseGatewayInvoice({ status: "paid", amount: "28.00" })).toBeNull();
  });
});
