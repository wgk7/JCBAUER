"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Camera,
  CheckCircle2,
  Building2,
  User,
  FileText,
  Receipt,
  RefreshCw,
  Upload,
  AlertCircle,
} from "lucide-react";
import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  salvarChaveSupabase,
} from "../../lib/supabase";
import type { NotaFiscalBoleto, Obra } from "../../types/jcBauer";

const NOTAS_STORAGE_KEY = "jc_bauer_notas_boletos_v1";

const SETORES_RAPIDOS = [
  "Alvenaria & Vedações",
  "Estrutura (Aço & Concreto)",
  "Instalações Hidrossanitárias",
  "Instalações Elétricas & Dados",
  "Revestimentos, Louças & Metais",
  "Pintura & Texturas",
  "Esquadrias & Fachadas de Vidro",
  "EPIs, Ferramentas & Canteiro",
];

function comprimirFotoMobile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1100;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.74));
      };
      img.onerror = reject;
      img.src = String(reader.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function gerarSiglaFallback(nome: string): string {
  const limpo = (nome || "OBR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
  return (limpo.slice(0, 3) || "OBR").padEnd(3, "X");
}

export default function RegistrarNotaCanteiroPage() {
  const [obraId, setObraId] = useState("");
  const [obraNome, setObraNome] = useState("");
  const [obraSigla, setObraSigla] = useState("");
  const [obrasDisponiveis, setObrasDisponiveis] = useState<Obra[]>([]);
  const [obraTravadaPeloQr, setObraTravadaPeloQr] = useState(false);

  const [recebidoPor, setRecebidoPor] = useState("");
  const [setor, setSetor] = useState(SETORES_RAPIDOS[0]);
  const [fornecedorNome, setFornecedorNome] = useState("");
  const [numeroNf, setNumeroNf] = useState("");
  const [valorStr, setValorStr] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [fotoNota, setFotoNota] = useState<string>("");
  const [fotoBoleto, setFotoBoleto] = useState<string>("");

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [notaEnviada, setNotaEnviada] = useState<NotaFiscalBoleto | null>(null);

  const inputFotoNotaRef = useRef<HTMLInputElement>(null);
  const inputFotoBoletoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const qObraId = params.get("obraId") || "";
    const qObraNome = params.get("obraNome") || "";
    const qSigla = params.get("sigla") || "";

    if (qObraId && qObraNome) {
      setObraId(qObraId);
      setObraNome(qObraNome);
      setObraSigla(qSigla || gerarSiglaFallback(qObraNome));
      setObraTravadaPeloQr(true);
    }

    // Recupera o nome de quem costuma coletar/receber no dispositivo
    try {
      const ultimoNome = window.localStorage.getItem("jc_bauer_ultimo_recebedor");
      if (ultimoNome) setRecebidoPor(ultimoNome);
    } catch {}

    // Carrega obras do Supabase caso o link seja aberto sem obra fixa
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/rest/v1/system_store?key=eq.jc_bauer_obras_v3&select=value`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            },
          }
        );
        if (res.ok) {
          const rows = await res.json();
          const lista: Obra[] = Array.isArray(rows?.[0]?.value) ? rows[0].value : [];
          if (lista.length > 0) {
            setObrasDisponiveis(lista);
            if (!qObraId) {
              setObraId(lista[0].id);
              setObraNome(lista[0].nome);
              setObraSigla(lista[0].sigla || gerarSiglaFallback(lista[0].nome));
            }
          }
        }
      } catch {}
    })();
  }, []);

  const handleSelecionarFoto = async (
    tipo: "nota" | "boleto",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await comprimirFotoMobile(file);
      if (tipo === "nota") setFotoNota(base64);
      else setFotoBoleto(base64);
      setErro(null);
    } catch {
      setErro("Não foi possível processar a foto. Tente novamente.");
    } finally {
      e.target.value = "";
    }
  };

  const handleEnviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!obraId && !obraNome) {
      setErro("Selecione o empreendimento / obra.");
      return;
    }
    if (!recebidoPor.trim()) {
      setErro("Informe o seu nome (quem recebeu ou coletou a nota).");
      return;
    }
    if (!fotoNota && !numeroNf.trim()) {
      setErro("Tire a foto da Nota Fiscal ou informe o número da NF.");
      return;
    }

    setEnviando(true);
    try {
      // Salva nome do recebedor para agilizar próximos envios
      try {
        window.localStorage.setItem("jc_bauer_ultimo_recebedor", recebidoPor.trim());
      } catch {}

      // Busca notas atuais da nuvem para gerar protocolo sequencial único da obra
      let listaAtual: NotaFiscalBoleto[] = [];
      try {
        const res = await fetch(
          `${SUPABASE_URL}/rest/v1/system_store?key=eq.${NOTAS_STORAGE_KEY}&select=value`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            },
          }
        );
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows?.[0]?.value)) {
            listaAtual = rows[0].value;
          }
        }
      } catch {}

      if (listaAtual.length === 0) {
        try {
          const localStr = window.localStorage.getItem(NOTAS_STORAGE_KEY);
          if (localStr) listaAtual = JSON.parse(localStr) || [];
        } catch {}
      }

      const sigla = (obraSigla || gerarSiglaFallback(obraNome)).toUpperCase();
      const countObra = listaAtual.filter(
        (n) => n.obraId === obraId || n.obraSigla === sigla
      ).length;
      const protocolo = `${sigla}-${String(countObra + 1).padStart(3, "0")}`;

      const valorNumerico = parseFloat(
        valorStr.replace(/[^\d,.-]/g, "").replace(",", ".")
      ) || 0;

      const novaNota: NotaFiscalBoleto = {
        id: `nf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        protocolo,
        obraId: obraId || "obra-avulsa",
        obraNome: obraNome || "Obra JC Bauer",
        obraSigla: sigla,
        setor,
        fornecedorNome: fornecedorNome.trim() || "Identificar na foto da NF",
        numeroNf: numeroNf.trim() || "Ver foto",
        valorTotal: valorNumerico,
        dataChegada: new Date().toLocaleDateString("pt-BR"),
        recebidoPor: recebidoPor.trim(),
        origemRegistro: obraTravadaPeloQr ? "QR_CANTEIRO" : "ALMOXARIFE_MOBILE",
        fotoNotaBase64: fotoNota || undefined,
        fotoBoletoBase64: fotoBoleto || undefined,
        status: "Aguardando Lançamento",
        observacoes: observacoes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      const atualizada = [novaNota, ...listaAtual];
      await salvarChaveSupabase(NOTAS_STORAGE_KEY, atualizada);
      try {
        window.localStorage.setItem(NOTAS_STORAGE_KEY, JSON.stringify(atualizada));
      } catch {}

      setNotaEnviada(novaNota);
    } catch {
      setErro("Falha ao enviar para o escritório. Verifique o sinal e tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  const handleNovaNota = () => {
    setNotaEnviada(null);
    setFotoNota("");
    setFotoBoleto("");
    setFornecedorNome("");
    setNumeroNf("");
    setValorStr("");
    setObservacoes("");
    setErro(null);
  };

  /* ======================================================================= */
  /* TELA DE SUCESSO COM PROTOCOLO GIGANTE PARA ANOTAR A CANETA NA NOTA      */
  /* ======================================================================= */
  if (notaEnviada) {
    return (
      <div className="min-h-screen bg-[#09110C] text-white flex flex-col items-center justify-center p-5 font-sans">
        <div className="max-w-md w-full bg-[#111D15] border-2 border-[#C8A253] rounded-3xl p-6 shadow-2xl text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-300">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
              Nota Enviada ao Escritório!
            </span>
            <h1 className="text-xl font-extrabold text-white mt-1">
              Anote este código a caneta na nota:
            </h1>
          </div>

          {/* PROTOCOLO GIGANTE */}
          <div className="py-5 px-4 rounded-2xl bg-[#07100A] border-2 border-dashed border-[#C8A253]">
            <div className="text-5xl font-mono font-black tracking-widest text-[#DFC07A]">
              {notaEnviada.protocolo}
            </div>
            <div className="text-xs text-slate-300 font-bold mt-2">
              Obra: {notaEnviada.obraNome} • {notaEnviada.setor}
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Escreva <strong className="text-[#DFC07A]">{notaEnviada.protocolo}</strong> no topo da folha de papel. A secretária já recebeu a foto no computador vinculada à obra <strong>{notaEnviada.obraNome}</strong>!
          </p>

          <button
            type="button"
            onClick={handleNovaNota}
            className="w-full py-3.5 rounded-xl bg-[#C8A253] hover:bg-[#DFC07A] text-[#09110C] font-extrabold text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Fotografar Outra Nota</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09110C] text-[#FAF8F3] font-sans pb-10">
      {/* HEADER MOBILE */}
      <header className="bg-[#0E1A12] border-b border-[#213628] sticky top-0 z-20 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-white p-1 rounded-lg border border-[#C8A253]/50">
            <img src="/logo.png" alt="JC Bauer" className="h-7 w-auto object-contain" />
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-wider uppercase text-white">
              JC BAUER • Canteiro
            </div>
            <div className="text-[10px] text-[#DFC07A] font-semibold">
              Registro Rápido de Nota & Boleto (Sem Login)
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 mt-5">
        <form onSubmit={handleEnviar} className="space-y-4">
          {/* IDENTIFICAÇÃO DA OBRA (TRAVADA PELO QR CODE OU SELETOR) */}
          <div className="p-4 rounded-2xl bg-[#111D15] border border-[#C8A253]/45 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#C8A253]/15 border border-[#C8A253]/40 flex items-center justify-center text-[#DFC07A] shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#DFC07A]">
                  Empreendimento / Obra
                </div>
                {obraTravadaPeloQr ? (
                  <div className="text-base font-extrabold text-white truncate">
                    {obraNome}
                  </div>
                ) : (
                  <select
                    value={obraId}
                    onChange={(e) => {
                      const ob = obrasDisponiveis.find((o) => o.id === e.target.value);
                      if (ob) {
                        setObraId(ob.id);
                        setObraNome(ob.nome);
                        setObraSigla(ob.sigla || gerarSiglaFallback(ob.nome));
                      }
                    }}
                    className="mt-1 w-full bg-[#09110C] border border-[#2A4331] rounded-lg px-2.5 py-1.5 text-sm font-bold text-white"
                  >
                    {obrasDisponiveis.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nome}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            {obraSigla && (
              <span className="px-2.5 py-1 rounded-lg bg-[#09110C] border border-[#C8A253]/40 font-mono text-xs font-extrabold text-[#DFC07A] shrink-0">
                {obraSigla}
              </span>
            )}
          </div>

          {erro && (
            <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          {/* BOTÕES GIGANTES DE CÂMERA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Câmera Nota Fiscal */}
            <div className="p-4 rounded-2xl bg-[#111D15] border border-[#243B2B] space-y-2.5">
              <input
                ref={inputFotoNotaRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleSelecionarFoto("nota", e)}
              />
              <button
                type="button"
                onClick={() => inputFotoNotaRef.current?.click()}
                className={`w-full py-4 px-3 rounded-xl border-2 border-dashed transition flex flex-col items-center justify-center gap-2 cursor-pointer ${
                  fotoNota
                    ? "border-emerald-500 bg-emerald-950/30 text-emerald-300"
                    : "border-[#C8A253]/60 bg-[#09110C] hover:bg-[#15241A] text-[#DFC07A]"
                }`}
              >
                <Camera className="w-7 h-7" />
                <span className="text-xs font-extrabold text-center">
                  {fotoNota ? "Foto da Nota OK ✓ (Trocar)" : "1. Fotografar Nota Fiscal *"}
                </span>
              </button>
              {fotoNota && (
                <img
                  src={fotoNota}
                  alt="Prévia Nota"
                  className="w-full h-32 object-cover rounded-xl border border-emerald-500/40"
                />
              )}
            </div>

            {/* Câmera Boleto */}
            <div className="p-4 rounded-2xl bg-[#111D15] border border-[#243B2B] space-y-2.5">
              <input
                ref={inputFotoBoletoRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleSelecionarFoto("boleto", e)}
              />
              <button
                type="button"
                onClick={() => inputFotoBoletoRef.current?.click()}
                className={`w-full py-4 px-3 rounded-xl border-2 border-dashed transition flex flex-col items-center justify-center gap-2 cursor-pointer ${
                  fotoBoleto
                    ? "border-emerald-500 bg-emerald-950/30 text-emerald-300"
                    : "border-white/20 bg-[#09110C] hover:bg-[#15241A] text-slate-300"
                }`}
              >
                <Receipt className="w-7 h-7" />
                <span className="text-xs font-bold text-center">
                  {fotoBoleto ? "Foto do Boleto OK ✓" : "2. Fotografar Boleto (Opcional)"}
                </span>
              </button>
              {fotoBoleto && (
                <img
                  src={fotoBoleto}
                  alt="Prévia Boleto"
                  className="w-full h-32 object-cover rounded-xl border border-emerald-500/40"
                />
              )}
            </div>
          </div>

          {/* QUEM RECEBEU + SETOR */}
          <div className="p-4 rounded-2xl bg-[#111D15] border border-[#243B2B] space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#DFC07A]" />
                <span>Seu Nome (Quem recebeu ou coletou) *</span>
              </label>
              <input
                type="text"
                required
                value={recebidoPor}
                onChange={(e) => setRecebidoPor(e.target.value)}
                placeholder="Ex: João (Almoxarife) ou Carlos (Encarregado)"
                className="w-full bg-[#09110C] border border-[#2A4331] focus:border-[#C8A253] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                Setor / Etapa da Obra *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SETORES_RAPIDOS.map((s) => {
                  const ativo = setor === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSetor(s)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                        ativo
                          ? "bg-[#C8A253] text-[#09110C] border-[#C8A253]"
                          : "bg-[#09110C] text-slate-300 border-[#243B2B] hover:border-[#C8A253]/50"
                      }`}
                    >
                      {s.split(" (")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CAMPOS OPCIONAIS (A SECRETÁRIA PODE COMPLETAR OLHANDO A FOTO) */}
          <div className="p-4 rounded-2xl bg-[#111D15] border border-[#243B2B] space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>Dados Opcionais (se já estiver na foto, pode deixar em branco)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={numeroNf}
                onChange={(e) => setNumeroNf(e.target.value)}
                placeholder="Nº da Nota (opcional)"
                className="bg-[#09110C] border border-[#2A4331] rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <input
                type="text"
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value)}
                placeholder="Valor R$ (opcional)"
                className="bg-[#09110C] border border-[#2A4331] rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <input
              type="text"
              value={fornecedorNome}
              onChange={(e) => setFornecedorNome(e.target.value)}
              placeholder="Nome do Fornecedor ou Material (opcional)"
              className="w-full bg-[#09110C] border border-[#2A4331] rounded-xl px-3 py-2 text-xs text-white outline-none"
            />

            <input
              type="text"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Observação rápida (ex: material veio completo / faltou 2 sacos)"
              className="w-full bg-[#09110C] border border-[#2A4331] rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#07100A] font-black text-sm tracking-wide shadow-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {enviando ? (
              <span>Enviando para o Escritório...</span>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Enviar Nota e Gerar Código da Obra</span>
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
