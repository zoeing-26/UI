import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { throwError, catchError } from 'rxjs';

/** Global HTTP error handler */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      switch (error.status) {
        case 401:
          // Failed login/register is a form error, not an expired session.
          if (!req.url.includes('/auth/login') && !req.url.includes('/auth/register')) {
            // Unauthorized — clear auth state (signals + localStorage) and redirect to home
            auth.logout();
          }
          break;
        case 403:
          console.error('[Error] 403 Forbidden:', req.url);
          break;
        case 404:
          console.error('[Error] 404 Not Found:', req.url);
          break;
        case 500:
        case 502:
        case 503:
          console.error('[Error] Server error:', error.status, req.url);
          break;
        default:
          // navigator is undefined during SSR — guard before checking
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            console.error('[Error] No internet connection');
          }
      }
      return throwError(() => error);
    })
  );
};
