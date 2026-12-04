import Stripe from "stripe";
import { PrismaClient } from "@prisma/client";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const prisma = new PrismaClient();

interface CriarSessaoCheckoutInput {
  agendamentoId: number;
  nomeEspecialidade: string;
  preco: number; 
}

export class CriarSessaoCheckout {
  async executar(input: CriarSessaoCheckoutInput): Promise<{ url: string }> {
    const precoNumerico = Number(input.preco);
  
    if (!precoNumerico || precoNumerico <= 0) {
      throw new Error(
        `Não é possível gerar cobrança: especialidade "${input.nomeEspecialidade}" está sem preço configurado (preco=${input.preco}).`
      );
    }

    const sessao = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "brl",
            product_data: { name: `Consulta — ${input.nomeEspecialidade}` },
            unit_amount: Math.round(precoNumerico * 100), // 🔑 Stripe trabalha em centavos
          },
          quantity: 1,
        },
      ],
     
      metadata: {
        agendamentoId: String(input.agendamentoId),
      },
      success_url: `${process.env.FRONTEND_URL}/agendamentos?pagamento=sucesso`,
      cancel_url: `${process.env.FRONTEND_URL}/agendamentos/novo?pagamento=cancelado`,
    });

    return { url: sessao.url! };
  }

  async buscarOuCriarCheckout(agendamentoId: number): Promise<{ url: string }> {
    const agendamento = await prisma.agendamento.findUnique({
      where: { id: agendamentoId },
      include: {
        profissional: {
          include: {
            especialidade: true,
          },
        },
      },
    });

    if (!agendamento) {
      throw new Error("Agendamento não encontrado");
    }

    if (agendamento.status === "CANCELADO") {
      throw new Error("Não é possível pagar agendamento cancelado");
    }

    if (agendamento.status === "CONCLUIDO") {
      throw new Error("Agendamento já concluído");
    }

    const especialidade = agendamento.profissional?.especialidade;
    if (!especialidade || !especialidade.preco || Number(especialidade.preco) <= 0) {
      throw new Error("Especialidade sem preço configurado");
    }

    return this.executar({
      agendamentoId,
      nomeEspecialidade: especialidade.nome,
      preco: Number(especialidade.preco),
    });
  }
}