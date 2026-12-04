import { ListarHorariosLivres } from "../ListarHorariosLivres";
import { IAgendamentoRepository } from "../../../domain/repositories/IAgendamentoRepository";
import { Agendamento } from "../../../domain/entities/Agendamento";

describe("ListarHorariosLivres", () => {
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

  const dataTeste = "2026-08-20";
  const profissionalId = 1;

  it("deve retornar todos os slots do expediente quando não há agendamentos", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.listar.mockResolvedValue({ dados: [], total: 0 });
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([]);

    const useCase = new ListarHorariosLivres(repositorioMock);
    const resultado = await useCase.executar({ profissionalId, data: dataTeste });

    expect(resultado.horariosLivres).toHaveLength(12);
    expect(resultado.horariosLivres[0]).toBe("08:00");
    expect(resultado.horariosLivres[11]).toBe("17:10");
  });

  it("deve excluir horários ocupados (não cancelados) que coincidem com slots", async () => {
    const repositorioMock = criarRepositorioMock();

    const agendamentoOcupado = new Agendamento(
      1,
      2,
      profissionalId,
      new Date("2026-08-20T09:40:00"),
      new Date("2026-08-20T10:30:00"),
      "PENDENTE"
    );

    repositorioMock.listar.mockResolvedValue({ dados: [agendamentoOcupado], total: 1 });
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([agendamentoOcupado]);

    const useCase = new ListarHorariosLivres(repositorioMock);
    const resultado = await useCase.executar({ profissionalId, data: dataTeste });

    expect(resultado.horariosLivres).not.toContain("09:40");
    expect(resultado.horariosLivres).toHaveLength(11);
  });

  it("não deve excluir horários de agendamentos cancelados", async () => {
    const repositorioMock = criarRepositorioMock();

    const agendamentoCancelado = new Agendamento(
      1,
      2,
      profissionalId,
      new Date("2026-08-20T09:40:00"),
      new Date("2026-08-20T10:30:00"),
      "CANCELADO"
    );

    repositorioMock.listar.mockResolvedValue({ dados: [agendamentoCancelado], total: 1 });
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([]);

    const useCase = new ListarHorariosLivres(repositorioMock);
    const resultado = await useCase.executar({ profissionalId, data: dataTeste });

    expect(resultado.horariosLivres).toContain("09:40");
    expect(resultado.horariosLivres).toHaveLength(12);
  });

  it("deve lançar erro para data em formato inválido", async () => {
    const repositorioMock = criarRepositorioMock();
    const useCase = new ListarHorariosLivres(repositorioMock);

    await expect(
      useCase.executar({ profissionalId, data: "20-08-2026" })
    ).rejects.toThrow("DATA_INVALIDA");

    await expect(
      useCase.executar({ profissionalId, data: "invalido" })
    ).rejects.toThrow("DATA_INVALIDA");
  });

  it("deve retornar slots corretos para data com agendamento no último horário", async () => {
    const repositorioMock = criarRepositorioMock();

    const agendamentoUltimo = new Agendamento(
      1,
      2,
      profissionalId,
      new Date("2026-08-20T17:10:00"),
      new Date("2026-08-20T18:00:00"),
      "PENDENTE"
    );

    repositorioMock.listar.mockResolvedValue({ dados: [agendamentoUltimo], total: 1 });
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([agendamentoUltimo]);

    const useCase = new ListarHorariosLivres(repositorioMock);
    const resultado = await useCase.executar({ profissionalId, data: dataTeste });

    expect(resultado.horariosLivres).not.toContain("17:10");
    expect(resultado.horariosLivres).toHaveLength(11);
  });
});