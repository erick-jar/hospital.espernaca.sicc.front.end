import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth';
import { EntradasEstoque } from './entradas/entradas';
import { Requisicoes } from './requisicoes/requisicoes';

type AbaMovimentacoes = 'requisicoes' | 'entradas';

@Component({
  selector: 'app-movimentacoes-page',
  imports: [Requisicoes, EntradasEstoque],
  templateUrl: './movimentacoes.html',
  styleUrl: './movimentacoes.css'
})
export class MovimentacoesPage {
  abaAtiva: AbaMovimentacoes = 'requisicoes';

  constructor(
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {
    this.route.queryParamMap.subscribe((params) => {
      const aba = params.get('tab');
      if (aba === 'requisicoes') {
        this.abaAtiva = aba;
      } else if (aba === 'entradas' && this.podeAcessarEntradas()) {
        this.abaAtiva = aba;
      } else if (aba !== null) {
        this.abaAtiva = 'requisicoes';
      }
    });
  }

  podeAcessarEntradas(): boolean {
    return this.authService.podeEditarEstoque();
  }

  podeConsultarRequisicoes(): boolean {
    return this.authService.podeConsultarMovimentacoes();
  }

  selecionarAba(aba: AbaMovimentacoes): void {
    if (aba === 'entradas' && !this.podeAcessarEntradas()) return;
    this.abaAtiva = aba;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: aba },
      queryParamsHandling: 'merge'
    });
  }
}
