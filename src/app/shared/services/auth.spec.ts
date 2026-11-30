import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '../api';
import { AuthService, UsuarioAutenticado } from './auth';

describe('AuthService permissions', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.removeItem('sicc.token');
    sessionStorage.removeItem('sicc.usuario');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('sicc.token');
    sessionStorage.removeItem('sicc.usuario');
  });

  it('grants administrators every permission', () => {
    authenticateAs('Administrador');

    expect(service.podeAcessarConfiguracoes()).toBe(true);
    expect(service.podeAcessarUsuarios()).toBe(true);
    expect(service.podeAcessarCadastros()).toBe(true);
    expect(service.podeConsultarMovimentacoes()).toBe(true);
    expect(service.podeEditarColaboradores()).toBe(true);
    expect(service.podeEditarSetores()).toBe(true);
    expect(service.podeEditarFuncoes()).toBe(true);
    expect(service.podeEditarEpis()).toBe(true);
    expect(service.podeEditarMovimentacoes()).toBe(true);
    expect(service.podeEditarEstoque()).toBe(true);
    expect(service.podeEditarTreinamentos()).toBe(true);
    expect(service.podeCriarSolicitacaoEpi()).toBe(true);
    expect(service.podeAprovarSolicitacaoEpi()).toBe(true);
    expect(service.podeConfirmarEntregaEpi()).toBe(true);
    expect(service.podeVerSolicitacaoEpi('AGUARDANDO_TST')).toBe(true);
    expect(service.podeVerSolicitacaoEpi('APROVADO_TST')).toBe(true);
    expect(service.podeVerRelatoriosDePessoas()).toBe(true);
    expect(service.podeVerRelatoriosDeSeguranca()).toBe(true);
  });

  it('grants RH people and function editing, with safety records read-only', () => {
    authenticateAs('RH');

    expect(service.podeAcessarConfiguracoes()).toBe(false);
    expect(service.podeAcessarUsuarios()).toBe(false);
    expect(service.podeAcessarCadastros()).toBe(true);
    expect(service.podeConsultarMovimentacoes()).toBe(true);
    expect(service.podeEditarColaboradores()).toBe(true);
    expect(service.podeEditarSetores()).toBe(true);
    expect(service.podeEditarFuncoes()).toBe(true);
    expect(service.podeEditarEpis()).toBe(false);
    expect(service.podeEditarMovimentacoes()).toBe(false);
    expect(service.podeEditarEstoque()).toBe(false);
    expect(service.podeEditarTreinamentos()).toBe(false);
    expect(service.podeCriarSolicitacaoEpi()).toBe(false);
    expect(service.podeAprovarSolicitacaoEpi()).toBe(false);
    expect(service.podeConfirmarEntregaEpi()).toBe(true);
    expect(service.podeVerSolicitacaoEpi('AGUARDANDO_TST')).toBe(false);
    expect(service.podeVerSolicitacaoEpi('APROVADO_TST')).toBe(true);
    expect(service.podeRecusarSolicitacaoEpi('APROVADO_TST')).toBe(true);
    expect(service.podeRecusarSolicitacaoEpi('AGUARDANDO_TST')).toBe(false);
    expect(service.podeVerRelatoriosDePessoas()).toBe(true);
    expect(service.podeVerRelatoriosDeSeguranca()).toBe(false);
  });

  it('grants TST safety editing and keeps people records read-only', () => {
    authenticateAs('Técnico de Segurança');

    expect(service.podeAcessarConfiguracoes()).toBe(false);
    expect(service.podeAcessarUsuarios()).toBe(false);
    expect(service.podeAcessarCadastros()).toBe(true);
    expect(service.podeConsultarMovimentacoes()).toBe(true);
    expect(service.podeEditarColaboradores()).toBe(false);
    expect(service.podeEditarSetores()).toBe(false);
    expect(service.podeEditarFuncoes()).toBe(false);
    expect(service.podeEditarEpis()).toBe(true);
    expect(service.podeEditarMovimentacoes()).toBe(true);
    expect(service.podeEditarEstoque()).toBe(true);
    expect(service.podeEditarTreinamentos()).toBe(true);
    expect(service.podeCriarSolicitacaoEpi()).toBe(false);
    expect(service.podeAprovarSolicitacaoEpi()).toBe(true);
    expect(service.podeConfirmarEntregaEpi()).toBe(false);
    expect(service.podeVerSolicitacaoEpi('AGUARDANDO_TST')).toBe(true);
    expect(service.podeVerSolicitacaoEpi('APROVADO_TST')).toBe(false);
    expect(service.podeRecusarSolicitacaoEpi('AGUARDANDO_TST')).toBe(true);
    expect(service.podeRecusarSolicitacaoEpi('APROVADO_TST')).toBe(false);
    expect(service.podeVerRelatoriosDePessoas()).toBe(false);
    expect(service.podeVerRelatoriosDeSeguranca()).toBe(true);
  });

  function authenticateAs(perfil: UsuarioAutenticado['perfil']): void {
    service.login('usuario', 'senha').subscribe();
    http.expectOne(`${API_URL}/auth/login`).flush({
      token: 'token',
      tipo: 'Bearer',
      expiraEmMinutos: 60,
      usuario: {
        id: 1,
        nome: 'Usuário de teste',
        email: 'teste@hospital.com',
        matricula: '001',
        perfil,
        iniciais: 'UT'
      }
    });
  }
});
