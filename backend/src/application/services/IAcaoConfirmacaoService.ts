export interface AcaoConfirmacaoPayload {
  finalidade: "agente-confirmacao";
  tipo: "cancelar" | "remarcar" | "criar" | "recuperar-senha";
  agendamentoId?: number;
  novaDataHoraInicio?: Date;
  profissionalId?: number;
  usuarioId: number;
}

export interface IAcaoConfirmacaoService {
  gerarToken(
    tipo: "cancelar" | "remarcar" | "criar" | "recuperar-senha",
    agendamentoId: number | undefined,
    novaDataHoraInicio: Date | undefined,
    usuarioId: number,
    profissionalId?: number
  ): string;

  verificarToken(token: string): AcaoConfirmacaoPayload;
}