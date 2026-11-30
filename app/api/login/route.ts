import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const NOMES_PERFIL: Record<string, string> = {
  AJUDADA: "Preciso de Ajuda",
  APOIADORA: "Apoiadora",
  ADMIN: "Admin",
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, senha, tipo } = body;

    if (!email || !senha) {
      return NextResponse.json(
        { erro: "E-mail e senha são obrigatórios." },
        { status: 400 }
      );
    }

    const emailNormalizado = email.toLowerCase().trim();

    // 1. Verifica primeiro na tabela administradores
    const admin = await prisma.administrador.findUnique({
      where: { email: emailNormalizado },
    });

    if (admin) {
      const senhaValida = await bcrypt.compare(senha, admin.senha);

      if (!senhaValida) {
        return NextResponse.json(
          { erro: "E-mail ou senha incorretos." },
          { status: 401 }
        );
      }

      if (tipo && tipo.toUpperCase() !== "ADMIN") {
        return NextResponse.json(
          {
            erro: 'Este e-mail está cadastrado no perfil "Admin". Selecione a aba "Admin" para entrar.',
          },
          { status: 403 }
        );
      }

      const { senha: _, ...adminSemSenha } = admin;

      const response = NextResponse.json(
        {
          mensagem: "Login realizado com sucesso",
          usuario: { ...adminSemSenha, tipo: "ADMIN" },
          tipoReal: "ADMIN",
        },
        { status: 200 }
      );

      response.cookies.set("user_email", admin.email, {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
      });

      return response;
    }

    // 2. Caso não seja admin, procura na tabela usuarios
    const usuario = await prisma.usuario.findUnique({
      where: { email: emailNormalizado },
    });

    if (!usuario) {
      return NextResponse.json(
        { erro: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);

    if (!senhaValida) {
      return NextResponse.json(
        { erro: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    if (tipo && usuario.tipo !== tipo) {
      const abaCorreta = NOMES_PERFIL[usuario.tipo] || usuario.tipo;
      return NextResponse.json(
        {
          erro: `Este e-mail está cadastrado no perfil "${abaCorreta}". Selecione a aba "${abaCorreta}" para entrar.`,
        },
        { status: 403 }
      );
    }

    const { senha: _, ...usuarioSemSenha } = usuario;

    const response = NextResponse.json(
      {
        mensagem: "Login realizado com sucesso",
        usuario: usuarioSemSenha,
        tipoReal: usuario.tipo,
      },
      { status: 200 }
    );

    response.cookies.set("user_email", usuario.email, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      { erro: "Erro interno no servidor." },
      { status: 500 }
    );
  }
}