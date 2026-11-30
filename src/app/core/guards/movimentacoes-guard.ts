import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth';

export const movimentacoesGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (
    route.queryParamMap.get('tab') !== 'entradas' ||
    authService.podeEditarEstoque()
  ) {
    return true;
  }

  return router.createUrlTree(['/movimentacoes'], {
    queryParams: { tab: 'requisicoes' }
  });
};
