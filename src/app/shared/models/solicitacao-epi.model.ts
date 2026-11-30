export type StatusSolicitacaoEpi =
  | 'AGUARDANDO_TST'
  | 'APROVADO_TST'
  | 'ENTREGUE'
  | 'RECUSADO';
export type MotivoSolicitacaoEpi =
  | 'PRIMEIRA_ENTREGA'
  | 'DESGASTE_NATURAL'
  | 'DANO_ACIDENTAL'
  | 'PERDA';

export interface SolicitacaoEpi {
  id: number;
  colaboradorId: number;
  colaborador: string;
  matricula: string;
  setor: string;
  epiId: number;
  epi: string;
  quantidade: number;
  motivo: MotivoSolicitacaoEpi;
  justificativa: string | null;
  termoAssinado: boolean;
  status: StatusSolicitacaoEpi;
  justificativaRecusa: string | null;
  solicitante: string;
  criadaEm: string;
  movimentacaoEpiId: number | null;
}

export interface NovaSolicitacaoEpi {
  colaboradorId: number;
  epiId: number;
  quantidade: number;
  motivo: MotivoSolicitacaoEpi;
  justificativa: string;
  termoAssinado: boolean;
}
