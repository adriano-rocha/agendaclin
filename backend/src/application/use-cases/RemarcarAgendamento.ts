import { IAgendamentoRepository } from "../../domain/repositories/IAgendamentoRepository";
import { Agendamento } from "../../domain/entities/Agendamento";
import { CriarAgendamento } from "./CriarAgendamento";
import { CancelarAgendamento } from "./CancelarAgendamento";
import { BuscarAgendamentoPorId } from "./BuscarAgendamentoPorId";

interface RemarcarAgendamentoInput {
  agendamentoId: number;
  novaDataHoraInicio: Date;
  usuarioId: number;
  perfil: string;
}

export class RemarcarAgendamento {
  constructor(private agendamentoRepository: IAgendamentoRepository) {}

  async executar(input: RemarcarAgendamentoInput): Promise<Agendamento> {
    const { agendamentoId, novaDataHoraInicio, usuarioId, perfil } = input;

    // 1. Buscar agendamento existente
    const buscarAgendamento = new BuscarAgendamentoPorId(this.agendamentoRepository);
    const agendamentoExistente = await buscarAgendamento.executar(agendamentoId);

    if (!agendamentoExistente) {
      throw new Error("AGENDAMENTO_NAO_ENCONTRADO");
    }

    // 2. Validar permissão: paciente só pode remarcar o próprio
    if (perfil !== "ADMIN" && agendamentoExistente.usuarioId !== usuarioId) {
      throw new Error("ACESSO_NEGADO");
    }

    // 3. Validar se novo horário não é no passado
    if (novaDataHoraInicio <= new Date()) {
      throw new Error("HORARIO_PASSADO");
    }

    // 4. Validar antecedência mínima no agendamento ANTIGO (regra de cancelamento)
    const ANTECEDENCIA_MINIMA_HORAS = 2;
    const agora = new Date();
    const horasAteConsultaAntiga = (agendamentoExistente.dataHoraInicio.getTime() - agora.getTime()) / (1000 * 60 * 60);

    if (horasAteConsultaAntiga < ANTECEDENCIA_MINIMA_HORAS) {
      throw new Error(`ANTECEDENCIA_INSUFICIENTE: cancelamento só permitido com ${ANTECEDENCIA_MINIMA_HORAS}h de antecedência`);
    }

    // 5. Verificar conflito no NOVO horário (mesmo profissional OU mesmo paciente)
    const criarAgendamento = new CriarAgendamento(this.agendamentoRepository);
    const profissionalId = agendamentoExistente.profissionalId;
    const pacienteId = agendamentoExistente.usuarioId;

    try {
      await criarAgendamento.executar({
        usuarioId: pacienteId,
        profissionalId,
        dataHoraInicio: novaDataHoraInicio,
      });
    } catch (erro) {
      if (erro instanceof Error && erro.message.includes("Conflito de horário")) {
        throw new Error("CONFLITO_HORARIO");
      }
      throw erro;
    }

    // 6. Transação: cancelar antigo + criar novo
    return this.agendamentoRepository.transacao(async (repoTx) => {
      const cancelarAgendamento = new CancelarAgendamento(repoTx);
      await cancelarAgendamento.executar(agendamentoId);

      const novoAgendamento = await criarAgendamento.executar({
        usuarioId: pacienteId,
        profissionalId,
        dataHoraInicio: novaDataHoraInicio,
      });

      return novoAgendamento;
    });
  }
}