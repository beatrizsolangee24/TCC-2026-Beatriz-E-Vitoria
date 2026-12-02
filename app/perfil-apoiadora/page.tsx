"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type VinculoApoiadora = "ALUNA" | "SERVIDORA" | "EXTERNA";

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function PerfilApoiadoraPage() {
  const router = useRouter();

  const [usuarioId, setUsuarioId] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [nomeExibicao, setNomeExibicao] = useState("");
  const [vinculo, setVinculo] = useState<VinculoApoiadora | null>(null);
  const [bio, setBio] = useState("");
  const [editandoBio, setEditandoBio] = useState(false);
  const [bioRascunho, setBioRascunho] = useState("");
  const [salvandoBio, setSalvandoBio] = useState(false);

  const [visivel, setVisivel] = useState(true);
  const [alterandoVisibilidade, setAlterandoVisibilidade] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindoConta, setExcluindoConta] = useState(false);
  const [erroAcao, setErroAcao] = useState("");

  useEffect(() => {
    async function carregarPerfil() {
      try {
        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : null;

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
          const doisNomes = obterDoisPrimeirosNomes(usuario.nome);

          setUsuarioId(usuario.id);
          setEmailUsuario(usuario.email);
          setNomeExibicao(doisNomes);

          if (typeof usuario.visivel === "boolean") {
            setVisivel(usuario.visivel);
          }

          const vinculoDetectado: VinculoApoiadora =
            usuario.vinculo || (usuario.matricula ? "ALUNA" : "EXTERNA");
          setVinculo(vinculoDetectado);

          const textoBio =
            usuario.bio ||
            `Olá! Sou ${doisNomes} e desejo contribuir com a rede de apoio do ApoiaMulherIFB, ajudando mulheres da nossa instituição.`;
          setBio(textoBio);
          setBioRascunho(textoBio);
        }
      } catch (error) {
        console.error("Erro ao carregar perfil da apoiadora:", error);
      }
    }

    carregarPerfil();
  }, []);

  async function salvarBio() {
    if (!bioRascunho.trim()) return;
    setSalvandoBio(true);

    try {
      const response = await fetch("/api/usuario", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: usuarioId,
          email: emailUsuario,
          bio: bioRascunho.trim(),
        }),
      });

      if (response.ok) {
        setBio(bioRascunho.trim());
        setEditandoBio(false);
      }
    } catch (error) {
      console.error("Erro ao atualizar bio:", error);
    } finally {
      setSalvandoBio(false);
    }
  }

  async function alternarVisibilidade() {
    setAlterandoVisibilidade(true);
    setErroAcao("");

    try {
      const novoStatus = !visivel;
      const response = await fetch("/api/usuario", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: usuarioId,
          email: emailUsuario,
          visivel: novoStatus,
        }),
      });

      if (response.ok) {
        setVisivel(novoStatus);
      } else {
        setErroAcao("Não foi possível alterar a visibilidade do perfil.");
      }
    } catch {
      setErroAcao("Erro ao conectar com o servidor.");
    } finally {
      setAlterandoVisibilidade(false);
    }
  }

  async function excluirMinhaConta() {
    setExcluindoConta(true);
    setErroAcao("");

    try {
      const response = await fetch("/api/usuario", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: usuarioId,
          email: emailUsuario,
        }),
      });

      if (response.ok) {
        localStorage.removeItem("usuarioLogado");
        router.push("/");
      } else {
        setErroAcao("Não foi possível excluir a conta. Tente novamente.");
      }
    } catch {
      setErroAcao("Erro ao conectar com o servidor.");
    } finally {
      setExcluindoConta(false);
    }
  }

  const labelVinculo: Record<VinculoApoiadora, string> = {
    ALUNA: "Estudante IFB",
    SERVIDORA: "Servidora IFB",
    EXTERNA: "Comunidade Externa",
  };

  return (
    <main className="min-h-screen bg-white">
      {/* HEADER */}
      <header className="flex h-[59px] w-full items-center justify-between border-b border-[#3D3D3D] px-8 md:px-12">
        <div className="font-vastago text-[14px] font-bold text-[#303030]">
          Olá, <span className="text-[#BE89BD]">{nomeExibicao || "..."}</span>
        </div>
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-[30px] min-w-[68px] items-center justify-center rounded-full bg-[#BE89BD] px-4 font-vastago text-[12px] font-bold text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
        >
          Voltar
        </button>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <section className="flex flex-col items-center px-6 py-12">
        {/* AVATAR */}
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#BE89BD] text-white shadow-sm">
          <svg className="h-12 w-12" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
          </svg>
        </div>

        {/* NOME E TAGS */}
        <h1 className="mt-4 text-center font-vastago text-[28px] font-bold text-[#303030]">
          {nomeExibicao || "..."}
        </h1>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <span className="rounded-full bg-[#BE89BD] px-5 py-1 font-urbanist text-[12px] font-bold text-white">
            Apoiadora
          </span>
          <span
            className={`rounded-full px-4 py-1 font-urbanist text-[12px] font-bold ${
              visivel
                ? "bg-green-100 text-green-700"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            {visivel ? "Perfil visível" : "Perfil invisível"}
          </span>
        </div>

        {/* CARD SOBRE MIM */}
        <div className="mt-8 w-full max-w-[680px] rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_6px_24px_rgba(0,0,0,0.04)] sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="font-vastago text-[18px] font-bold text-[#BE89BD]">
              Sobre mim
            </h2>
            <button
              type="button"
              aria-label="Editar descrição"
              onClick={() => {
                setBioRascunho(bio);
                setEditandoBio(!editandoBio);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#BE89BD] text-[#BE89BD] transition hover:bg-[#F9F0F8]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
            </button>
          </div>

          {editandoBio ? (
            <div className="mt-3 flex flex-col gap-3">
              <textarea
                rows={3}
                value={bioRascunho}
                onChange={(e) => setBioRascunho(e.target.value)}
                className="w-full rounded-xl border border-[#BE89BD] p-3 font-urbanist text-[14px] text-[#303030] outline-none focus:ring-2 focus:ring-[#BE89BD]/20"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditandoBio(false)}
                  className="rounded-full border border-gray-300 px-4 py-1.5 font-urbanist text-[12px] font-bold text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={salvandoBio}
                  onClick={salvarBio}
                  className="rounded-full bg-[#BE89BD] px-4 py-1.5 font-urbanist text-[12px] font-bold text-white hover:bg-[#AA75A9] disabled:opacity-50"
                >
                  {salvandoBio ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-3 font-urbanist text-[14px] leading-relaxed text-[#303030]">
              {bio ||
                `Olá! Sou ${nomeExibicao} e desejo contribuir com a rede de apoio do ApoiaMulherIFB, ajudando mulheres da nossa instituição.`}
            </p>
          )}

          <hr className="my-6 border-gray-200" />

          <div className="flex flex-col gap-2 font-urbanist text-[14px] text-[#303030]">
            <p>
              <strong className="font-bold">Tipo de usuária:</strong> Apoiadora
            </p>
            <p>
              <strong className="font-bold">Vínculo:</strong>{" "}
              {vinculo ? labelVinculo[vinculo] : "Carregando..."}
            </p>
            {(vinculo === "ALUNA" || vinculo === "SERVIDORA") && (
              <p>
                <strong className="font-bold">Instituição:</strong> IFB
              </p>
            )}
          </div>

          <hr className="my-6 border-gray-200" />

          {/* CONTROLES DE VISIBILIDADE E EXCLUSÃO DE CONTA */}
          <div>
            <h3 className="font-vastago text-[15px] font-bold text-[#303030]">
              Privacidade e Conta
            </h3>
            <p className="mt-1 font-urbanist text-[13px] text-gray-500">
              {visivel
                ? "Seu perfil está ativo na rede de apoio. Caso queira pausar sua participação temporariamente, deixe seu perfil invisível."
                : "Seu perfil está invisível no momento."}
            </p>

            {erroAcao && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 font-urbanist text-[12px] font-bold text-red-600">
                {erroAcao}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={alterandoVisibilidade}
                onClick={alternarVisibilidade}
                className="flex h-[38px] items-center justify-center rounded-full border border-[#BE89BD] bg-white px-5 font-vastago text-[12px] font-bold text-[#BE89BD] transition hover:bg-[#BE89BD] hover:text-white disabled:opacity-50"
              >
                {alterandoVisibilidade
                  ? "Atualizando..."
                  : visivel
                  ? "Deixar perfil invisível"
                  : "Tornar perfil visível"}
              </button>

              <button
                type="button"
                onClick={() => setConfirmarExclusao(true)}
                className="flex h-[38px] items-center justify-center rounded-full border border-red-300 bg-white px-5 font-vastago text-[12px] font-bold text-red-600 transition hover:bg-red-600 hover:text-white"
              >
                Excluir minha conta
              </button>
            </div>

            {confirmarExclusao && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="font-urbanist text-[13px] font-semibold text-red-800">
                  Tem certeza que deseja excluir sua conta permanentemente? Todos
                  os seus dados e documentos serão removidos.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={excluindoConta}
                    onClick={excluirMinhaConta}
                    className="rounded-full bg-red-600 px-4 py-1.5 font-vastago text-[12px] font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                  >
                    {excluindoConta ? "Excluindo..." : "Sim, excluir conta"}
                  </button>
                  <button
                    type="button"
                    disabled={excluindoConta}
                    onClick={() => setConfirmarExclusao(false)}
                    className="rounded-full border border-gray-300 bg-white px-4 py-1.5 font-vastago text-[12px] font-bold text-gray-600 transition hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTÃO VOLTAR PARA O INÍCIO */}
        <button
          type="button"
          onClick={() => router.push("/apoiadora")}
          className="mt-8 flex h-[44px] items-center justify-center rounded-full bg-[#BE89BD] px-8 font-vastago text-[14px] font-bold text-white shadow-[0_4px_12px_rgba(190,137,189,0.35)] transition hover:-translate-y-[1px] hover:bg-[#AA75A9]"
        >
          Voltar para o início
        </button>
      </section>
    </main>
  );
}