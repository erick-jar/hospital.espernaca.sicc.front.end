import { Injectable } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  catchError,
  forkJoin,
  of
} from 'rxjs';

import { mensagemDeErro } from '../api';
import { ConfiguracaoSistema } from '../models/configuracao-sistema.model';
import { Epi } from '../models/epi.model';
import { SolicitacaoEpi } from '../models/solicitacao-epi.model';
import { Treinamento } from '../models/treinamento.model';
import { AuthService } from './auth';
import { ConfiguracaoSistemaService } from './configuracao-sistema';
import { EpiService } from './epi';
import { MovimentacaoEpi, MovimentacaoEpiService } from './movimentacao-epi';
import { SolicitacaoEpiService } from './solicitacao-epi';
import { ItemEstoque, EstoqueService } from './estoque';
import { TreinamentoService } from './treinamento';

export interface NotificacaoSistema {
  id: string;
  titulo: string;
  mensagem: string;
  data: string;
  icone: string;
  url: string;
  lida: boolean;
}

const CHAVE_LIDAS = 'sicc.notificacoes.lidas';

const CONFIGURACAO_PADRAO: ConfiguracaoSistema = {
  diasAvisoValidadeCa: 30,
  alertaEstoqueAtivo: true,
  alertaValidadeCaAtivo: true,
  alertaTreinamentoAtivo: true
};

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private readonly notificacoesSubject = new BehaviorSubject<NotificacaoSistema[]>([]);
  private readonly erroSubject = new BehaviorSubject<string[]>([]);

  readonly notificacoes$ = this.notificacoesSubject.asObservable();
  readonly erros$ = this.erroSubject.asObservable();

  constructor(
    private readonly authService: AuthService,
    private readonly configuracaoService: ConfiguracaoSistemaService,
    private readonly epiService: EpiService,
    private readonly movimentacaoService: MovimentacaoEpiService,
    private readonly solicitacaoService: SolicitacaoEpiService,
    private readonly estoqueService: EstoqueService,
    private readonly treinamentoService: TreinamentoService
  ) {}

  carregar(): void {
    const erros: string[] = [];
    const podeVerEstoque = this.authService.podeVerRelatoriosDeSeguranca();
    const requests = this.tentar(this.solicitacaoService.listar(), erros, 'Solicitações', []);
    const epis = this.tentar(this.epiService.listar(), erros, 'EPIs', []);
    const movimentacoes = this.tentar(this.movimentacaoService.listar(), erros, 'Movimentações', []);
    const treinamentos = this.tentar(this.treinamentoService.listar(), erros, 'Treinamentos', []);
    const estoque = podeVerEstoque
      ? this.tentar(this.estoqueService.listar(), erros, 'Estoque', [])
      : of([] as ItemEstoque[]);
    const configuracao = this.tentar(
      this.configuracaoService.obter(),
      erros,
      'Configurações',
      CONFIGURACAO_PADRAO
    );

    forkJoin({ requests, epis, movimentacoes, treinamentos, estoque, configuracao }).subscribe({
      next: (dados) => {
        this.notificacoesSubject.next(
          this.gerarNotificacoes(dados).sort((a, b) => b.data.localeCompare(a.data))
        );
        this.erroSubject.next(erros);
      }
    });
  }

  marcarComoLida(id: string): void {
    const lidas = this.obterIdsLidos();
    lidas.add(id);
    this.salvarIdsLidos(lidas);
    this.aplicarIdsLidos(lidas);
  }

  marcarTodasComoLidas(): void {
    const lidas = this.obterIdsLidos();
    this.notificacoesSubject.value.forEach((item) => lidas.add(item.id));
    this.salvarIdsLidos(lidas);
    this.aplicarIdsLidos(lidas);
  }

  private tentar<T>(
    request: Observable<T>,
    erros: string[],
    nome: string,
    fallback: T
  ): Observable<T> {
    return request.pipe(catchError((erro: unknown) => {
      erros.push(`${nome}: ${mensagemDeErro(erro)}`);
      return of(fallback);
    }));
  }

  private gerarNotificacoes(dados: {
    requests: SolicitacaoEpi[];
    epis: Epi[];
    movimentacoes: MovimentacaoEpi[];
    treinamentos: Treinamento[];
    estoque: ItemEstoque[];
    configuracao: ConfiguracaoSistema;
  }): NotificacaoSistema[] {
    const resultado: NotificacaoSistema[] = [];
    const hoje = this.inicioDoDia(new Date());
    const limiteDias = Math.max(1, dados.configuracao.diasAvisoValidadeCa || 30);

    for (const pedido of dados.requests) {
      const aguardandoTst = pedido.status === 'AGUARDANDO_TST';
      const aguardandoRh = pedido.status === 'APROVADO_TST';
      const visivel = (aguardandoTst && this.authService.podeAprovarSolicitacaoEpi()) ||
        (aguardandoRh && this.authService.podeConfirmarEntregaEpi());
      if (visivel) {
        const aprovada = aguardandoRh;
        resultado.push({
          id: `solicitacao:${pedido.id}:${pedido.status}`,
          titulo: aprovada ? 'Entrega aguardando confirmação' : 'Nova requisição de EPI',
          mensagem: `${pedido.colaborador} — ${pedido.quantidade} ${pedido.epi}.`,
          data: pedido.criadaEm,
          icone: 'bi-clipboard-check',
          url: `/movimentacoes?tab=requisicoes&solicitacao=${pedido.id}`,
          lida: false
        });
      }
    }

    for (const item of dados.movimentacoes) {
      const data = item.data.slice(0, 10);
      const diasDesde = this.diasEntre(hoje, data);
      if (item.status === 'Pendente' || (item.tipo === 'Entrega' && diasDesde >= 0 && diasDesde <= 7)) {
        resultado.push({
          id: `movimentacao:${item.id}`,
          titulo: item.status === 'Pendente' ? 'Entrega pendente' : 'Entrega realizada',
          mensagem: `${item.epi} — ${item.funcionario}, quantidade ${item.quantidade}.`,
          data: item.data,
          icone: 'bi-box-arrow-up',
          url: '/movimentacoes?tab=requisicoes',
          lida: false
        });
      }
    }

    if (dados.configuracao.alertaEstoqueAtivo) {
      for (const item of dados.estoque) {
        if (item.quantidade <= item.minimo) {
          resultado.push({
            id: `estoque:${item.epiId}`,
            titulo: 'Estoque crítico',
            mensagem: `${item.nome}: saldo ${item.quantidade}, mínimo ${item.minimo}.`,
            data: new Date().toISOString(),
            icone: 'bi-exclamation-triangle',
            url: '/movimentacoes?tab=entradas',
            lida: false
          });
        }
      }
    }

    if (dados.configuracao.alertaValidadeCaAtivo) {
      for (const epi of dados.epis) {
        const dias = this.diasEntre(epi.validade, hoje);
        if (dias <= limiteDias) {
          resultado.push({
            id: `ca:${epi.id}`,
            titulo: dias < 0 ? 'CA vencido' : 'CA próximo do vencimento',
            mensagem: `${epi.nome} (CA ${epi.ca}) ${dias < 0 ? `venceu há ${Math.abs(dias)} dia(s)` : `vence em ${dias} dia(s)`}.`,
            data: epi.validade,
            icone: 'bi-shield-exclamation',
            url: `/relatorio?tab=epis&epi=${epi.id}`,
            lida: false
          });
        }
      }
    }

    if (dados.configuracao.alertaTreinamentoAtivo) {
      for (const treinamento of dados.treinamentos) {
        if (!treinamento.dataValidade) continue;
        const dias = this.diasEntre(treinamento.dataValidade, hoje);
        if (treinamento.status === 'Vencido' || dias <= limiteDias) {
          resultado.push({
            id: `treinamento:${treinamento.id ?? treinamento.titulo}`,
            titulo: dias < 0 || treinamento.status === 'Vencido'
              ? 'Treinamento vencido'
              : 'Treinamento próximo do vencimento',
            mensagem: `${treinamento.norma ? `${treinamento.norma} — ` : ''}${treinamento.titulo}.`,
            data: treinamento.dataValidade,
            icone: 'bi-mortarboard',
            url: `/relatorio?tab=treinamentos&treinamento=${treinamento.id ?? ''}`,
            lida: false
          });
        }
      }
    }

    const lidas = this.obterIdsLidos();
    return resultado.map((item) => ({ ...item, lida: lidas.has(item.id) }));
  }

  private inicioDoDia(data: Date): string {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private diasEntre(data: string, referencia: string): number {
    const parse = (valor: string): number => {
      const [ano, mes, dia] = valor.slice(0, 10).split('-').map(Number);
      return Date.UTC(ano, mes - 1, dia);
    };
    return Math.round((parse(data) - parse(referencia)) / 86_400_000);
  }

  private obterIdsLidos(): Set<string> {
    try {
      const armazenadas: unknown = JSON.parse(localStorage.getItem(CHAVE_LIDAS) ?? '[]');
      return Array.isArray(armazenadas)
        ? new Set(armazenadas.filter((id): id is string => typeof id === 'string'))
        : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }

  private salvarIdsLidos(ids: Set<string>): void {
    try {
      localStorage.setItem(CHAVE_LIDAS, JSON.stringify([...ids]));
    } catch {
      this.erroSubject.next(['Não foi possível salvar o estado de leitura das notificações neste navegador.']);
    }
  }

  private aplicarIdsLidos(ids: Set<string>): void {
    this.notificacoesSubject.next(
      this.notificacoesSubject.value.map((item) => ({ ...item, lida: ids.has(item.id) }))
    );
  }
}
