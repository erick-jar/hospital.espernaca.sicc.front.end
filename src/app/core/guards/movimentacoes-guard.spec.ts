import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';

import { AuthService } from '../../shared/services/auth';
import { movimentacoesGuard } from './movimentacoes-guard';

describe('movimentacoesGuard', () => {
  let router: Router;
  let perfil: 'Administrador' | 'RH' | 'Técnico de Segurança' | 'Sem perfil';

  beforeEach(() => {
    perfil = 'RH';
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ehAdministrador: () => perfil === 'Administrador',
            ehRH: () => perfil === 'RH',
            ehTecnicoSeguranca: () => perfil === 'Técnico de Segurança',
            podeEditarEstoque: () => perfil === 'Administrador' || perfil === 'Técnico de Segurança'
          }
        }
      ]
    });
    router = TestBed.inject(Router);
  });

  function ativar(tab: string | null): ReturnType<typeof movimentacoesGuard> {
    const route = {
      queryParamMap: convertToParamMap(tab === null ? {} : { tab })
    } as ActivatedRouteSnapshot;

    return TestBed.runInInjectionContext(() =>
      movimentacoesGuard(route, {} as RouterStateSnapshot)
    );
  }

  it('allows RH to view requests but redirects from stock entry management', () => {
    expect(ativar('requisicoes')).toBe(true);

    const resultado = ativar('entradas');
    expect(resultado instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/movimentacoes?tab=requisicoes');
  });

  it('allows administrators and TST to manage stock entries', () => {
    perfil = 'Administrador';
    expect(ativar('entradas')).toBe(true);

    perfil = 'Técnico de Segurança';
    expect(ativar('entradas')).toBe(true);

    perfil = 'Sem perfil';
    const resultado = ativar('entradas');
    expect(resultado instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/movimentacoes?tab=requisicoes');
  });
});
