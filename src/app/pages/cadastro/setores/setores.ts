import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { mensagemDeErro } from '../../../shared/api';
import { Setor } from '../../../shared/models/setor.model';
import { SetorService } from '../../../shared/services/setor';

@Component({
  selector: 'app-setores',
  imports: [FormsModule],
  templateUrl: './setores.html',
  styleUrl: './setores.css'
})
export class Setores {
  @Input() somenteLeitura = false;

  setores: Setor[] = [];
  termoBusca = '';
  nome = '';
  setorEmEdicao: Setor | null = null;
  modalAberto = false;
  erroLista = '';
  mensagemErro = '';
  salvando = false;

  constructor(
    private readonly service: SetorService,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.carregar();
  }

  get setoresFiltrados(): Setor[] {
    const termo = this.termoBusca.trim().toLocaleLowerCase();
    return this.setores.filter((setor) =>
      !termo || setor.nome.toLocaleLowerCase().includes(termo)
    );
  }

  private carregar(): void {
    this.service.listar().subscribe({
      next: (setores) => {
        this.setores = setores;
        this.erroLista = '';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.erroLista = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  abrirNovo(): void {
    if (this.somenteLeitura) return;
    this.setorEmEdicao = null;
    this.nome = '';
    this.mensagemErro = '';
    this.modalAberto = true;
  }

  editar(setor: Setor): void {
    if (this.somenteLeitura) return;
    this.setorEmEdicao = setor;
    this.nome = setor.nome;
    this.mensagemErro = '';
    this.modalAberto = true;
  }

  cancelarEdicao(): void {
    this.modalAberto = false;
    this.setorEmEdicao = null;
    this.nome = '';
    this.mensagemErro = '';
  }

  salvar(): void {
    if (this.somenteLeitura) return;
    const nome = this.nome.trim();
    if (!nome) {
      this.mensagemErro = 'Informe o nome do setor.';
      return;
    }
    if (this.salvando) return;

    const requisicao = this.setorEmEdicao
      ? this.service.atualizar(this.setorEmEdicao.id, nome)
      : this.service.criar(nome);
    this.salvando = true;
    this.mensagemErro = '';
    requisicao.subscribe({
      next: () => {
        this.salvando = false;
        this.cancelarEdicao();
        this.carregar();
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.salvando = false;
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  excluir(setor: Setor): void {
    if (this.somenteLeitura || !confirm(`Excluir o setor "${setor.nome}"?`)) return;
    this.erroLista = '';
    this.service.excluir(setor.id).subscribe({
      next: () => this.carregar(),
      error: (erro) => {
        this.erroLista = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }
}
