import { IUsuarioRepository } from "../../domain/repositories/IUsuarioRepository";
import { IEmailService } from "../services/IEmailService";
import { JwtAcaoConfirmacaoService } from "../../infra/services/JwtAcaoConfirmacaoService";

interface SolicitarRecuperacaoSenhaInput {
  email: string;
}

export class SolicitarRecuperacaoSenha {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private emailService: IEmailService,
    private acaoConfirmacaoService: JwtAcaoConfirmacaoService
  ) {}

  async executar(input: SolicitarRecuperacaoSenhaInput): Promise<void> {
    const usuario = await this.usuarioRepository.buscarPorEmail(input.email);

    // Por segurança, não revelamos se o email existe ou não
    // Sempre retornamos sucesso
    if (!usuario) {
      return;
    }

    // Gera token de recuperação (expira em 1 hora)
    const token = this.acaoConfirmacaoService.gerarToken(
      "recuperar-senha",
      undefined,
      undefined,
      usuario.id!
    );

    await this.emailService.enviarEmailRecuperacaoSenha(
      usuario.email,
      token,
      usuario.nome
    );
  }
}