import type { PaymentMethod } from "./order-payment";

/**
 * Cash on delivery is the only payment method offered at checkout. KNET and
 * bank cards are not offered, and no card data is ever collected in the store.
 */
export const CHECKOUT_PAYMENT_METHOD: PaymentMethod = "cod";

export const CHECKOUT_PAYMENT_METHODS: readonly PaymentMethod[] = [CHECKOUT_PAYMENT_METHOD];

export function isOfferedAtCheckout(method: PaymentMethod): boolean {
  return CHECKOUT_PAYMENT_METHODS.includes(method);
}
