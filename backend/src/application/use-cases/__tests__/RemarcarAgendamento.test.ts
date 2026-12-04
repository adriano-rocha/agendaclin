import { RemarcarAgendamento } from "../RemarcarAgendamento";
import { Agendamento } from "../../../domain/entities/Agendamento";

describe("RemarcarAgendamento", () => {
  function criarRepositorioMock() {
    const mock: any = {
      criar: jest.fn(),
      buscarConflitosDoDia: jest.fn(),
      buscarPorId: jest.fn(),
      listar: jest.fn(),
      listarComProfissional: jest.fn(),
      atualizarStatus: jest.fn(),
      transacao: jest.fn(async (fn: any) => fn(mock)),
    };
    return mock;
  }

  const agendamentoId = 1;
  const profissionalId = 1;
  const pacienteId = 1;
  // Usar datas no futuro (ano 2030) para evitar erro HORARIO_PASSADO
  const dataAntiga = new Date("2030-08-20T10:00:00");
  const dataNova = new Date("2030-08-20T14:00:00");

  const agendamentoExistente = new Agendamento(
    agendamentoId,
    pacienteId,
    profissionalId,
    dataAntiga,
    new Date(dataAntiga.getTime() + 50 * 60 * 1000),
    "PENDENTE"
  );

  it("deve remarcar com sucesso quando paciente é dono e novo horário está livre", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.buscarPorId.mockResolvedValue(agendamentoExistente);
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([]);
    repositorioMock.atualizarStatus.mockResolvedValue({
      ...agendamentoExistente,
      status: "CANCELADO",
    });
    repositorioMock.criar.mockImplementation(async (a: Agendamento) => a);

    const useCase = new RemarcarAgendamento(repositorioMock as any);
    const resultado = await useCase.executar({
      agendamentoId,
      novaDataHoraInicio: dataNova,
      usuarioId: pacienteId,
      perfil: "PACIENTE",
    });

    expect(resultado.dataHoraInicio).toEqual(dataNova);
    expect(repositorioMock.atualizarStatus).toHaveBeenCalledWith(agendamentoId, "CANCELADO");
    // criar é chamado 2x: 1x na validação de conflito (step 5) + 1x na transação (step 6)
    expect(repositorioMock.criar).toHaveBeenCalledTimes(2);
  });

  it("deve remarcar com sucesso quando ADMIN remarca agendamento de outro paciente", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.buscarPorId.mockResolvedValue(agendamentoExistente);
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([]);
    repositorioMock.atualizarStatus.mockResolvedValue({ ...agendamentoExistente, status: "CANCELADO" });
    repositorioMock.criar.mockImplementation(async (a: Agendamento) => a);

    const useCase = new RemarcarAgendamento(repositorioMock as any);
    const resultado = await useCase.executar({
      agendamentoId,
      novaDataHoraInicio: dataNova,
      usuarioId: 999,
      perfil: "ADMIN",
    });

    expect(resultado.dataHoraInicio).toEqual(dataNova);
  });

  it("deve falhar com ACESSO_NEGADO quando paciente tenta remarcar agendamento de outro", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.buscarPorId.mockResolvedValue(agendamentoExistente);

    const useCase = new RemarcarAgendamento(repositorioMock as any);

    await expect(
      useCase.executar({
        agendamentoId,
        novaDataHoraInicio: dataNova,
        usuarioId: 999,
        perfil: "PACIENTE",
      })
    ).rejects.toThrow("ACESSO_NEGADO");
  });

  it("deve falhar com HORARIO_PASSADO quando nova data é no passado", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.buscarPorId.mockResolvedValue(agendamentoExistente);

    const useCase = new RemarcarAgendamento(repositorioMock as any);
    const passado = new Date(Date.now() - 1000 * 60 * 60);

    await expect(
      useCase.executar({
        agendamentoId,
        novaDataHoraInicio: passado,
        usuarioId: pacienteId,
        perfil: "PACIENTE",
      })
    ).rejects.toThrow("HORARIO_PASSADO");
  });

  it("deve falhar com ANTECEDENCIA_INSUFICIENTE quando agendamento antigo tem <2h", async () => {
    const repositorioMock = criarRepositorioMock();
    const agendamentoProximo = new Agendamento(
      agendamentoId,
      pacienteId,
      profissionalId,
      new Date(Date.now() + 1000 * 60 * 60), // 1h no futuro
      new Date(Date.now() + 1000 * 60 * 60 + 50 * 60 * 1000),
      "PENDENTE"
    );
    repositorioMock.buscarPorId.mockResolvedValue(agendamentoProximo);

    const useCase = new RemarcarAgendamento(repositorioMock as any);

    await expect(
      useCase.executar({
        agendamentoId,
        novaDataHoraInicio: dataNova,
        usuarioId: pacienteId,
        perfil: "PACIENTE",
      })
    ).rejects.toThrow("ANTECEDENCIA_INSUFICIENTE");
  });

  it("deve falhar com CONFLITO_HORARIO quando novo horário já está ocupado", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.buscarPorId.mockResolvedValue(agendamentoExistente);
    repositorioMock.buscarConflitosDoDia.mockResolvedValue([
      new Agendamento(
        2,
        2,
        profissionalId,
        dataNova,
        new Date(dataNova.getTime() + 50 * 60 * 1000),
        "PENDENTE"
      ),
    ]);

    const useCase = new RemarcarAgendamento(repositorioMock as any);

    await expect(
      useCase.executar({
        agendamentoId,
        novaDataHoraInicio: dataNova,
        usuarioId: pacienteId,
        perfil: "PACIENTE",
      })
    ).rejects.toThrow("CONFLITO_HORARIO");
  });

  it("deve falhar com AGENDAMENTO_NAO_ENCONTRADO quando ID não existe", async () => {
    const repositorioMock = criarRepositorioMock();
    repositorioMock.buscarPorId.mockResolvedValue(null);

    const useCase = new RemarcarAgendamento(repositorioMock as any);

    await expect(
      useCase.executar({
        agendamentoId: 999,
        novaDataHoraInicio: dataNova,
        usuarioId: pacienteId,
        perfil: "PACIENTE",
      })
    ).rejects.toThrow("Agendamento não encontrado");
  });
});