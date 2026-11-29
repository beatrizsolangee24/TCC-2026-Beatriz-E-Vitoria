"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function PerfilApoiadaPage() {
  const router = useRouter();
  const [menuAberto, setMenuAberto] = useState(false);

  const [usuarioId, setUsuarioId] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [nomeCabecalho, setNomeCabecalho] = useState("");
  const [bio, setBio] = useState("");

  const [editando, setEditando] = useState(false);
  const [bioRascunho, setBioRascunho] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [mensagemStatus, setMensagemStatus] = useState("");

  useEffect(() => {
    async function carregarPerfilBanco() {
      try {
        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : null;

        if (usuarioLocal?.id) setUsuarioId(usuarioLocal.id);
        if (usuarioLocal?.email) setEmailUsuario(usuarioLocal.email);
        if (usuarioLocal?.nome) {
          setNomeCompleto(usuarioLocal.nome);
          setNomeCabecalho(obterDoisPrimeirosNomes(usuarioLocal.nome));
        }
        if (usuarioLocal?.bio) {
          setBio(usuarioLocal.bio);
          setBioRascunho(usuarioLocal.bio);
        }

        const query = usuarioLocal?.email
          ? `?email=${encodeURIComponent(usuarioLocal.email)}`
          : "";

        const response = await fetch(`/api/usuario${query}`, {
          credentials: "include",
          cache: "no-store",
        });

        if (response.ok) {
          const usuario = await response.json();
          setUsuarioId(usuario.id);
          setEmailUsuario(usuario.email);
          setNomeCompleto(usuario.nome);
          setNomeCabecalho(obterDoisPrimeirosNomes(usuario.nome));

          const textoBio = usuario.bio || "";
          setBio(textoBio);
          setBioRascunho(textoBio);

          localStorage.setItem(
            "usuarioLogado",
            JSON.stringify({ ...usuarioLocal, ...usuario })
          );
        }
      } catch (error) {
        console.error("Erro ao carregar perfil da apoiada:", error);
      }
    }

    carregarPerfilBanco();
  }, []);

  async function salvarAlteracoes(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setMensagemStatus("");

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

      const resultado = await response.json();

      if (response.ok) {
        const novaBio = resultado.bio || "";
        setBio(novaBio);
        setBioRascunho(novaBio);
        setEditando(false);
        setMensagemStatus("Perfil atualizado com sucesso!");

        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : {};
        localStorage.setItem(
          "usuarioLogado",
          JSON.stringify({ ...usuarioLocal, ...resultado })
        );
      } else {
        setMensagemStatus(resultado.erro || "Não foi possível salvar as alterações.");
      }
    } catch (error) {
      console.error("Erro ao atualizar perfil:", error);
      setMensagemStatus("Erro de conexão com o servidor.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className="min-h-screen bg-white">
      {/* HEADER */}
      <header className="flex h-[59px] w-full items-center justify-between border-b border-[#3D3D3D] px-8 md:px-12">
        <div className="font-vastago text-[14px] font-bold text-[#303030]">
          Olá, <span className="text-[#BE89BD]">{nomeCabecalho || "..."}</span>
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
      <section className="mx-auto flex w-full max-w-[780px] flex-col px-6 py-12 md:py-16">
        {/* CABEÇALHO DO PERFIL */}
        <div className="flex items-center gap-6">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#BE89BD] text-white shadow-sm sm:h-24 sm:w-24">
            <svg className="h-11 w-11 sm:h-12 sm:w-12" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
            </svg>
          </div>

          <div className="flex flex-col">
            <h1 className="font-vastago text-[20px] font-bold text-[#303030] sm:text-[22px]">
              {nomeCompleto || "..."}
            </h1>
            <span className="mt-2 w-fit rounded-full bg-[#BE89BD] px-4 py-1 font-urbanist text-[12px] font-bold text-white">
              Tipo de perfil: Participante
            </span>
          </div>
        </div>

        {/* SEÇÃO SOBRE VOCÊ */}
        <div className="mt-10">
          <p className="mb-4 font-urbanist text-[14px] text-[#303030]">
            Aqui está a seção sobre você e como precisa ser ajudada, você pode atualizá-la quando quiser.
          </p>

          <div className="relative rounded-[20px] border border-[#BE89BD] bg-white p-6 shadow-[0_4px_16px_rgba(190,137,189,0.08)]">
            {!editando ? (
              <div className="flex items-start justify-between gap-4">
                <p className="font-urbanist text-[14px] leading-relaxed text-[#303030]">
                  {bio ||
                    "Você ainda não escreveu sua apresentação. Clique no ícone de lápis ao lado para contar um pouco sobre você e como podemos ajudar."}
                </p>

                <button
                  type="button"
                  aria-label="Editar perfil"
                  onClick={() => {
                    setBioRascunho(bio);
                    setEditando(true);
                    setMensagemStatus("");
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#BE89BD] text-[#BE89BD] transition hover:bg-[#F9F0F8]"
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
            ) : (
              <form onSubmit={salvarAlteracoes} className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="bio-apoiada"
                    className="mb-1 block font-urbanist text-[13px] font-bold text-[#303030]"
                  >
                    Sobre você e o apoio que precisa
                  </label>
                  <textarea
                    id="bio-apoiada"
                    rows={4}
                    value={bioRascunho}
                    onChange={(e) => setBioRascunho(e.target.value)}
                    placeholder="Escreva aqui como a rede de apoio pode ajudar você..."
                    className="w-full rounded-xl border border-gray-300 p-3 font-urbanist text-[14px] text-[#303030] outline-none focus:border-[#BE89BD]"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditando(false)}
                    className="rounded-full border border-gray-300 px-4 py-1.5 font-urbanist text-[12px] font-bold text-gray-600 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="rounded-full bg-[#BE89BD] px-5 py-1.5 font-urbanist text-[12px] font-bold text-white hover:bg-[#AA75A9] disabled:opacity-50"
                  >
                    {salvando ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {mensagemStatus && (
            <p className="mt-3 font-urbanist text-[13px] font-bold text-[#937FBE]">
              {mensagemStatus}
            </p>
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

      {/* MENU LATERAL DA APOIADA */}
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
            onClick={() => router.push("/apoiada")}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px]">🏠</span> Início
          </button>
          <button
            type="button"
            onClick={() => router.push("/contato")}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px] font-bold">📞</span> Contato
          </button>
          <button
            type="button"
            onClick={() => router.push("/perfil")}
            className="flex h-[25px] items-center justify-center gap-2 rounded-full bg-[#BE89BD] font-urbanist text-[12px] font-medium text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
          >
            <span className="text-[18px]">👩🏽</span> Meu perfil
          </button>
        </nav>
      </aside>
    </main>
  );
}