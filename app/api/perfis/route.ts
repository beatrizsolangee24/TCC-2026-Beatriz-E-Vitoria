import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const apoiadas = await prisma.usuario.findMany({
      where: {
        tipo: "AJUDADA",
        statusAprovacao: "APROVADA",
        visivel: true,
      },
      select: {
        id: true,
        nome: true,
        bio: true,
        codigo: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const apoiadasComCodigo = await Promise.all(
      apoiadas.map(async (apoiada) => {
        if (apoiada.codigo) return apoiada;

        const novoCodigo = String(Math.floor(10000 + Math.random() * 90000));
        const atualizada = await prisma.usuario.update({
          where: { id: apoiada.id },
          data: { codigo: novoCodigo },
          select: {
            id: true,
            nome: true,
            bio: true,
            codigo: true,
          },
        });
        return atualizada;
      })
    );

    return NextResponse.json(apoiadasComCodigo, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar apoiadas aprovadas:", error);
    return NextResponse.json(
      { erro: "Erro ao carregar perfis aprovados." },
      { status: 500 }
    );
  }
}