"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function ContatoPage() {
  const router = useRouter();
  const [menuAberto, setMenuAberto] = useState(false);
  const [nomeExibicao, setNomeExibicao] = useState("");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [codigoUsuario, setCodigoUsuario] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erroMsg, setErroMsg] = useState("");

  useEffect(() => {
    async function carregarUsuarioBanco() {
      try {
        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : null;

        if (usuarioLocal?.nome) {
          setNomeCompleto(usuarioLocal.nome);
          setNomeExibicao(obterDoisPrimeirosNomes(usuarioLocal.nome));
        }
        if (usuarioLocal?.email) {
          setEmailUsuario(usuarioLocal.email);
        }
        if (usuarioLocal?.codigo) {
          setCodigoUsuario(usuarioLocal.codigo);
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
          setNomeCompleto(usuario.nome);
          setNomeExibicao(obterDoisPrimeirosNomes(usuario.nome));
          if (usuario.email) setEmailUsuario(usuario.email);
          if (usuario.codigo) setCodigoUsuario(usuario.codigo);
        }
      } catch (error) {
        console.error("Erro ao carregar dados da apoiada:", error);
      }
    }

    carregarUsuarioBanco();
  }, []);

  function enviarMensagem() {
    setErroMsg("");

    if (!mensagem.trim()) {
      setErroMsg("Por favor, escreva sua mensagem antes de enviar.");
      return;
    }

    const destinatario = "beatrizsolangeedesign@gmail.com";
    const codigoTexto = codigoUsuario || "Não informado";
    const assunto = `Contato de Apoiada (Código: ${codigoTexto}) - ApoiaMulherIFB`;
    const assinatura = nomeCompleto || nomeExibicao || "Apoiada ApoiaMulherIFB";
    const linhaEmail = emailUsuario ? `\nE-mail: ${emailUsuario}` : "";

    const corpo =
      "Olá, equipe do ApoiaMulherIFB!\n\n" +
      "Entro em contato por meio da página de contato do projeto.\n\n" +
      "Perfil: Apoiada\n" +
      `Nome: ${assinatura}\n` +
      `Código: ${codigoTexto}` +
      `${linhaEmail}\n\n` +
      "Minha mensagem:\n" +
      mensagem.trim() +
      `\n\nAtenciosamente,\n${assinatura} (Código: ${codigoTexto})`;

    const urlGmail =
      "https://mail.google.com/mail/?view=cm&fs=1" +
      `&to=${encodeURIComponent(destinatario)}` +
      `&su=${encodeURIComponent(assunto)}` +
      `&body=${encodeURIComponent(corpo)}`;

    window.open(urlGmail, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-white">
      {/* HEADER */}
      <header
        className="
          flex h-[59px] w-full items-center
          justify-between border-b border-[#3D3D3D]
          px-8 md:px-12
        "
      >
        {/* SAUDAÇÃO */}
        <div className="font-vastago text-[14px] font-bold text-[#303030]">
          Olá, <span className="text-[#BE89BD]">{nomeExibicao || "..."}</span>
        </div>

        {/* MENU */}
        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          className="
            flex h-[30px] min-w-[60px] items-center
            justify-center rounded-full bg-[#BE89BD]
            px-4 font-vastago text-[12px] font-bold
            text-white shadow-[0_4px_8px_rgba(190,137,189,0.25)]
            transition hover:bg-[#AA75A9]
          "
        >
          Menu
        </button>
      </header>

      {/* CONTEÚDO */}
      <section
        className="
          flex min-h-[calc(100vh-59px)]
          items-center justify-center px-6 py-10
        "
      >
        <div className="w-full max-w-[760px]">
          {/* TEXTO */}
          <p
            className="
              mb-5 font-urbanist text-[17px]
              font-medium leading-relaxed text-[#303030]
            "
          >
            Caso tenha alguma dúvida, nos envie uma mensagem no campo abaixo:
          </p>

          {/* CAMPO DE MENSAGEM */}
          <textarea
            value={mensagem}
            onChange={(e) => {
              setMensagem(e.target.value);
              if (erroMsg) setErroMsg("");
            }}
            placeholder="Digite sua mensagem..."
            aria-label="Digite sua mensagem"
            rows={8}
            maxLength={3000}
            className="
              min-h-[220px] w-full resize-y
              rounded-[15px] border border-[#BE89BD]
              bg-white px-5 py-5 font-urbanist
              text-[16px] leading-relaxed text-[#303030]
              outline-none placeholder:text-[#777777]
              focus:ring-2 focus:ring-[#BE89BD]/30
            "
          />

          {erroMsg && (
            <p className="mt-3 text-center font-urbanist text-[13px] font-bold text-red-600">
              {erroMsg}
            </p>
          )}

          {/* ENVIAR */}
          <button
            type="button"
            onClick={enviarMensagem}
            className="
              mx-auto mt-6 flex h-[42px] min-w-[100px]
              items-center justify-center rounded-full
              bg-[#937FBE] px-7 font-vastago
              text-[13px] font-bold text-white
              shadow-[0_4px_8px_rgba(147,127,190,0.25)]
              transition hover:bg-[#806AB0] active:scale-95
            "
          >
            Enviar
          </button>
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
            onClick={() => {
              setMenuAberto(false);
              router.push("/contato");
            }}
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