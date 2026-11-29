import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PrismaClient, TipoDocumento } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const prisma = new PrismaClient();

async function salvarArquivoLocal(
  arquivo: File,
  usuarioId: string,
  pastaUploads: string
): Promise<string> {
  const bytes = await arquivo.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const nomeLimpo = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const nomeFinal = `${usuarioId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${nomeLimpo}`;
  const caminhoCompleto = path.join(pastaUploads, nomeFinal);

  await writeFile(caminhoCompleto, buffer);
  return `/uploads/${nomeFinal}`;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const usuarioIdForm = formData.get("usuarioId")?.toString();
    const emailForm = formData.get("email")?.toString();

    const cookieStore = await cookies();
    const emailCookie = cookieStore.get("user_email")?.value;

    const usuario = await prisma.usuario.findFirst({
      where: usuarioIdForm
        ? { id: usuarioIdForm }
        : { email: (emailCookie || emailForm || "").toLowerCase().trim() },
    });

    if (!usuario) {
      return NextResponse.json(
        { erro: "Usuária não encontrada para vincular os documentos." },
        { status: 404 }
      );
    }

    const docIdentidade = formData.get("DOCUMENTO_IDENTIDADE");
    const docMatricula = formData.get("COMPROVANTE_MATRICULA");
    const docResidencia = formData.get("COMPROVANTE_RESIDENCIA");
    const docCadunico = formData.get("CADUNICO");
    const docRenda = formData.get("COMPROVANTE_RENDA");
    const docsOutros = formData.getAll("OUTROS");

    // Validação específica por perfil e vínculo
    if (usuario.tipo === "APOIADORA") {
      const ehComunidadeIFB =
        usuario.vinculo === "ALUNA" ||
        usuario.vinculo === "SERVIDORA" ||
        (!usuario.vinculo && Boolean(usuario.matricula));

      if (ehComunidadeIFB) {
        if (!(docMatricula instanceof File) || docMatricula.size === 0) {
          return NextResponse.json(
            { erro: "O Comprovante de Matrícula ou Vínculo Funcional (IFB) é obrigatório." },
            { status: 400 }
          );
        }
      } else {
        if (!(docIdentidade instanceof File) || docIdentidade.size === 0) {
          return NextResponse.json(
            { erro: "O Documento de Identidade (RG ou CNH) é obrigatório para comunidade externa." },
            { status: 400 }
          );
        }
      }
    }

    if (usuario.tipo === "AJUDADA") {
      // Apenas os 3 documentos obrigatórios (CadÚnico e Outros são opcionais)
      const obrigatoriosApoiada = [
        { arquivo: docMatricula, nome: "Comprovante de Matrícula / Vínculo IFB" },
        { arquivo: docResidencia, nome: "Comprovante de Residência" },
        { arquivo: docRenda, nome: "Comprovante de Renda" },
      ];

      for (const item of obrigatoriosApoiada) {
        if (!(item.arquivo instanceof File) || item.arquivo.size === 0) {
          return NextResponse.json(
            { erro: `O documento "${item.nome}" é obrigatório.` },
            { status: 400 }
          );
        }
      }
    }

    const pastaUploads = path.join(process.cwd(), "public", "uploads");
    await mkdir(pastaUploads, { recursive: true });

    const documentosParaSalvar: {
      usuarioId: string;
      tipo: TipoDocumento;
      urlArquivo: string;
    }[] = [];

    const entradasUnicas: { tipo: TipoDocumento; valor: FormDataEntryValue | null }[] = [
      { tipo: "DOCUMENTO_IDENTIDADE", valor: docIdentidade },
      { tipo: "COMPROVANTE_MATRICULA", valor: docMatricula },
      { tipo: "COMPROVANTE_RESIDENCIA", valor: docResidencia },
      { tipo: "CADUNICO", valor: docCadunico },
      { tipo: "COMPROVANTE_RENDA", valor: docRenda },
    ];

    for (const entrada of entradasUnicas) {
      if (entrada.valor instanceof File && entrada.valor.size > 0) {
        const urlArquivo = await salvarArquivoLocal(
          entrada.valor,
          usuario.id,
          pastaUploads
        );
        documentosParaSalvar.push({
          usuarioId: usuario.id,
          tipo: entrada.tipo,
          urlArquivo,
        });
      }
    }

    for (const itemOutro of docsOutros) {
      if (itemOutro instanceof File && itemOutro.size > 0) {
        const urlArquivo = await salvarArquivoLocal(
          itemOutro,
          usuario.id,
          pastaUploads
        );
        documentosParaSalvar.push({
          usuarioId: usuario.id,
          tipo: "OUTROS",
          urlArquivo,
        });
      }
    }

    if (documentosParaSalvar.length === 0) {
      return NextResponse.json(
        { erro: "Nenhum documento válido foi anexado." },
        { status: 400 }
      );
    }

    if (usuario.statusAprovacao === "REJEITADA") {
      await prisma.documento.deleteMany({
        where: { usuarioId: usuario.id },
      });

      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { statusAprovacao: "PENDENTE" },
      });
    }

    await prisma.documento.createMany({
      data: documentosParaSalvar,
    });

    return NextResponse.json(
      { mensagem: "Documentos enviados com sucesso." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao salvar documentos:", error);
    return NextResponse.json(
      { erro: "Erro interno ao salvar os documentos." },
      { status: 500 }
    );
  }
}