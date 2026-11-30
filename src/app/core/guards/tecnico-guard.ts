import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth';

export const tecnicoGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.podeEditarEpis()) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};
