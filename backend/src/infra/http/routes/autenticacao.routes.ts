import { Router } from "express";
import { AutenticacaoController } from "../controllers/AutenticacaoController";

const autenticacaoRoutes = Router();
const autenticacaoController = new AutenticacaoController();

autenticacaoRoutes.post("/login", (req, res) => autenticacaoController.login(req, res));
// TEMPORÁRIO: Desativado até configurar SMTP no Render
// autenticacaoRoutes.post("/recuperar-senha", (req, res) => autenticacaoController.solicitarRecuperacaoSenha(req, res));
// autenticacaoRoutes.post("/redefinir-senha", (req, res) => autenticacaoController.redefinirSenha(req, res));

export { autenticacaoRoutes };