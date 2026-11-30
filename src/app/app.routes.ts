import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin-guard';
import { authGuard } from './core/guards/auth-guard';
import { movimentacoesGuard } from './core/guards/movimentacoes-guard';
import { MainLayout } from './core/layout/main-layout/main-layout';
import { Cadastro } from './pages/cadastro/cadastro';
import { Dashboard } from './dashboard/dashboard';
import { Configuracoes } from './pages/configuracoes/configuracoes';
import { Login } from './pages/login/login';
import { MovimentacoesPage } from './pages/movimentacoes/movimentacoes';
import { RecuperarSenha } from './pages/recuperar-senha/recuperar-senha';
import { Relatorio } from './pages/relatorio/relatorio';

export const routes: Routes = [
  {
    path: '',
    component: Login
  },
  {
    path: 'recuperar-senha',
    component: RecuperarSenha
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        component: Dashboard
      },
      {
        path: 'cadastro',
        component: Cadastro
      },
      {
        path: 'movimentacoes',
        component: MovimentacoesPage,
        canActivate: [movimentacoesGuard],
        runGuardsAndResolvers: 'paramsOrQueryParamsChange'
      },
      {
        path: 'estoque',
        redirectTo: '/movimentacoes?tab=entradas'
      },
      {
        path: 'gestao-de-epis',
        redirectTo: '/movimentacoes?tab=requisicoes'
      },
      {
        path: 'configuracoes',
        component: Configuracoes,
        canActivate: [adminGuard]
      },
      {
        path: 'treinamentos',
        redirectTo: '/cadastro?tab=treinamentos'
      },
      {
        path: 'relatorio',
        component: Relatorio
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];