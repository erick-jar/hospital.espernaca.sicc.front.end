import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../../shared/services/auth';

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.podeAcessarConfiguracoes()) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);

};
