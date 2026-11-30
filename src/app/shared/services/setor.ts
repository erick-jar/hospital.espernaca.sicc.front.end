import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';

import { API_URL } from '../api';
import { Setor } from '../models/setor.model';

@Injectable({ providedIn: 'root' })
export class SetorService {
  private readonly url = `${API_URL}/setores`;
  private readonly setoresSubject = new BehaviorSubject<Setor[]>([]);
  readonly setores$ = this.setoresSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  listar(): Observable<Setor[]> {
    return this.http.get<Setor[]>(this.url).pipe(
      tap((setores) => this.publicar(setores))
    );
  }

  criar(nome: string): Observable<Setor> {
    return this.http.post<Setor>(this.url, { nome }).pipe(
      tap((setor) => this.publicar([...this.setoresSubject.value, setor]))
    );
  }

  atualizar(id: number, nome: string): Observable<Setor> {
    return this.http.put<Setor>(`${this.url}/${id}`, { nome }).pipe(
      tap((setorAtualizado) => {
        const setores = this.setoresSubject.value;
        const existe = setores.some((setor) => setor.id === id);
        this.publicar(
          existe
            ? setores.map((setor) => setor.id === id ? setorAtualizado : setor)
            : [...setores, setorAtualizado]
        );
      })
    );
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(
      tap(() => this.publicar(this.setoresSubject.value.filter((setor) => setor.id !== id)))
    );
  }

  private publicar(setores: Setor[]): void {
    this.setoresSubject.next(
      [...setores].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  }
}
