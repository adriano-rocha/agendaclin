import { IAgendamentoRepository } from "../../domain/repositories/IAgendamentoRepository";
import { ListarHorariosOcupados } from "./ListarHorariosOcupados";

const DURACAO_CONSULTA_MINUTOS = 50;
const HORA_INICIO_EXPEDIENTE = 8; // 08:00
const HORA_FIM_EXPEDIENTE = 18; // 18:00 (último horário às 17:10)

interface ListarHorariosLivresInput {
  profissionalId: number;
  data: string; // YYYY-MM-DD
}

interface ListarHorariosLivresOutput {
  horariosLivres: string[]; // ["HH:MM", ...]
}

export class ListarHorariosLivres {
  constructor(private agendamentoRepository: IAgendamentoRepository) {}

  async executar(input: ListarHorariosLivresInput): Promise<ListarHorariosLivresOutput> {
    const { profissionalId, data } = input;

    // Validar formato da data (YYYY-MM-DD)
    const match = data.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      throw new Error("DATA_INVALIDA");
    }
    const [, anoStr, mesStr, diaStr] = match;
    const ano = Number(anoStr);
    const mes = Number(mesStr);
    const dia = Number(diaStr);

    // Validar data válida
    const dataObj = new Date(ano, mes - 1, dia);
    if (dataObj.getFullYear() !== ano || dataObj.getMonth() !== mes - 1 || dataObj.getDate() !== dia) {
      throw new Error("DATA_INVALIDA");
    }

    const inicioDoDia = new Date(ano, mes - 1, dia, 0, 0, 0, 0);
    const fimDoDia = new Date(ano, mes - 1, dia, 23, 59, 59, 999);

    // Obter horários ocupados (não cancelados)
    const listarOcupados = new ListarHorariosOcupados(this.agendamentoRepository);
    const horariosOcupados = await listarOcupados.executar({ profissionalId, data });

    const ocupadosSet = new Set(horariosOcupados);

    // Gerar todos os slots do expediente (08:00 a 17:10, passo 50 min)
    const horariosLivres: string[] = [];
    let atual = new Date(ano, mes - 1, dia, HORA_INICIO_EXPEDIENTE, 0, 0, 0);
    const fim = new Date(ano, mes - 1, dia, HORA_FIM_EXPEDIENTE, 0, 0, 0);

    while (atual < fim) {
      const hora = String(atual.getHours()).padStart(2, "0");
      const minuto = String(atual.getMinutes()).padStart(2, "0");
      const slot = `${hora}:${minuto}`;

      if (!ocupadosSet.has(slot)) {
        horariosLivres.push(slot);
      }

      atual = new Date(atual.getTime() + DURACAO_CONSULTA_MINUTOS * 60 * 1000);
    }

    return { horariosLivres };
  }
}