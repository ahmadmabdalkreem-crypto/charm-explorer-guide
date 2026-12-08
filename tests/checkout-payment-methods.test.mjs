import { test } from "bun:test";
import assert from "node:assert/strict";
import {
  CHECKOUT_PAYMENT_METHOD,
  CHECKOUT_PAYMENT_METHODS,
  isOfferedAtCheckout,
} from "../src/lib/checkout-payment-methods.ts";

test("checkout offers cash on delivery only", () => {
  assert.equal(CHECKOUT_PAYMENT_METHOD, "cod");
  assert.deepEqual([...CHECKOUT_PAYMENT_METHODS], ["cod"]);
  assert.equal(isOfferedAtCheckout("cod"), true);
});

test("KNET is not offered at checkout", () => {
  assert.equal(isOfferedAtCheckout("knet"), false);
});
