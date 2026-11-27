export interface AcaoConfirmacaoPayload {
  finalidade: "agente-confirmacao";
  tipo: "cancelar" | "remarcar";
  agendamentoId: number;
  novaDataHoraInicio?: Date;
  usuarioId: number;
}

export interface IAcaoConfirmacaoService {
  gerarToken(
    tipo: "cancelar" | "remarcar",
    agendamentoId: number,
    novaDataHoraInicio: Date | undefined,
    usuarioId: number
  ): string;

  verificarToken(token: string): AcaoConfirmacaoPayload;
}