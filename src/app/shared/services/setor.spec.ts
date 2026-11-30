import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '../api';
import { SetorService } from './setor';

describe('SetorService', () => {
  let service: SetorService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(SetorService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('publishes the current sector list after create, update and delete', () => {
    const listas: string[][] = [];
    service.setores$.subscribe((setores) => listas.push(setores.map((setor) => setor.nome)));

    service.listar().subscribe();
    http.expectOne(`${API_URL}/setores`).flush([
      { id: 1, nome: 'Clínica' },
      { id: 2, nome: 'UTI' }
    ]);

    service.criar('Centro Cirúrgico').subscribe();
    http.expectOne({ method: 'POST', url: `${API_URL}/setores` }).flush({
      id: 3,
      nome: 'Centro Cirúrgico'
    });
    expect(listas[listas.length - 1]).toEqual(['Centro Cirúrgico', 'Clínica', 'UTI']);

    service.atualizar(1, 'Ambulatório').subscribe();
    http.expectOne({ method: 'PUT', url: `${API_URL}/setores/1` }).flush({
      id: 1,
      nome: 'Ambulatório'
    });
    expect(listas[listas.length - 1]).toEqual(['Ambulatório', 'Centro Cirúrgico', 'UTI']);

    service.excluir(2).subscribe();
    http.expectOne({ method: 'DELETE', url: `${API_URL}/setores/2` }).flush(null);
    expect(listas[listas.length - 1]).toEqual(['Ambulatório', 'Centro Cirúrgico']);
  });
});
