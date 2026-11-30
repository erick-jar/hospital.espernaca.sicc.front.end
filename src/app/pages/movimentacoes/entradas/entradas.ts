import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { mensagemDeErro } from '../../../shared/api';
import { AuthService } from '../../../shared/services/auth';
import { ItemEstoque, EstoqueService } from '../../../shared/services/estoque';

@Component({
  selector: 'app-entradas-estoque',
  imports: [FormsModule],
  templateUrl: './entradas.html',
  styleUrl: './entradas.css'
})
export class EntradasEstoque {
  @Input() somenteLeitura = false;

  itens: ItemEstoque[] = [];
  termoBusca = '';
  modalAberto = false;
  epiId: number | null = null;
  quantidade = 1;
  responsavel = '';
  erro = '';
  salvando = false;

  constructor(
    private readonly service: EstoqueService,
    private readonly authService: AuthService,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.responsavel = this.authService.obterUsuarioAtual()?.nome ?? '';
    this.carregar();
  }

  get itensFiltrados(): ItemEstoque[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();
    return this.itens.filter((item) =>
      !termo || [item.codigo, item.nome, item.categoria]
        .some((value) => value?.toLocaleLowerCase().includes(termo))
    );
  }

  abrirNovaEntrada(epiId?: number): void {
    if (this.somenteLeitura || !this.authService.podeEditarEstoque()) return;
    this.epiId = epiId ?? null;
    this.quantidade = 1;
    this.erro = '';
    this.modalAberto = true;
  }

  registrar(): void {
    if (this.somenteLeitura || !this.authService.podeEditarEstoque()) return;
    if (!this.epiId || !Number.isInteger(this.quantidade) || this.quantidade < 1 ||
        !this.responsavel.trim()) {
      this.erro = 'Selecione um EPI, informe uma quantidade válida e o responsável.';
      return;
    }
    if (this.salvando) return;

    this.salvando = true;
    this.erro = '';
    this.service.registrar({
      epiId: this.epiId,
      tipo: 'Entrada',
      quantidade: this.quantidade,
      responsavel: this.responsavel.trim()
    }).subscribe({
      next: () => {
        this.salvando = false;
        this.modalAberto = false;
        this.carregar();
      },
      error: (erro) => {
        this.salvando = false;
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  private carregar(): void {
    this.service.listar().subscribe({
      next: (itens) => {
        this.itens = itens;
        this.erro = '';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }
}
