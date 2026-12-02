import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const emailParam = searchParams.get("email");
    const idParam = searchParams.get("id");

    const cookieStore = await cookies();
    const emailCookie = cookieStore.get("user_email")?.value;

    const emailBusca = (emailParam || emailCookie || "").toLowerCase().trim();

    if (!idParam && !emailBusca) {
      return NextResponse.json(
        { erro: "Usuária não identificada." },
        { status: 401 }
      );
    }

    const usuario = await prisma.usuario.findFirst({
      where: idParam ? { id: idParam } : { email: emailBusca },
      select: {
        id: true,
        nome: true,
        email: true,
        telefone: true,
        matricula: true,
        cpf: true,
        idade: true,
        tipo: true,
        vinculo: true,
        bio: true,
        codigo: true,
        statusAprovacao: true,
        visivel: true,
        documentos: true,
      },
    });

    if (!usuario) {
      return NextResponse.json(
        { erro: "Usuária não encontrada." },
        { status: 404 }
      );
    }

    if (!usuario.codigo && usuario.tipo !== "ADMIN") {
      for (let tentativa = 0; tentativa < 5; tentativa++) {
        const novoCodigo = String(Math.floor(10000 + Math.random() * 90000));
        try {
          const atualizado = await prisma.usuario.update({
            where: { id: usuario.id },
            data: { codigo: novoCodigo },
            select: { codigo: true },
          });
          usuario.codigo = atualizado.codigo;
          break;
        } catch {
          // Gera outro código caso o número já esteja em uso
        }
      }
    }

    return NextResponse.json(usuario, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar usuária:", error);
    return NextResponse.json(
      { erro: "Erro interno ao carregar dados da usuária." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, email, bio, visivel } = body;

    const cookieStore = await cookies();
    const emailCookie = cookieStore.get("user_email")?.value;

    const usuario = await prisma.usuario.findFirst({
      where: id
        ? { id }
        : { email: (emailCookie || email || "").toLowerCase().trim() },
    });

    if (!usuario) {
      return NextResponse.json(
        { erro: "Usuária não encontrada." },
        { status: 404 }
      );
    }

    const dadosAtualizacao: { bio?: string; visivel?: boolean } = {};
    if (typeof bio === "string") dadosAtualizacao.bio = bio;
    if (typeof visivel === "boolean") dadosAtualizacao.visivel = visivel;

    const atualizado = await prisma.usuario.update({
      where: { id: usuario.id },
      data: dadosAtualizacao,
      select: {
        id: true,
        nome: true,
        email: true,
        tipo: true,
        vinculo: true,
        bio: true,
        codigo: true,
        statusAprovacao: true,
        visivel: true,
      },
    });

    return NextResponse.json(atualizado, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar usuária:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar perfil." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { id, email } = body;

    const cookieStore = await cookies();
    const emailCookie = cookieStore.get("user_email")?.value;

    const usuario = await prisma.usuario.findFirst({
      where: id
        ? { id }
        : { email: (emailCookie || email || "").toLowerCase().trim() },
    });

    if (!usuario) {
      return NextResponse.json(
        { erro: "Usuária não encontrada." },
        { status: 404 }
      );
    }

    await prisma.usuario.delete({
      where: { id: usuario.id },
    });

    const resposta = NextResponse.json(
      { mensagem: "Conta excluída com sucesso." },
      { status: 200 }
    );
    resposta.cookies.set("user_email", "", { maxAge: 0, path: "/" });
    return resposta;
  } catch (error) {
    console.error("Erro ao excluir conta:", error);
    return NextResponse.json(
      { erro: "Erro interno ao excluir conta." },
      { status: 500 }
    );
  }
}