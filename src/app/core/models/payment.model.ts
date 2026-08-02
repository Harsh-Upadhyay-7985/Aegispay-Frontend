export interface CreateOrderRequest {
  accountId: string;
  amount: number;
}

/** Checkout parameters handed straight to Razorpay's Checkout.js -- payment-service's
 * own CreateOrderResponse javadoc is explicit about this. */
export interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
}
