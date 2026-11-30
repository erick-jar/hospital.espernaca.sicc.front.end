import {
  Component,
  EventEmitter,
  OnDestroy,
  OnInit,
  Output,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, Observable, of, Subscription, interval, startWith } from 'rxjs';

import { mensagemDeErro } from '../../shared/api';
import { Colaborador } from '../../shared/models/colaborador.model';
import { Epi } from '../../shared/models/epi.model';
import { Funcao } from '../../shared/models/funcao.model';
import { Setor } from '../../shared/models/setor.model';
import { SolicitacaoEpi } from '../../shared/models/solicitacao-epi.model';
import { Treinamento } from '../../shared/models/treinamento.model';
import {
  AuthService,
  UsuarioAutenticado
} from '../../shared/services/auth';
import { ColaboradorService } from '../../shared/services/colaborador';
import { EpiService } from '../../shared/services/epi';
import { FuncaoService } from '../../shared/services/funcao';
import { MovimentacaoEpi, MovimentacaoEpiService } from '../../shared/services/movimentacao-epi';
import { NotificacaoSistema, NotificacaoService } from '../../shared/services/notificacao';
import { SetorService } from '../../shared/services/setor';
import { SolicitacaoEpiService } from '../../shared/services/solicitacao-epi';
import { EstoqueService, MovimentacaoEstoque } from '../../shared/services/estoque';
import { TreinamentoService } from '../../shared/services/treinamento';
import { UsuarioService, UsuarioSistema } from '../../shared/services/usuario';

interface ResultadoBuscaGlobal {
  id: string;
  categoria: string;
  titulo: string;
  detalhe: string;
  url: string;
}

interface DadosConsulta<T> {
  dados: T[];
  erro: string | null;
}

@Component({
  selector: 'app-topbar',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink
  ],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css'
})
export class Topbar implements OnInit, OnDestroy {
  @Output() abrirMenu = new EventEmitter<void>();

  termoBusca = '';
  notificacoes: NotificacaoSistema[] = [];
  errosNotificacao: string[] = [];
  resultadosBusca: ResultadoBuscaGlobal[] = [];
  errosBusca: string[] = [];
  buscando = false;
  buscaExecutada = false;

  menuPerfilAberto = signal(false);
  painelNotificacoesAberto = signal(false);
  painelBuscaAberto = signal(false);
  private readonly inscricoes = new Subscription();
  private buscaAtual: Subscription | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private readonly notificacaoService: NotificacaoService,
    private readonly colaboradorService: ColaboradorService,
    private readonly setorService: SetorService,
    private readonly epiService: EpiService,
    private readonly funcaoService: FuncaoService,
    private readonly treinamentoService: TreinamentoService,
    private readonly movimentacaoService: MovimentacaoEpiService,
    private readonly solicitacaoService: SolicitacaoEpiService,
    private readonly estoqueService: EstoqueService,
    private readonly usuarioService: UsuarioService
  ) {}

  ngOnInit(): void {
    this.inscricoes.add(this.notificacaoService.notificacoes$.subscribe((items) => {
      this.notificacoes = items;
    }));
    this.inscricoes.add(this.notificacaoService.erros$.subscribe((errors) => {
      this.errosNotificacao = errors;
    }));
    this.inscricoes.add(interval(120_000).pipe(startWith(0)).subscribe(() => {
      this.notificacaoService.carregar();
    }));
  }

  ngOnDestroy(): void {
    this.inscricoes.unsubscribe();
    this.buscaAtual?.unsubscribe();
  }

  get notificacoesNaoLidas(): number {
    return this.notificacoes.filter((item) => !item.lida).length;
  }

  solicitarAberturaMenu(): void {
    this.abrirMenu.emit();
  }

  obterUsuario(): UsuarioAutenticado | null {
    return this.authService.obterUsuarioAtual();
  }

  ehAdministrador(): boolean {
    return this.authService.podeAcessarConfiguracoes();
  }

  alternarMenuPerfil(): void {
    this.menuPerfilAberto.update(
      (menuAberto) => !menuAberto
    );
  }

  fecharMenuPerfil(): void {
    this.menuPerfilAberto.set(false);
  }

  alternarPainelNotificacoes(): void {
    this.painelNotificacoesAberto.update((aberto) => !aberto);
  }

  abrirNotificacao(notificacao: NotificacaoSistema): void {
    this.notificacaoService.marcarComoLida(notificacao.id);
    this.painelNotificacoesAberto.set(false);
    this.router.navigateByUrl(notificacao.url);
  }

  marcarNotificacaoComoLida(event: MouseEvent, notificacao: NotificacaoSistema): void {
    event.stopPropagation();
    this.notificacaoService.marcarComoLida(notificacao.id);
  }

  marcarTodasComoLidas(): void {
    this.notificacaoService.marcarTodasComoLidas();
  }

  logout(): void {
    this.authService.logout();
    this.menuPerfilAberto.set(false);
    this.router.navigate(['/']);
  }

  buscar(): void {
    const termo = this.normalizar(this.termoBusca);
    if (termo.length < 2) {
      this.resultadosBusca = [];
      this.errosBusca = ['Digite pelo menos 2 caracteres para pesquisar.'];
      this.buscaExecutada = true;
      this.painelBuscaAberto.set(true);
      return;
    }

    this.buscaAtual?.unsubscribe();
    this.buscando = true;
    this.buscaExecutada = true;
    this.painelBuscaAberto.set(true);
    this.resultadosBusca = [];
    this.errosBusca = [];

    this.buscaAtual = forkJoin({
      colaboradores: this.consultar('Colaboradores', this.colaboradorService.listar()),
      setores: this.consultar('Setores', this.setorService.listar()),
      epis: this.consultar('EPIs', this.epiService.listar()),
      funcoes: this.consultar('Funções', this.funcaoService.listar()),
      treinamentos: this.consultar('Treinamentos', this.treinamentoService.listar()),
      movimentacoes: this.consultar('Movimentações', this.movimentacaoService.listar()),
      solicitacoes: this.authService.podeConsultarMovimentacoes()
        ? this.consultar('Solicitações', this.solicitacaoService.listar())
        : of({ dados: [], erro: null } as DadosConsulta<SolicitacaoEpi>),
      estoque: this.authService.podeVerRelatoriosDeSeguranca()
        ? this.consultar('Estoque', this.estoqueService.historico())
        : of({ dados: [], erro: null } as DadosConsulta<MovimentacaoEstoque>),
      usuarios: this.authService.podeAcessarUsuarios()
        ? this.consultar('Usuários', this.usuarioService.listar())
        : of({ dados: [], erro: null } as DadosConsulta<UsuarioSistema>)
    }).subscribe({
      next: (dados) => {
        this.resultadosBusca = this.montarResultados(termo, dados);
        this.errosBusca = Object.values(dados)
          .map((resultado) => resultado.erro)
          .filter((erro): erro is string => erro !== null);
        this.buscando = false;
      },
      error: (erro: unknown) => {
        this.errosBusca = [mensagemDeErro(erro)];
        this.buscando = false;
      }
    });
  }

  abrirResultado(resultado: ResultadoBuscaGlobal): void {
    this.painelBuscaAberto.set(false);
    this.router.navigateByUrl(resultado.url);
  }

  fecharBusca(): void {
    this.painelBuscaAberto.set(false);
  }

  private consultar<T>(recurso: string, requisicao: Observable<T[]>): Observable<DadosConsulta<T>> {
    return requisicao.pipe(
      map((dados) => ({ dados, erro: null })),
      catchError((erro: unknown) => of({
        dados: [],
        erro: `${recurso}: ${mensagemDeErro(erro)}`
      }))
    );
  }

  private montarResultados(
    termo: string,
    dados: {
      colaboradores: DadosConsulta<Colaborador>;
      setores: DadosConsulta<Setor>;
      epis: DadosConsulta<Epi>;
      funcoes: DadosConsulta<Funcao>;
      treinamentos: DadosConsulta<Treinamento>;
      movimentacoes: DadosConsulta<MovimentacaoEpi>;
      solicitacoes: DadosConsulta<SolicitacaoEpi>;
      estoque: DadosConsulta<MovimentacaoEstoque>;
      usuarios: DadosConsulta<UsuarioSistema>;
    }
  ): ResultadoBuscaGlobal[] {
    const resultados: ResultadoBuscaGlobal[] = [];
    const adicionar = (
      id: string,
      categoria: string,
      titulo: string,
      detalhe: string,
      url: string,
      campos: unknown[]
    ): void => {
      if (this.corresponde(termo, campos)) {
        resultados.push({ id, categoria, titulo, detalhe, url });
      }
    };

    adicionar('pagina-dashboard', 'Página', 'Dashboard', 'Visão geral do sistema', '/dashboard', ['dashboard']);
    adicionar('pagina-cadastros', 'Página', 'Cadastros', 'Colaboradores, setores, EPIs, funções e treinamentos', '/cadastro', ['cadastro', 'cadastros']);
    adicionar('pagina-movimentacoes', 'Página', 'Movimentações', 'Requisições, entregas e entradas de estoque', '/movimentacoes', ['movimentações', 'movimentacoes', 'requisições', 'requisicoes', 'entregas']);
    adicionar('pagina-relatorios', 'Página', 'Relatórios', 'Consultas e exportação de dados', '/relatorio', ['relatórios', 'relatorios']);
    if (this.authService.podeAcessarConfiguracoes()) {
      adicionar('pagina-configuracoes', 'Página', 'Configurações', 'Usuários e parâmetros do sistema', '/configuracoes', ['configurações', 'configuracoes']);
    }

    for (const item of dados.colaboradores.dados) {
      adicionar(
        `colaborador-${item.id}`, 'Colaborador', item.nome,
        `${item.matricula} · ${item.setor} · ${item.funcao}`,
        `/cadastro?tab=colaboradores`,
        [item.nome, item.matricula, item.setor, item.funcao, item.cpf]
      );
    }
    for (const item of dados.setores.dados) {
      adicionar(`setor-${item.id}`, 'Setor', item.nome, 'Cadastro de setores', '/cadastro?tab=setores', [item.nome]);
    }
    for (const item of dados.epis.dados) {
      adicionar(
        `epi-${item.id}`, 'EPI', item.nome,
        `${item.codigo} · CA ${item.ca} · ${item.categoria}`,
        `/cadastro?tab=epis`,
        [item.nome, item.codigo, item.ca, item.categoria, item.descricao, item.fabricante]
      );
    }
    for (const item of dados.funcoes.dados) {
      adicionar(
        `funcao-${item.id}`, 'Função', item.nome,
        `${item.setor} · ${item.grauRisco}`,
        `/cadastro?tab=funcoes`,
        [item.nome, item.setor, item.descricao, item.grauRisco, ...item.episObrigatorios, ...item.treinamentosObrigatorios]
      );
    }
    for (const item of dados.treinamentos.dados) {
      adicionar(
        `treinamento-${item.id}`, 'Treinamento', item.titulo,
        `${item.norma ?? 'Sem norma'} · ${item.status} · ${item.instrutor ?? 'Sem instrutor'}`,
        `/cadastro?tab=treinamentos`,
        [item.titulo, item.norma, item.instrutor, item.local, item.status,
          ...item.participantes.flatMap((participante) => [participante.nome, participante.setor])]
      );
    }
    for (const item of dados.movimentacoes.dados) {
      adicionar(
        `movimentacao-${item.id}`, 'Movimentação', `${item.tipo} · ${item.funcionario}`,
        `${item.epi} · ${item.setor} · ${item.status}`,
        `/relatorio?tab=movimentacoes`,
        [item.tipo, item.funcionario, item.matricula, item.setor, item.epi, item.motivo, item.status, item.registradoPor]
      );
    }
    for (const item of dados.solicitacoes.dados) {
      if (!this.authService.podeVerSolicitacaoEpi(item.status)) continue;
      adicionar(
        `solicitacao-${item.id}`, 'Requisição', `${item.epi} · ${item.colaborador}`,
        `Solicitação #${item.id} · ${item.status} · quantidade ${item.quantidade}`,
        `/movimentacoes?tab=requisicoes&solicitacao=${item.id}`,
        [item.epi, item.colaborador, item.matricula, item.setor, item.motivo, item.status, item.justificativa, item.solicitante]
      );
    }
    for (const item of dados.estoque.dados) {
      adicionar(
        `estoque-${item.id}`, 'Entrada de estoque', item.epi,
        `${item.tipo} · quantidade ${item.quantidade} · ${item.responsavel}`,
        `/relatorio?tab=estoque`,
        [item.epi, item.tipo, item.responsavel, item.observacao]
      );
    }
    for (const item of dados.usuarios.dados) {
      adicionar(
        `usuario-${item.id}`, 'Usuário', item.nome,
        `${item.email} · ${item.matricula} · ${item.perfil}`,
        `/configuracoes`,
        [item.nome, item.email, item.matricula, item.perfil]
      );
    }

    return resultados.slice(0, 40);
  }

  private corresponde(termo: string, campos: unknown[]): boolean {
    return campos.some((campo) => this.normalizar(String(campo ?? '')).includes(termo));
  }

  private normalizar(valor: string): string {
    return valor
      .trim()
      .toLocaleLowerCase('pt-BR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
}