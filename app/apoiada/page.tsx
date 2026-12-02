"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type StatusTela = "CARREGANDO" | "PENDENTE" | "REJEITADA" | "EM_ANALISE" | "APROVADA";

interface ApoiadoraAprovada {
  id: string;
  nome: string;
  email: string;
  curso?: string | null;
  telefone?: string | null;
  descricao?: string | null;
  areaAjuda?: string | null;
}

function obterDoisPrimeirosNomes(nomeCompleto?: string | null): string {
  if (!nomeCompleto) return "";
  return nomeCompleto.trim().split(/\s+/).slice(0, 2).join(" ");
}

export default function AjudadaPage() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [usuarioId, setUsuarioId] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [nomeExibicao, setNomeExibicao] = useState("");
  const router = useRouter();

  const [statusProgresso, setStatusProgresso] = useState<StatusTela>("CARREGANDO");
  const [apoiadorasAprovadas, setApoiadorasAprovadas] = useState<ApoiadoraAprovada[]>([]);
  const [carregandoApoiadoras, setCarregandoApoiadoras] = useState(false);

  const [arquivos, setArquivos] = useState<{
    COMPROVANTE_MATRICULA: File | null;
    COMPROVANTE_RESIDENCIA: File | null;
    COMPROVANTE_RENDA: File | null;
    CADUNICO: File | null;
  }>({
    COMPROVANTE_MATRICULA: null,
    COMPROVANTE_RESIDENCIA: null,
    COMPROVANTE_RENDA: null,
    CADUNICO: null,
  });

  const [arquivosOutros, setArquivosOutros] = useState<File[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erroMsg, setErroMsg] = useState("");

  async function carregarApoiadorasAprovadas() {
    setCarregandoApoiadoras(true);
    try {
      const res = await fetch("/api/apoiadoras", { credentials: "include" });
      if (res.ok) {
        const lista = await res.json();
        setApoiadorasAprovadas(lista);
      }
    } catch (error) {
      console.error("Erro ao buscar apoiadoras aprovadas:", error);
    } finally {
      setCarregandoApoiadoras(false);
    }
  }

  useEffect(() => {
    async function carregarUsuarioBanco() {
      try {
        const dadosSalvos = localStorage.getItem("usuarioLogado");
        const usuarioLocal = dadosSalvos ? JSON.parse(dadosSalvos) : null;

        if (usuarioLocal?.id) setUsuarioId(usuarioLocal.id);
        if (usuarioLocal?.email) setEmailUsuario(usuarioLocal.email);
        if (usuarioLocal?.nome) {
          setNomeExibicao(obterDoisPrimeirosNomes(usuarioLocal.nome));
        }

        const query = usuarioLocal?.email
          ? `?email=${encodeURIComponent(usuarioLocal.email)}`
          : "";

        const response = await fetch(`/api/usuario${query}`, {
          credentials: "include",
        });

        if (response.ok) {
          const usuario = await response.json();
          setUsuarioId(usuario.id);
          setEmailUsuario(usuario.email);
          setNomeExibicao(obterDoisPrimeirosNomes(usuario.nome));

          if (usuario.statusAprovacao === "APROVADA") {
            setStatusProgresso("APROVADA");
            await carregarApoiadorasAprovadas();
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
        console.error("Erro ao buscar dados da usuária:", error);
        setStatusProgresso("PENDENTE");
      }
    }

    carregarUsuarioBanco();
  }, []);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    tipo: keyof typeof arquivos
  ) => {
    if (e.target.files && e.target.files[0]) {
      setArquivos({ ...arquivos, [tipo]: e.target.files[0] });
      setErroMsg("");
    }
  };

  const handleOutrosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setArquivosOutros(Array.from(e.target.files));
      setErroMsg("");
    }
  };

  const enviarDocumentos = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroMsg("");

    if (
      !arquivos.COMPROVANTE_MATRICULA ||
      !arquivos.COMPROVANTE_RESIDENCIA ||
      !arquivos.COMPROVANTE_RENDA
    ) {
      setErroMsg(
        "Por favor, anexe os 3 documentos obrigatórios (Matrícula/Vínculo IFB, Residência e Renda) para prosseguir."
      );
      return;
    }

    setCarregando(true);

    try {
      const formData = new FormData();
      if (usuarioId) formData.append("usuarioId", usuarioId);
      if (emailUsuario) formData.append("email", emailUsuario);

      formData.append("COMPROVANTE_MATRICULA", arquivos.COMPROVANTE_MATRICULA);
      formData.append("COMPROVANTE_RESIDENCIA", arquivos.COMPROVANTE_RESIDENCIA);
      formData.append("COMPROVANTE_RENDA", arquivos.COMPROVANTE_RENDA);

      if (arquivos.CADUNICO) {
        formData.append("CADUNICO", arquivos.CADUNICO);
      }

      arquivosOutros.forEach((arquivo) => {
        formData.append("OUTROS", arquivo);
      });

      const resposta = await fetch("/api/documentos", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const resultado = await resposta.json();

      if (resposta.ok) {
        setStatusProgresso("EM_ANALISE");
      } else {
        setErroMsg(resultado.erro || "Erro ao enviar documentos.");
      }
    } catch {
      setErroMsg("Erro ao conectar com o servidor. Tente novamente.");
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
                Seus documentos anteriores não foram aprovados pela coordenação. Por favor, envie novamente os arquivos legíveis abaixo.
              </div>
            )}

            <div className="mb-8 flex items-center gap-3 rounded-md border border-[#D5C5D4] bg-[#F9F0F8] px-4 py-3">
              <svg className="h-5 w-5 text-[#BE89BD]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="font-urbanist text-[14px] font-bold text-[#505050]">
                Ação Necessária: Envio de Documentos
              </span>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-[#F8F9FA] p-6 shadow-sm sm:p-8">
              <h3 className="mb-2 font-vastago text-[18px] font-bold text-[#303030]">
                Validação de Perfil
              </h3>
              <p className="mb-6 font-urbanist text-[14px] text-gray-500">
                Para podermos conectá-la à nossa rede de apoio, precisamos que envie os documentos abaixo. Faremos isso com cuidado e total privacidade.
              </p>

              <form onSubmit={enviarDocumentos} className="flex flex-col gap-5">
                {/* 1. COMPROVANTE DE MATRÍCULA */}
                <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 transition-all focus-within:border-[#BE89BD] focus-within:ring-1 focus-within:ring-[#BE89BD]">
                  <label className="mb-2 font-urbanist text-[14px] font-bold text-[#303030]">
                    1. Comprovante de Matrícula ou Vínculo Institucional (IFB) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf, image/jpeg, image/png"
                    onChange={(e) => handleFileChange(e, "COMPROVANTE_MATRICULA")}
                    className="block w-full text-[13px] text-gray-500 transition-all file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#BE89BD]/10 file:px-4 file:py-2 file:font-urbanist file:font-bold file:text-[#BE89BD] hover:file:bg-[#BE89BD]/20"
                  />
                </div>

                {/* 2. COMPROVANTE DE RESIDÊNCIA */}
                <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 transition-all focus-within:border-[#BE89BD] focus-within:ring-1 focus-within:ring-[#BE89BD]">
                  <label className="mb-2 font-urbanist text-[14px] font-bold text-[#303030]">
                    2. Comprovante de Residência Atualizado <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf, image/jpeg, image/png"
                    onChange={(e) => handleFileChange(e, "COMPROVANTE_RESIDENCIA")}
                    className="block w-full text-[13px] text-gray-500 transition-all file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#BE89BD]/10 file:px-4 file:py-2 file:font-urbanist file:font-bold file:text-[#BE89BD] hover:file:bg-[#BE89BD]/20"
                  />
                </div>

                {/* 3. COMPROVANTE DE RENDA */}
                <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 transition-all focus-within:border-[#BE89BD] focus-within:ring-1 focus-within:ring-[#BE89BD]">
                  <label className="mb-2 font-urbanist text-[14px] font-bold text-[#303030]">
                    3. Comprovante de Renda <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf, image/jpeg, image/png"
                    onChange={(e) => handleFileChange(e, "COMPROVANTE_RENDA")}
                    className="block w-full text-[13px] text-gray-500 transition-all file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#BE89BD]/10 file:px-4 file:py-2 file:font-urbanist file:font-bold file:text-[#BE89BD] hover:file:bg-[#BE89BD]/20"
                  />
                </div>

                {/* 4. CADÚNICO (OPCIONAL) */}
                <div className="flex flex-col rounded-xl border border-dashed border-gray-300 bg-white p-4 transition-all focus-within:border-[#BE89BD] focus-within:ring-1 focus-within:ring-[#BE89BD]">
                  <label className="mb-2 font-urbanist text-[14px] font-bold text-[#303030]">
                    4. Comprovante do CadÚnico <span className="font-normal text-gray-400">(opcional)</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf, image/jpeg, image/png"
                    onChange={(e) => handleFileChange(e, "CADUNICO")}
                    className="block w-full text-[13px] text-gray-500 transition-all file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#BE89BD]/10 file:px-4 file:py-2 file:font-urbanist file:font-bold file:text-[#BE89BD] hover:file:bg-[#BE89BD]/20"
                  />
                </div>

                {/* 5. OUTROS DOCUMENTOS (OPCIONAL) */}
                <div className="flex flex-col rounded-xl border border-dashed border-gray-300 bg-white p-4 transition-all focus-within:border-[#BE89BD] focus-within:ring-1 focus-within:ring-[#BE89BD]">
                  <label className="mb-1 font-urbanist text-[14px] font-bold text-[#303030]">
                    5. Outros Documentos <span className="font-normal text-gray-400">(opcional)</span>
                  </label>
                  <p className="mb-2 font-urbanist text-[12px] text-gray-400">
                    Anexe declarações, laudos ou outros comprovantes complementares, se desejar.
                  </p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf, image/jpeg, image/png"
                    onChange={handleOutrosChange}
                    className="block w-full text-[13px] text-gray-500 transition-all file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#BE89BD]/10 file:px-4 file:py-2 file:font-urbanist file:font-bold file:text-[#BE89BD] hover:file:bg-[#BE89BD]/20"
                  />
                  {arquivosOutros.length > 0 && (
                    <span className="mt-2 font-urbanist text-[12px] font-medium text-[#BE89BD]">
                      {arquivosOutros.length} arquivo(s) selecionado(s)
                    </span>
                  )}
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
                  {carregando ? "Enviando..." : "Enviar Documentos"}
                </button>
              </form>
            </div>
          </div>
        )}

        {statusProgresso === "EM_ANALISE" && (
          <div className="flex w-full max-w-[500px] animate-in zoom-in-95 duration-500 flex-col items-center justify-center rounded-2xl border border-blue-100 bg-[#F8F9FA] p-10 text-center shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
              <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="mb-2 font-vastago text-[22px] font-bold text-[#303030]">
              Documentos em Análise
            </h3>
            <p className="font-urbanist text-[15px] leading-relaxed text-gray-500">
              Recebemos os seus documentos! A nossa coordenação está analisando para garantir a sua segurança. Voltaremos a entrar em contato em breve.
            </p>
          </div>
        )}

        {statusProgresso === "APROVADA" && (
          <div className="w-full max-w-[1000px] animate-in fade-in duration-500">
            <div className="mb-10 text-center">
              <span className="mb-3 inline-block rounded-full bg-[#F9F0F8] px-4 py-1 font-urbanist text-[12px] font-bold text-[#BE89BD]">
                Cadastro Aprovado
              </span>
              <h1 className="font-vastago text-[34px] font-bold leading-[1.08] text-[#303030] md:text-[48px]">
                Você <span className="text-[#BE89BD]">nunca mais</span>
                <br />
                estará sozinha
              </h1>
              <p className="mx-auto mt-3 max-w-[600px] font-urbanist text-[15px] text-gray-500">
                Conheça as apoiadoras verificadas pela coordenação do IFB prontas para acolher e ajudar você.
              </p>
            </div>

            {carregandoApoiadoras ? (
              <p className="text-center font-urbanist text-[14px] text-gray-500">
                Carregando rede de apoiadoras...
              </p>
            ) : apoiadorasAprovadas.length === 0 ? (
              <div className="mx-auto max-w-[520px] rounded-2xl border border-[#D5C5D4] bg-[#F9F0F8] p-8 text-center">
                <p className="font-urbanist text-[14px] font-medium text-[#505050]">
                  Ainda não há apoiadoras com cadastro aprovado disponíveis no momento. Volte em breve!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {apoiadorasAprovadas.map((apoiadora) => {
                  const iniciais = apoiadora.nome
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase())
                    .join("");

                  return (
                    <div
                      key={apoiadora.id}
                      className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-[#F8F9FA] p-6 shadow-sm transition hover:border-[#BE89BD]"
                    >
                      <div>
                        <div className="mb-4 flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#BE89BD] font-vastago text-[15px] font-bold text-white">
                            {iniciais}
                          </div>
                          <div>
                            <h3 className="font-vastago text-[16px] font-bold text-[#303030]">
                              {apoiadora.nome}
                            </h3>
                            <span className="inline-block rounded-full bg-green-100 px-2.5 py-0.5 font-urbanist text-[11px] font-bold text-green-700">
                              Apoiadora Verificada
                            </span>
                          </div>
                        </div>

                        {apoiadora.curso && (
                          <p className="mb-2 font-urbanist text-[13px] font-semibold text-[#937FBE]">
                            {apoiadora.curso}
                          </p>
                        )}

                        {apoiadora.descricao && (
                          <p className="mb-4 line-clamp-3 font-urbanist text-[13px] leading-relaxed text-gray-600">
                            {apoiadora.descricao}
                          </p>
                        )}

                        <div className="mb-4 space-y-1 font-urbanist text-[12px] text-gray-500">
                          <p>
                            <strong className="text-[#303030]">E-mail:</strong> {apoiadora.email}
                          </p>
                          {apoiadora.telefone && (
                            <p>
                              <strong className="text-[#303030]">Telefone:</strong> {apoiadora.telefone}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/contato?apoiadoraId=${encodeURIComponent(apoiadora.id)}`)
                        }
                        className="mt-2 flex h-[38px] w-full items-center justify-center rounded-full bg-[#BE89BD] font-vastago text-[13px] font-bold text-white shadow-[0_4px_10px_rgba(190,137,189,0.25)] transition hover:bg-[#AA75A9]"
                      >
                        Entrar em contato
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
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

      {/* MENU LATERAL DA AJUDADA */}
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