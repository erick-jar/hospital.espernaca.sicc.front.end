import { Component, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterOutlet } from '@angular/router';

import { API_URL } from './shared/api';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('hospital-esperanca');

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    // Acorda o back end no Render assim que o site é aberto
    this.http.get(API_URL, { responseType: 'text' }).subscribe({
      error: () => {
        // O status 401/404 é esperado; o importante é o Render receber a requisição e iniciar
      }
    });
  }
}
