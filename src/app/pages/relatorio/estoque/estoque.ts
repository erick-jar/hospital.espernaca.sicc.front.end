import { DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { mensagemDeErro } from '../../../shared/api';
import { EstoqueService, ItemEstoque } from '../../../shared/services/estoque';
import { baixarCsv, gerarCsv } from '../../../dashboard/dashboard-csv';

@Component({
  selector: 'app-estoque',
  imports: [FormsModule],
  templateUrl: './estoque.html',
  styleUrl: './estoque.css'
})
export class Estoque {
  private readonly documento = inject(DOCUMENT);

  itens: ItemEstoque[] = [];
  termoBusca = '';
  somenteCriticos = false;
  erroLista = '';
  erroExportacao = '';
  epiIdSelecionado: number | null = null;

  constructor(
    private readonly service: EstoqueService,
    private readonly route: ActivatedRoute,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.route.queryParamMap.subscribe((params) => {
      const epiId = Number(params.get('epi'));
      this.epiIdSelecionado = Number.isInteger(epiId) && epiId > 0 ? epiId : null;
    });
    this.carregar();
  }

  private carregar(): void {
    this.service.listar().subscribe({
      next: (itens) => {
        this.itens = itens;
        this.erroLista = '';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erroLista = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  get itensFiltrados(): ItemEstoque[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();
    return this.itens.filter((item) => {
      const correspondeBusca =
        !termo || [item.codigo, item.nome, item.categoria]
          .some((valor) => valor?.toLocaleLowerCase().includes(termo));
      const correspondeId = this.epiIdSelecionado === null || item.epiId === this.epiIdSelecionado;
      const critico = item.quantidade <= item.minimo;
      return correspondeBusca && correspondeId && (!this.somenteCriticos || critico);
    });
  }

  exportarCsv(): void {
    const linhas: (string | number | boolean)[][] = [
      ['Código', 'EPI', 'Categoria', 'Saldo', 'Estoque mínimo', 'Status', 'Validade'],
      ...this.itensFiltrados.map((item) => [
        item.codigo,
        item.nome,
        item.categoria,
        item.quantidade,
        item.minimo,
        item.quantidade <= item.minimo ? 'Crítico' : item.status,
        item.validade
      ])
    ];
    this.erroExportacao = baixarCsv(
      this.documento,
      gerarCsv(linhas),
      'relatorio-estoque.csv'
    ) ? '' : 'Não foi possível iniciar o download do CSV neste navegador.';
  }
}
