import { Request, Response } from "express";
import { AutenticarUsuario } from "../../../application/use-cases/AutenticarUsuario";
import { SolicitarRecuperacaoSenha } from "../../../application/use-cases/SolicitarRecuperacaoSenha";
import { RedefinirSenha } from "../../../application/use-cases/RedefinirSenha";
import { PrismaUsuarioRepository } from "../../database/repositories/PrismaUsuarioRepository";
import { NodemailerEmailService } from "../../../infra/services/NodemailerEmailService";
import { JwtAcaoConfirmacaoService } from "../../../infra/services/JwtAcaoConfirmacaoService";

const usuarioRepository = new PrismaUsuarioRepository();
const autenticarUsuario = new AutenticarUsuario(usuarioRepository);
const emailService = new NodemailerEmailService();
const acaoConfirmacaoService = new JwtAcaoConfirmacaoService();
const solicitarRecuperacaoSenha = new SolicitarRecuperacaoSenha(usuarioRepository, emailService, acaoConfirmacaoService);
const redefinirSenha = new RedefinirSenha(usuarioRepository, acaoConfirmacaoService);

export class AutenticacaoController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, senha } = req.body;

      const resultado = await autenticarUsuario.executar({ email, senha });

      res.status(200).json(resultado);
    } catch (erro: any) {
      res.status(401).json({ erro: erro.message });
    }
  }

  async solicitarRecuperacaoSenha(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      if (!email || typeof email !== "string") {
        res.status(400).json({ erro: "E-mail é obrigatório" });
        return;
      }

      await solicitarRecuperacaoSenha.executar({ email });

      // Sempre retorna sucesso por segurança (não revela se email existe)
      res.status(200).json({ 
        mensagem: "Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha." 
      });
    } catch (erro: any) {
      console.error("Erro ao solicitar recuperação de senha:", erro);
      res.status(500).json({ erro: "Erro interno" });
    }
  }

  async redefinirSenha(req: Request, res: Response): Promise<void> {
    try {
      const { token, novaSenha } = req.body;

      if (!token || !novaSenha) {
        res.status(400).json({ erro: "Token e nova senha são obrigatórios" });
        return;
      }

      await redefinirSenha.executar({ token, novaSenha });

      res.status(200).json({ mensagem: "Senha redefinida com sucesso" });
    } catch (erro: any) {
      const statusMap: Record<string, number> = {
        "Token inválido ou expirado": 400,
        "Token inválido": 400,
        "A senha deve ter no mínimo 6 caracteres": 400,
      };
      const status = erro.message ? statusMap[erro.message] ?? 500 : 500;
      res.status(status).json({ erro: erro.message ?? "Erro interno" });
    }
  }
}