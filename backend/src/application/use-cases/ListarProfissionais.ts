import { IProfissionalRepository } from "../../domain/repositories/IProfissionalRepository";
import { Profissional } from "../../domain/entities/Profissional";

interface ListarProfissionaisInput {
  termo?: string;
}

export class ListarProfissionais {
  constructor(private profissionalRepository: IProfissionalRepository) {}

  async executar(input: ListarProfissionaisInput): Promise<Profissional[]> {
    if (input.termo && input.termo.trim()) {
      return this.profissionalRepository.buscarPorNomeOuEspecialidade(input.termo.trim());
    }
    return this.profissionalRepository.listarTodos();
  }
}