import jwt from "jsonwebtoken";
import { createHmac } from "crypto";
import { JwtAcaoConfirmacaoService } from "../JwtAcaoConfirmacaoService";

const SECRET_TEST = "test-secret-123";

// Deriva o segredo da mesma forma que o serviço
function getDerivedSecret(base: string): string {
  return createHmac("sha256", base).update("agente-confirmacao").digest("hex");
}

describe("JwtAcaoConfirmacaoService", () => {
  let service: JwtAcaoConfirmacaoService;
  let secretOriginal: string | undefined;

  beforeAll(() => {
    secretOriginal = process.env.JWT_SECRET;
    process.env.JWT_SECRET = SECRET_TEST;
  });

  afterAll(() => {
    if (secretOriginal !== undefined) {
      process.env.JWT_SECRET = secretOriginal;
    } else {
      delete process.env.JWT_SECRET;
    }
  });

  beforeEach(() => {
    service = new JwtAcaoConfirmacaoService();
  });

  describe("gerarToken", () => {
    it("deve gerar token válido para cancelar", () => {
      const token = service.gerarToken("cancelar", 1, undefined, 1);

      expect(typeof token).toBe("string");
      expect(token.split(".").length).toBe(3); // JWT tem 3 partes
    });

    it("deve gerar token válido para remarcar com novaDataHoraInicio", () => {
      const novaData = new Date("2030-08-20T14:00:00");
      const token = service.gerarToken("remarcar", 1, novaData, 1);

      expect(typeof token).toBe("string");
    });

    it("token deve conter payload correto", () => {
      const novaData = new Date("2030-08-20T14:00:00");
      const token = service.gerarToken("remarcar", 42, novaData, 99);

      const decoded = jwt.decode(token) as any;
      expect(decoded.finalidade).toBe("agente-confirmacao");
      expect(decoded.tipo).toBe("remarcar");
      expect(decoded.agendamentoId).toBe(42);
      expect(decoded.novaDataHoraInicio).toBe(novaData.toISOString());
      expect(decoded.usuarioId).toBe(99);
    });

    it("token para cancelar não deve ter novaDataHoraInicio", () => {
      const token = service.gerarToken("cancelar", 1, undefined, 1);

      const decoded = jwt.decode(token) as any;
      expect(decoded.novaDataHoraInicio).toBeUndefined();
    });
  });

  describe("verificarToken", () => {
    it("deve verificar token válido e retornar payload", () => {
      const novaData = new Date("2030-08-20T14:00:00");
      const token = service.gerarToken("remarcar", 1, novaData, 1);

      const payload = service.verificarToken(token);

      expect(payload.finalidade).toBe("agente-confirmacao");
      expect(payload.tipo).toBe("remarcar");
      expect(payload.agendamentoId).toBe(1);
      expect(payload.novaDataHoraInicio).toEqual(novaData);
      expect(payload.usuarioId).toBe(1);
    });

    it("deve rejeitar token expirado", () => {
      // Gera token com expiração passada (1 segundo atrás) usando o segredo derivado
      const tokenExpirado = jwt.sign(
        {
          finalidade: "agente-confirmacao",
          tipo: "cancelar",
          agendamentoId: 1,
          usuarioId: 1,
        },
        getDerivedSecret(SECRET_TEST),
        { expiresIn: "-1s" }
      );

      expect(() => service.verificarToken(tokenExpirado)).toThrow("TOKEN_EXPIRADO");
    });

    it("deve rejeitar token com assinatura inválida (adulterado)", () => {
      const tokenValido = service.gerarToken("cancelar", 1, undefined, 1);
      const partes = tokenValido.split(".");
      const tokenAdulterado = partes[0] + "." + partes[1] + ".assinatura-invalida";

      expect(() => service.verificarToken(tokenAdulterado)).toThrow("TOKEN_INVALIDO");
    });

    it("deve rejeitar token com segredo diferente", () => {
      const tokenOutroSegredo = jwt.sign(
        {
          finalidade: "agente-confirmacao",
          tipo: "cancelar",
          agendamentoId: 1,
          usuarioId: 1,
        },
        "outro-segredo",
        { expiresIn: "5m" }
      );

      expect(() => service.verificarToken(tokenOutroSegredo)).toThrow("TOKEN_INVALIDO");
    });

    it("deve rejeitar token com finalidade errada (ex: login)", () => {
      const tokenLogin = jwt.sign(
        {
          finalidade: "login",
          tipo: "cancelar",
          agendamentoId: 1,
          usuarioId: 1,
        },
        getDerivedSecret(SECRET_TEST),
        { expiresIn: "5m" }
      );

      expect(() => service.verificarToken(tokenLogin)).toThrow("TOKEN_FINALIDADE_INVALIDA");
    });

    it("deve rejeitar token com tipo desconhecido", () => {
      const tokenTipoInvalido = jwt.sign(
        {
          finalidade: "agente-confirmacao",
          tipo: "excluir",
          agendamentoId: 1,
          usuarioId: 1,
        },
        getDerivedSecret(SECRET_TEST),
        { expiresIn: "5m" }
      );

      expect(() => service.verificarToken(tokenTipoInvalido)).toThrow("TOKEN_TIPO_DESCONHECIDO");
    });

    it("deve aceitar tipo 'cancelar'", () => {
      const token = service.gerarToken("cancelar", 1, undefined, 1);
      const payload = service.verificarToken(token);
      expect(payload.tipo).toBe("cancelar");
    });

    it("deve aceitar tipo 'remarcar'", () => {
      const token = service.gerarToken("remarcar", 1, new Date(), 1);
      const payload = service.verificarToken(token);
      expect(payload.tipo).toBe("remarcar");
    });

    it("token de confirmação não é aceito com o segredo de login", () => {
      const token = service.gerarToken("cancelar", 1, undefined, 1);
      // O token de confirmação usa segredo derivado, não o segredo de login direto
      expect(() => jwt.verify(token, process.env.JWT_SECRET as string)).toThrow();
    });

    it("token de login não é aceito como confirmação", () => {
      const tokenLogin = jwt.sign({ id: 1, perfil: "PACIENTE" }, process.env.JWT_SECRET as string);
      expect(() => service.verificarToken(tokenLogin)).toThrow();
    });
  });
});