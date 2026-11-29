import { NextResponse } from "next/server";
import { PrismaClient, StatusAprovacao } from "@prisma/client";

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const usuarios = await prisma.usuario.findMany({
      where: {
        tipo: {
          in: ["APOIADORA", "AJUDADA"],
        },
      },
      include: {
        documentos: {
          orderBy: {
            criadoEm: "desc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const usuariosSemSenha = usuarios.map(({ senha: _, ...resto }) => resto);

    return NextResponse.json(usuariosSemSenha, { status: 200 });
  } catch (error) {
    console.error("Erro ao listar usuárias no admin:", error);
    return NextResponse.json(
      { erro: "Erro interno ao buscar inscrições." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, statusAprovacao } = body as {
      id?: string;
      statusAprovacao?: StatusAprovacao;
    };

    if (!id || !statusAprovacao) {
      return NextResponse.json(
        { erro: "ID da usuária e status são obrigatórios." },
        { status: 400 }
      );
    }

    const statusPermitidos: StatusAprovacao[] = [
      "PENDENTE",
      "APROVADA",
      "REJEITADA",
    ];

    if (!statusPermitidos.includes(statusAprovacao)) {
      return NextResponse.json(
        { erro: "Status de aprovação inválido." },
        { status: 400 }
      );
    }

    const usuariaAtualizada = await prisma.usuario.update({
      where: { id },
      data: { statusAprovacao },
      include: { documentos: true },
    });

    const { senha: _, ...usuariaSemSenha } = usuariaAtualizada;

    return NextResponse.json(usuariaSemSenha, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar status da usuária:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar o status." },
      { status: 500 }
    );
  }
}