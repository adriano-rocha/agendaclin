import { IAgendamentoRepository } from "../../domain/repositories/IAgendamentoRepository";
import { IProfissionalRepository } from "../../domain/repositories/IProfissionalRepository";
import { ListarHorariosLivres } from "./ListarHorariosLivres";
import { CriarAgendamento } from "./CriarAgendamento";
import { CancelarAgendamento } from "./CancelarAgendamento";
import { RemarcarAgendamento } from "./RemarcarAgendamento";
import { BuscarAgendamentoPorId } from "./BuscarAgendamentoPorId";
import { ListarProfissionais } from "./ListarProfissionais";
import { ListarMeusAgendamentos } from "./ListarMeusAgendamentos";
import { PrismaProfissionalRepository } from "../../infra/database/repositories/PrismaProfissionalRepository";
import { IAcaoConfirmacaoService } from "../../application/services/IAcaoConfirmacaoService";
import { CriarSessaoCheckout } from "./CriarSessaoCheckout";
import { PrismaEspecialidadeRepository } from "../../infra/database/repositories/PrismaEspecialidadeRepository";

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
  private listarProfissionais: ListarProfissionais;
  private listarMeusAgendamentos: ListarMeusAgendamentos;
  private profissionalRepository: IProfissionalRepository;
  private especialidadeRepository: PrismaEspecialidadeRepository;
  private criarSessaoCheckout: CriarSessaoCheckout;
  private acaoConfirmacaoService: IAcaoConfirmacaoService;

  constructor(agendamentoRepository: IAgendamentoRepository, acaoConfirmacaoService: IAcaoConfirmacaoService) {
    this.listarHorariosLivres = new ListarHorariosLivres(agendamentoRepository);
    this.criarAgendamento = new CriarAgendamento(agendamentoRepository);
    this.cancelarAgendamento = new CancelarAgendamento(agendamentoRepository);
    this.remarcarAgendamento = new RemarcarAgendamento(agendamentoRepository);
    this.buscarAgendamentoPorId = new BuscarAgendamentoPorId(agendamentoRepository);
    this.listarProfissionais = new ListarProfissionais(new PrismaProfissionalRepository());
    this.listarMeusAgendamentos = new ListarMeusAgendamentos(agendamentoRepository);
    this.profissionalRepository = new PrismaProfissionalRepository();
    this.especialidadeRepository = new PrismaEspecialidadeRepository();
    this.criarSessaoCheckout = new CriarSessaoCheckout();
    this.acaoConfirmacaoService = acaoConfirmacaoService;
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

  private validarDataDDMM(valor: any, nomeCampo: string): { valida: boolean; dataYYYYMMDD?: string; erro?: string } {
    if (typeof valor !== "string" || !valor.trim()) {
      return { valida: false, erro: `${nomeCampo} deve ser uma string nao vazia no formato DD/MM (ex: 15/12)` };
    }
    const valorTrim = valor.trim();
    
    // Aceita DD/MM ou DD/MM/YYYY
    const match = valorTrim.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?$/);
    if (!match) {
      return { valida: false, erro: `${nomeCampo} formato invalido: use DD/MM (ex: 15/12)` };
    }
    
    const dia = Number(match[1]);
    const mes = Number(match[2]);
    const ano = match[3] ? Number(match[3]) : new Date().getFullYear();
    
    const dataObj = new Date(ano, mes - 1, dia);
    if (dataObj.getFullYear() !== ano || dataObj.getMonth() !== mes - 1 || dataObj.getDate() !== dia) {
      return { valida: false, erro: `${nomeCampo} invalida: data nao existe` };
    }
    
    // Retorna no formato YYYY-MM-DD para uso interno
    const mesStr = String(mes).padStart(2, '0');
    const diaStr = String(dia).padStart(2, '0');
    return { valida: true, dataYYYYMMDD: `${ano}-${mesStr}-${diaStr}` };
  }

  async buscar_profissionais(termo?: string): Promise<ToolResult> {
    try {
      const profissionais = await this.listarProfissionais.executar({ termo });
      
      if (profissionais.length === 0) {
        return { 
          success: true, 
          data: [],
          resumo: "Nenhum profissional encontrado com esse termo."
        };
      }

      const listaFormatada = profissionais.map(p => 
        `${p.nome} (${p.especialidade?.nome || 'Especialidade não informada'}) - ID: ${p.id}`
      ).join('\n');

      return { 
        success: true, 
        data: profissionais,
        resumo: `Profissionais encontrados:\n${listaFormatada}`
      };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async listar_meus_agendamentos(apenasFuturos?: boolean, context?: AgenteContext): Promise<ToolResult> {
    try {
      const usuarioId = context?.usuarioId;
      if (!usuarioId) {
        return { success: false, error: "Usuário não autenticado" };
      }

      const agendamentos = await this.listarMeusAgendamentos.executar({ 
        usuarioId, 
        apenasFuturos: apenasFuturos ?? true 
      });
      
      if (agendamentos.length === 0) {
        return { 
          success: true, 
          data: [],
          resumo: apenasFuturos ? "Você não possui agendamentos futuros." : "Você não possui agendamentos."
        };
      }

      const listaFormatada = agendamentos.map(a => {
        const dataFormatada = a.dataHoraInicio.toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        const profissional = (a as any).profissional;
        const profissionalNome = profissional?.nome || `Profissional ${a.profissionalId}`;
        const especialidadeNome = profissional?.especialidade?.nome || '';
        const profInfo = especialidadeNome ? `${profissionalNome} (${especialidadeNome})` : profissionalNome;
        return `${dataFormatada} – ${profInfo} – ${a.status}`;
      }).join('\n');

      return { 
        success: true, 
        data: agendamentos,
        resumo: `Seus agendamentos${apenasFuturos ? ' futuros' : ''}:\n${listaFormatada}`
      };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }

  async listar_horarios_livres(profissionalId: number, data: string): Promise<ToolResult> {
    const erroProf = this.validarIdInteiroPositivo(profissionalId, "profissionalId");
    if (erroProf) return { success: false, error: erroProf };

    const validacaoData = this.validarDataDDMM(data, "data");
    if (!validacaoData.valida) return { success: false, error: validacaoData.erro! };

    try {
      const resultado = await this.listarHorariosLivres.executar({ profissionalId, data: validacaoData.dataYYYYMMDD! });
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
      // Valida se o profissional existe
      const profissional = await this.profissionalRepository.buscarPorId(profissionalId);
      if (!profissional) {
        return { success: false, error: "Profissional não encontrado" };
      }

      // Valida conflitos antecipadamente (mesma lógica do use case)
      const dataInicio = new Date(dataHoraInicio);

      const conflitos = await this.criarAgendamento.verificarConflitos(context.usuarioId, profissionalId, dataInicio);
      if (conflitos) {
        return { success: false, error: conflitos };
      }

      // Gera token para confirmação posterior (não cria ainda)
      const token = this.acaoConfirmacaoService.gerarToken(
        "criar",
        undefined, // agendamentoId ainda não existe
        dataInicio,
        context.usuarioId,
        profissionalId // passa profissionalId no payload para uso posterior
      );

      const dataFormatada = dataInicio.toLocaleString("pt-BR", {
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
        resumo: `Confirma agendamento para ${dataFormatada} com ${profissional.nome}?`,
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
            data: { type: "string", description: "Data no formato DD/MM (ex: 15/12). O ano será o ano atual." },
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
        description: "Prepara o cancelamento de um agendamento existente (exige >= 2h de antecedência). Chame esta ferramenta sempre que o paciente pedir para cancelar. Ela NÃO cancela: devolve uma ação pendente que o paciente confirma por um botão no sistema. Paciente só cancela o próprio; admin cancela qualquer.",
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
        description: "Prepara a remarcação de um agendamento para um novo horário. Chame esta ferramenta sempre que o paciente pedir para remarcar. Ela NÃO remarca: devolve uma ação pendente que o paciente confirma por um botão no sistema.",
        parameters: {
          type: "object",
          properties: {
            agendamentoId: { type: "number", description: "ID do agendamento atual" },
            novaDataHoraInicio: { type: "string", description: "Nova data/hora no formato ISO 8601" },
          },
          required: ["agendamentoId", "novaDataHoraInicio"],
        },
      },
      {
        name: "buscar_profissionais",
        description: "Busca profissionais por nome ou especialidade. Retorna lista com ID, nome e especialidade. Use esta ferramenta quando o paciente mencionar um profissional ou especialidade (ex: 'pediatra', 'Dr. João') para obter o ID necessário para agendar.",
        parameters: {
          type: "object",
          properties: {
            termo: { type: "string", description: "Nome do profissional ou especialidade para buscar (ex: 'pediatra', 'cardiologia', 'Dr. Silva')" },
          },
          required: [],
        },
      },
      {
        name: "listar_meus_agendamentos",
        description: "Lista os agendamentos do paciente autenticado. Use SEMPRE antes de cancelar ou remarcar, para que o paciente escolha qual agendamento deseja alterar. Retorna ID, data/hora, profissional e status.",
        parameters: {
          type: "object",
          properties: {
            apenasFuturos: { type: "boolean", description: "Se true, lista apenas agendamentos futuros (padrão: true)" },
          },
          required: [],
        },
      },
    ];
  }

  async executeTool(name: string, args: any, context: AgenteContext): Promise<ToolResult> {
    switch (name) {
      case "buscar_profissionais":
        return this.buscar_profissionais(args.termo);
      case "listar_meus_agendamentos":
        return this.listar_meus_agendamentos(args.apenasFuturos, context);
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

    if (payload.tipo !== "cancelar" && payload.tipo !== "remarcar" && payload.tipo !== "criar") {
      return { success: false, error: "TOKEN_TIPO_DESCONHECIDO" };
    }

    // Verifica se o token pertence ao usuário autenticado
    if (payload.usuarioId !== context.usuarioId) {
      return { success: false, error: "TOKEN_USUARIO_DIFERENTE" };
    }

    try {
      if (payload.tipo === "cancelar") {
        const agendamentoAntes = await this.buscarAgendamentoPorId.executar(payload.agendamentoId);
        const resultado = await this.cancelarAgendamento.executar(payload.agendamentoId);
        
        const dataFormatada = agendamentoAntes?.dataHoraInicio 
          ? agendamentoAntes.dataHoraInicio.toLocaleString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "data não informada";
        
        return { 
          success: true, 
          data: resultado,
          resumo: `Agendamento cancelado com sucesso!\n\nO agendamento de ${dataFormatada} foi cancelado.`
        };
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

      if (payload.tipo === "criar") {
        const resultado = await this.criarAgendamento.executar({
          usuarioId: context.usuarioId,
          profissionalId: payload.profissionalId!,
          dataHoraInicio: payload.novaDataHoraInicio!,
        });
        
        // Formata a data/hora para exibição amigável
        const dataFormatada = new Date(payload.novaDataHoraInicio!).toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        
        // Busca o nome do profissional e especialidade para a mensagem e checkout
        const profissional = await this.profissionalRepository.buscarPorId(payload.profissionalId!);
        const nomeProfissional = profissional?.nome || "o profissional";
        
        // Busca especialidade para pegar o preço
        const especialidade = profissional 
          ? await this.especialidadeRepository.buscarPorId(profissional.especialidadeId)
          : null;
        
        // Gera sessão de checkout Stripe
        let urlPagamento: string | null = null;
        if (especialidade && especialidade.preco && Number(especialidade.preco) > 0) {
          try {
            const checkout = await this.criarSessaoCheckout.executar({
              agendamentoId: resultado.id!,
              nomeEspecialidade: especialidade.nome,
              preco: Number(especialidade.preco),
            });
            urlPagamento = checkout.url;
          } catch (erro: any) {
            console.error("[AGENTE] Erro ao gerar checkout:", erro.message);
          }
        }
        
        let resumo = `Agendamento confirmado para ${dataFormatada} com ${nomeProfissional}!`;
        
        if (urlPagamento) {
          resumo += `\n\nPara finalizar, realize o pagamento:`;
          resumo += `\n${urlPagamento}`;
          resumo += `\n\nO agendamento será confirmado após o pagamento.`;
        } else {
          resumo += `\n\nNao foi possivel gerar o link de pagamento. Entre em contato com a clinica.`;
        }
        
        return { 
          success: true, 
          data: { ...resultado, urlPagamento },
          resumo
        };
      }

      return { success: false, error: "TOKEN_TIPO_DESCONHECIDO" };
    } catch (erro: any) {
      return { success: false, error: erro.message };
    }
  }
}