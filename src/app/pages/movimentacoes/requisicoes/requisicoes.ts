import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { mensagemDeErro } from '../../../shared/api';
import { Colaborador } from '../../../shared/models/colaborador.model';
import { Epi } from '../../../shared/models/epi.model';
import {
  MotivoSolicitacaoEpi,
  NovaSolicitacaoEpi,
  SolicitacaoEpi,
  StatusSolicitacaoEpi
} from '../../../shared/models/solicitacao-epi.model';
import { AuthService } from '../../../shared/services/auth';
import { ColaboradorService } from '../../../shared/services/colaborador';
import { EpiService } from '../../../shared/services/epi';
import { SolicitacaoEpiService } from '../../../shared/services/solicitacao-epi';

@Component({
  selector: 'app-requisicoes',
  imports: [DatePipe, FormsModule],
  templateUrl: './requisicoes.html',
  styleUrl: './requisicoes.css'
})
export class Requisicoes {
  @Input() somenteLeitura = false;

  private readonly motivos: MotivoSolicitacaoEpi[] = [
    'PRIMEIRA_ENTREGA',
    'DESGASTE_NATURAL',
    'DANO_ACIDENTAL',
    'PERDA'
  ];

  termoBusca = '';
  solicitacoes: SolicitacaoEpi[] = [];
  colaboradores: Colaborador[] = [];
  epis: Epi[] = [];
  modalAberto = false;
  modalRecusaAberto = false;
  salvando = false;
  processandoId: number | null = null;
  solicitacaoSelecionadaId: number | null = null;
  solicitacaoParaRecusar: SolicitacaoEpi | null = null;
  justificativaRecusa = '';
  erro = '';
  novaSolicitacao: NovaSolicitacaoEpi = this.formularioVazio();

  constructor(
    private readonly service: SolicitacaoEpiService,
    private readonly colaboradorService: ColaboradorService,
    private readonly epiService: EpiService,
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.carregarSolicitacoes();
    this.carregarOpcoes();
    this.route.queryParamMap.subscribe((params) => {
      const id = Number(params.get('solicitacao'));
      this.solicitacaoSelecionadaId = Number.isInteger(id) && id > 0 ? id : null;
    });
  }

  get motivosSolicitacao(): MotivoSolicitacaoEpi[] {
    return this.motivos;
  }

  get podeCriar(): boolean {
    return !this.somenteLeitura && this.authService.podeCriarSolicitacaoEpi();
  }

  podeAprovarTecnicamente(solicitacao: SolicitacaoEpi): boolean {
    return !this.somenteLeitura &&
      solicitacao.status === 'AGUARDANDO_TST' &&
      this.authService.podeAprovarSolicitacaoEpi();
  }

  podeConfirmarEntrega(solicitacao: SolicitacaoEpi): boolean {
    return !this.somenteLeitura &&
      solicitacao.status === 'APROVADO_TST' &&
      this.authService.podeConfirmarEntregaEpi();
  }

  podeRecusar(solicitacao: SolicitacaoEpi): boolean {
    return !this.somenteLeitura &&
      this.authService.podeRecusarSolicitacaoEpi(solicitacao.status);
  }

  get solicitacoesFiltradas(): SolicitacaoEpi[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();
    return this.solicitacoes.filter((item) => {
      const permitido = this.authService.podeVerSolicitacaoEpi(item.status);
      const correspondeId = this.solicitacaoSelecionadaId === null ||
        item.id === this.solicitacaoSelecionadaId;
      const correspondeBusca = !termo || [
        item.solicitante,
        item.colaborador,
        item.matricula,
        item.setor,
        item.epi,
        item.status
      ].some((valor) => valor?.toLocaleLowerCase().includes(termo));
      return permitido && correspondeId && correspondeBusca;
    });
  }

  descricaoStatus(status: StatusSolicitacaoEpi): string {
    if (status === 'AGUARDANDO_TST') return 'Aguardando aprovação TST';
    if (status === 'APROVADO_TST') return 'Aprovado tecnicamente';
    if (status === 'ENTREGUE') return 'Entregue';
    return 'Recusado';
  }

  abrirNova(): void {
    if (!this.podeCriar) return;
    this.erro = '';
    this.novaSolicitacao = this.formularioVazio();
    this.modalAberto = true;
  }

  fecharModal(): void {
    this.modalAberto = false;
  }

  criar(): void {
    if (!this.podeCriar) return;
    const dados = {
      ...this.novaSolicitacao,
      justificativa: this.novaSolicitacao.justificativa.trim()
    };
    if (!dados.colaboradorId || !dados.epiId || !Number.isInteger(dados.quantidade) ||
        dados.quantidade < 1) {
      this.erro = 'Selecione o colaborador e o EPI, e informe uma quantidade válida.';
      return;
    }
    if (this.salvando) return;

    this.salvando = true;
    this.erro = '';
    this.service.criar(dados).subscribe({
      next: () => {
        this.salvando = false;
        this.modalAberto = false;
        this.carregarSolicitacoes();
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.salvando = false;
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  aprovarTecnicamente(solicitacao: SolicitacaoEpi): void {
    if (!this.podeAprovarTecnicamente(solicitacao)) return;
    this.atualizarStatus(solicitacao, () =>
      this.service.aprovarTecnicamente(solicitacao.id));
  }

  abrirRecusa(solicitacao: SolicitacaoEpi): void {
    if (!this.podeRecusar(solicitacao)) return;
    this.solicitacaoParaRecusar = solicitacao;
    this.justificativaRecusa = '';
    this.erro = '';
    this.modalRecusaAberto = true;
  }

  fecharRecusa(): void {
    this.modalRecusaAberto = false;
    this.solicitacaoParaRecusar = null;
    this.justificativaRecusa = '';
  }

  confirmarEntrega(solicitacao: SolicitacaoEpi): void {
    if (!this.podeConfirmarEntrega(solicitacao)) return;
    this.atualizarStatus(solicitacao, () => this.service.entregar(solicitacao.id));
  }

  confirmarRecusa(): void {
    const solicitacao = this.solicitacaoParaRecusar;
    const justificativa = this.justificativaRecusa.trim();
    if (!solicitacao || !this.podeRecusar(solicitacao)) return;
    if (!justificativa) {
      this.erro = 'Informe a justificativa da recusa.';
      return;
    }

    this.atualizarStatus(solicitacao, () =>
      this.service.rejeitar(solicitacao.id, justificativa));
  }

  private atualizarStatus(
    solicitacao: SolicitacaoEpi,
    requisicao: () => ReturnType<SolicitacaoEpiService['aprovarTecnicamente']>
  ): void {
    if (this.processandoId !== null) return;
    this.processandoId = solicitacao.id;
    this.erro = '';
    requisicao().subscribe({
      next: () => {
        this.processandoId = null;
        this.modalRecusaAberto = false;
        this.solicitacaoParaRecusar = null;
        this.justificativaRecusa = '';
        this.carregarSolicitacoes();
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.processandoId = null;
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  private formularioVazio(): NovaSolicitacaoEpi {
    return {
      colaboradorId: 0,
      epiId: 0,
      quantidade: 1,
      motivo: 'PRIMEIRA_ENTREGA',
      justificativa: '',
      termoAssinado: false
    };
  }

  private carregarSolicitacoes(): void {
    this.service.listar().subscribe({
      next: (dados) => {
        this.solicitacoes = dados;
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  private carregarOpcoes(): void {
    this.colaboradorService.listar().subscribe({
      next: (dados) => {
        this.colaboradores = dados.filter((item) => item.status === 'Ativo');
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
    this.epiService.listar().subscribe({
      next: (dados) => {
        this.epis = dados.filter((item) => item.status === 'Ativo');
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }
}
