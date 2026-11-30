import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../api';
import { ConfiguracaoSistema } from '../models/configuracao-sistema.model';

@Injectable({ providedIn: 'root' })
export class ConfiguracaoSistemaService {
  private readonly url = `${API_URL}/configuracoes`;

  constructor(private readonly http: HttpClient) {}

  obter(): Observable<ConfiguracaoSistema> {
    return this.http.get<ConfiguracaoSistema>(this.url);
  }

  atualizar(dados: ConfiguracaoSistema): Observable<ConfiguracaoSistema> {
    return this.http.put<ConfiguracaoSistema>(this.url, dados);
  }
}
