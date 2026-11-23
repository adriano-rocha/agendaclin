import { IAgendamentoRepository } from "../../domain/repositories/IAgendamentoRepository";
import { IProfissionalRepository } from "../../domain/repositories/IProfissionalRepository";
import { ListarHorariosLivres } from "./ListarHorariosLivres";
import { CriarAgendamento } from "./CriarAgendamento";
import { CancelarAgendamento } from "./CancelarAgendamento";
import { RemarcarAgendamento } from "./RemarcarAgendamento";
import { BuscarAgendamentoPorId } from "./BuscarAgendamentoPorId";
import { PrismaProfissionalRepository } from "../../infra/database/repositories/PrismaProfissionalRepository";

export interface AgenteContext {
  usuarioId: number;
  perfil: string;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
}

export class AgenteTools {
  private listarHorariosLivres: ListarHorariosLivres;
  private criarAgendamento: CriarAgendamento;
  private cancelarAgendamento: CancelarAgendamento;
  private remarcarAgendamento: RemarcarAgendamento;
  private buscarAgendamentoPorId: BuscarAgendamentoPorId;
  private profissionalRepository: IProfissionalRepository;

  constructor(agendamentoRepository: IAgendamentoRepository) {
    this.listarHorariosLivres = new ListarHorariosLivres(agendamentoRepository);
    this.criarAgendamento = new CriarAgendamento(agendamentoRepository);
    this.cancelarAgendamento = new CancelarAgendamento(agendamentoRepository);
    this.remarcarAgendamento = new RemarcarAgendamento(agendamentoRepository);
    this.buscarAgendamentoPorId = new BuscarAgendamentoPorId(agendamentoRepository);
    this.profissionalRepository = new PrismaProfissionalRepository();
  }

  async listar_horarios_livres(profissionalId: number, data: string): Promise<ToolResult> {
    try {
      const resultado = await this.listarHorariosLivres.executar({ profissionalId, data });
      return { success: true, data: resultado };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async criar_agendamento(profissionalId: number, dataHoraInicio: string, context: AgenteContext): Promise<ToolResult> {
    try {
      const novoAgendamento = await this.criarAgendamento.executar({
        usuarioId: context.usuarioId,
        profissionalId,
        dataHoraInicio: new Date(dataHoraInicio),
      });

      const profissional = await this.profissionalRepository.buscarPorId(novoAgendamento.profissionalId);

      return { 
        success: true, 
        data: { 
          agendamento: novoAgendamento,
          profissional 
        } 
      };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async cancelar_agendamento(agendamentoId: number, context: AgenteContext): Promise<ToolResult> {
    try {
      const agendamento = await this.buscarAgendamentoPorId.executar(agendamentoId);

      if (context.perfil !== "ADMIN" && agendamento.usuarioId !== context.usuarioId) {
        return { success: false, error: "ACESSO_NEGADO" };
      }

      const agendamentoCancelado = await this.cancelarAgendamento.executar(agendamentoId);
      return { success: true, data: agendamentoCancelado };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async remarcar_agendamento(agendamentoId: number, novaDataHoraInicio: string, context: AgenteContext): Promise<ToolResult> {
    try {
      const resultado = await this.remarcarAgendamento.executar({
        agendamentoId,
        novaDataHoraInicio: new Date(novaDataHoraInicio),
        usuarioId: context.usuarioId,
        perfil: context.perfil,
      });
      return { success: true, data: resultado };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  getToolDefinitions() {
    return [
      {
        name: "listar_horarios_livres",
        description: "Retorna horários livres (slots de 50 min) de um profissional em uma data. Expediente: 08:00 a 17:10.",
        parameters: {
          type: "object",
          properties: {
            profissionalId: { type: "number", description: "ID do profissional" },
            data: { type: "string", description: "Data no formato YYYY-MM-DD" },
          },
          required: ["profissionalId", "data"],
        },
      },
      {
        name: "criar_agendamento",
        description: "Cria um agendamento para o paciente autenticado com o profissional na data/hora indicada. Duração fixa: 50 min. Retorna erro se houver conflito de horário (profissional OU paciente).",
        parameters: {
          type: "object",
          properties: {
            profissionalId: { type: "number", description: "ID do profissional" },
            dataHoraInicio: { type: "string", description: "Data e hora de início no formato ISO 8601 (ex: 2026-08-20T10:00:00)" },
          },
          required: ["profissionalId", "dataHoraInicio"],
        },
      },
      {
        name: "cancelar_agendamento",
        description: "Cancela agendamento existente se tiver >= 2h de antecedência. Paciente só cancela o próprio; admin cancela qualquer.",
        parameters: {
          type: "object",
          properties: {
            agendamentoId: { type: "number", description: "ID do agendamento a cancelar" },
          },
          required: ["agendamentoId"],
        },
      },
      {
        name: "remarcar_agendamento",
        description: "Cancela agendamento antigo e cria novo no horário indicado (transação atômica). Valida antecedência no antigo e conflito no novo.",
        parameters: {
          type: "object",
          properties: {
            agendamentoId: { type: "number", description: "ID do agendamento atual" },
            novaDataHoraInicio: { type: "string", description: "Nova data/hora no formato ISO 8601" },
          },
          required: ["agendamentoId", "novaDataHoraInicio"],
        },
      },
    ];
  }

  async executeTool(name: string, args: any, context: AgenteContext): Promise<ToolResult> {
    switch (name) {
      case "listar_horarios_livres":
        return this.listar_horarios_livres(args.profissionalId, args.data);
      case "criar_agendamento":
        return this.criar_agendamento(args.profissionalId, args.dataHoraInicio, context);
      case "cancelar_agendamento":
        return this.cancelar_agendamento(args.agendamentoId, context);
      case "remarcar_agendamento":
        return this.remarcar_agendamento(args.agendamentoId, args.novaDataHoraInicio, context);
      default:
        return { success: false, error: `Ferramenta desconhecida: ${name}` };
    }
  }
}