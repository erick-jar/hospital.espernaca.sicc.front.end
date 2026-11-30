import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth';
import { Epis } from './epis/epis';
import { Movimentacoes } from './movimentacoes/movimentacoes';
import { Estoque } from './estoque/estoque';
import { TreinamentosRelatorio } from './treinamentos/treinamentos';

type TabRelatorio = 'epis' | 'movimentacoes' | 'estoque' | 'treinamentos';

@Component({
  selector: 'app-relatorio',
  imports: [Epis, Movimentacoes, Estoque, TreinamentosRelatorio],
  templateUrl: './relatorio.html',
  styleUrl: './relatorio.css'
})
export class Relatorio {
  tabAtiva: TabRelatorio = 'movimentacoes';

  constructor(
    private readonly authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.route.queryParamMap.subscribe((params) => {
      const tabParam = params.get('tab');
      if (this.ehTabRelatorio(tabParam) && this.tabPermitida(tabParam)) {
        this.tabAtiva = tabParam;
      } else if (!this.tabPermitida(this.tabAtiva)) {
        this.tabAtiva = 'movimentacoes';
      }
    });
  }

  private ehTabRelatorio(tab: string | null): tab is TabRelatorio {
    return tab === 'epis' || tab === 'movimentacoes' ||
      tab === 'estoque' || tab === 'treinamentos';
  }

  /** EPIs e estoque são relatórios de Segurança do Trabalho. */
  podeVerEpisEEstoque(): boolean {
    return this.authService.podeVerRelatoriosDeSeguranca();
  }

  /** RH consulta relatórios de pessoas; TST consulta os relatórios de segurança. */
  podeVerMovimentacoesETreinamentos(): boolean {
    return this.authService.podeVerRelatoriosDePessoas() ||
      this.authService.podeVerRelatoriosDeSeguranca();
  }

  tabPermitida(tab: TabRelatorio): boolean {
    if (tab === 'epis' || tab === 'estoque') {
      return this.podeVerEpisEEstoque();
    }
    return this.podeVerMovimentacoesETreinamentos();
  }

  selecionarTab(tab: TabRelatorio): void {
    if (!this.tabPermitida(tab)) {
      return;
    }

    this.tabAtiva = tab;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge'
    });
  }
}
