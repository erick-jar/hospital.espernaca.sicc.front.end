import { DatePipe, DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { mensagemDeErro } from '../../../shared/api';
import { Epi } from '../../../shared/models/epi.model';
import { EpiService } from '../../../shared/services/epi';
import { baixarCsv, gerarCsv } from '../../../dashboard/dashboard-csv';

type FiltroValidade = 'TODOS' | 'VENCIDOS' | 'A_VENCER' | 'VALIDOS';

@Component({
  selector: 'app-epis',
  imports: [DatePipe, FormsModule],
  templateUrl: './epis.html',
  styleUrl: './epis.css'
})
export class Epis {
  private readonly documento = inject(DOCUMENT);

  epis: Epi[] = [];
  termoBusca = '';
  filtroValidade: FiltroValidade = 'TODOS';
  erroLista = '';
  erroExportacao = '';
  epiIdSelecionado: number | null = null;

  constructor(
    private readonly epiService: EpiService,
    private readonly route: ActivatedRoute,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.route.queryParamMap.subscribe((params) => {
      const epiId = Number(params.get('epi'));
      this.epiIdSelecionado = Number.isInteger(epiId) && epiId > 0 ? epiId : null;
    });
    this.epiService.listar().subscribe({
      next: (epis) => {
        this.epis = epis;
        this.erroLista = '';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erroLista = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  get episFiltrados(): Epi[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();

    return this.epis.filter((epi) => {
      const correspondeBusca =
        !termo ||
        [epi.codigo, epi.nome, epi.ca, epi.fabricante, epi.categoria]
          .some((valor) => valor?.toLocaleLowerCase().includes(termo));
      const correspondeId = this.epiIdSelecionado === null || epi.id === this.epiIdSelecionado;
      const diasRestantes = this.diasAteValidade(epi.validade);
      const correspondeValidade =
        this.filtroValidade === 'TODOS' ||
        (this.filtroValidade === 'VENCIDOS' && diasRestantes < 0) ||
        (this.filtroValidade === 'A_VENCER' && diasRestantes >= 0 && diasRestantes <= 30) ||
        (this.filtroValidade === 'VALIDOS' && diasRestantes > 30);

      return correspondeBusca && correspondeValidade && correspondeId;
    });
  }

  exportarCsv(): void {
    const linhas: (string | number | null)[][] = [
      ['Código', 'EPI', 'CA', 'Validade do CA', 'Fabricante', 'Categoria', 'Unidade', 'Dias até vencimento'],
      ...this.episFiltrados.map((epi) => [
        epi.codigo,
        epi.nome,
        epi.ca,
        epi.validade,
        epi.fabricante,
        epi.categoria,
        epi.unidadeMedida ?? 'UNIDADE',
        this.diasAteValidade(epi.validade)
      ])
    ];

    this.erroExportacao = baixarCsv(
      this.documento,
      gerarCsv(linhas),
      'relatorio-epis.csv'
    ) ? '' : 'Não foi possível iniciar o download do CSV neste navegador.';
  }

  private diasAteValidade(data: string): number {
    const [ano, mes, dia] = data.slice(0, 10).split('-').map(Number);
    const agora = new Date();
    const validade = Date.UTC(ano, mes - 1, dia);
    const hoje = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return Math.round((validade - hoje) / 86_400_000);
  }
}
