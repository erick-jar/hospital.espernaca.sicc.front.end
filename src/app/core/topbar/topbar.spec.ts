import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { Topbar } from './topbar';
import { AuthService } from '../../shared/services/auth';
import { ColaboradorService } from '../../shared/services/colaborador';
import { EpiService } from '../../shared/services/epi';
import { EstoqueService } from '../../shared/services/estoque';
import { FuncaoService } from '../../shared/services/funcao';
import { MovimentacaoEpiService } from '../../shared/services/movimentacao-epi';
import { NotificacaoService } from '../../shared/services/notificacao';
import { SetorService } from '../../shared/services/setor';
import { SolicitacaoEpiService } from '../../shared/services/solicitacao-epi';
import { TreinamentoService } from '../../shared/services/treinamento';
import { UsuarioService } from '../../shared/services/usuario';

describe('Topbar', () => {
  let component: Topbar;
  let fixture: ComponentFixture<Topbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Topbar],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            podeAcessarConfiguracoes: () => false,
            podeAcessarUsuarios: () => false,
            podeConsultarMovimentacoes: () => true,
            podeVerRelatoriosDeSeguranca: () => false,
            obterUsuarioAtual: () => null
          }
        },
        { provide: NotificacaoService, useValue: { notificacoes$: of([]), erros$: of([]), carregar: () => undefined } },
        { provide: ColaboradorService, useValue: { listar: () => of([{
          id: 1, nome: 'Ana Costa', matricula: 'MAT-2024', cpf: '123', setor: 'UTI', funcaoId: 1,
          funcao: 'Enfermeira', admissao: '2024-01-01', contato: '', tamanhoCalcado: '', tamanhoLuva: '',
          tamanhoVestimenta: '', turno: 'DIURNO', status: 'Ativo'
        }]) } },
        { provide: SetorService, useValue: { listar: () => of([]) } },
        { provide: EpiService, useValue: { listar: () => of([]) } },
        { provide: EstoqueService, useValue: {} },
        { provide: FuncaoService, useValue: { listar: () => of([]) } },
        { provide: MovimentacaoEpiService, useValue: { listar: () => of([]) } },
        { provide: SolicitacaoEpiService, useValue: { listar: () => of([]) } },
        { provide: TreinamentoService, useValue: { listar: () => of([]) } },
        { provide: UsuarioService, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Topbar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('searches records returned by the system services', () => {
    component.termoBusca = 'mat-2024';
    component.buscar();
    fixture.detectChanges();

    const resultado = component.resultadosBusca.find((item) => item.categoria === 'Colaborador');
    expect(resultado?.titulo).toBe('Ana Costa');
    expect(resultado?.url).toBe('/cadastro?tab=colaboradores');
    expect(fixture.nativeElement.textContent).toContain('Ana Costa');
  });
});
