import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthService } from '../shared/services/auth';
import { ColaboradorService } from '../shared/services/colaborador';
import { EpiService } from '../shared/services/epi';
import { MovimentacaoEpiService } from '../shared/services/movimentacao-epi';
import { SetorService } from '../shared/services/setor';
import { TreinamentoService } from '../shared/services/treinamento';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let perfil: 'Administrador' | 'RH' | 'Técnico de Segurança' = 'Administrador';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ehAdministrador: () => perfil === 'Administrador',
            ehRH: () => perfil === 'RH',
            ehTecnicoSeguranca: () => perfil === 'Técnico de Segurança'
          }
        },
        {
          provide: ColaboradorService,
          useValue: {
            listar: () => of([
              { id: 1, nome: 'Ana Lima', matricula: 'A1', status: 'Ativo' },
              { id: 2, nome: 'João Souza', matricula: 'J2', status: 'Inativo' }
            ])
          }
        },
        { provide: SetorService, useValue: { listar: () => of([{ id: 1, nome: 'UTI' }]) } },
        {
          provide: EpiService,
          useValue: {
            listar: () => of([
              {
                id: 1, nome: 'Luva', codigo: 'E1', ca: '100', validade: '2099-01-01',
                fabricante: 'Fab', categoria: 'Proteção', estoqueMinimo: 5,
                quantidadeEstoque: 3, unidadeMedida: 'PAR', periodicidadeTrocaDias: null,
                descricao: '', status: 'Ativo'
              },
              {
                id: 2, nome: 'Máscara', codigo: 'E2', ca: '200', validade: '2020-01-01',
                fabricante: 'Fab', categoria: 'Proteção', estoqueMinimo: 2,
                quantidadeEstoque: 20, unidadeMedida: 'UNIDADE', periodicidadeTrocaDias: null,
                descricao: '', status: 'Ativo'
              }
            ])
          }
        },
        {
          provide: TreinamentoService,
          useValue: {
            listar: () => of([
              {
                id: 1, titulo: 'NR-32', norma: 'NR-32', status: 'Agendado',
                dataRealizacao: '2099-01-01', dataValidade: '2099-01-01', participantes: []
              },
              {
                id: 2, titulo: 'NR-05', norma: 'NR-05', status: 'Vencido',
                dataRealizacao: '2020-01-01', dataValidade: '2020-01-01', participantes: []
              },
              {
                id: 3, titulo: 'Concluído', status: 'Concluído',
                dataRealizacao: '2020-01-01', dataValidade: '2020-01-01', participantes: []
              }
            ])
          }
        },
        {
          provide: MovimentacaoEpiService,
          useValue: {
            listar: () => of([{
              id: 1, tipo: 'Entrega', funcionario: 'Ana Lima', matricula: 'A1',
              setor: 'UTI', epiId: 1, epi: 'Luva', quantidade: 1, data: '2026-11-30',
              status: 'Concluído', observacoes: null, registradoPor: 'TST'
            }])
          }
        }
      ]
    });
  });

  async function render(perfilLogado: typeof perfil): Promise<HTMLElement> {
    perfil = perfilLogado;
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows all dashboard shortcuts and live records to administrators', async () => {
    const page = await render('Administrador');
    const text = page.textContent ?? '';

    expect(page.querySelectorAll('.summary-card')).toHaveLength(4);
    expect(text).toContain('Colaboradores ativos');
    expect(text).toContain('EPIs cadastrados');
    expect(text).toContain('Treinamentos pendentes');
    expect(text).toContain('Movimentações de EPI');
    expect(text).toContain('Ana Lima');
    expect(text).toContain('Luva');
  });

  it('shows RH collaborators, sectors, recent registrations and pending trainings only', async () => {
    const page = await render('RH');
    const text = page.textContent ?? '';

    expect(text).toContain('Colaboradores ativos');
    expect(text).toContain('Setores');
    expect(text).toContain('Cadastros recentes');
    expect(text).toContain('Treinamentos pendentes');
    expect(text).not.toContain('EPIs com alerta');
    expect(text).not.toContain('Movimentações de EPI');
    expect(page.querySelector('.summary-card strong')?.textContent?.trim()).toBe('1');
  });

  it('shows TST EPI alerts, due trainings and real movements', async () => {
    const page = await render('Técnico de Segurança');
    const text = page.textContent ?? '';

    expect(text).toContain('EPIs com alerta');
    expect(text).toContain('Luva');
    expect(text).toContain('Máscara');
    expect(text).toContain('Treinamentos vencidos ou agendados');
    expect(text).toContain('NR-32');
    expect(text).toContain('NR-05');
    expect(text).toContain('Movimentações de EPI');
    expect(text).toContain('Ana Lima');
    expect(page.querySelectorAll('.summary-card')).toHaveLength(3);
  });
});
