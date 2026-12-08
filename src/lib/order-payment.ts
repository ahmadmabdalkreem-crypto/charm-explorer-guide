import { z } from "zod";

export const paymentMethodSchema = z.enum(["cod", "knet"]);
export const paymentStatusSchema = z.enum(["pending", "paid", "failed"]);

export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export function countsTowardSales(order: {
  status: "new" | "processing" | "delivered" | "cancelled";
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
}): boolean {
  if (order.status === "cancelled") return false;
  return order.payment_method === "cod" || order.payment_status === "paid";
}

/**
 * Card orders are stored under the existing `knet` method because the database
 * constraint only allows `cod` and `knet`. The notes marker keeps KNET and
 * international cards distinguishable in the admin and customer views.
 */
export function orderPaymentBrand(order: {
  payment_method: PaymentMethod;
  notes?: string | null;
}): "cod" | "knet" | "card" {
  if (order.payment_method === "cod") return "cod";
  return order.notes?.includes("[CARD]") ? "card" : "knet";
}
