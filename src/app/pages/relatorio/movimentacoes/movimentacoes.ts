import { DatePipe, DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { mensagemDeErro } from '../../../shared/api';
import {
  MovimentacaoEpi,
  MovimentacaoEpiService
} from '../../../shared/services/movimentacao-epi';
import { baixarCsv, gerarCsv } from '../../../dashboard/dashboard-csv';

@Component({
  selector: 'app-movimentacoes',
  imports: [DatePipe, FormsModule],
  templateUrl: './movimentacoes.html',
  styleUrl: './movimentacoes.css'
})
export class Movimentacoes {
  private readonly documento = inject(DOCUMENT);

  movimentacoes: MovimentacaoEpi[] = [];
  termoBusca = '';
  dataInicio = '';
  dataFim = '';
  erroLista = '';
  erroExportacao = '';

  constructor(
    private readonly service: MovimentacaoEpiService,
    private readonly route: ActivatedRoute,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.route.queryParamMap.subscribe((params) => {
      this.termoBusca = params.get('matricula') ?? '';
    });
    this.carregar();
  }

  get movimentacoesFiltradas(): MovimentacaoEpi[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();
    return this.movimentacoes.filter((item) => {
      const texto = [item.funcionario, item.matricula, item.setor, item.epi, item.tipo]
        .some((valor) => valor?.toLocaleLowerCase().includes(termo));
      return (!termo || texto) &&
        (!this.dataInicio || item.data.slice(0, 10) >= this.dataInicio) &&
        (!this.dataFim || item.data.slice(0, 10) <= this.dataFim);
    });
  }

  exportarCsv(): void {
    const linhas: (string | number | boolean | null)[][] = [
      ['Data', 'Matrícula', 'Colaborador', 'Setor', 'Movimentação', 'EPI', 'Quantidade', 'Troca prevista', 'Motivo', 'Termo assinado', 'Status'],
      ...this.movimentacoesFiltradas.map((item) => [
        item.data,
        item.matricula,
        item.funcionario,
        item.setor,
        item.tipo,
        item.epi,
        item.quantidade,
        item.dataPrevistaTroca ?? '',
        item.motivo ?? '',
        item.termoAssinado ?? false,
        item.status
      ])
    ];
    this.erroExportacao = baixarCsv(
      this.documento,
      gerarCsv(linhas),
      'relatorio-movimentacoes-epi.csv'
    ) ? '' : 'Não foi possível iniciar o download do CSV neste navegador.';
  }

  private carregar(): void {
    this.service.listar().subscribe({
      next: (dados) => {
        this.movimentacoes = dados;
        this.erroLista = '';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erroLista = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }
}
