import api from './api';
import type { Agendamento, CriarAgendamentoPayload } from '../types/Agendamento';

interface ListarAgendamentosParams {
  page?: number;
  status?: string | string[];
  profissionalId?: number;
  dataInicio?: string;
  dataFim?: string;
}

interface ListarAgendamentosResponse {
  dados: Agendamento[];
  total: number;
  pagina: number;
  totalPaginas: number;
}

export interface RespostaCriarAgendamento {
  agendamento: Agendamento;
  urlPagamento: string;
}

export interface RespostaCheckout {
  urlPagamento: string;
}

export async function listarAgendamentos(
  params?: ListarAgendamentosParams
): Promise<ListarAgendamentosResponse> {
  const response = await api.get('/agendamentos', { params });
  return response.data;
}

export async function criarAgendamento(
  payload: CriarAgendamentoPayload
): Promise<RespostaCriarAgendamento> {
  const response = await api.post('/agendamentos', payload);
  return response.data;
}

export async function cancelarAgendamento(id: number): Promise<Agendamento> {
  const response = await api.patch(`/agendamentos/${id}/cancelar`);
  return response.data;
}

export async function confirmarAgendamento(id: number): Promise<Agendamento> {
  const response = await api.patch(`/agendamentos/${id}/confirmar`);
  return response.data;
}

export async function buscarCheckoutAgendamento(id: number): Promise<RespostaCheckout> {
  const response = await api.get(`/agendamentos/${id}/checkout`);
  return response.data;
}

export async function listarHorariosOcupados(
  profissionalId: number,
  data: string, // formato "YYYY-MM-DD"
): Promise<string[]> {
  const response = await api.get('/agendamentos/horarios-ocupados', {
    params: { profissionalId, data },
  });
  return response.data.horariosOcupados;
}