import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { autenticar } from "../middlewares/autenticar";
import { AgenteController } from "../controllers/AgenteController";

const router = Router();

const agenteLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  message: { erro: "Muitas requisições, tente novamente em 1 minuto." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Instância única do controller para o handler principal
const agenteControllerInstancia = new AgenteController();

// Wrapper para garantir tipagem correta após autenticar
const agenteHandler = (req: Request, res: Response, next: NextFunction) => {
  agenteControllerInstancia.handle(req, res).catch(next);
};

// O endpoint de confirmar precisa de uma instância separada porque cria
// seu próprio JwtAcaoConfirmacaoService internamente (veja AgenteController.confirmar)
const confirmarHandler = (req: Request, res: Response, next: NextFunction) => {
  const instanciaConfirmar = new AgenteController();
  instanciaConfirmar.confirmar(req, res).catch(next);
};

router.post("/agente", agenteLimiter, autenticar, agenteHandler);
router.post("/agente/confirmar", agenteLimiter, autenticar, confirmarHandler);

export { router as agenteRoutes };