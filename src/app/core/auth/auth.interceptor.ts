import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStore } from './auth.store';

/** Set on the one request that must never carry a bearer token: the login
 * call to Keycloak's own token endpoint (AuthService#login). */
export const SKIP_AUTH_HEADER = new HttpContextToken<boolean>(() => false);

/** Set alongside SKIP_AUTH_HEADER on the login request -- Keycloak's token
 * endpoint returns {error, error_description}, not RFC 9457 ProblemDetail,
 * and a failed login must never be treated as an expired session. LoginPage
 * handles its own error message instead of the global errorInterceptor. */
export const SKIP_ERROR_HANDLING = new HttpContextToken<boolean>(() => false);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_AUTH_HEADER)) {
    return next(req);
  }
  const token = inject(AuthStore).accessToken();
  if (!token) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
