import { AgenteTools } from "../AgenteTools";
import { IAgendamentoRepository } from "../../../domain/repositories/IAgendamentoRepository";
import { Agendamento } from "../../../domain/entities/Agendamento";

describe("AgenteTools", () => {
  function criarRepositorioMock() {
    const mock: jest.Mocked<IAgendamentoRepository> & { transacao: jest.Mock } = {
      criar: jest.fn(),
      buscarConflitosDoDia: jest.fn(),
      buscarPorId: jest.fn(),
      listar: jest.fn(),
      atualizarStatus: jest.fn(),
      transacao: jest.fn(),
    };
    return mock;
  }

  function criarAgenteTools(repositorioMock: any) {
    return new AgenteTools(repositorioMock);
  }

  const contextValido = { usuarioId: 1, perfil: "PACIENTE" };
  const contextAdmin = { usuarioId: 999, perfil: "ADMIN" };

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
});