import { Component, DestroyRef, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';

import { mensagemDeErro } from '../shared/api';
import { Colaborador } from '../shared/models/colaborador.model';
import { Epi } from '../shared/models/epi.model';
import { Setor } from '../shared/models/setor.model';
import { Treinamento } from '../shared/models/treinamento.model';
import { AuthService } from '../shared/services/auth';
import { ColaboradorService } from '../shared/services/colaborador';
import { EpiService } from '../shared/services/epi';
import { MovimentacaoEpi, MovimentacaoEpiService } from '../shared/services/movimentacao-epi';
import { SetorService } from '../shared/services/setor';
import { TreinamentoService } from '../shared/services/treinamento';

interface ResumoCard {
  titulo: string;
  valor: number;
  detalhe: string;
  icone: string;
  cor: 'azul' | 'verde' | 'amarelo' | 'vermelho';
  rota: string;
  aba: string;
}

interface CadastroRecente {
  id: string;
  nome: string;
  tipo: string;
  rota: string;
  aba: string;
  ordem: number;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  readonly colaboradores = signal<Colaborador[]>([]);
  readonly setores = signal<Setor[]>([]);
  readonly epis = signal<Epi[]>([]);
  readonly treinamentos = signal<Treinamento[]>([]);
  readonly movimentacoes = signal<MovimentacaoEpi[]>([]);
  readonly erros = signal<string[]>([]);
  readonly carregando = signal(true);

  readonly ehAdmin: boolean;
  readonly ehRh: boolean;
  readonly ehTst: boolean;

  private requisicoesPendentes = 5;

  constructor(
    authService: AuthService,
    colaboradorService: ColaboradorService,
    setorService: SetorService,
    epiService: EpiService,
    treinamentoService: TreinamentoService,
    movimentacaoService: MovimentacaoEpiService,
    private readonly destroyRef: DestroyRef
  ) {
    this.ehAdmin = authService.ehAdministrador();
    this.ehRh = authService.ehRH();
    this.ehTst = authService.ehTecnicoSeguranca();

    this.carregarLista(colaboradorService.listar(), 'Colaboradores', this.colaboradores);
    this.carregarLista(setorService.listar(), 'Setores', this.setores);
    this.carregarLista(epiService.listar(), 'EPIs', this.epis);
    this.carregarLista(treinamentoService.listar(), 'Treinamentos', this.treinamentos);
    this.carregarLista(movimentacaoService.listar(), 'Movimentações', this.movimentacoes);
  }

  get cards(): ResumoCard[] {
    if (this.ehAdmin) {
      return [
        {
          titulo: 'Colaboradores ativos',
          valor: this.colaboradoresAtivos.length,
          detalhe: 'Consultar cadastro',
          icone: 'bi-people',
          cor: 'azul',
          rota: '/cadastro',
          aba: 'colaboradores'
        },
        {
          titulo: 'EPIs cadastrados',
          valor: this.epis().length,
          detalhe: `${this.episEmAlerta.length} com alerta`,
          icone: 'bi-shield-check',
          cor: 'verde',
          rota: '/cadastro',
          aba: 'epis'
        },
        {
          titulo: 'Treinamentos pendentes',
          valor: this.treinamentosPendentes.length,
          detalhe: 'Agendados ou vencidos',
          icone: 'bi-mortarboard',
          cor: 'amarelo',
          rota: '/cadastro',
          aba: 'treinamentos'
        },
        {
          titulo: 'Movimentações de EPI',
          valor: this.movimentacoes().length,
          detalhe: 'Consultar operações',
          icone: 'bi-arrow-left-right',
          cor: 'vermelho',
          rota: '/movimentacoes',
          aba: 'requisicoes'
        }
      ];
    }

    if (this.ehRh) {
      return [
        {
          titulo: 'Colaboradores ativos',
          valor: this.colaboradoresAtivos.length,
          detalhe: 'Consultar colaboradores',
          icone: 'bi-people',
          cor: 'azul',
          rota: '/cadastro',
          aba: 'colaboradores'
        },
        {
          titulo: 'Setores',
          valor: this.setores().length,
          detalhe: 'Gerenciar setores',
          icone: 'bi-building',
          cor: 'verde',
          rota: '/cadastro',
          aba: 'setores'
        },
        {
          titulo: 'Cadastros recentes',
          valor: this.cadastrosRecentes.length,
          detalhe: 'Ver registros recentes',
          icone: 'bi-clock-history',
          cor: 'azul',
          rota: '/cadastro',
          aba: 'colaboradores'
        },
        {
          titulo: 'Treinamentos pendentes',
          valor: this.treinamentosPendentes.length,
          detalhe: 'Agendados ou vencidos',
          icone: 'bi-mortarboard',
          cor: 'amarelo',
          rota: '/cadastro',
          aba: 'treinamentos'
        }
      ];
    }

    return [
      {
        titulo: 'EPIs com alerta',
        valor: this.episEmAlerta.length,
        detalhe: 'Estoque baixo ou validade próxima',
        icone: 'bi-shield-exclamation',
        cor: 'vermelho',
        rota: '/relatorio',
        aba: 'estoque'
      },
      {
        titulo: 'Treinamentos pendentes',
        valor: this.treinamentosPendentes.length,
        detalhe: 'Vencidos ou agendados',
        icone: 'bi-mortarboard',
        cor: 'amarelo',
        rota: '/cadastro',
        aba: 'treinamentos'
      },
      {
        titulo: 'Movimentações de EPI',
        valor: this.movimentacoes().length,
        detalhe: 'Consultar entregas e trocas',
        icone: 'bi-arrow-left-right',
        cor: 'azul',
        rota: '/relatorio',
        aba: 'movimentacoes'
      }
    ];
  }

  get colaboradoresAtivos(): Colaborador[] {
    return this.colaboradores().filter((colaborador) => colaborador.status === 'Ativo');
  }

  get episEmAlerta(): Epi[] {
    const limiteValidade = this.dataIsoComDiasDeDiferenca(30);

    return this.epis()
      .filter((epi) => {
        if (epi.status !== 'Ativo') return false;
        const estoqueBaixo = epi.quantidadeEstoque !== undefined &&
          epi.quantidadeEstoque <= epi.estoqueMinimo;
        const validadeProxima = !!epi.validade && epi.validade <= limiteValidade;
        return estoqueBaixo || validadeProxima;
      })
      .sort((a, b) => {
        const estoqueA = a.quantidadeEstoque !== undefined && a.quantidadeEstoque <= a.estoqueMinimo;
        const estoqueB = b.quantidadeEstoque !== undefined && b.quantidadeEstoque <= b.estoqueMinimo;
        return Number(estoqueB) - Number(estoqueA) ||
          (a.validade ?? '').localeCompare(b.validade ?? '');
      });
  }

  get treinamentosPendentes(): Treinamento[] {
    const hoje = this.dataIsoComDiasDeDiferenca(0);

    return this.treinamentos()
      .filter((treinamento) =>
        treinamento.status !== 'Concluído' ||
        (!!treinamento.dataValidade && treinamento.dataValidade < hoje)
      )
      .sort((a, b) =>
        (a.dataValidade ?? a.dataRealizacao ?? '').localeCompare(
          b.dataValidade ?? b.dataRealizacao ?? ''
        )
      );
  }

  get treinamentosVencidosOuAgendados(): Treinamento[] {
    const hoje = this.dataIsoComDiasDeDiferenca(0);

    return this.treinamentos()
      .filter((treinamento) =>
        treinamento.status === 'Agendado' ||
        treinamento.status === 'Vencido' ||
        (!!treinamento.dataValidade && treinamento.dataValidade < hoje)
      )
      .sort((a, b) =>
        (a.dataValidade ?? a.dataRealizacao ?? '').localeCompare(
          b.dataValidade ?? b.dataRealizacao ?? ''
        )
      );
  }

  get cadastrosRecentes(): CadastroRecente[] {
    const colaboradores = [...this.colaboradores()]
      .sort((a, b) => b.id - a.id)
      .slice(0, 2)
      .map((item) => ({
        id: `colaborador-${item.id}`,
        nome: item.nome,
        tipo: 'Colaborador',
        rota: '/cadastro',
        aba: 'colaboradores',
        ordem: item.id
      }));
    const setores = [...this.setores()]
      .sort((a, b) => b.id - a.id)
      .slice(0, 2)
      .map((item) => ({
        id: `setor-${item.id}`,
        nome: item.nome,
        tipo: 'Setor',
        rota: '/cadastro',
        aba: 'setores',
        ordem: item.id
      }));
    const epis = [...this.epis()]
      .sort((a, b) => b.id - a.id)
      .slice(0, 2)
      .map((item) => ({
        id: `epi-${item.id}`,
        nome: item.nome,
        tipo: 'EPI',
        rota: '/cadastro',
        aba: 'epis',
        ordem: item.id
      }));
    const treinamentos = [...this.treinamentos()]
      .filter((item) => item.id !== undefined)
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
      .slice(0, 2)
      .map((item) => ({
        id: `treinamento-${item.id}`,
        nome: item.titulo,
        tipo: 'Treinamento',
        rota: '/cadastro',
        aba: 'treinamentos',
        ordem: item.id ?? 0
      }));

    return [...colaboradores, ...setores, ...epis, ...treinamentos];
  }

  get movimentacoesRecentes(): MovimentacaoEpi[] {
    return [...this.movimentacoes()]
      .sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
      .slice(0, 8);
  }

  formatarData(data: string | null | undefined): string {
    if (!data) return '—';
    const [ano, mes, dia] = data.slice(0, 10).split('-');
    return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
  }

  detalheEpi(epi: Epi): string {
    const detalhes: string[] = [];
    if (epi.quantidadeEstoque !== undefined && epi.quantidadeEstoque <= epi.estoqueMinimo) {
      detalhes.push(`Estoque ${epi.quantidadeEstoque} (mínimo ${epi.estoqueMinimo})`);
    }
    if (epi.validade && epi.validade <= this.dataIsoComDiasDeDiferenca(30)) {
      detalhes.push(`Validade ${this.formatarData(epi.validade)}`);
    }
    return detalhes.join(' · ');
  }

  private carregarLista<T>(
    requisicao: Observable<T[]>,
    recurso: string,
    destino: WritableSignal<T[]>
  ): void {
    requisicao.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (dados) => {
        destino.set(dados);
        this.removerErro(recurso);
        this.finalizarCarregamento();
      },
      error: (erro) => {
        this.erros.update((atuais) => [
          ...atuais.filter((item) => !item.startsWith(`${recurso}:`)),
          `${recurso}: ${mensagemDeErro(erro)}`
        ]);
        this.finalizarCarregamento();
      }
    });
  }

  private removerErro(recurso: string): void {
    this.erros.update((atuais) => atuais.filter((item) => !item.startsWith(`${recurso}:`)));
  }

  private finalizarCarregamento(): void {
    this.requisicoesPendentes -= 1;
    if (this.requisicoesPendentes === 0) this.carregando.set(false);
  }

  private dataIsoComDiasDeDiferenca(dias: number): string {
    const data = new Date();
    data.setHours(12, 0, 0, 0);
    data.setDate(data.getDate() + dias);
    return [
      data.getFullYear(),
      String(data.getMonth() + 1).padStart(2, '0'),
      String(data.getDate()).padStart(2, '0')
    ].join('-');
  }
}
