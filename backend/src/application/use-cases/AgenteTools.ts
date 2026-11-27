import { IAgendamentoRepository } from "../../domain/repositories/IAgendamentoRepository";
import { IProfissionalRepository } from "../../domain/repositories/IProfissionalRepository";
import { ListarHorariosLivres } from "./ListarHorariosLivres";
import { CriarAgendamento } from "./CriarAgendamento";
import { CancelarAgendamento } from "./CancelarAgendamento";
import { RemarcarAgendamento } from "./RemarcarAgendamento";
import { BuscarAgendamentoPorId } from "./BuscarAgendamentoPorId";
import { PrismaProfissionalRepository } from "../../infra/database/repositories/PrismaProfissionalRepository";
import { IAcaoConfirmacaoService } from "../../application/services/IAcaoConfirmacaoService";

export interface AgenteContext {
  usuarioId: number;
  perfil: string;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  pendente?: boolean;
  token?: string;
  resumo?: string;
}

export class AgenteTools {
  private listarHorariosLivres: ListarHorariosLivres;
  private criarAgendamento: CriarAgendamento;
  private cancelarAgendamento: CancelarAgendamento;
  private remarcarAgendamento: RemarcarAgendamento;
  private buscarAgendamentoPorId: BuscarAgendamentoPorId;
  private profissionalRepository: IProfissionalRepository;
  private acaoConfirmacaoService: IAcaoConfirmacaoService;

  constructor(agendamentoRepository: IAgendamentoRepository, acaoConfirmacaoService?: IAcaoConfirmacaoService) {
    this.listarHorariosLivres = new ListarHorariosLivres(agendamentoRepository);
    this.criarAgendamento = new CriarAgendamento(agendamentoRepository);
    this.cancelarAgendamento = new CancelarAgendamento(agendamentoRepository);
    this.remarcarAgendamento = new RemarcarAgendamento(agendamentoRepository);
    this.buscarAgendamentoPorId = new BuscarAgendamentoPorId(agendamentoRepository);
    this.profissionalRepository = new PrismaProfissionalRepository();
    this.acaoConfirmacaoService = acaoConfirmacaoService!;
  }

  private validarIdInteiroPositivo(valor: any, nomeCampo: string): string | null {
    if (typeof valor !== "number" || !Number.isInteger(valor) || valor <= 0) {
      return `${nomeCampo} deve ser um inteiro positivo`;
    }
    return null;
  }

  private validarDataISO(valor: any, nomeCampo: string): string | null {
    if (typeof valor !== "string" || !valor.trim()) {
      return `${nomeCampo} deve ser uma string nao vazia no formato ISO 8601`;
    }
    const data = new Date(valor);
    if (isNaN(data.getTime())) {
      return `${nomeCampo} invalida: nao foi possivel parsear como data ISO 8601`;
    }
    return null;
  }

  private validarDataYYYYMMDD(valor: any, nomeCampo: string): string | null {
    if (typeof valor !== "string" || !valor.trim()) {
      return `${nomeCampo} deve ser uma string nao vazia no formato YYYY-MM-DD`;
    }
    const match = valor.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      return `${nomeCampo} formato invalido: use YYYY-MM-DD`;
    }
    const [, anoStr, mesStr, diaStr] = match;
    const ano = Number(anoStr);
    const mes = Number(mesStr);
    const dia = Number(diaStr);
    const dataObj = new Date(ano, mes - 1, dia);
    if (dataObj.getFullYear() !== ano || dataObj.getMonth() !== mes - 1 || dataObj.getDate() !== dia) {
      return `${nomeCampo} invalida: data nao existe`;
    }
    return null;
  }

  async listar_horarios_livres(profissionalId: number, data: string): Promise<ToolResult> {
    const erroProf = this.validarIdInteiroPositivo(profissionalId, "profissionalId");
    if (erroProf) return { success: false, error: erroProf };

    const erroData = this.validarDataYYYYMMDD(data, "data");
    if (erroData) return { success: false, error: erroData };

    try {
      const resultado = await this.listarHorariosLivres.executar({ profissionalId, data });
      return { success: true, data: resultado };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async criar_agendamento(profissionalId: number, dataHoraInicio: string, context: AgenteContext): Promise<ToolResult> {
    const erroProf = this.validarIdInteiroPositivo(profissionalId, "profissionalId");
    if (erroProf) return { success: false, error: erroProf };

    const erroData = this.validarDataISO(dataHoraInicio, "dataHoraInicio");
    if (erroData) return { success: false, error: erroData };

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
    const erroId = this.validarIdInteiroPositivo(agendamentoId, "agendamentoId");
    if (erroId) return { success: false, error: erroId };

    try {
      const agendamento = await this.buscarAgendamentoPorId.executar(agendamentoId);

      if (!agendamento) {
        return { success: false, error: "Agendamento não encontrado" };
      }

      if (context.perfil !== "ADMIN" && agendamento.usuarioId !== context.usuarioId) {
        return { success: false, error: "ACESSO_NEGADO" };
      }

      // Gera token para confirmação posterior
      const token = this.acaoConfirmacaoService.gerarToken(
        "cancelar",
        agendamentoId,
        undefined,
        context.usuarioId
      );

      const dataFormatada = agendamento.dataHoraInicio.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      return {
        success: true,
        pendente: true,
        token,
        resumo: `Confirma cancelar agendamento em ${dataFormatada}?`,
      };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async remarcar_agendamento(agendamentoId: number, novaDataHoraInicio: string, context: AgenteContext): Promise<ToolResult> {
    const erroId = this.validarIdInteiroPositivo(agendamentoId, "agendamentoId");
    if (erroId) return { success: false, error: erroId };

    const erroData = this.validarDataISO(novaDataHoraInicio, "novaDataHoraInicio");
    if (erroData) return { success: false, error: erroData };

    try {
      const agendamento = await this.buscarAgendamentoPorId.executar(agendamentoId);

      if (!agendamento) {
        return { success: false, error: "Agendamento não encontrado" };
      }

      if (context.perfil !== "ADMIN" && agendamento.usuarioId !== context.usuarioId) {
        return { success: false, error: "ACESSO_NEGADO" };
      }

      const novaData = new Date(novaDataHoraInicio);

      // Gera token para confirmação posterior
      const token = this.acaoConfirmacaoService.gerarToken(
        "remarcar",
        agendamentoId,
        novaData,
        context.usuarioId
      );

      const dataAtualFormatada = agendamento.dataHoraInicio.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const novaDataFormatada = novaData.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      return {
        success: true,
        pendente: true,
        token,
        resumo: `Confirma remarcar agendamento de ${dataAtualFormatada} para ${novaDataFormatada}?`,
      };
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
        description: "Cria um agendamento para o paciente autenticado com o profissional na data/hora indicada. Duracao fixa: 50 min. Retorna erro se houver conflito de horário (profissional OU paciente).",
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
        description: "Cancela agendamento existente se tiver >= 2h de antecedencia. Paciente só cancela o próprio; admin cancela qualquer.",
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
        description: "Cancela agendamento antigo e cria novo no horário indicado (transação atomica). Valida antecedência no antigo e conflito no novo.",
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

  async executarAcaoConfirmada(token: string, context: AgenteContext): Promise<ToolResult> {
    let payload: any;
    try {
      payload = this.acaoConfirmacaoService.verificarToken(token);
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }

    // Validações de segurança adicionais (caso o serviço não tenha validado)
    if (payload.finalidade !== "agente-confirmacao") {
      return { success: false, error: "TOKEN_FINALIDADE_INVALIDA" };
    }

    if (payload.tipo !== "cancelar" && payload.tipo !== "remarcar") {
      return { success: false, error: "TOKEN_TIPO_DESCONHECIDO" };
    }

    // Verifica se o token pertence ao usuário autenticado
    if (payload.usuarioId !== context.usuarioId) {
      return { success: false, error: "TOKEN_USUARIO_DIFERENTE" };
    }

    try {
      if (payload.tipo === "cancelar") {
        const resultado = await this.cancelarAgendamento.executar(payload.agendamentoId);
        return { success: true, data: resultado };
      }

      if (payload.tipo === "remarcar") {
        const resultado = await this.remarcarAgendamento.executar({
          agendamentoId: payload.agendamentoId,
          novaDataHoraInicio: payload.novaDataHoraInicio!,
          usuarioId: context.usuarioId,
          perfil: context.perfil,
        });
        return { success: true, data: resultado };
      }

      return { success: false, error: "TOKEN_TIPO_DESCONHECIDO" };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }
}