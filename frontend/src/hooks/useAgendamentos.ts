import { useState, useEffect, useCallback } from "react";
import {
  listarAgendamentos,
  criarAgendamento,
  cancelarAgendamento,
  confirmarAgendamento,
  buscarCheckoutAgendamento,
} from "../services/agendamentoService";
import type {
  Agendamento,
  CriarAgendamentoPayload,
} from "../types/Agendamento";

export function useAgendamentos(paginaInicial = 1, statusFiltro?: string | string[]) {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [pagina, setPagina] = useState(paginaInicial);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const statusArray = Array.isArray(statusFiltro) ? statusFiltro : (statusFiltro ? [statusFiltro] : undefined);

  const buscar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const cortePor24h = statusFiltro
        ? undefined
        : new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const resultado = await listarAgendamentos({
        page: pagina,
        status: statusArray,
        dataInicio: cortePor24h,
      });
      setAgendamentos(resultado.dados);
      setTotalPaginas(resultado.totalPaginas);
    } catch {
      setErro("Não foi possível carregar os agendamentos.");
    } finally {
      setCarregando(false);
    }
  }, [pagina, statusArray]);

  useEffect(() => {
    queueMicrotask(() => {
      buscar();
    });
  }, [buscar]);

 
  async function criar(payload: CriarAgendamentoPayload) {
    const { urlPagamento } = await criarAgendamento(payload);
    window.location.href = urlPagamento;
  }

  async function cancelar(id: number) {
    await cancelarAgendamento(id);
    await buscar();
  }

  async function confirmar(id: number) {
    await confirmarAgendamento(id);
    await buscar();
  }

  async function buscarCheckout(id: number): Promise<string> {
    const { urlPagamento } = await buscarCheckoutAgendamento(id);
    return urlPagamento;
  }

  return {
    agendamentos,
    pagina,
    setPagina,
    totalPaginas,
    carregando,
    erro,
    criar,
    cancelar,
    confirmar,
    buscarCheckout,
    buscar,
  };
}