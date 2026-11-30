import { DatePipe, DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { mensagemDeErro } from '../../../shared/api';
import { Treinamento } from '../../../shared/models/treinamento.model';
import { TreinamentoService } from '../../../shared/services/treinamento';
import { baixarCsv, gerarCsv } from '../../../dashboard/dashboard-csv';

type FiltroValidade = 'TODOS' | 'VENCIDOS' | 'A_VENCER' | 'VALIDOS';

@Component({
  selector: 'app-treinamentos',
  imports: [DatePipe, FormsModule],
  templateUrl: './treinamentos.html',
  styleUrl: './treinamentos.css'
})
export class TreinamentosRelatorio {
  private readonly documento = inject(DOCUMENT);

  treinamentos: Treinamento[] = [];
  termoBusca = '';
  filtroValidade: FiltroValidade = 'TODOS';
  erroLista = '';
  erroExportacao = '';
  treinamentoIdSelecionado: number | null = null;

  constructor(
    private readonly service: TreinamentoService,
    private readonly route: ActivatedRoute,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.route.queryParamMap.subscribe((params) => {
      const id = Number(params.get('treinamento'));
      this.treinamentoIdSelecionado = Number.isInteger(id) && id > 0 ? id : null;
    });
    this.service.listar().subscribe({
      next: (dados) => {
        this.treinamentos = dados;
        this.erroLista = '';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erroLista = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  get treinamentosFiltrados(): Treinamento[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();
    return this.treinamentos.filter((item) => {
      const correspondeId = this.treinamentoIdSelecionado === null ||
        item.id === this.treinamentoIdSelecionado;
      const correspondeBusca = !termo ||
        [item.titulo, item.norma, item.instrutor, item.local]
          .some((valor) => valor?.toLocaleLowerCase().includes(termo));
      const dias = item.dataValidade ? this.diasAteValidade(item.dataValidade) : null;
      const correspondeValidade =
        this.filtroValidade === 'TODOS' ||
        (this.filtroValidade === 'VENCIDOS' &&
          (item.status === 'Vencido' || (dias !== null && dias < 0))) ||
        (this.filtroValidade === 'A_VENCER' && dias !== null && dias >= 0 && dias <= 30) ||
        (this.filtroValidade === 'VALIDOS' && dias !== null && dias > 30);
      return correspondeBusca && correspondeValidade && correspondeId;
    });
  }

  exportarCsv(): void {
    const linhas: (string | number)[][] = [
      ['Norma', 'Treinamento', 'Instrutor', 'Local', 'Data de realização', 'Validade', 'Status'],
      ...this.treinamentosFiltrados.map((item) => [
        item.norma ?? '',
        item.titulo,
        item.instrutor ?? '',
        item.local ?? '',
        item.dataRealizacao ?? '',
        item.dataValidade ?? '',
        item.status
      ])
    ];
    this.erroExportacao = baixarCsv(
      this.documento,
      gerarCsv(linhas),
      'relatorio-treinamentos.csv'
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
