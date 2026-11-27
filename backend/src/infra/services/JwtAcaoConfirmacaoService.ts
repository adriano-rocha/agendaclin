import jwt from "jsonwebtoken";
import { createHmac } from "crypto";
import { IAcaoConfirmacaoService, AcaoConfirmacaoPayload } from "../../application/services/IAcaoConfirmacaoService";

const EXPIRACAO_SEGUNDOS = 5 * 60; // 5 minutos

function getSecret(): string {
  const base = process.env.JWT_SECRET;
  if (!base) {
    throw new Error("JWT_SECRET não configurado");
  }
  // Chave derivada: o token de confirmação nunca valida no middleware de login
  // (que usa o JWT_SECRET direto), e o token de login nunca vale como confirmação.
  return createHmac("sha256", base).update("agente-confirmacao").digest("hex");
}

export class JwtAcaoConfirmacaoService implements IAcaoConfirmacaoService {
  gerarToken(
    tipo: "cancelar" | "remarcar",
    agendamentoId: number,
    novaDataHoraInicio: Date | undefined,
    usuarioId: number
  ): string {
    const payload: AcaoConfirmacaoPayload = {
      finalidade: "agente-confirmacao",
      tipo,
      agendamentoId,
      novaDataHoraInicio,
      usuarioId,
    };

    return jwt.sign(payload, getSecret(), { expiresIn: EXPIRACAO_SEGUNDOS, algorithm: "HS256" });
  }

  verificarToken(token: string): AcaoConfirmacaoPayload {
        let decoded: any;
    try {
      decoded = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
    } catch (erro: any) {
      if (erro.name === "TokenExpiredError") {
        throw new Error("TOKEN_EXPIRADO");
      }
      throw new Error("TOKEN_INVALIDO");
    }

    if (decoded.finalidade !== "agente-confirmacao") {
      throw new Error("TOKEN_FINALIDADE_INVALIDA");
    }

    if (decoded.tipo !== "cancelar" && decoded.tipo !== "remarcar") {
      throw new Error("TOKEN_TIPO_DESCONHECIDO");
    }

    // Converte novaDataHoraInicio de string ISO para Date se presente
    const payload: AcaoConfirmacaoPayload = {
      finalidade: decoded.finalidade,
      tipo: decoded.tipo,
      agendamentoId: decoded.agendamentoId,
      usuarioId: decoded.usuarioId,
    };

    if (decoded.novaDataHoraInicio) {
      payload.novaDataHoraInicio = new Date(decoded.novaDataHoraInicio);
    }

    return payload;
  }
}