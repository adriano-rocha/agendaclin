import bcrypt from "bcrypt";
import { IUsuarioRepository } from "../../domain/repositories/IUsuarioRepository";
import { JwtAcaoConfirmacaoService } from "../../infra/services/JwtAcaoConfirmacaoService";

interface RedefinirSenhaInput {
  token: string;
  novaSenha: string;
}

export class RedefinirSenha {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private acaoConfirmacaoService: JwtAcaoConfirmacaoService
  ) {}

  async executar(input: RedefinirSenhaInput): Promise<void> {
    let payload: any;
    try {
      payload = this.acaoConfirmacaoService.verificarToken(input.token);
    } catch (erro: any) {
      throw new Error("Token inválido ou expirado");
    }

    if (payload.finalidade !== "recuperar-senha") {
      throw new Error("Token inválido");
    }

    if (!payload.usuarioId) {
      throw new Error("Token inválido");
    }

    // Validações de senha
    if (!input.novaSenha || input.novaSenha.length < 6) {
      throw new Error("A senha deve ter no mínimo 6 caracteres");
    }

    const senhaHash = await bcrypt.hash(input.novaSenha, 10);

    await this.usuarioRepository.atualizarSenha(payload.usuarioId, senhaHash);
  }
}