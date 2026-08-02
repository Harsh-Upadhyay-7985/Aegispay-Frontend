/** Local-dev constants. Not an environment.ts split -- this is a single-target
 * demo build; revisit if this ever needs a real prod config. */
export const GATEWAY_URL = 'http://localhost:8080';
export const KEYCLOAK_URL = 'http://localhost:8180';
export const KEYCLOAK_REALM = 'securebank';
export const KEYCLOAK_CLIENT_ID = 'gateway-client';

/** Razorpay's publishable Key ID -- meant to ship in client-side code (the
 * matching Key Secret and webhook secret stay backend-only, see
 * payment-service's .env.example). Empty until test-mode keys are supplied;
 * Checkout.js will surface its own "Invalid key" error until then. */
export const RAZORPAY_KEY_ID = '';
