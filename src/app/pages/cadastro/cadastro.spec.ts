import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Cadastro } from './cadastro';
import { AuthService } from '../../shared/services/auth';

type PerfilTeste = 'Administrador' | 'RH' | 'Técnico de Segurança';

describe('Cadastro', () => {
  let component: Cadastro;
  let fixture: ComponentFixture<Cadastro>;
  let perfilAtual: PerfilTeste;

  beforeEach(async () => {
    perfilAtual = 'Administrador';
    await TestBed.configureTestingModule({
      imports: [Cadastro],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ehAdministrador: () => perfilAtual === 'Administrador',
            ehRH: () => perfilAtual === 'RH',
            ehTecnicoSeguranca: () => perfilAtual === 'Técnico de Segurança',
            podeAcessarCadastros: () => true,
            podeEditarColaboradores: () => perfilAtual !== 'Técnico de Segurança',
            podeEditarSetores: () => perfilAtual !== 'Técnico de Segurança',
            podeEditarFuncoes: () => perfilAtual !== 'Técnico de Segurança',
            podeEditarEpis: () => perfilAtual !== 'RH',
            podeEditarTreinamentos: () => perfilAtual !== 'RH',
          }
        }
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Cadastro);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('allows RH to edit people, sector and function records only', () => {
    perfilAtual = 'RH';
    fixture.destroy();
    fixture = TestBed.createComponent(Cadastro);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.cadastro-tabs .nav-link') as NodeListOf<HTMLButtonElement>;
    const tabs = Array.from(buttons).map((tab) => tab.textContent?.trim() ?? '');

    expect(tabs).toEqual(['Setores', 'Funções', 'EPIs', 'Treinamentos', 'Colaboradores']);
    expect(component.podeEditarColaboradores()).toBe(true);
    expect(component.podeEditarSetores()).toBe(true);
    expect(component.podeEditarFuncoes()).toBe(true);
    expect(component.podeEditarEpis()).toBe(false);
    expect(component.podeEditarTreinamentos()).toBe(false);
  });

  it('allows TST to edit safety records only', () => {
    perfilAtual = 'Técnico de Segurança';
    fixture.destroy();
    fixture = TestBed.createComponent(Cadastro);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.cadastro-tabs .nav-link') as NodeListOf<HTMLButtonElement>;
    const tabs = Array.from(buttons).map((tab) => tab.textContent?.trim() ?? '');

    expect(tabs).toEqual(['Setores', 'Funções', 'EPIs', 'Treinamentos', 'Colaboradores']);
    expect(component.podeEditarColaboradores()).toBe(false);
    expect(component.podeEditarSetores()).toBe(false);
    expect(component.podeEditarFuncoes()).toBe(false);
    expect(component.podeEditarEpis()).toBe(true);
    expect(component.podeEditarTreinamentos()).toBe(true);
  });
});
