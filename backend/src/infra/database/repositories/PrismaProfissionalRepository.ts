import { PrismaClient } from "@prisma/client";
import { Profissional } from "../../../domain/entities/Profissional";
import { IProfissionalRepository } from "../../../domain/repositories/IProfissionalRepository";

const prisma = new PrismaClient();

// Mapeamento de termos comuns para nomes de especialidades
const MAPEAMENTO_ESPECIALIDADES: Record<string, string[]> = {
  pediatra: ["Pediatria"],
  cardiologista: ["Cardiologia"],
  dermatologista: ["Dermatologia"],
  ginecologista: ["Ginecologia"],
  urologista: ["Urologia"],
  ortopedista: ["Ortopedia"],
  endocrinologista: ["Endocrinologia"],
  oftalmologista: ["Oftalmologia"],
  otorrino: ["Otorrinolaringologia"],
  otorrinolaringologista: ["Otorrinolaringologia"],
  psiquiatra: ["Psiquiatria"],
  neurologista: ["Neurologia"],
  nutricionista: ["Nutrição", "Nutricao"],
  psicologo: ["Psicologia"],
  dentista: ["Odontologia"],
  odontologista: ["Odontologia"],
};

function expandirTermosBusca(termo: string): string[] {
  const termoLower = termo.toLowerCase().trim();
  const termos = [termo];
  
  // Adiciona sinônimos conhecidos
  for (const [chave, valores] of Object.entries(MAPEAMENTO_ESPECIALIDADES)) {
    if (termoLower.includes(chave) || chave.includes(termoLower)) {
      termos.push(...valores);
    }
  }
  
  return [...new Set(termos)]; // Remove duplicatas
}

export class PrismaProfissionalRepository implements IProfissionalRepository {
  async criar(profissional: Profissional): Promise<Profissional> {
    const criado = await prisma.profissional.create({
      data: {
        nome: profissional.nome,
        especialidadeId: profissional.especialidadeId,
      },
    });

    return new Profissional(criado.id, criado.nome, criado.especialidadeId);
  }

  async listarTodos(): Promise<Profissional[]> {
    const profissionais = await prisma.profissional.findMany({
      include: { especialidade: true },
    });

    return profissionais.map(
      (p) => new Profissional(p.id, p.nome, p.especialidadeId, p.especialidade),
    );
  }

  async buscarPorId(id: number): Promise<Profissional | null> {
    const encontrado = await prisma.profissional.findUnique({ where: { id } });
    return encontrado
      ? new Profissional(encontrado.id, encontrado.nome, encontrado.especialidadeId)
      : null;
  }

  async buscarPorNomeOuEspecialidade(termo: string): Promise<Profissional[]> {
    const termosBusca = expandirTermosBusca(termo);
    
    const profissionais = await prisma.profissional.findMany({
      where: {
        OR: [
          { nome: { contains: termo, mode: "insensitive" } },
          {
            especialidade: {
              nome: {
                in: termosBusca,
                mode: "insensitive",
              },
            },
          },
        ],
      },
      include: { especialidade: true },
    });

    return profissionais.map(
      (p) => new Profissional(p.id, p.nome, p.especialidadeId, p.especialidade),
    );
  }
}