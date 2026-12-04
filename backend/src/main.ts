import { app } from "./app";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await prisma.$connect();
    console.log("✅ Conectado ao banco de dados");
    
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Falha ao conectar no banco:", error);
    process.exit(1);
  }
}

start();