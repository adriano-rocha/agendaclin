import api from './api';

export interface AgenteMensagem {
  role: 'user' | 'assistant';
  content: string;
}

export interface AgenteResponse {
  resposta: string;
  ferramentasUsadas?: string[];
  acaoPendente?: {
    token: string;
    resumo: string;
  };
}

export interface ConfirmarAcaoResponse {
  success: boolean;
  data?: any;
  error?: string;
  urlPagamento?: string;
}

export async function enviarMensagemAgente(
  mensagem: string,
  historico: AgenteMensagem[] = []
): Promise<AgenteResponse> {
  const response = await api.post('/agente', {
    mensagem,
    historico,
  });
  return response.data;
}

export async function confirmarAcaoAgente(token: string): Promise<ConfirmarAcaoResponse> {
  const response = await api.post('/agente/confirmar', { token });
  return response.data;
}