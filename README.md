# SICC — Sistema de Gestão de Segurança do Trabalho

Sistema web do Hospital Esperança para apoiar a gestão de colaboradores, EPIs, treinamentos e movimentações de segurança do trabalho.

## Objetivo

Centralizar informações operacionais e administrativas relacionadas à segurança do trabalho, facilitar consultas e acompanhar requisições e entregas de EPIs.

## Funcionalidades e navegação

- **Dashboard (`/dashboard`)** — apresenta indicadores e atalhos conforme o perfil do usuário.
- **Cadastros (`/cadastro`)** — organiza os registros do sistema em abas:
  - Setores (`?tab=setores`)
  - Funções (`?tab=funcoes`)
  - EPIs (`?tab=epis`)
  - Treinamentos (`?tab=treinamentos`)
  - Colaboradores (`?tab=colaboradores`)
- **Movimentações (`/movimentacoes`)** — área operacional:
  - Requisições e entregas (`?tab=requisicoes`)
  - Entradas e reposições de estoque (`?tab=entradas`)
- **Relatórios (`/relatorio`)** — consulta, filtragem e exportação de dados:
  - EPIs, movimentações, estoque e treinamentos.
- **Configurações (`/configuracoes`)** — administração de usuários e parâmetros, conforme as permissões.

## Controle de acesso

O sistema possui três perfis:

- **Administrador:** acesso total.
- **RH:** gerencia colaboradores, setores e funções; consulta dados de segurança.
- **Técnico de Segurança (TST):** gerencia EPIs, movimentações, estoque e treinamentos; consulta dados de colaboradores, setores e funções.

As permissões são verificadas na interface e na API.

## Fluxo de requisição de EPI

1. A solicitação é registrada e fica **Aguardando TST**.
2. O TST ou Administrador faz a aprovação técnica ou recusa com justificativa.
3. Após aprovação, RH ou Administrador confirma a entrega.
4. A confirmação registra a movimentação e atualiza o estoque.

## Tecnologias

- Front-end: Angular, TypeScript, HTML e CSS.
- Back-end: Java 17 e Spring Boot.
- Persistência: banco de dados relacional.
- Comunicação: API REST com autenticação por token.

## Executar o front-end localmente

Requisitos: Node.js e npm.

```bash
npm install
npm start
