import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { API_URL, mensagemDeErro } from '../../shared/api';
import { AuthService } from '../../shared/services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login implements OnInit {
  identificacao = '';
  senha = '';

  mostrarSenha = false;
  carregando = false;
  tentouEnviar = false;

  mensagemSucesso = '';
  mensagemErro = '';
  mensagemAviso = '';

  private timerAviso?: ReturnType<typeof setTimeout>;

  constructor(
    private changeDetector: ChangeDetectorRef,
    private router: Router,
    private authService: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // Acorda o servidor no Render assim que a tela de login abre
    this.http.get(`${API_URL}/auth/ping`, { responseType: 'text' }).subscribe({
      error: () => {
        // Mesmo que retorne 401 ou 404, o Render já recebeu a requisição e acordou
      }
    });
  }

  alternarSenha(): void {
    this.mostrarSenha = !this.mostrarSenha;
  }

  identificacaoValida(): boolean {
    const valor = this.identificacao.trim();

    if (!valor) {
      return false;
    }

    // Se tiver @, valida como e-mail.
    if (valor.includes('@')) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(valor);
    }

    // Sem @, valida como matrícula numérica de 4 a 10 dígitos.
    const matriculaRegex = /^\d{4,10}$/;
    return matriculaRegex.test(valor);
  }

  entrar(): void {
    this.tentouEnviar = true;
    this.mensagemSucesso = '';
    this.mensagemErro = '';
    this.mensagemAviso = '';

    if (!this.identificacaoValida() || !this.senha.trim()) {
      return;
    }

    this.carregando = true;

    // Se demorar mais de 4s, avisa que o servidor está iniciando
    this.timerAviso = setTimeout(() => {
      if (this.carregando) {
        this.mensagemAviso = 'Iniciando o servidor, isso pode levar até 40 segundos no primeiro acesso...';
        this.changeDetector.markForCheck();
      }
    }, 4000);

    // O back end confere matrícula/e-mail e senha e devolve o token de acesso
    this.authService.login(this.identificacao, this.senha).subscribe({
      next: () => {
        clearTimeout(this.timerAviso);
        this.carregando = false;
        this.mensagemAviso = '';
        this.mensagemSucesso = 'Login realizado com sucesso.';

        this.changeDetector.markForCheck();

        this.router.navigate(['/dashboard']);
      },
      error: (erro) => {
        clearTimeout(this.timerAviso);
        this.carregando = false;
        this.mensagemAviso = '';
        this.mensagemErro = mensagemDeErro(erro);

        this.changeDetector.markForCheck();
      }
    });
  }
}
