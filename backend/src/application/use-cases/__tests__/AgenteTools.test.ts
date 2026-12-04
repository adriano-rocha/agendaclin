import { AgenteTools } from "../AgenteTools";
import { IAgendamentoRepository } from "../../../domain/repositories/IAgendamentoRepository";
import { IAcaoConfirmacaoService } from "../../../application/services/IAcaoConfirmacaoService";
import { Agendamento, StatusAgendamento } from "../../../domain/entities/Agendamento";

describe("AgenteTools", () => {
  function criarRepositorioMock() {
    const mock: jest.Mocked<IAgendamentoRepository> & { transacao: jest.Mock } = {
      criar: jest.fn(),
      buscarConflitosDoDia: jest.fn(),
      buscarPorId: jest.fn(),
      listar: jest.fn(),
      listarComProfissional: jest.fn(),
      atualizarStatus: jest.fn(),
      transacao: jest.fn(),
    };
    return mock;
  }

  function criarAcaoConfirmacaoMock() {
    return {
      gerarToken: jest.fn(),
      verificarToken: jest.fn(),
    } as jest.Mocked<IAcaoConfirmacaoService>;
  }

  function criarAgenteTools(repositorioMock: any, acaoConfirmacaoMock?: any) {
    return new AgenteTools(repositorioMock, acaoConfirmacaoMock);
  }

  const contextValido = { usuarioId: 1, perfil: "PACIENTE" };
  const contextAdmin = { usuarioId: 999, perfil: "ADMIN" };

  function criarAgendamentoMock(overrides: Partial<Agendamento> = {}): Agendamento {
    return new Agendamento(
      overrides.id ?? 1,
      overrides.usuarioId ?? 1,
      overrides.profissionalId ?? 10,
      overrides.dataHoraInicio ?? new Date("2030-08-20T10:00:00"),
      new Date("2030-08-20T10:50:00"),
      overrides.status ?? "AGENDADO" as StatusAgendamento
    );
  }

  const agendamentoExemplo = criarAgendamentoMock();

  describe("validação de agendamentoId", () => {
    it("deve retornar erro para agendamentoId = 0 em cancelar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 0 }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });

    it("deve retornar erro para agendamentoId negativo em cancelar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: -1 }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });

    it("deve retornar erro para agendamentoId decimal (1.5) em cancelar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 1.5 }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });

    it("deve retornar erro para agendamentoId string ('abc') em cancelar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: "abc" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });

    it("deve retornar erro para agendamentoId = 0 em remarcar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("remarcar_agendamento", { agendamentoId: 0, novaDataHoraInicio: "2030-08-20T14:00:00" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });

    it("deve retornar erro para agendamentoId negativo em remarcar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("remarcar_agendamento", { agendamentoId: -5, novaDataHoraInicio: "2030-08-20T14:00:00" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });
  });

  describe("validação de profissionalId", () => {
    it("deve retornar erro para profissionalId = 0 em criar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("criar_agendamento", { profissionalId: 0, dataHoraInicio: "2030-08-20T10:00:00" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
      expect(repositorioMock.criar).not.toHaveBeenCalled();
    });

    it("deve retornar erro para profissionalId negativo em criar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("criar_agendamento", { profissionalId: -1, dataHoraInicio: "2030-08-20T10:00:00" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para profissionalId decimal (1.5) em criar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("criar_agendamento", { profissionalId: 1.5, dataHoraInicio: "2030-08-20T10:00:00" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para profissionalId string ('abc') em criar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("criar_agendamento", { profissionalId: "abc", dataHoraInicio: "2030-08-20T10:00:00" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para profissionalId = 0 em listar_horarios_livres", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("listar_horarios_livres", { profissionalId: 0, data: "2030-08-20" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para profissionalId negativo em listar_horarios_livres", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("listar_horarios_livres", { profissionalId: -1, data: "2030-08-20" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });
  });

  describe("validação de dataHoraInicio / novaDataHoraInicio", () => {
    it("deve retornar erro para dataHoraInicio inválida ('banana') em criar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("criar_agendamento", { profissionalId: 1, dataHoraInicio: "banana" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para dataHoraInicio vazia ('') em criar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("criar_agendamento", { profissionalId: 1, dataHoraInicio: "" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para novaDataHoraInicio inválida ('banana') em remarcar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("remarcar_agendamento", { agendamentoId: 1, novaDataHoraInicio: "banana" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });

    it("deve retornar erro para novaDataHoraInicio vazia ('') em remarcar_agendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("remarcar_agendamento", { agendamentoId: 1, novaDataHoraInicio: "" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarPorId).not.toHaveBeenCalled();
    });
  });

  describe("validação de data em listar_horarios_livres", () => {
    it("deve retornar erro para data formato inválido ('20-08-2030')", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("listar_horarios_livres", { profissionalId: 1, data: "20-08-2030" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });

    it("deve retornar erro para data formato inválido ('invalido')", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("listar_horarios_livres", { profissionalId: 1, data: "invalido" }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(repositorioMock.buscarConflitosDoDia).not.toHaveBeenCalled();
    });
  });

  describe("ferramenta desconhecida", () => {
    it("deve retornar erro para nome de ferramenta desconhecido", async () => {
      const repositorioMock = criarRepositorioMock();
      const agenteTools = criarAgenteTools(repositorioMock);

      const resultado = await agenteTools.executeTool("ferramenta_inexistente", {}, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toContain("Ferramenta desconhecida");
    });
  });

  describe("cancelar_agendamento - prepara ação pendente", () => {
    it("deve retornar pendente com token e resumo, sem chamar cancelarAgendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();
      acaoConfirmacaoMock.gerarToken.mockReturnValue("token-cancelar-123");

      repositorioMock.buscarPorId.mockResolvedValue(agendamentoExemplo);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 1 }, contextValido);

      expect(resultado.success).toBe(true);
      expect((resultado as any).pendente).toBe(true);
      expect((resultado as any).token).toBe("token-cancelar-123");
      expect((resultado as any).resumo).toContain("cancelar");
      expect((resultado as any).resumo).toContain("20/08/2030");
      expect(repositorioMock.buscarPorId).toHaveBeenCalledWith(1);
      expect(acaoConfirmacaoMock.gerarToken).toHaveBeenCalledWith(
        "cancelar",
        1,
        undefined,
        1
      );
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
    });

    it("paciente tentando cancelar agendamento de outro usuário: erro, sem token", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      const agendamentoOutroUsuario = criarAgendamentoMock({ usuarioId: 999 });
      repositorioMock.buscarPorId.mockResolvedValue(agendamentoOutroUsuario);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 1 }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("ACESSO_NEGADO");
      expect(acaoConfirmacaoMock.gerarToken).not.toHaveBeenCalled();
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
    });

    it("agendamento inexistente: erro, sem token", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      repositorioMock.buscarPorId.mockResolvedValue(null);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 999 }, contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(acaoConfirmacaoMock.gerarToken).not.toHaveBeenCalled();
    });

    it("admin pode preparar cancelamento de agendamento de outro usuário", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();
      acaoConfirmacaoMock.gerarToken.mockReturnValue("token-admin-cancelar");

      const agendamentoOutroUsuario = criarAgendamentoMock({ usuarioId: 999 });
      repositorioMock.buscarPorId.mockResolvedValue(agendamentoOutroUsuario);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 1 }, contextAdmin);

      expect(resultado.success).toBe(true);
      expect((resultado as any).pendente).toBe(true);
      expect((resultado as any).token).toBe("token-admin-cancelar");
      expect(acaoConfirmacaoMock.gerarToken).toHaveBeenCalledWith(
        "cancelar",
        1,
        undefined,
        999
      );
    });
  });

  describe("remarcar_agendamento - prepara ação pendente", () => {
    const novaDataHora = "2030-08-20T14:00:00";

    it("deve retornar pendente com token e resumo (inclui nova data), sem chamar remarcarAgendamento", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();
      acaoConfirmacaoMock.gerarToken.mockReturnValue("token-remarcar-456");

      repositorioMock.buscarPorId.mockResolvedValue(agendamentoExemplo);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executeTool(
        "remarcar_agendamento",
        { agendamentoId: 1, novaDataHoraInicio: novaDataHora },
        contextValido
      );

      expect(resultado.success).toBe(true);
      expect((resultado as any).pendente).toBe(true);
      expect((resultado as any).token).toBe("token-remarcar-456");
      expect((resultado as any).resumo).toContain("remarcar");
      expect((resultado as any).resumo).toContain("20/08/2030");
      expect((resultado as any).resumo).toContain("14:00");
      expect(repositorioMock.buscarPorId).toHaveBeenCalledWith(1);
      expect(acaoConfirmacaoMock.gerarToken).toHaveBeenCalledWith(
        "remarcar",
        1,
        new Date(novaDataHora),
        1
      );
      expect(repositorioMock.transacao).not.toHaveBeenCalled();
    });

    it("paciente tentando remarcar agendamento de outro usuário: erro, sem token", async () => {
      const repositorioMock = criarRepositorioMock();
      const acoConfirmacaoMock = criarAcaoConfirmacaoMock();

      const agendamentoOutroUsuario = criarAgendamentoMock({ usuarioId: 999 });
      repositorioMock.buscarPorId.mockResolvedValue(agendamentoOutroUsuario);

      const agenteTools = criarAgenteTools(repositorioMock, acoConfirmacaoMock);

      const resultado = await agenteTools.executeTool(
        "remarcar_agendamento",
        { agendamentoId: 1, novaDataHoraInicio: novaDataHora },
        contextValido
      );

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("ACESSO_NEGADO");
      expect(acoConfirmacaoMock.gerarToken).not.toHaveBeenCalled();
    });

    it("agendamento inexistente: erro, sem token", async () => {
      const repositorioMock = criarRepositorioMock();
      const acoConfirmacaoMock = criarAcaoConfirmacaoMock();

      repositorioMock.buscarPorId.mockResolvedValue(null);

      const agenteTools = criarAgenteTools(repositorioMock, acoConfirmacaoMock);

      const resultado = await agenteTools.executeTool(
        "remarcar_agendamento",
        { agendamentoId: 999, novaDataHoraInicio: novaDataHora },
        contextValido
      );

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBeDefined();
      expect(acoConfirmacaoMock.gerarToken).not.toHaveBeenCalled();
    });
  });

  describe("executarAcaoConfirmada", () => {
    it("com token válido de cancelar: executa cancelarAgendamento com parâmetros do token", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.verificarToken.mockReturnValue({
        finalidade: "agente-confirmacao",
        tipo: "cancelar",
        agendamentoId: 1,
        usuarioId: 1,
      });

      const agendamentoCancelado = criarAgendamentoMock({ status: "CANCELADO" });
      repositorioMock.buscarPorId.mockResolvedValue(agendamentoExemplo);
      repositorioMock.atualizarStatus.mockResolvedValue(agendamentoCancelado);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-valido-cancelar", contextValido);

      expect(resultado.success).toBe(true);
      expect(resultado.data).toEqual(agendamentoCancelado);
      expect(acaoConfirmacaoMock.verificarToken).toHaveBeenCalledWith("token-valido-cancelar");
      expect(repositorioMock.atualizarStatus).toHaveBeenCalledWith(1, "CANCELADO");
    });

    it("com token válido de remarcar: executa remarcarAgendamento com parâmetros do token", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      const novaDataHora = new Date("2030-08-20T14:00:00");
      const agendamentoRemarcado = criarAgendamentoMock({ dataHoraInicio: novaDataHora });

      acaoConfirmacaoMock.verificarToken.mockReturnValue({
        finalidade: "agente-confirmacao",
        tipo: "remarcar",
        agendamentoId: 1,
        novaDataHoraInicio: novaDataHora,
        usuarioId: 1,
      });

      repositorioMock.buscarPorId.mockResolvedValue(agendamentoExemplo);
      repositorioMock.transacao.mockImplementation(async (fn) => fn(repositorioMock));
      repositorioMock.atualizarStatus.mockResolvedValue(criarAgendamentoMock({ status: "CANCELADO" }));
      repositorioMock.criar.mockResolvedValue(agendamentoRemarcado);
      repositorioMock.buscarConflitosDoDia.mockResolvedValue([]);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-valido-remarcar", contextValido);

      expect(resultado.success).toBe(true);
      expect(resultado.data).toEqual(agendamentoRemarcado);
      expect(acaoConfirmacaoMock.verificarToken).toHaveBeenCalledWith("token-valido-remarcar");
      expect(repositorioMock.transacao).toHaveBeenCalled();
    });

    it("token inválido (assinatura): rejeitado e nada executado", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.verificarToken.mockImplementation(() => {
        throw new Error("TOKEN_INVALIDO");
      });

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-invalido", contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("TOKEN_INVALIDO");
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
      expect(repositorioMock.transacao).not.toHaveBeenCalled();
    });

    it("token expirado: rejeitado e nada executado", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.verificarToken.mockImplementation(() => {
        throw new Error("TOKEN_EXPIRADO");
      });

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-expirado", contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("TOKEN_EXPIRADO");
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
    });

    it("token com finalidade errada (ex: login): rejeitado e nada executado", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.verificarToken.mockReturnValue({
        finalidade: "login",
        tipo: "cancelar",
        agendamentoId: 1,
        usuarioId: 1,
      } as any);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-login", contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("TOKEN_FINALIDADE_INVALIDA");
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
    });

    it("token com tipo desconhecido: rejeitado e nada executado", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.verificarToken.mockReturnValue({
        finalidade: "agente-confirmacao",
        tipo: "excluir",
        agendamentoId: 1,
        usuarioId: 1,
      } as any);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-tipo-invalido", contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("TOKEN_TIPO_DESCONHECIDO");
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
    });

    it("token de outro usuário: rejeitado (403) e nada executado", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.verificarToken.mockReturnValue({
        finalidade: "agente-confirmacao",
        tipo: "cancelar",
        agendamentoId: 1,
        usuarioId: 999,
      });

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado = await agenteTools.executarAcaoConfirmada("token-outro-usuario", contextValido);

      expect(resultado.success).toBe(false);
      expect(resultado.error).toBe("TOKEN_USUARIO_DIFERENTE");
      expect(repositorioMock.atualizarStatus).not.toHaveBeenCalled();
    });

    it("reuso do mesmo token de remarcar depois de executado: falha (agendamento já cancelado)", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      const novaDataHora = new Date("2030-08-20T14:00:00");
      const agendamentoRemarcado = criarAgendamentoMock({ dataHoraInicio: novaDataHora });

      acaoConfirmacaoMock.verificarToken.mockReturnValue({
        finalidade: "agente-confirmacao",
        tipo: "remarcar",
        agendamentoId: 1,
        novaDataHoraInicio: novaDataHora,
        usuarioId: 1,
      });

      let primeiraExecucao = true;
      repositorioMock.buscarPorId.mockImplementation(() => {
        if (primeiraExecucao) {
          return Promise.resolve(agendamentoExemplo);
        }
        return Promise.resolve(criarAgendamentoMock({ status: "CANCELADO" }));
      });

      repositorioMock.transacao.mockImplementation(async (fn) => fn(repositorioMock));
      repositorioMock.atualizarStatus.mockResolvedValue(criarAgendamentoMock({ status: "CANCELADO" }));
      repositorioMock.criar.mockResolvedValue(agendamentoRemarcado);
      repositorioMock.buscarConflitosDoDia.mockResolvedValue([]);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado1 = await agenteTools.executarAcaoConfirmada("token-reuso", contextValido);
      expect(resultado1.success).toBe(true);

      // Após primeira execução, o agendamento original fica CANCELADO
      primeiraExecucao = false;

      const resultado2 = await agenteTools.executarAcaoConfirmada("token-reuso", contextValido);
      expect(resultado2.success).toBe(false);
      expect(resultado2.error).toContain("já está cancelado");
    });
  });

  describe("múltiplas ações pendentes na mesma resposta do modelo", () => {
    it("se modelo chamar cancelar e remarcar na mesma iteração, só a primeira vira acaoPendente", async () => {
      const repositorioMock = criarRepositorioMock();
      const acaoConfirmacaoMock = criarAcaoConfirmacaoMock();

      acaoConfirmacaoMock.gerarToken
        .mockReturnValueOnce("token-cancelar-1")
        .mockReturnValueOnce("token-remarcar-2");

      repositorioMock.buscarPorId.mockResolvedValue(agendamentoExemplo);

      const agenteTools = criarAgenteTools(repositorioMock, acaoConfirmacaoMock);

      const resultado1 = await agenteTools.executeTool("cancelar_agendamento", { agendamentoId: 1 }, contextValido);
      const resultado2 = await agenteTools.executeTool("remarcar_agendamento", { agendamentoId: 1, novaDataHoraInicio: "2030-08-20T14:00:00" }, contextValido);

      expect((resultado1 as any).pendente).toBe(true);
      expect((resultado2 as any).pendente).toBe(true);
      expect((resultado1 as any).token).toBe("token-cancelar-1");
      expect((resultado2 as any).token).toBe("token-remarcar-2");
    });
  });
});