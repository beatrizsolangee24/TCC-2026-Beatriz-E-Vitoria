import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

const usuarioSchema = z.object({
  nome: z.string().min(3, "O nome deve ter pelo menos 3 caracteres"),
  tipo: z.enum(["APOIADORA", "AJUDADA", "ADMIN"]),
  vinculo: z.enum(["ALUNA", "SERVIDORA", "EXTERNA"]).optional(),
  email: z.string().email("E-mail inválido"),
  telefone: z.string().min(8, "Telefone inválido"),
  matricula: z.string().max(12, "A matrícula deve ter no máximo 12 caracteres").optional(),
  cpf: z.string().max(14, "O CPF deve ter no máximo 14 caracteres").optional(),
  senha: z
    .string()
    .min(8, "A senha deve ter no mínimo 8 caracteres")
    .regex(/[A-Z]/, "A senha deve conter pelo menos uma letra maiúscula")
    .regex(/[0-9]/, "A senha deve conter pelo menos um número")
    .regex(/[\W_]/, "A senha deve conter pelo menos um caractere especial (!, @, #, etc)"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const dadosValidados = usuarioSchema.parse(body);

    if (dadosValidados.tipo === "AJUDADA" && !dadosValidados.matricula?.trim()) {
      return NextResponse.json(
        { erro: "Alunas precisam informar a matrícula do IFB." },
        { status: 400 }
      );
    }

    if (dadosValidados.tipo === "APOIADORA") {
      if (!dadosValidados.vinculo) {
        return NextResponse.json(
          { erro: "Selecione o seu vínculo com o IFB." },
          { status: 400 }
        );
      }

      if (
        (dadosValidados.vinculo === "ALUNA" || dadosValidados.vinculo === "SERVIDORA") &&
        !dadosValidados.matricula?.trim()
      ) {
        return NextResponse.json(
          { erro: "Alunas e servidoras do IFB precisam informar a matrícula." },
          { status: 400 }
        );
      }

      if (dadosValidados.vinculo === "EXTERNA" && !dadosValidados.cpf?.trim()) {
        return NextResponse.json(
          { erro: "Apoiadoras da comunidade externa precisam informar o CPF." },
          { status: 400 }
        );
      }
    }

    const emailNormalizado = dadosValidados.email.toLowerCase().trim();
    const matriculaLimpa = dadosValidados.matricula?.trim() || null;
    const cpfLimpo = dadosValidados.cpf?.trim() || null;

    const usuarioExistente = await prisma.usuario.findFirst({
      where: {
        OR: [
          { email: emailNormalizado },
          ...(matriculaLimpa ? [{ matricula: matriculaLimpa }] : []),
          ...(cpfLimpo ? [{ cpf: cpfLimpo }] : []),
        ],
      },
    });

    if (usuarioExistente) {
      return NextResponse.json(
        { erro: "Já existe um cadastro com este E-mail, Matrícula ou CPF." },
        { status: 409 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const senhaCriptografada = await bcrypt.hash(dadosValidados.senha, salt);

    const novaUsuaria = await prisma.usuario.create({
      data: {
        nome: dadosValidados.nome.trim(),
        tipo: dadosValidados.tipo,
        vinculo: dadosValidados.vinculo || null,
        email: emailNormalizado,
        telefone: dadosValidados.telefone.trim(),
        matricula: matriculaLimpa,
        cpf: cpfLimpo,
        senha: senhaCriptografada,
      },
    });

    const { senha: _, ...usuariaSemSenha } = novaUsuaria;
    return NextResponse.json(usuariaSemSenha, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ erro: error.issues[0].message }, { status: 400 });
    }
    console.error("Erro ao cadastrar usuária:", error);
    return NextResponse.json({ erro: "Erro interno no servidor." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const emailQuery = searchParams.get("email");

    const cookieStore = await cookies();
    const emailCookie = cookieStore.get("user_email")?.value;
    const emailBusca = emailCookie || emailQuery;

    if (!emailBusca) {
      return NextResponse.json(
        { erro: "Usuária não identificada." },
        { status: 401 }
      );
    }

    const usuaria = await prisma.usuario.findFirst({
      where: { email: emailBusca.toLowerCase().trim() },
      include: { documentos: true },
    });

    if (!usuaria) {
      return NextResponse.json(
        { erro: "Usuária não encontrada." },
        { status: 404 }
      );
    }

    const { senha: _, ...usuariaSemSenha } = usuaria;
    return NextResponse.json(usuariaSemSenha, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar usuária:", error);
    return NextResponse.json(
      { erro: "Erro interno no servidor." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, email, bio } = body;

    const cookieStore = await cookies();
    const emailCookie = cookieStore.get("user_email")?.value;
    const emailBusca = (email || emailCookie || "").toLowerCase().trim();

    if (!id && !emailBusca) {
      return NextResponse.json(
        { erro: "Usuária não identificada." },
        { status: 401 }
      );
    }

    const usuariaExistente = await prisma.usuario.findFirst({
      where: id ? { id } : { email: emailBusca },
    });

    if (!usuariaExistente) {
      return NextResponse.json(
        { erro: "Usuária não encontrada no banco de dados." },
        { status: 404 }
      );
    }

    const usuariaAtualizada = await prisma.usuario.update({
      where: { id: usuariaExistente.id },
      data: { bio: bio?.trim() || null },
    });

    const { senha: _, ...usuariaSemSenha } = usuariaAtualizada;
    return NextResponse.json(usuariaSemSenha, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar perfil:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar perfil." },
      { status: 500 }
    );
  }
}