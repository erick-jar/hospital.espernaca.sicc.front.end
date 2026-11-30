import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';

import { AuthService } from '../../shared/services/auth';
import { MovimentacoesPage } from './movimentacoes';

type PerfilTeste = 'Administrador' | 'RH' | 'Técnico de Segurança';

describe('MovimentacoesPage', () => {
  let perfilAtual: PerfilTeste;
  let componente: MovimentacoesPage;
  let fixture: ComponentFixture<MovimentacoesPage>;

  beforeEach(async () => {
    perfilAtual = 'RH';
    await TestBed.configureTestingModule({
      imports: [MovimentacoesPage],
      providers: [
        {
          provide: AuthService,
          useValue: {
            podeEditarEstoque: () => perfilAtual !== 'RH',
            podeConsultarMovimentacoes: () => true
          }
        },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: of(convertToParamMap({ tab: 'requisicoes' })) }
        },
        { provide: Router, useValue: { navigate: vi.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MovimentacoesPage);
    componente = fixture.componentInstance;
  });

  it('allows RH to view operational data without entering or processing it', () => {
    expect(componente.podeAcessarEntradas()).toBe(false);
    expect(componente.podeConsultarRequisicoes()).toBe(true);
  });

  it('allows TST to manage EPI movements and stock entries', () => {
    perfilAtual = 'Técnico de Segurança';

    expect(componente.podeAcessarEntradas()).toBe(true);
    expect(componente.podeConsultarRequisicoes()).toBe(true);
  });
});
