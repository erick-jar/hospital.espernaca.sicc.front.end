import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import {
  NovaSolicitacaoEpi,
  SolicitacaoEpi
} from '../models/solicitacao-epi.model';

@Injectable({ providedIn: 'root' })
export class SolicitacaoEpiService {
  private readonly url = `${API_URL}/solicitacoes-epi`;

  constructor(private readonly http: HttpClient) {}

  listar(): Observable<SolicitacaoEpi[]> {
    return this.http.get<SolicitacaoEpi[]>(this.url);
  }

  criar(dados: NovaSolicitacaoEpi): Observable<SolicitacaoEpi> {
    return this.http.post<SolicitacaoEpi>(this.url, dados);
  }

  aprovarTecnicamente(id: number): Observable<SolicitacaoEpi> {
    return this.http.patch<SolicitacaoEpi>(`${this.url}/${id}/aprovar-tecnica`, {});
  }

  entregar(id: number): Observable<SolicitacaoEpi> {
    return this.http.patch<SolicitacaoEpi>(`${this.url}/${id}/entregar`, {});
  }

  rejeitar(id: number, justificativa: string): Observable<SolicitacaoEpi> {
    return this.http.patch<SolicitacaoEpi>(`${this.url}/${id}/rejeitar`, { justificativa });
  }
}
