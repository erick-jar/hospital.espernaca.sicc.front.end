import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../shared/services/auth';
import { Colaboradores } from './colaboradores/colaboradores';
import { Epis } from './epis/epis';
import { Funcoes } from './funcoes/funcoes';
import { Setores } from './setores/setores';
import { Treinamentos } from './treinamento/treinamento';

type TabCadastro =
  | 'setores'
  | 'funcoes'
  | 'epis'
  | 'treinamentos'
  | 'colaboradores';

@Component({
  selector: 'app-cadastro',
  imports: [Colaboradores, Setores, Epis, Funcoes, Treinamentos],
  templateUrl: './cadastro.html',
  styleUrl: './cadastro.css'
})
export class Cadastro {
  tabAtiva: TabCadastro | null;

  constructor(
    private readonly authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.tabAtiva = this.primeiraTabDisponivel();
    this.route.queryParamMap.subscribe((params) => {
      const tabParam = params.get('tab');
      if (this.ehTabCadastro(tabParam) && this.podeAcessarTab(tabParam)) {
        this.tabAtiva = tabParam;
      } else if (tabParam !== null) {
        const primeiraTab = this.primeiraTabDisponivel();
        this.tabAtiva = primeiraTab;
        if (primeiraTab !== null) {
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { tab: primeiraTab },
            queryParamsHandling: 'merge',
            replaceUrl: true
          });
        }
      }
    });
  }

  podeEditarColaboradores(): boolean {
    return this.authService.podeEditarColaboradores();
  }

  podeEditarSetores(): boolean {
    return this.authService.podeEditarSetores();
  }

  podeEditarFuncoes(): boolean {
    return this.authService.podeEditarFuncoes();
  }

  podeEditarEpis(): boolean {
    return this.authService.podeEditarEpis();
  }

  podeEditarTreinamentos(): boolean {
    return this.authService.podeEditarTreinamentos();
  }

  podeAcessarTab(tab: TabCadastro): boolean {
    return this.authService.podeAcessarCadastros();
  }

  private ehTabCadastro(tab: string | null): tab is TabCadastro {
    return tab === 'colaboradores' ||
      tab === 'setores' ||
      tab === 'epis' ||
      tab === 'funcoes' ||
      tab === 'treinamentos';
  }

  private primeiraTabDisponivel(): TabCadastro | null {
    return this.authService.podeAcessarCadastros() ? 'setores' : null;
  }

  selecionarTab(tab: TabCadastro): void {
    if (!this.podeAcessarTab(tab)) return;

    this.tabAtiva = tab;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge'
    });
  }
}
