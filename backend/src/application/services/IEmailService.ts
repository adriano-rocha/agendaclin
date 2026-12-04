export interface IEmailService {
  enviarEmailRecuperacaoSenha(email: string, token: string, nome: string): Promise<void>;
}