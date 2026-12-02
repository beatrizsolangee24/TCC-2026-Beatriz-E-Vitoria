"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type TipoPerfilUsuario = "APOIADORA" | "AJUDADA" | "ADMIN";

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function PerfilPage() {
  const router = useRouter();

  const [menuAberto, setMenuAberto] = useState(false);
  const [usuarioId, setUsuarioId] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [nomeExibicao, setNomeExibicao] = useState("");
  const [tipoPerfil, setTipoPerfil] = useState<TipoPerfilUsuario | null>(null);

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
          setNomeCompleto(usuarioLocal.nome);
          setNomeExibicao(obterDoisPrimeirosNomes(usuarioLocal.nome));
        }
        if (usuarioLocal?.tipo) {
          setTipoPerfil(usuarioLocal.tipo);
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
          setNomeCompleto(usuario.nome || "");
          setNomeExibicao(doisNomes);
          setTipoPerfil(usuario.tipo || null);

          if (typeof usuario.visivel === "boolean") {
            setVisivel(usuario.visivel);
          }

          const bioPadrao =
            usuario.tipo === "APOIADORA"
              ? `Olá! Sou ${doisNomes} e desejo contribuir com a rede de apoio do ApoiaMulherIFB, ajudando mulheres da nossa Instituição.`
              : `Olá! Sou ${doisNomes}, estudante do IFB, e gostaria de contar com o apoio da rede ApoiaMulherIFB.`;

          const textoBio = usuario.bio || bioPadrao;
          setBio(textoBio);
          setBioRascunho(textoBio);
        }
      } catch (error) {
        console.error("Erro ao carregar perfil:", error);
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

  const ehApoiadora = tipoPerfil === "APOIADORA";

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
      <section className="mx-auto flex w-full max-w-[760px] flex-col px-6 py-16">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          {/* AVATAR */}
          <div className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full bg-[#BE89BD] text-white">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v3h16v-3c0-2.76-3.58-5-8-5Z" />
            </svg>
          </div>

          <div className="text-center sm:text-left">
            <h1 className="font-vastago text-[22px] font-bold text-[#303030] md:text-[26px]">
              {nomeCompleto || nomeExibicao || "..."}
            </h1>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="inline-block rounded-full bg-[#BE89BD] px-4 py-1 font-urbanist text-[11px] font-bold text-white">
                {ehApoiadora
                  ? "Tipo de perfil: Apoiadora"
                  : "Tipo de perfil: Participante"}
              </span>
              <span
                className={`inline-block rounded-full px-3 py-1 font-urbanist text-[11px] font-bold ${
                  visivel
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {visivel ? "Perfil visível" : "Perfil invisível"}
              </span>
            </div>
          </div>
        </div>

        {/* TEXTO EXPLICATIVO */}
        <p className="mt-8 font-urbanist text-[14px] text-[#303030]">
          {ehApoiadora
            ? "Aqui está a seção sobre você e como deseja ajudar na rede do ApoiaMulherIFB, você pode atualizá-la quando quiser."
            : "Aqui está a seção sobre você e como precisa ser ajudada, você pode atualizá-la quando quiser."}
        </p>

        {/* CAIXA DA BIO */}
        <div className="mt-4 rounded-2xl border border-[#BE89BD] bg-white p-6">
          {editandoBio ? (
            <div className="flex flex-col gap-3">
              <textarea
                rows={4}
                value={bioRascunho}
                onChange={(e) => setBioRascunho(e.target.value)}
                className="w-full rounded-xl border border-[#BE89BD]/60 p-3 font-urbanist text-[14px] text-[#303030] outline-none focus:ring-2 focus:ring-[#BE89BD]/20"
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
            <div className="flex items-start justify-between gap-4">
              <p className="font-urbanist text-[14px] leading-relaxed text-[#303030]">
                {bio}
              </p>
              <button
                type="button"
                aria-label="Editar descrição"
                onClick={() => {
                  setBioRascunho(bio);
                  setEditandoBio(true);
                }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#BE89BD] text-[#BE89BD] transition hover:bg-[#F9F0F8]"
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
          )}
        </div>

        {/* CONTROLES DE VISIBILIDADE E EXCLUSÃO DE CONTA */}
        <div className="mt-8 rounded-2xl border border-gray-200 bg-[#F8F9FA] p-6">
          <h2 className="font-vastago text-[15px] font-bold text-[#303030]">
            Privacidade e Conta
          </h2>
          <p className="mt-1 font-urbanist text-[13px] text-gray-500">
            {visivel
              ? "Seu perfil está visível para receber apoio. Se já recebeu ajuda ou deseja pausar, você pode deixá-lo invisível."
              : "Seu perfil está invisível no momento e não aparece na lista de apoio."}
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

      {/* MENU LATERAL */}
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
              setMenuAberto(false);
              router.push(ehApoiadora ? "/perfis" : "/apoiada");
            }}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px]">{ehApoiadora ? "👥" : "🏠"}</span>
            {ehApoiadora ? "Perfis" : "Início"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuAberto(false);
              router.push(ehApoiadora ? "/contato-apoiadora" : "/contato");
            }}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px] font-bold">📞</span>
            Contato
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuAberto(false);
              router.push(ehApoiadora ? "/perfil-apoiadora" : "/perfil");
            }}
            className="flex h-[25px] items-center justify-center gap-2 rounded-full bg-[#BE89BD] font-urbanist text-[12px] font-medium text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
          >
            <span className="text-[18px]">👩🏽</span>
            Meu perfil
          </button>
        </nav>
      </aside>
    </main>
  );
}