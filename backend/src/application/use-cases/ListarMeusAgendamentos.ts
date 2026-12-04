import { IAgendamentoRepository } from "../../domain/repositories/IAgendamentoRepository";
import { Agendamento } from "../../domain/entities/Agendamento";

interface ListarMeusAgendamentosInput {
  usuarioId: number;
  apenasFuturos?: boolean;
}

export class ListarMeusAgendamentos {
  constructor(private agendamentoRepository: IAgendamentoRepository) {}

  async executar(input: ListarMeusAgendamentosInput): Promise<Agendamento[]> {
    const filtros: any = {
      usuarioId: input.usuarioId,
    };

    if (input.apenasFuturos) {
      filtros.dataInicio = new Date();
    }

    const resultado = await this.agendamentoRepository.listarComProfissional(filtros, 1, 50);
    return resultado.dados;
  }
}