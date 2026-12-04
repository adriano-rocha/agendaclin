import nodemailer, { Transporter } from "nodemailer";
import { IEmailService } from "../../application/services/IEmailService";

export class NodemailerEmailService implements IEmailService {
  private transporter: Transporter;

  constructor() {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || "587", 10);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || "AgendaClin <noreply@agendaclin.com>";

    if (!host || !user || !pass) {
      console.warn(
        "[EmailService] Variáveis SMTP não configuradas. Emails não serão enviados."
      );
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  async enviarEmailRecuperacaoSenha(
    email: string,
    token: string,
    nome: string
  ): Promise<void> {
    const frontUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const link = `${frontUrl}/redefinir-senha?token=${token}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb;">Recuperação de senha - AgendaClin</h2>
        <p>Olá, <strong>${nome}</strong>,</p>
        <p>Recebemos uma solicitação para redefinir sua senha. Clique no botão abaixo para criar uma nova senha:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${link}" style="background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Redefinir minha senha
          </a>
        </div>
        <p>Ou copie e cole este link no navegador:</p>
        <p style="word-break: break-all; color: #666; font-size: 14px;">${link}</p>
        <p>Este link expira em <strong>1 hora</strong>.</p>
        <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;" />
        <p style="color: #999; font-size: 12px;">Se você não solicitou esta alteração, ignore este email.</p>
        <p style="color: #999; font-size: 12px;">Equipe AgendaClin</p>
      </div>
    `;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM || "AgendaClin <noreply@agendaclin.com>",
      to: email,
      subject: "Redefinição de senha - AgendaClin",
      html,
    });
  }
}