import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';

import { AuthService } from '../../shared/services/auth';
import { EpiService } from '../../shared/services/epi';
import { EstoqueService } from '../../shared/services/estoque';
import { MovimentacaoEpiService } from '../../shared/services/movimentacao-epi';
import { TreinamentoService } from '../../shared/services/treinamento';
import { Relatorio } from './relatorio';

describe('Relatorio', () => {
  let perfil: 'Administrador' | 'RH' | 'Técnico de Segurança' = 'RH';
  let componente: Relatorio;
  const navegar = vi.fn(() => Promise.resolve(true));

  beforeEach(async () => {
    perfil = 'RH';
    await TestBed.configureTestingModule({
      imports: [Relatorio],
      providers: [
        {
          provide: AuthService,
          useValue: {
            ehAdministrador: () => perfil === 'Administrador',
            ehRH: () => perfil === 'RH',
            ehTecnicoSeguranca: () => perfil === 'Técnico de Segurança',
            podeVerRelatoriosDePessoas: () => perfil === 'Administrador' || perfil === 'RH',
            podeVerRelatoriosDeSeguranca: () => perfil === 'Administrador' || perfil === 'Técnico de Segurança'
          }
        },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: of(convertToParamMap({ tab: 'movimentacoes' })) }
        },
        { provide: Router, useValue: { navigate: navegar } },
        { provide: EpiService, useValue: { listar: () => of([]) } },
        { provide: EstoqueService, useValue: { listar: () => of([]) } },
        { provide: MovimentacaoEpiService, useValue: { listar: () => of([]) } },
        { provide: TreinamentoService, useValue: { listar: () => of([]) } }
      ]
    }).compileComponents();

    componente = TestBed.createComponent(Relatorio).componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('allows RH to consult every report tab', () => {
    expect(componente.tabPermitida('movimentacoes')).toBe(true);
    expect(componente.tabPermitida('treinamentos')).toBe(true);
    expect(componente.tabPermitida('epis')).toBe(false);
    expect(componente.tabPermitida('estoque')).toBe(false);
  });

  it('allows TST to consult every report tab', () => {
    perfil = 'Técnico de Segurança';

    expect(componente.tabPermitida('epis')).toBe(true);
    expect(componente.tabPermitida('estoque')).toBe(true);
    expect(componente.tabPermitida('movimentacoes')).toBe(true);
    expect(componente.tabPermitida('treinamentos')).toBe(true);
  });

  it('does not navigate RH to a safety-only report', () => {
    componente.selecionarTab('estoque');

    expect(componente.tabAtiva).toBe('movimentacoes');
    expect(navegar).not.toHaveBeenCalled();
  });
});
