import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../api';

export interface UsuarioSistema {
  id: number;
  nome: string;
  email: string;
  matricula: string;
  perfil: 'Administrador' | 'RH' | 'Técnico de Segurança';
  ativo: boolean;
  iniciais: string;
}

export interface UsuarioRequest {
  nome: string;
  email: string;
  matricula: string;
  perfil: 'Administrador' | 'RH' | 'Técnico de Segurança';
  senha?: string;
  ativo?: boolean;
}

/** Usuários do sistema (tela Configurações), vindos da API - acesso só de Administrador. */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly url = `${API_URL}/usuarios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<UsuarioSistema[]> {
    return this.http.get<UsuarioSistema[]>(this.url);
  }

  criar(dados: UsuarioRequest): Observable<UsuarioSistema> {
    return this.http.post<UsuarioSistema>(this.url, dados);
  }

  atualizar(id: number, dados: UsuarioRequest): Observable<UsuarioSistema> {
    return this.http.put<UsuarioSistema>(`${this.url}/${id}`, dados);
  }

  alterarStatus(id: number, ativo: boolean): Observable<UsuarioSistema> {
    return this.http.patch<UsuarioSistema>(`${this.url}/${id}/status`, { ativo });
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
