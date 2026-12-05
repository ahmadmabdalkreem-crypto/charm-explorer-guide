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
