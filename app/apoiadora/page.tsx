"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type VinculoApoiadora = "ALUNA" | "SERVIDORA" | "EXTERNA";
type StatusTela = "CARREGANDO" | "PENDENTE" | "REJEITADA" | "EM_ANALISE" | "APROVADA";

const MAX_TAMANHO_MB = 4;
const MAX_TAMANHO_BYTES = MAX_TAMANHO_MB * 1024 * 1024;

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function ApoiadoraPage() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [usuarioId, setUsuarioId] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [nomeExibicao, setNomeExibicao] = useState("");
  const [vinculo, setVinculo] = useState<VinculoApoiadora | null>(null);
  const router = useRouter();

  const [statusProgresso, setStatusProgresso] = useState<StatusTela>("CARREGANDO");
  const [documento, setDocumento] = useState<File | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erroMsg, setErroMsg] = useState("");

  useEffect(() => {
    async function carregarUsuarioBanco() {
      try {
        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : null;

        if (usuarioLocal?.tipo === "AJUDADA") {
          router.replace("/apoiada");
          return;
        }
        if (usuarioLocal?.tipo === "ADMIN") {
          router.replace("/admin");
          return;
        }

        if (usuarioLocal?.id) setUsuarioId(usuarioLocal.id);
        if (usuarioLocal?.email) setEmailUsuario(usuarioLocal.email);
        if (usuarioLocal?.nome) {
          setNomeExibicao(obterDoisPrimeirosNomes(usuarioLocal.nome));
        }
        if (usuarioLocal?.vinculo) {
          setVinculo(usuarioLocal.vinculo);
        }

        const query = usuarioLocal?.email
          ? `?email=${encodeURIComponent(usuarioLocal.email)}`
          : "";

        const response = await fetch(`/api/usuario${query}`, {
          credentials: "include",
        });

        if (response.ok) {
          const usuario = await response.json();

          if (usuario.tipo === "AJUDADA") {
            router.replace("/apoiada");
            return;
          }
          if (usuario.tipo === "ADMIN") {
            router.replace("/admin");
            return;
          }

          setUsuarioId(usuario.id);
          setEmailUsuario(usuario.email);
          setNomeExibicao(obterDoisPrimeirosNomes(usuario.nome));

          const vinculoDetectado: VinculoApoiadora =
            usuario.vinculo || (usuario.matricula ? "ALUNA" : "EXTERNA");
          setVinculo(vinculoDetectado);

          if (usuario.statusAprovacao === "APROVADA") {
            setStatusProgresso("APROVADA");
          } else if (usuario.statusAprovacao === "REJEITADA") {
            setStatusProgresso("REJEITADA");
          } else if (usuario.documentos && usuario.documentos.length > 0) {
            setStatusProgresso("EM_ANALISE");
          } else {
            setStatusProgresso("PENDENTE");
          }
        } else {
          setStatusProgresso("PENDENTE");
        }
      } catch (error) {
        console.error("Erro ao buscar dados da apoiadora:", error);
        setStatusProgresso("PENDENTE");
      }
    }

    carregarUsuarioBanco();
  }, [router]);

  const ehComunidadeIFB = vinculo === "ALUNA" || vinculo === "SERVIDORA";

  const textosPorVinculo = {
    ALUNA: {
      badge: "Apoiadora • Estudante IFB",
      titulo: "Comprovação de Matrícula (IFB)",
      descricao:
        "Como você se cadastrou como estudante do IFB, anexe o seu Comprovante de Matrícula atualizado antes de visualizar os perfis que precisam de ajuda.",
      labelArquivo: "Comprovante de Matrícula (IFB)",
      erroVazio: "Por favor, anexe o seu Comprovante de Matrícula (IFB).",
      tipoDocumentoBanco: "COMPROVANTE_MATRICULA",
    },
    SERVIDORA: {
      badge: "Apoiadora • Servidora IFB",
      titulo: "Comprovação de Vínculo Funcional (IFB)",
      descricao:
        "Como você se cadastrou como servidora do IFB, anexe a sua Declaração Funcional, Identidade Funcional ou Contracheque antes de visualizar os perfis que precisam de ajuda.",
      labelArquivo: "Comprovante de Vínculo Funcional (IFB)",
      erroVazio: "Por favor, anexe o seu Comprovante de Vínculo Funcional (IFB).",
      tipoDocumentoBanco: "COMPROVANTE_MATRICULA",
    },
    EXTERNA: {
      badge: "Apoiadora • Comunidade Externa",
      titulo: "Comprovação de Identidade (Pessoa Física)",
      descricao:
        "Como você se cadastrou pela comunidade externa, anexe um documento oficial com foto (RG ou CNH) para confirmar sua identidade antes de visualizar os perfis que precisam de ajuda.",
      labelArquivo: "Documento de Identificação com foto (RG ou CNH)",
      erroVazio: "Por favor, anexe o seu Documento de Identificação com foto (RG ou CNH).",
      tipoDocumentoBanco: "DOCUMENTO_IDENTIDADE",
    },
  };

  const configAtual = vinculo ? textosPorVinculo[vinculo] : textosPorVinculo.EXTERNA;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const arquivoSelecionado = e.target.files[0];

      if (arquivoSelecionado.size > MAX_TAMANHO_BYTES) {
        setDocumento(null);
        e.target.value = "";
        setErroMsg(
          `O arquivo "${arquivoSelecionado.name}" ultrapassa o limite de ${MAX_TAMANHO_MB} MB. Envie um arquivo menor.`
        );
        return;
      }

      setDocumento(arquivoSelecionado);
      setErroMsg("");
    }
  };

  const enviarDocumento = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroMsg("");

    if (!documento) {
      setErroMsg(configAtual.erroVazio);
      return;
    }

    setCarregando(true);

    try {
      const formData = new FormData();
      if (usuarioId) formData.append("usuarioId", usuarioId);
      if (emailUsuario) formData.append("email", emailUsuario);
      formData.append(configAtual.tipoDocumentoBanco, documento);

      const resposta = await fetch("/api/documentos", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (resposta.status === 413) {
        setErroMsg(`O arquivo enviado é muito grande. O limite máximo é ${MAX_TAMANHO_MB} MB.`);
        return;
      }

      const textoResposta = await resposta.text();
      let resultado: { erro?: string } = {};

      try {
        resultado = textoResposta ? JSON.parse(textoResposta) : {};
      } catch {
        setErroMsg(`Erro inesperado no servidor (código ${resposta.status}).`);
        return;
      }

      if (resposta.ok) {
        setStatusProgresso("EM_ANALISE");
      } else {
        setErroMsg(resultado.erro || "Erro ao enviar documento.");
      }
    } catch {
      setErroMsg("Erro ao conectar com o servidor. Verifique sua internet e tente novamente.");
    } finally {
      setCarregando(false);
    }
  };

  const exibirFormulario =
    statusProgresso === "PENDENTE" || statusProgresso === "REJEITADA";

  return (
    <main className="min-h-screen bg-white">
      {/* HEADER */}
      <header className="flex h-[59px] w-full items-center justify-between border-b border-[#3D3D3D] px-8 md:px-12">
        <div className="font-vastago text-[14px] font-bold text-[#303030]">
          Olá, <span className="text-[#BE89BD]">{nomeExibicao || "..."}</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          className="flex h-[30px] min-w-[60px] items-center justify-center rounded-full bg-[#BE89BD] px-4 font-vastago text-[12px] font-bold text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
        >
          Menu
        </button>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <section className="flex min-h-[calc(100vh-59px)] flex-col items-center justify-center px-6 py-12">
        {statusProgresso === "CARREGANDO" && (
          <p className="font-urbanist text-[15px] text-gray-500">
            Verificando status do cadastro...
          </p>
        )}

        {exibirFormulario && (
          <div className="w-full max-w-[800px] animate-in fade-in duration-500">
            {statusProgresso === "REJEITADA" && (
              <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 font-urbanist text-[13px] font-bold text-red-700">
                Seu documento anterior não foi aprovado pela coordenação. Por favor, envie um arquivo legível e válido abaixo.
              </div>
            )}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#D5C5D4] bg-[#F9F0F8] px-4 py-3">
              <div className="flex items-center gap-3">
                <svg
                  className="h-5 w-5 shrink-0 text-[#BE89BD]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <span className="font-urbanist text-[14px] font-bold text-[#505050]">
                  Ação Necessária: Envio de Documento Obrigatório
                </span>
              </div>

              {vinculo && (
                <span
                  className={`rounded-full px-3 py-1 font-urbanist text-[12px] font-bold text-white ${
                    ehComunidadeIFB ? "bg-[#937FBE]" : "bg-[#BE89BD]"
                  }`}
                >
                  {configAtual.badge}
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-gray-100 bg-[#F8F9FA] p-6 shadow-sm sm:p-8">
              <h3 className="mb-2 font-vastago text-[18px] font-bold text-[#303030]">
                {configAtual.titulo}
              </h3>
              <p className="mb-6 font-urbanist text-[14px] text-gray-500">
                {configAtual.descricao}
              </p>

              <form onSubmit={enviarDocumento} className="flex flex-col gap-5">
                <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 transition-all focus-within:border-[#BE89BD] focus-within:ring-1 focus-within:ring-[#BE89BD]">
                  <label className="mb-2 font-urbanist text-[14px] font-bold text-[#303030]">
                    {configAtual.labelArquivo}{" "}
                    <span className="font-normal text-gray-400">
                      (PDF, JPG ou PNG • máx. {MAX_TAMANHO_MB} MB)
                    </span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf, image/jpeg, image/png"
                    onChange={handleFileChange}
                    className="block w-full text-[13px] text-gray-500 transition-all file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#BE89BD]/10 file:px-4 file:py-2 file:font-urbanist file:font-bold file:text-[#BE89BD] hover:file:bg-[#BE89BD]/20"
                  />
                </div>

                {erroMsg && (
                  <div className="mt-2 rounded-lg border border-red-200 bg-red-50 p-3 text-center font-urbanist text-[13px] font-bold text-red-600">
                    {erroMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={carregando}
                  className="mx-auto mt-4 flex h-[48px] w-full max-w-[250px] items-center justify-center rounded-full bg-[#BE89BD] font-vastago text-[15px] font-bold text-white shadow-[0_4px_12px_rgba(190,137,189,0.35)] transition-all hover:-translate-y-[1px] hover:bg-[#AA75A9] active:scale-95 disabled:pointer-events-none disabled:opacity-50"
                >
                  {carregando ? "Enviando..." : "Enviar Documento"}
                </button>
              </form>
            </div>
          </div>
        )}

        {statusProgresso === "EM_ANALISE" && (
          <div className="flex w-full max-w-[500px] animate-in zoom-in-95 duration-500 flex-col items-center justify-center rounded-2xl border border-blue-100 bg-[#F8F9FA] p-10 text-center shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
              <svg
                className="h-8 w-8 text-blue-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="mb-2 font-vastago text-[22px] font-bold text-[#303030]">
              Documento em Análise
            </h3>
            <p className="font-urbanist text-[15px] leading-relaxed text-gray-500">
              Recebemos o seu documento! A nossa coordenação está analisando para liberar o seu acesso aos perfis das estudantes que precisam de apoio.
            </p>
          </div>
        )}

        {statusProgresso === "APROVADA" && (
          <div className="flex flex-col items-center text-center">
            <h1 className="font-vastago text-[36px] font-bold leading-tight text-[#303030] md:text-[50px]">
              Sua rede de <span className="text-[#BE89BD]">apoio</span>
              <br />
              transforma vidas
            </h1>
            <p className="mt-4 max-w-[520px] font-urbanist text-[15px] text-gray-500">
              Conheça as estudantes do IFB que precisam de suporte e escolha como você deseja contribuir.
            </p>
            <button
              type="button"
              onClick={() => router.push("/perfis")}
              className="mt-8 flex h-[48px] items-center justify-center rounded-full bg-[#BE89BD] px-8 font-vastago text-[15px] font-bold text-white shadow-[0_4px_12px_rgba(190,137,189,0.35)] transition hover:bg-[#AA75A9]"
            >
              Ver usuárias para apoiar
            </button>
          </div>
        )}
      </section>

      {/* FUNDO AO ABRIR O MENU */}
      {menuAberto && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 bg-black/10"
          onClick={() => setMenuAberto(false)}
        />
      )}

      {/* MENU LATERAL DA APOIADORA */}
      <aside
        className={`fixed right-0 top-0 z-50 h-screen w-[160px] bg-[#FAFAFA] px-5 py-10 shadow-[-8px_0_25px_rgba(0,0,0,0.12)] transition-transform duration-300 ${
          menuAberto ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="mb-8 whitespace-nowrap font-vastago text-[12px] font-bold">
          <span className="text-[#BE89BD]">Apoia</span>
          <span className="text-[#937FBE]">MulherIFB</span>
        </div>
        <nav className="flex flex-col gap-5">
          <button
            type="button"
            onClick={() => {
              if (statusProgresso !== "APROVADA") {
                setMenuAberto(false);
                setErroMsg("Envie e aguarde a aprovação do seu documento antes de acessar os perfis.");
                return;
              }
              router.push("/perfis");
            }}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px]">👥</span> Perfis
          </button>
          <button
            type="button"
            onClick={() => router.push("/contato-apoiadora")}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px] font-bold">📞</span> Contato
          </button>
          <button
            type="button"
            onClick={() => router.push("/perfil-apoiadora")}
            className="flex h-[25px] items-center justify-center gap-2 rounded-full bg-[#BE89BD] font-urbanist text-[12px] font-medium text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
          >
            <span className="text-[18px]">👩🏽</span> Meu perfil
          </button>
        </nav>
      </aside>
    </main>
  );
}