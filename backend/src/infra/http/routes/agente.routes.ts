import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { autenticar } from "../middlewares/autenticar";
import { agenteController } from "../controllers/AgenteController";

const router = Router();

const agenteLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  message: { erro: "Muitas requisições, tente novamente em 1 minuto." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Wrapper para garantir tipagem correta após autenticar
const agenteHandler = (req: Request, res: Response, next: NextFunction) => {
  agenteController(req, res).catch(next);
};

router.post("/agente", agenteLimiter, autenticar, agenteHandler);

export { router as agenteRoutes };