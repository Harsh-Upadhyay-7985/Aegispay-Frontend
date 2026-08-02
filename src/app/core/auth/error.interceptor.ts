import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../services/toast.service';
import { AuthStore } from './auth.store';
import { ProblemDetail } from '../models/problem-detail.model';
import { SKIP_ERROR_HANDLING } from './auth.interceptor';

/**
 * Every AegisPay service returns RFC 9457 application/problem+json on
 * error. 401 clears the session and routes to /session-expired without a
 * toast (the page itself communicates that); everything else surfaces as a
 * toast built from the ProblemDetail's title/detail, then re-throws so a
 * caller can still stop its own loading state.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const authStore = inject(AuthStore);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (req.context.get(SKIP_ERROR_HANDLING)) {
        return throwError(() => error);
      }

      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          authStore.clear();
          sessionStorage.removeItem('aegispay-session');
          router.navigateByUrl('/session-expired');
          return throwError(() => error);
        }

        const problem = error.error as ProblemDetail | null;
        const message = problem?.detail || problem?.title || `Request failed (${error.status}).`;
        toast.danger(message);
      } else {
        toast.danger('Something went wrong. Please try again.');
      }
      return throwError(() => error);
    }),
  );
};
