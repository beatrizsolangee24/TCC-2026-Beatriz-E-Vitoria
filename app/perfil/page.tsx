"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface PerfilApoiada {
  id: string;
  nome: string;
  codigo: string | null;
  bio: string | null;
}

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function PerfisPage() {
  const router = useRouter();

  const [menuAberto, setMenuAberto] = useState(false);
  const [nomeExibicao, setNomeExibicao] = useState("Apoiadora");
  const [mulheres, setMulheres] = useState<PerfilApoiada[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [mulherSelecionada, setMulherSelecionada] =
    useState<PerfilApoiada | null>(null);
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : null;

        if (usuarioLocal?.nome) {
          setNomeExibicao(obterDoisPrimeirosNomes(usuarioLocal.nome));
        }

        const query = usuarioLocal?.email
          ? `?email=${encodeURIComponent(usuarioLocal.email)}`
          : "";

        const [resUsuario, resPerfis] = await Promise.all([
          fetch(`/api/usuario${query}`, { credentials: "include" }),
          fetch("/api/perfis", { credentials: "include" }),
        ]);

        if (resUsuario.ok) {
          const usuario = await resUsuario.json();
          if (usuario?.nome) {
            setNomeExibicao(obterDoisPrimeirosNomes(usuario.nome));
          }
        }

        if (resPerfis.ok) {
          const listaPerfis: PerfilApoiada[] = await resPerfis.json();
          setMulheres(listaPerfis);
        } else {
          setErroCarregamento("Não foi possível carregar os perfis aprovados.");
        }
      } catch (error) {
        console.error("Erro ao carregar perfis:", error);
        setErroCarregamento("Erro ao conectar com o servidor.");
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, []);

  function apoiar(mulher: PerfilApoiada) {
    if (mulherSelecionada?.id === mulher.id) {
      setMulherSelecionada(null);
      setMensagem("");
      return;
    }

    setMulherSelecionada(mulher);
    setMensagem("");
  }

  function enviarEmail(mulher: PerfilApoiada) {
    const emailAdmin = "beatrizsolangeedesign@gmail.com";
    const codigoPerfil = mulher.codigo || "Sem código";

    const assunto = `Interesse em apoiar ${mulher.nome} - Código ${codigoPerfil}`;

    const textoMensagem = mensagem.trim()
      ? mensagem.trim()
      : "Gostaria de conversar sobre as possibilidades de apoio.";

    const corpo =
      "Olá, equipe do ApoiaMulherIFB!\n\n" +
      `Gostaria de oferecer apoio para a estudante ${mulher.nome}.\n` +
      `Código do perfil: ${codigoPerfil}\n\n` +
      "Mensagem:\n" +
      `${textoMensagem}\n\n` +
      "Atenciosamente,";

    const urlGmail =
      "https://mail.google.com/mail/?view=cm&fs=1" +
      `&to=${encodeURIComponent(emailAdmin)}` +
      `&su=${encodeURIComponent(assunto)}` +
      `&body=${encodeURIComponent(corpo)}`;

    window.open(urlGmail, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-white">
      {/* CABEÇALHO */}
      <header className="flex h-[59px] items-center justify-between border-b border-[#3D3D3D] px-8 md:px-12">
        <div className="font-vastago text-[14px] font-bold text-[#303030]">
          Olá, <span className="text-[#BE89BD]">{nomeExibicao}</span>
        </div>

        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          className="flex h-[32px] items-center justify-center rounded-full bg-[#BE89BD] px-5 font-vastago text-[12px] font-bold text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
        >
          Menu
        </button>
      </header>

      {/* LISTA DE PERFIS */}
      <section className="mx-auto w-full max-w-[850px] px-6 py-10 md:px-10">
        <h1 className="mb-8 font-vastago text-[25px] font-bold text-[#BE89BD] md:text-[30px]">
          Quero apoiar a:
        </h1>

        {carregando ? (
          <p className="font-urbanist text-[15px] text-gray-500">
            Carregando perfis aprovados...
          </p>
        ) : erroCarregamento ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 font-urbanist text-[14px] font-medium text-red-700">
            {erroCarregamento}
          </div>
        ) : mulheres.length === 0 ? (
          <div className="rounded-2xl border border-[#D5C5D4] bg-[#F9F0F8] p-6 font-urbanist text-[15px] text-[#505050]">
            Ainda não há perfis de apoiadas aprovados pela coordenação no
            momento.
          </div>
        ) : (
          <div className="flex flex-col gap-7">
            {mulheres.map((mulher) => (
              <article
                key={mulher.id}
                className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5"
              >
                {/* ÍCONE DO PERFIL */}
                <div className="flex h-[64px] w-[64px] shrink-0 items-center justify-center self-start rounded-full bg-[#BE89BD] text-white">
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v3h16v-3c0-2.76-3.58-5-8-5Z" />
                  </svg>
                </div>

                {/* INFORMAÇÕES DO PERFIL ANÔNIMO */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-vastago text-[15px] font-bold text-[#303030]">
                      Estudante IFB
                    </h2>

                    {mulher.codigo && (
                      <span className="rounded-full bg-[#BE89BD] px-3 py-1 font-urbanist text-[10px] font-semibold text-white">
                        Código: {mulher.codigo}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 max-w-[600px] font-urbanist text-[15px] font-normal leading-[1.6] text-[#303030]">
                    {mulher.bio ||
                      "Estudante do IFB cadastrada e verificada pela coordenação do ApoiaMulherIFB."}
                  </p>

                  {/* BOTÃO APOIAR */}
                  <div className="mt-4 flex justify-end sm:pr-2">
                    <button
                      type="button"
                      onClick={() => apoiar(mulher)}
                      className="flex h-[32px] min-w-[82px] items-center justify-center rounded-full bg-[#BE89BD] px-5 font-vastago text-[11px] font-bold text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:-translate-y-[1px] hover:bg-[#AA75A9] active:scale-95"
                    >
                      {mulherSelecionada?.id === mulher.id
                        ? "Fechar"
                        : "Apoiar"}
                    </button>
                  </div>

                  {/* CAMPO DE MENSAGEM */}
                  {mulherSelecionada?.id === mulher.id && (
                    <div className="mt-4 rounded-2xl border border-[#BE89BD]/40 bg-white p-5 shadow-[0_4px_12px_rgba(190,137,189,0.12)]">
                      <h3 className="font-vastago text-[16px] text-[#BE89BD]">
                        Quero apoiar{" "}
                        {mulher.codigo
                          ? `(Código: ${mulher.codigo})`
                          : "esta estudante"}
                      </h3>

                      <p className="mt-2 font-urbanist text-[14px] leading-relaxed text-[#303030]">
                        Escreva uma mensagem para a equipe responsável pelo
                        ApoiaMulherIFB.
                      </p>

                      <textarea
                        value={mensagem}
                        onChange={(e) => setMensagem(e.target.value)}
                        placeholder="Olá! Gostaria de oferecer apoio..."
                        rows={4}
                        className="mt-4 w-full resize-y rounded-xl border border-[#BE89BD]/50 px-4 py-3 font-urbanist text-[15px] text-[#303030] outline-none transition placeholder:text-gray-400 focus:border-[#937FBE] focus:ring-2 focus:ring-[#BE89BD]/20"
                      />

                      <div className="mt-4 flex flex-wrap justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setMulherSelecionada(null);
                            setMensagem("");
                          }}
                          className="h-10 rounded-full border border-[#BE89BD] px-5 font-urbanist text-[14px] font-semibold text-[#BE89BD] transition hover:bg-[#BE89BD]/10"
                        >
                          Cancelar
                        </button>

                        <button
                          type="button"
                          onClick={() => enviarEmail(mulher)}
                          className="h-10 rounded-full bg-[#BE89BD] px-5 font-urbanist text-[14px] font-bold text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
                        >
                          Enviar e-mail
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FUNDO AO ABRIR O MENU */}
      {menuAberto && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMenuAberto(false)}
          className="fixed inset-0 z-40 cursor-default bg-black/10"
        />
      )}

      {/* MENU LATERAL */}
      <aside
        className={`fixed right-0 top-0 z-50 h-screen w-[160px] bg-white px-5 py-10 shadow-[-8px_0_25px_rgba(0,0,0,0.12)] transition-transform duration-300 ${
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
              router.push("/perfis");
            }}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px]">♙</span>
            Perfis
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuAberto(false);
              router.push("/contato-apoiadora");
            }}
            className="flex items-center gap-2 whitespace-nowrap font-urbanist text-[12px] font-medium text-[#BE89BD] transition hover:text-[#937FBE]"
          >
            <span className="text-[18px]">✆</span>
            Contato
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuAberto(false);
              router.push("/perfil-apoiadora");
            }}
            className="flex h-[25px] items-center justify-center gap-2 rounded-full bg-[#BE89BD] font-urbanist text-[12px] font-medium text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)]"
          >
            <span className="text-[18px]">☻</span>
            Meu perfil
          </button>
        </nav>
      </aside>
    </main>
  );
}