import express from "express";
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { usuarioRoutes } from "./infra/http/routes/usuario.routes";
import { autenticacaoRoutes } from "./infra/http/routes/autenticacao.routes";
import { especialidadeRoutes } from "./infra/http/routes/especialidade.routes";
import { profissionalRoutes } from "./infra/http/routes/profissional.routes";
import { autenticar } from "./infra/http/middlewares/autenticar";
import { agendamentoRoutes } from "./infra/http/routes/agendamento.routes";
import { webhookRoutes } from "./infra/http/routes/webhook.routes"; // 🔑 novo
import { agenteRoutes } from "./infra/http/routes/agente.routes";

const app = express();
app.set("trust proxy", 1); // Necessário para Render/Cloudflare (X-Forwarded-For, rate-limit)
const prisma = new PrismaClient();

// 🔑 webhookRoutes precisa vir ANTES de express.json() — essa rota usa seu
// próprio parser (express.raw), então não pode passar pelo parser global
// de JSON, que consumiria o corpo antes dela conseguir verificar a assinatura.
app.use(webhookRoutes);

app.use(express.json());

const origensPermitidas = [
  "http://localhost:5173",
  "https://agendaclin-sp.vercel.app",
];

app.use(
  cors({
    origin: origensPermitidas,
  })
);

app.use(usuarioRoutes);
app.use(autenticacaoRoutes);
app.use(especialidadeRoutes);
app.use(profissionalRoutes);
app.use(agendamentoRoutes);
app.use(agenteRoutes);

app.get("/perfil", autenticar, (req, res) => {
  res.status(200).json({ mensagem: "Acesso liberado", usuario: req.usuario });
});

// Health check explícito para Render
app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ status: "error", error: "Database unavailable" });
  }
});

app.get("/", (req, res) => {
  res.status(200).json({ mensagem: "AgendaClin API rodando" });
});

export { app };