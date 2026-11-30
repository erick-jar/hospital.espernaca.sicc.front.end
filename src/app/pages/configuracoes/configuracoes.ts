import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { mensagemDeErro } from '../../shared/api';
import { ConfiguracaoSistema } from '../../shared/models/configuracao-sistema.model';
import { ConfiguracaoSistemaService } from '../../shared/services/configuracao-sistema';
import {
  UsuarioRequest,
  UsuarioService,
  UsuarioSistema
} from '../../shared/services/usuario';

type AbaConfiguracao = 'usuarios' | 'preferencias';

@Component({
  selector: 'app-configuracoes',
  imports: [FormsModule],
  templateUrl: './configuracoes.html',
  styleUrl: './configuracoes.css'
})
export class Configuracoes {
  abaAtiva: AbaConfiguracao = 'usuarios';
  termoBusca = '';
  mensagemSucesso = '';
  mensagemErro = '';
  usuarios: UsuarioSistema[] = [];
  usuarioEditado: UsuarioSistema | null = null;
  modalUsuarioAberto = false;
  salvandoUsuario = false;
  salvandoPreferencias = false;
  formularioUsuario: UsuarioRequest = this.usuarioVazio();
  configuracao: ConfiguracaoSistema = {
    diasAvisoValidadeCa: 30,
    alertaEstoqueAtivo: true,
    alertaValidadeCaAtivo: true,
    alertaTreinamentoAtivo: true
  };
  carregandoConfiguracao = false;

  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly configuracaoService: ConfiguracaoSistemaService,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.carregarUsuarios();
    this.carregarConfiguracao();
  }

  private usuarioVazio(): UsuarioRequest {
    return {
      nome: '',
      email: '',
      matricula: '',
      perfil: 'RH',
      senha: '',
      ativo: true
    };
  }

  private carregarUsuarios(): void {
    this.usuarioService.listar().subscribe({
      next: (usuarios) => {
        this.usuarios = usuarios;
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  private carregarConfiguracao(): void {
    this.carregandoConfiguracao = true;
    this.configuracaoService.obter().subscribe({
      next: (dados) => {
        this.configuracao = dados;
        this.carregandoConfiguracao = false;
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.carregandoConfiguracao = false;
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  alterarAba(aba: AbaConfiguracao): void {
    this.abaAtiva = aba;
    this.mensagemSucesso = '';
    this.mensagemErro = '';
  }

  usuariosFiltrados(): UsuarioSistema[] {
    const busca = this.termoBusca.trim().toLowerCase();
    if (!busca) return this.usuarios;
    return this.usuarios.filter((usuario) =>
      usuario.nome.toLowerCase().includes(busca) ||
      usuario.email.toLowerCase().includes(busca) ||
      usuario.perfil.toLowerCase().includes(busca)
    );
  }

  abrirNovoUsuario(): void {
    this.usuarioEditado = null;
    this.formularioUsuario = this.usuarioVazio();
    this.modalUsuarioAberto = true;
    this.mensagemErro = '';
  }

  abrirEdicaoUsuario(usuario: UsuarioSistema): void {
    this.usuarioEditado = usuario;
    this.formularioUsuario = {
      nome: usuario.nome,
      email: usuario.email,
      matricula: usuario.matricula,
      perfil: usuario.perfil,
      senha: '',
      ativo: usuario.ativo
    };
    this.modalUsuarioAberto = true;
    this.mensagemErro = '';
  }

  fecharModalUsuario(): void {
    this.modalUsuarioAberto = false;
  }

  salvarUsuario(): void {
    const dados: UsuarioRequest = {
      ...this.formularioUsuario,
      nome: this.formularioUsuario.nome.trim(),
      email: this.formularioUsuario.email.trim(),
      matricula: this.formularioUsuario.matricula.trim(),
      senha: this.formularioUsuario.senha?.trim() || undefined
    };
    if (!dados.nome || !dados.email || !dados.matricula ||
        (!this.usuarioEditado && !dados.senha)) {
      this.mensagemErro = 'Preencha os campos obrigatórios; a senha é obrigatória para novos usuários.';
      return;
    }
    if (this.salvandoUsuario) return;

    const requisicao = this.usuarioEditado
      ? this.usuarioService.atualizar(this.usuarioEditado.id, dados)
      : this.usuarioService.criar(dados);
    this.salvandoUsuario = true;
    this.mensagemErro = '';
    requisicao.subscribe({
      next: () => {
        this.salvandoUsuario = false;
        this.modalUsuarioAberto = false;
        this.mensagemSucesso = 'Usuário salvo com sucesso.';
        this.carregarUsuarios();
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.salvandoUsuario = false;
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  alternarStatus(usuario: UsuarioSistema): void {
    this.mensagemSucesso = '';
    this.mensagemErro = '';
    this.usuarioService.alterarStatus(usuario.id, !usuario.ativo).subscribe({
      next: (atualizado) => {
        usuario.ativo = atualizado.ativo;
        this.mensagemSucesso = usuario.ativo
          ? 'Usuário ativado com sucesso.'
          : 'Usuário inativado com sucesso.';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  excluirUsuario(usuario: UsuarioSistema): void {
    if (!confirm(`Excluir o usuário "${usuario.nome}"?`)) return;
    this.mensagemErro = '';
    this.usuarioService.excluir(usuario.id).subscribe({
      next: () => {
        this.mensagemSucesso = 'Usuário excluído com sucesso.';
        this.carregarUsuarios();
      },
      error: (erro) => {
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }

  salvarPreferencias(): void {
    if (this.salvandoPreferencias) return;
    this.salvandoPreferencias = true;
    this.mensagemErro = '';
    this.configuracaoService.atualizar(this.configuracao).subscribe({
      next: (dados) => {
        this.configuracao = dados;
        this.salvandoPreferencias = false;
        this.mensagemSucesso = 'Preferências salvas com sucesso.';
        this.changeDetector.markForCheck();
      },
      error: (erro) => {
        this.salvandoPreferencias = false;
        this.mensagemErro = mensagemDeErro(erro);
        this.changeDetector.markForCheck();
      }
    });
  }
}