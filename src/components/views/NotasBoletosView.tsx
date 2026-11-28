"use client";

import React, { useState, useMemo } from "react";
import {
  QrCode,
  Search,
  Plus,
  Receipt,
  CheckCircle2,
  Clock,
  Building2,
  Camera,
  Eye,
  Copy,
  Check,
  Printer,
  Trash2,
  X,
  Wallet,
  Calendar,
  ExternalLink,
  User,
} from "lucide-react";
import type {
  NotaFiscalBoleto,
  StatusNotaBoleto,
  Obra,
  OrdemCompra,
} from "../../types/jcBauer";

function formatBRL(v: number): string {
  return (Number(v) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function gerarSigla(nome: string, sigla?: string): string {
  if (sigla && sigla.trim().length >= 2) return sigla.trim().toUpperCase();
  const limpo = (nome || "OBR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
  return (limpo.slice(0, 3) || "OBR").padEnd(3, "X");
}

function comprimirImagemDesktop(file: File): Promise<string> {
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
        resolve(canvas.toDataURL("image/jpeg", 0.76));
      };
      img.onerror = reject;
      img.src = String(reader.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export interface NotasBoletosViewProps {
  notas: NotaFiscalBoleto[];
  obras: Obra[];
  ordens: OrdemCompra[];
  obraFiltro: string;
  categoriasConstrucao: readonly string[];
  usuarioNome: string;
  onSalvarNota: (nota: NotaFiscalBoleto, ehNova: boolean) => void;
  onExcluirNota: (id: string) => void;
}

export const NotasBoletosView = React.memo(function NotasBoletosView({
  notas,
  obras,
  ordens,
  obraFiltro,
  categoriasConstrucao,
  usuarioNome,
  onSalvarNota,
  onExcluirNota,
}: NotasBoletosViewProps) {
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"TODAS" | StatusNotaBoleto>("TODAS");
  const [showModalQr, setShowModalQr] = useState(false);
  const [copiadoObraId, setCopiadoObraId] = useState<string | null>(null);
  const [notaEditando, setNotaEditando] = useState<NotaFiscalBoleto | null>(null);
  const [ehNovaNota, setEhNovaNota] = useState(false);

  const originUrl =
    typeof window !== "undefined" ? window.location.origin : "https://jcbauer.vercel.app";

  const notasEscopoObra = useMemo(
    () => notas.filter((n) => obraFiltro === "ALL" || n.obraId === obraFiltro),
    [notas, obraFiltro]
  );

  const notasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return notasEscopoObra.filter((n) => {
      if (filtroStatus !== "TODAS" && n.status !== filtroStatus) return false;
      if (!q) return true;
      const valStr = String(n.valorTotal || 0).replace(".", ",");
      return (
        (n.protocolo || "").toLowerCase().includes(q) ||
        (n.fornecedorNome || "").toLowerCase().includes(q) ||
        (n.numeroNf || "").toLowerCase().includes(q) ||
        (n.obraNome || "").toLowerCase().includes(q) ||
        (n.setor || "").toLowerCase().includes(q) ||
        (n.recebidoPor || "").toLowerCase().includes(q) ||
        (n.numeroOc || "").toLowerCase().includes(q) ||
        valStr.includes(q)
      );
    });
  }, [notasEscopoObra, busca, filtroStatus]);

  const filaSecretariaCount = notasEscopoObra.filter(
    (n) => n.status === "Aguardando Lançamento"
  ).length;
  const lancadasCount = notasEscopoObra.filter(
    (n) => n.status === "Lançada / Conferida"
  ).length;
  const pagasCount = notasEscopoObra.filter((n) => n.status === "Paga").length;
  const totalRastreado = notasEscopoObra.reduce(
    (acc, n) => acc + (Number(n.valorTotal) || 0),
    0
  );

  // Custo real acumulado por empreendimento (Notas lançadas + pagas + aguardando com valor)
  const custoPorObra = useMemo(() => {
    return obras.map((ob) => {
      const daObra = notas.filter((n) => n.obraId === ob.id);
      const total = daObra.reduce((a, b) => a + (Number(b.valorTotal) || 0), 0);
      const pendentes = daObra.filter((n) => n.status === "Aguardando Lançamento").length;
      return {
        obra: ob,
        total,
        qtdNotas: daObra.length,
        pendentes,
      };
    });
  }, [obras, notas]);

  const getUrlQrObra = (ob: Obra) => {
    const sigla = gerarSigla(ob.nome, ob.sigla);
    return `${originUrl}/registrar-nota?obraId=${encodeURIComponent(ob.id)}&obraNome=${encodeURIComponent(ob.nome)}&sigla=${encodeURIComponent(sigla)}`;
  };

  const handleImprimirCartazesQr = (obrasAlvo: Obra[]) => {
    if (!obrasAlvo || obrasAlvo.length === 0) return;
    const win = window.open("", "_blank", "width=900,height=1000");
    if (!win) {
      window.alert("Permita pop-ups neste site para abrir os cartazes de impressão.");
      return;
    }

    const paginasHtml = obrasAlvo
      .map((ob, idx) => {
        const url = getUrlQrObra(ob);
        const sigla = gerarSigla(ob.nome, ob.sigla);
        const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=10&data=${encodeURIComponent(url)}`;
        const pageBreak = idx < obrasAlvo.length - 1 ? "page-break-after: always;" : "";
        return `
          <div class="poster" style="${pageBreak}">
            <div class="header">
              <img src="${originUrl}/logo.png" alt="JC Bauer" class="logo" />
              <div class="brand">
                <div class="eyebrow">JC BAUER EMPREENDIMENTOS • CONTROLE DE RECEBIMENTO</div>
                <div class="sub">REGISTRO OBRIGATÓRIO DE NOTA FISCAL & BOLETO</div>
              </div>
            </div>

            <div class="obra-box">
              <span class="sigla">${sigla}</span>
              <h1 class="obra-nome">${ob.nome}</h1>
              ${ob.endereco ? `<div class="endereco">${ob.endereco}</div>` : ""}
            </div>

            <div class="qr-wrapper">
              <img src="${qrImg}" alt="QR Code ${ob.nome}" class="qr-img" />
            </div>

            <div class="cta">APONTE A CÂMERA DO CELULAR PARA O QR CODE</div>
            <div class="no-login">Não precisa de senha nem aplicativo • Funciona em qualquer celular</div>

            <div class="steps">
              <div class="step">
                <div class="num">1</div>
                <div class="txt"><strong>Aponte a câmera</strong><br/>e abra o link da obra</div>
              </div>
              <div class="step">
                <div class="num">2</div>
                <div class="txt"><strong>Fotografe a Nota</strong><br/>e o boleto se vier junto</div>
              </div>
              <div class="step">
                <div class="num">3</div>
                <div class="txt"><strong>Anote o código</strong><br/>a caneta no topo da nota</div>
              </div>
            </div>

            <div class="footer">
              Identificação automática de custo por empreendimento • Plataforma JC Bauer
            </div>
          </div>
        `;
      })
      .join("");

    win.document.open();
    win.document.write(`<!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Cartazes QR Code • JC Bauer</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
          body { margin: 0; padding: 0; background: #fff; color: #0E1A12; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .poster {
            width: 100%;
            min-height: 268mm;
            border: 3px solid #0E1A12;
            border-radius: 18px;
            padding: 14mm 12mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            text-align: center;
          }
          .header { display: flex; align-items: center; justify-content: center; gap: 14px; border-bottom: 2px solid #C8A253; padding-bottom: 12px; width: 100%; }
          .logo { height: 52px; width: auto; object-fit: contain; }
          .brand { text-align: left; }
          .eyebrow { font-size: 11px; font-weight: 800; letter-spacing: 0.14em; color: #9E7B34; }
          .sub { font-size: 14px; font-weight: 800; color: #0E1A12; margin-top: 2px; }
          .obra-box { margin-top: 10px; }
          .sigla { display: inline-block; background: #0E1A12; color: #DFC07A; font-family: monospace; font-size: 14px; font-weight: 900; padding: 4px 14px; border-radius: 99px; letter-spacing: 0.12em; }
          .obra-nome { font-size: 40px; font-weight: 900; margin: 10px 0 4px; color: #0E1A12; letter-spacing: -0.02em; }
          .endereco { font-size: 13px; color: #475569; font-weight: 600; }
          .qr-wrapper { padding: 16px; border: 4px solid #0E1A12; border-radius: 22px; background: #fff; margin: 12px 0; box-shadow: 0 8px 24px rgba(0,0,0,0.08); }
          .qr-img { width: 290px; height: 290px; display: block; }
          .cta { font-size: 20px; font-weight: 900; color: #0E1A12; background: #F6EED9; border: 2px solid #C8A253; padding: 10px 22px; border-radius: 12px; }
          .no-login { font-size: 13px; font-weight: 700; color: #047857; margin-top: 6px; }
          .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; width: 100%; margin-top: 14px; }
          .step { background: #F8F6F1; border: 1.5px solid #E5E1D8; border-radius: 14px; padding: 12px 10px; }
          .num { width: 30px; height: 30px; border-radius: 99px; background: #0E1A12; color: #DFC07A; font-weight: 900; font-size: 15px; display: flex; align-items: center; justify-content: center; margin: 0 auto 6px; }
          .txt { font-size: 12px; color: #1E293B; line-height: 1.35; }
          .footer { font-size: 11px; color: #64748B; border-top: 1px solid #E5E1D8; padding-top: 10px; width: 100%; margin-top: 12px; }
        </style>
      </head>
      <body>
        ${paginasHtml}
        <script>
          window.onload = function() {
            var imgs = Array.prototype.slice.call(document.images);
            var loaded = 0;
            function tryPrint() {
              loaded++;
              if (loaded >= imgs.length) {
                setTimeout(function() { window.print(); }, 250);
              }
            }
            if (imgs.length === 0) { window.print(); return; }
            imgs.forEach(function(img) {
              if (img.complete) tryPrint();
              else { img.onload = tryPrint; img.onerror = tryPrint; }
            });
          };
        </script>
      </body>
      </html>`);
    win.document.close();
  };

  const handleCopiarLinkObra = async (ob: Obra) => {
    try {
      await navigator.clipboard.writeText(getUrlQrObra(ob));
      setCopiadoObraId(ob.id);
      setTimeout(() => setCopiadoObraId(null), 2500);
    } catch {}
  };

  const handleAbrirNovaNotaDesktop = () => {
    const obPadrao =
      (obraFiltro !== "ALL" ? obras.find((o) => o.id === obraFiltro) : obras[0]) ||
      obras[0];
    const sigla = gerarSigla(obPadrao?.nome || "OBR", obPadrao?.sigla);
    const seq =
      notas.filter((n) => n.obraId === obPadrao?.id || n.obraSigla === sigla).length + 1;

    setEhNovaNota(true);
    setNotaEditando({
      id: `nf-${Date.now()}`,
      protocolo: `${sigla}-${String(seq).padStart(3, "0")}`,
      obraId: obPadrao?.id || "",
      obraNome: obPadrao?.nome || "",
      obraSigla: sigla,
      setor: categoriasConstrucao[0] || "Alvenaria & Vedações",
      fornecedorNome: "",
      numeroNf: "",
      valorTotal: 0,
      dataChegada: new Date().toLocaleDateString("pt-BR"),
      dataVencimentoBoleto: "",
      linhaDigitavel: "",
      numeroOc: "",
      recebidoPor: usuarioNome || "Escritório",
      origemRegistro: "ESCRITORIO",
      status: "Lançada / Conferida",
      createdAt: new Date().toISOString(),
    });
  };

  const handleSalvarEdicao = (novoStatus?: StatusNotaBoleto) => {
    if (!notaEditando) return;
    const ob = obras.find((o) => o.id === notaEditando.obraId);
    const finalNota: NotaFiscalBoleto = {
      ...notaEditando,
      obraNome: ob?.nome || notaEditando.obraNome,
      obraSigla: gerarSigla(ob?.nome || notaEditando.obraNome, ob?.sigla),
      status: novoStatus || notaEditando.status,
      dataLancamento:
        novoStatus === "Lançada / Conferida" || novoStatus === "Paga"
          ? new Date().toLocaleDateString("pt-BR")
          : notaEditando.dataLancamento,
      lancadoPor: usuarioNome || "Secretaria / Financeiro",
    };
    onSalvarNota(finalNota, ehNovaNota);
    setNotaEditando(null);
    setEhNovaNota(false);
  };

  const handleUploadFotoModal = async (
    tipo: "nota" | "boleto",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !notaEditando) return;
    try {
      const b64 = await comprimirImagemDesktop(file);
      setNotaEditando((prev) =>
        prev
          ? {
              ...prev,
              [tipo === "nota" ? "fotoNotaBase64" : "fotoBoletoBase64"]: b64,
            }
          : null
      );
    } catch {}
    e.target.value = "";
  };

  return (
    <div className="space-y-6 animate-bauer-up">
      {/* CABEÇALHO EDITORIAL */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9E7B34] mb-1">
            <Receipt className="w-3.5 h-3.5" />
            <span>Rastreamento de Chegada • Fila da Secretária • Custo Real</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#141916] dark:text-white tracking-tight">
            Notas Fiscais & Boletos por Obra
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cada nota fotografada na obra chega identificada com protocolo, setor e empreendimento para lançamento sem erro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowModalQr(true)}
            className="px-4 py-2.5 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/40 text-xs font-extrabold transition flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>Cartaz QR Code das Obras</span>
          </button>

          <button
            type="button"
            onClick={handleAbrirNovaNotaDesktop}
            className="px-4 py-2.5 rounded-xl bg-[#C8A253] hover:bg-[#DFC07A] text-[#0E1A12] text-xs font-extrabold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Lançar Nota / Boleto</span>
          </button>
        </div>
      </div>

      {/* 4 INDICADORES + CUSTO REAL POR OBRA */}
      <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 sm:px-6 shadow-architectural grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E1D8] dark:divide-[#213527]">
        <div className="pt-2 sm:pt-0 sm:pr-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Fila da Secretária</span>
          </div>
          <div className="text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {filaSecretariaCount}
          </div>
          <div className="text-[11px] text-slate-400">Aguardando lançamento</div>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Lançadas / Conferidas</span>
          </div>
          <div className="text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {lancadasCount}
          </div>
          <div className="text-[11px] text-slate-400">Prontas p/ pagamento</div>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" />
            <span>Boletos Pagos</span>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5 font-mono tabular-nums">
            {pagasCount}
          </div>
          <div className="text-[11px] text-slate-400">Liquidados no caixa</div>
        </div>

        <div className="pt-3 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Custo Rastreado (NFs)
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {formatBRL(totalRastreado)}
          </div>
          <div className="text-[11px] text-slate-400">100% alocado por obra</div>
        </div>
      </div>

      {/* CUSTO REAL ACUMULADO POR EMPREENDIMENTO */}
      {custoPorObra.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {custoPorObra.map(({ obra, total, qtdNotas, pendentes }) => (
            <div
              key={obra.id}
              className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 shadow-architectural flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141916] dark:text-white truncate">
                  <Building2 className="w-3.5 h-3.5 text-[#9E7B34] shrink-0" />
                  <span className="truncate">{obra.nome}</span>
                </div>
                <div className="text-lg font-mono font-extrabold text-[#141916] dark:text-white mt-1">
                  {formatBRL(total)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {qtdNotas} nota(s) •{" "}
                  {pendentes > 0 ? (
                    <span className="text-amber-600 font-bold">{pendentes} pendente(s)</span>
                  ) : (
                    <span className="text-emerald-600 font-semibold">Tudo lançado</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopiarLinkObra(obra)}
                className="px-2.5 py-1.5 rounded-xl bg-[#FAF9F6] hover:bg-[#EFECE4] dark:bg-[#18291E] border border-[#E5E1D8] dark:border-[#28402E] text-[11px] font-bold text-slate-700 dark:text-[#DFC07A] flex items-center gap-1 shrink-0 cursor-pointer"
                title="Copiar link de registro rápido desta obra para enviar no WhatsApp do almoxarife"
              >
                {copiadoObraId === obra.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Link Obra</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* BUSCA DO FINANCEIRO + FILTRO DE STATUS */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar boleto por VALOR (ex: 1250), PROTOCOLO (EBE-001), FORNECEDOR, Nº NF ou OBRA..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#213527] text-xs font-medium text-slate-900 dark:text-white shadow-xs focus:outline-none focus:border-[#C8A253]"
          />
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#213527] shadow-xs shrink-0 overflow-x-auto">
          {(
            [
              { id: "TODAS", label: "Todas" },
              { id: "Aguardando Lançamento", label: `Fila (${filaSecretariaCount})` },
              { id: "Lançada / Conferida", label: "Lançadas" },
              { id: "Paga", label: "Pagas" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltroStatus(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                filtroStatus === tab.id
                  ? "bg-[#0E1A12] text-[#DFC07A]"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* LISTA DE NOTAS & BOLETOS */}
      {notasFiltradas.length === 0 ? (
        <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-14 text-center shadow-architectural space-y-3">
          <Receipt className="w-10 h-10 mx-auto text-slate-300" />
          <div className="text-sm font-extrabold text-slate-800 dark:text-white">
            Nenhuma nota ou boleto registrado ainda
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Imprima o <strong>Cartaz QR Code das Obras</strong> para colar no canteiro ou envie o link para o celular do almoxarife. Toda nota fotografada chega aqui identificada por obra automaticamente!
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowModalQr(true)}
              className="px-4 py-2 rounded-xl bg-[#0E1A12] text-[#DFC07A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>Abrir QR Code das Obras</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {notasFiltradas.map((nota) => (
            <div
              key={nota.id}
              className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] hover:border-[#C8A253]/70 p-4 shadow-architectural transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              {/* Miniatura da Foto + Dados */}
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                {nota.fotoNotaBase64 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEhNovaNota(false);
                      setNotaEditando(nota);
                    }}
                    className="w-16 h-16 rounded-xl overflow-hidden border border-[#E5E1D8] shrink-0 relative group cursor-pointer"
                    title="Clique para ampliar a foto da nota e conferir"
                  >
                    <img
                      src={nota.fotoNotaBase64}
                      alt={nota.protocolo}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                      <Eye className="w-4 h-4 text-white" />
                    </div>
                  </button>
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[#F4F2EE] dark:bg-[#18291E] border border-[#E5E1D8] dark:border-[#28402E] flex items-center justify-center text-slate-400 shrink-0">
                    <Receipt className="w-6 h-6" />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#0E1A12] text-[#DFC07A] font-mono font-extrabold text-xs">
                      {nota.protocolo}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#C8A253]/15 text-[#9E7B34] dark:text-[#DFC07A] border border-[#C8A253]/35 text-[11px] font-extrabold">
                      {nota.obraNome}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {nota.fornecedorNome}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                        nota.status === "Paga"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : nota.status === "Lançada / Conferida"
                          ? "bg-sky-50 text-sky-800 border-sky-200"
                          : "bg-amber-50 text-amber-900 border-amber-300"
                      }`}
                    >
                      {nota.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>Setor: <strong className="text-slate-700 dark:text-slate-300">{nota.setor}</strong></span>
                    <span>NF: <strong className="font-mono">{nota.numeroNf || "Ver foto"}</strong></span>
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {nota.recebidoPor} ({nota.dataChegada})
                    </span>
                    {nota.dataVencimentoBoleto && (
                      <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                        <Calendar className="w-3 h-3" />
                        Venc: {nota.dataVencimentoBoleto.split("-").reverse().join("/")}
                      </span>
                    )}
                    {nota.fotoBoletoBase64 && (
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                        • Foto Boleto Anexada
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Valor + Ações */}
              <div className="flex items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#F0EDE6] dark:border-[#213527]">
                <div className="text-left lg:text-right">
                  <div className="text-lg font-mono font-extrabold text-[#141916] dark:text-white">
                    {nota.valorTotal > 0 ? formatBRL(nota.valorTotal) : "A conferir"}
                  </div>
                  {nota.numeroOc && (
                    <div className="text-[10px] font-mono text-slate-400">
                      Vínculo: {nota.numeroOc}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEhNovaNota(false);
                      setNotaEditando(nota);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                      nota.status === "Aguardando Lançamento"
                        ? "bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/40"
                        : "bg-[#FAF9F6] hover:bg-[#EFECE4] text-slate-800 border border-[#E5E1D8]"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {nota.status === "Aguardando Lançamento" ? "Conferir / Lançar" : "Abrir"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Excluir registro ${nota.protocolo}?`)) {
                        onExcluirNota(nota.id);
                      }
                    }}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                    title="Excluir registro"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 1: CARTAZ QR CODE EXCLUSIVO POR OBRA (IMPRIMIR / WHATSAPP)  */}
      {/* ================================================================= */}
      {showModalQr && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
        >
          <div className="w-full max-w-4xl bg-white dark:bg-[#111D15] rounded-3xl border border-[#E5E1D8] dark:border-[#243B2B] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#0E1A12] text-white px-6 py-4 flex items-center justify-between border-b border-[#243B2B]">
              <div className="flex items-center gap-3">
                <QrCode className="w-5 h-5 text-[#DFC07A]" />
                <div>
                  <h2 className="text-base font-extrabold">
                    QR Codes Exclusivos por Obra (Sem Login)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Imprima e cole na guarita/almoxarifado de cada obra. Qualquer pessoa fotografa a nota na chegada sem precisar de senha.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleImprimirCartazesQr(obras)}
                  className="px-3.5 py-2 rounded-xl bg-[#C8A253] hover:bg-[#DFC07A] text-[#0E1A12] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Todos ({obras.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowModalQr(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {obras.map((ob) => {
                const url = getUrlQrObra(ob);
                const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(url)}`;
                return (
                  <div
                    key={ob.id}
                    className="p-5 rounded-2xl bg-[#FAF9F6] dark:bg-[#15241A] border-2 border-[#0E1A12]/20 dark:border-[#C8A253]/40 text-center space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#9E7B34]">
                        JC BAUER • REGISTRO DE NOTA
                      </div>
                      <h3 className="text-lg font-extrabold text-[#141916] dark:text-white mt-0.5">
                        {ob.nome}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Aponte a câmera do celular ao receber material nesta obra
                      </p>
                    </div>

                    <div className="bg-white p-3 rounded-2xl border border-[#E5E1D8] inline-block mx-auto shadow-xs">
                      <img
                        src={qrImg}
                        alt={`QR Code ${ob.nome}`}
                        className="w-44 h-44 object-contain"
                      />
                    </div>

                    <div className="space-y-1.5 no-print">
                      <button
                        type="button"
                        onClick={() => handleImprimirCartazesQr([ob])}
                        className="w-full py-2 px-3 rounded-xl bg-[#C8A253] hover:bg-[#DFC07A] text-[#0E1A12] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir Cartaz A4</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopiarLinkObra(ob)}
                        className="w-full py-2 px-3 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiadoObraId === ob.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Link Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar Link p/ WhatsApp</span>
                          </>
                        )}
                      </button>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-1.5 px-3 rounded-xl bg-white dark:bg-[#0B140E] border border-[#E5E1D8] dark:border-[#243B2B] text-slate-700 dark:text-slate-300 text-[11px] font-semibold flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Testar Tela Mobile</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: CONFERÊNCIA & LANÇAMENTO DA SECRETÁRIA (FOTO + FORM)     */}
      {/* ================================================================= */}
      {notaEditando && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
        >
          <div className="w-full max-w-5xl bg-white dark:bg-[#111D15] rounded-3xl border border-[#E5E1D8] dark:border-[#243B2B] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-[#0E1A12] text-white px-6 py-4 flex items-center justify-between border-b border-[#243B2B]">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-lg bg-[#C8A253] text-[#0E1A12] font-mono font-black text-sm">
                  {notaEditando.protocolo}
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold">
                    Conferência & Lançamento no Custo da Obra
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Confira a foto da nota/boleto ao lado e valide o empreendimento, setor e valor.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotaEditando(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* ESQUERDA: FOTOS DA NOTA E BOLETO */}
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Foto da Nota Fiscal
                    </span>
                    <label className="text-[11px] font-bold text-[#9E7B34] hover:underline cursor-pointer flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{notaEditando.fotoNotaBase64 ? "Trocar foto" : "Anexar foto"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadFotoModal("nota", e)}
                      />
                    </label>
                  </div>
                  {notaEditando.fotoNotaBase64 ? (
                    <a
                      href={notaEditando.fotoNotaBase64}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Clique para abrir imagem ampliada"
                    >
                      <img
                        src={notaEditando.fotoNotaBase64}
                        alt="Nota Fiscal"
                        className="w-full max-h-64 object-contain bg-slate-950 rounded-2xl border border-[#E5E1D8]"
                      />
                    </a>
                  ) : (
                    <div className="h-40 rounded-2xl border-2 border-dashed border-[#D8D2C5] flex flex-col items-center justify-center text-slate-400 text-xs">
                      <Camera className="w-6 h-6 mb-1" />
                      <span>Sem foto da nota anexada</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Foto do Boleto
                    </span>
                    <label className="text-[11px] font-bold text-[#9E7B34] hover:underline cursor-pointer flex items-center gap-1">
                      <Receipt className="w-3.5 h-3.5" />
                      <span>{notaEditando.fotoBoletoBase64 ? "Trocar boleto" : "Anexar boleto"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadFotoModal("boleto", e)}
                      />
                    </label>
                  </div>
                  {notaEditando.fotoBoletoBase64 ? (
                    <img
                      src={notaEditando.fotoBoletoBase64}
                      alt="Boleto"
                      className="w-full max-h-48 object-contain bg-slate-950 rounded-2xl border border-[#E5E1D8]"
                    />
                  ) : (
                    <div className="h-24 rounded-2xl border border-dashed border-[#D8D2C5] flex items-center justify-center text-slate-400 text-xs">
                      Nenhum boleto fotografado ainda
                    </div>
                  )}
                </div>
              </div>

              {/* DIREITA: CAMPOS DE LANÇAMENTO DA SECRETÁRIA */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Empreendimento / Obra *
                    </label>
                    <select
                      value={notaEditando.obraId}
                      onChange={(e) => {
                        const ob = obras.find((o) => o.id === e.target.value);
                        setNotaEditando({
                          ...notaEditando,
                          obraId: e.target.value,
                          obraNome: ob?.nome || "",
                        });
                      }}
                      className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-bold"
                    >
                      {obras.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Setor / Disciplina *
                    </label>
                    <select
                      value={notaEditando.setor}
                      onChange={(e) =>
                        setNotaEditando({ ...notaEditando, setor: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-bold"
                    >
                      {categoriasConstrucao.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Fornecedor *
                    </label>
                    <input
                      type="text"
                      value={notaEditando.fornecedorNome}
                      onChange={(e) =>
                        setNotaEditando({ ...notaEditando, fornecedorNome: e.target.value })
                      }
                      placeholder="Nome do fornecedor na nota"
                      className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Número da Nota Fiscal
                    </label>
                    <input
                      type="text"
                      value={notaEditando.numeroNf}
                      onChange={(e) =>
                        setNotaEditando({ ...notaEditando, numeroNf: e.target.value })
                      }
                      placeholder="Ex: NF 45892"
                      className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Valor Total (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={notaEditando.valorTotal || ""}
                      onChange={(e) =>
                        setNotaEditando({
                          ...notaEditando,
                          valorTotal: parseFloat(e.target.value) || 0,
                        })
                      }
                      placeholder="0,00"
                      className="w-full rounded-xl border-2 border-[#C8A253]/60 bg-white dark:bg-[#0B140E] px-3 py-2 text-sm font-mono font-extrabold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Vencimento do Boleto
                    </label>
                    <input
                      type="date"
                      value={notaEditando.dataVencimentoBoleto || ""}
                      onChange={(e) =>
                        setNotaEditando({
                          ...notaEditando,
                          dataVencimentoBoleto: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Vincular OC (opcional)
                    </label>
                    <select
                      value={notaEditando.numeroOc || ""}
                      onChange={(e) =>
                        setNotaEditando({ ...notaEditando, numeroOc: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-bold"
                    >
                      <option value="">Sem OC vinculada</option>
                      {ordens
                        .filter((o) => !notaEditando.obraId || o.obraId === notaEditando.obraId)
                        .map((o) => (
                          <option key={o.id} value={o.numeroOc}>
                            {o.numeroOc} • {o.fornecedorNome}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Linha Digitável / Código de Barras do Boleto (opcional)
                  </label>
                  <input
                    type="text"
                    value={notaEditando.linhaDigitavel || ""}
                    onChange={(e) =>
                      setNotaEditando({ ...notaEditando, linhaDigitavel: e.target.value })
                    }
                    placeholder="Cole a linha digitável para facilitar a busca no financeiro"
                    className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] px-3 py-2 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Observações / Produtos Recebidos
                  </label>
                  <textarea
                    rows={2}
                    value={notaEditando.observacoes || ""}
                    onChange={(e) =>
                      setNotaEditando({ ...notaEditando, observacoes: e.target.value })
                    }
                    placeholder="Ex: 50 sacos cimento + tubos PVC 100mm recebidos na obra..."
                    className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#28402E] bg-[#FAF9F6] dark:bg-[#0B140E] p-3 text-xs"
                  />
                </div>

                <div className="pt-3 border-t border-[#E5E1D8] dark:border-[#213527] flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSalvarEdicao("Lançada / Conferida")}
                    className="px-4 py-2.5 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/40 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirmar Lançamento no Custo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSalvarEdicao("Paga")}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Marcar Boleto como Pago</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
