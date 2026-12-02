import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const apoiadoras = await prisma.usuario.findMany({
      where: {
        tipo: "APOIADORA",
        statusAprovacao: "APROVADA",
      },
      select: {
        id: true,
        nome: true,
        email: true,
        telefone: true,
        curso: true,
        descricao: true,
      },
      orderBy: {
        nome: "asc",
      },
    });

    return NextResponse.json(apoiadoras, { status: 200 });
  } catch (error) {
    console.error("Erro ao listar apoiadoras aprovadas:", error);
    return NextResponse.json(
      { erro: "Erro ao buscar apoiadoras aprovadas." },
      { status: 500 }
    );
  }
}