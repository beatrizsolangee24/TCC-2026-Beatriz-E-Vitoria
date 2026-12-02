"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function ContatoApoiadoraPage() {
  const [nomeExibicao, setNomeExibicao] = useState("");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [codigoUsuario, setCodigoUsuario] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviado, setEnviado] = useState(false);
  const router = useRouter();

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
        console.error("Erro ao carregar dados da apoiadora:", error);
      }
    }

    carregarUsuarioBanco();
  }, []);

  function enviarMensagem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!mensagem.trim()) return;

    const destinatario = "beatrizsolangeedesign@gmail.com";
    const codigoTexto = codigoUsuario || "Não informado";
    const assunto = `Contato de Apoiadora (Código: ${codigoTexto}) - ApoiaMulherIFB`;
    const assinatura = nomeCompleto || nomeExibicao || "Apoiadora ApoiaMulherIFB";
    const linhaEmail = emailUsuario ? `\nE-mail: ${emailUsuario}` : "";

    const corpo =
      "Olá, equipe do ApoiaMulherIFB!\n\n" +
      "Entro em contato por meio da página de contato das apoiadoras.\n\n" +
      "Perfil: Apoiadora\n" +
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

    setEnviado(true);
    setMensagem("");
    window.open(urlGmail, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-white">
      <header className="flex h-[59px] items-center justify-between border-b border-[#3D3D3D] px-8 md:px-12">
        <div className="font-vastago text-[14px] font-bold text-[#303030]">
          Olá, <span className="text-[#BE89BD]">{nomeExibicao || "..."}</span>
        </div>

        <button
          type="button"
          onClick={() => router.push("/apoiadora")}
          className="rounded-full bg-[#BE89BD] px-5 py-2 font-vastago text-[12px] font-bold text-white shadow-md hover:bg-[#AA75A9]"
        >
          Voltar
        </button>
      </header>

      <section className="mx-auto w-full max-w-[650px] px-6 py-16">
        <h1 className="font-vastago text-[28px] font-bold text-[#BE89BD]">
          Entre em contato
        </h1>

        <p className="mt-4 font-urbanist text-[16px] text-[#303030]">
          Tem alguma dúvida ou gostaria de falar conosco? Escreva sua
          mensagem no campo abaixo.
        </p>

        <form onSubmit={enviarMensagem} className="mt-7">
          <label
            htmlFor="mensagem"
            className="font-urbanist text-[14px] font-semibold text-[#303030]"
          >
            Sua mensagem
          </label>

          <textarea
            id="mensagem"
            value={mensagem}
            onChange={(e) => {
              setMensagem(e.target.value);
              setEnviado(false);
            }}
            placeholder="Digite sua mensagem aqui..."
            required
            rows={6}
            className="mt-2 w-full resize-y rounded-[15px] border border-[#BE89BD] p-4 font-urbanist text-[14px] text-[#303030] outline-none focus:ring-2 focus:ring-[#BE89BD]/30"
          />

          <button
            type="submit"
            className="mt-5 h-[40px] rounded-full bg-[#BE89BD] px-8 font-vastago text-[13px] font-bold text-white shadow-md transition hover:bg-[#AA75A9]"
          >
            Enviar mensagem
          </button>

          {enviado && (
            <p className="mt-4 font-urbanist text-[14px] text-[#937FBE]">
              Abrindo o Gmail para concluir o envio...
            </p>
          )}
        </form>
      </section>
    </main>
  );
}