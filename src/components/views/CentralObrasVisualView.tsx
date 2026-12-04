"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  MapPin,
  UserCheck,
  Plus,
  MessageSquareText,
  FileText,
  Truck,
  Package,
  Scale,
  Tv,
  Building2,
  TrendingUp,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  BarChart3,
  Eye,
  AlertTriangle,
  MessageCircle,
  Presentation,
  Send,
  Pencil,
  Trash2,
} from "lucide-react";
import type { AlertaRadarAtraso } from "../../lib/automationEngine";
import type {
  Obra,
  SolicitacaoCompra,
  OrdemCompra,
  ItemEstoque,
  ProcessoCotacao,
  TabId,
} from "../../types/jcBauer";

const FALLBACK_COVERS = [
  "/obras/obra-1.jpg",
  "/obras/obra-2.jpg",
  "/obras/obra-3.jpg",
];

function formatBRL(v: number): string {
  return (Number(v) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Comprime a imagem enviada pelo usuário para JPEG ~1000px para salvar leve no localStorage e Supabase
function comprimirImagemParaBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1000;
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
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export interface CentralObrasVisualViewProps {
  obras: Obra[];
  obraFiltro: string;
  setObraFiltro: (id: string) => void;
  solicitacoes: SolicitacaoCompra[];
  ordens: OrdemCompra[];
  estoque: ItemEstoque[];
  processosCotacoes: ProcessoCotacao[];
  kpisPainel: {
    emAberto: number;
    concluidas: number;
    volumeContratado: number;
    savingTotal: number;
  };
  categoriasConstrucao: readonly string[];
  onAtualizarFotoObra: (obraId: string, fotoBase64: string) => void;
  onAbrirNovaObra: () => void;
  onAbrirNovaSc: () => void;
  onAbrirPilotoAutomatico: () => void;
  onAbrirOnePager: () => void;
  onNavegarAba: (tab: TabId) => void;
  onVisualizarOrdem: (oc: OrdemCompra) => void;
  onAbrirCotacaoDaSc?: (sc: SolicitacaoCompra) => void;
  onEditarSc?: (sc: SolicitacaoCompra) => void;
  onExcluirSc?: (sc: SolicitacaoCompra) => void;
  focarPedidosTick?: number;
  onAbrirApresentacao?: (slideInicial?: 0 | 1 | 2) => void;
  alertasRadar?: AlertaRadarAtraso[];
}

export const CentralObrasVisualView = React.memo(function CentralObrasVisualView({
  obras,
  obraFiltro,
  setObraFiltro,
  solicitacoes,
  ordens,
  estoque,
  processosCotacoes,
  kpisPainel,
  categoriasConstrucao,
  onAtualizarFotoObra,
  onAbrirNovaObra,
  onAbrirNovaSc,
  onAbrirPilotoAutomatico,
  onAbrirOnePager,
  onNavegarAba,
  onVisualizarOrdem,
  onAbrirCotacaoDaSc,
  onEditarSc,
  onExcluirSc,
  focarPedidosTick = 0,
  onAbrirApresentacao,
  alertasRadar = [],
}: CentralObrasVisualViewProps) {
  const [subAbaObra, setSubAbaObra] = useState<"disciplinas" | "compras" | "estoque">("disciplinas");
  const [mostrarTodasDisciplinas, setMostrarTodasDisciplinas] = useState<boolean>(false);
  const fileInputMapRef = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (focarPedidosTick > 0) {
      setSubAbaObra("compras");
      setTimeout(() => {
        const el = document.getElementById("secao-pedidos-recebidos");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  }, [focarPedidosTick]);

  const obraSelecionada = useMemo(
    () => (obraFiltro !== "ALL" ? obras.find((o) => o.id === obraFiltro) || null : null),
    [obras, obraFiltro]
  );

  // Calcula métricas reais por obra
  const metricasPorObra = useMemo(() => {
    const map: Record<
      string,
      {
        totalContratado: number;
        totalSaving: number;
        ordensCount: number;
        scsAbertas: number;
        entregasConfirmadas: number;
        progressoEstimado: number;
      }
    > = {};

    for (const ob of obras) {
      const ocsObra = ordens.filter((o) => o.obraId === ob.id);
      const scsObra = solicitacoes.filter((s) => s.obraId === ob.id);
      const totalContratado = ocsObra.reduce((acc, o) => acc + (Number(o.valorTotal) || 0), 0);
      const totalSaving = ocsObra.reduce((acc, o) => acc + (Number(o.savingGerado) || 0), 0);
      const entregasConfirmadas = ocsObra.filter((o) =>
        String(o.status || "").toLowerCase().includes("entregue")
      ).length;
      const scsAbertas = scsObra.filter(
        (s) => s.status !== "Entregue na Obra" && s.status !== "Não Aprovada / Recusada"
      ).length;

      const progressoCalc =
        typeof ob.progressoFisico === "number"
          ? ob.progressoFisico
          : ocsObra.length > 0
          ? Math.min(100, Math.round((entregasConfirmadas / ocsObra.length) * 100))
          : 0;

      map[ob.id] = {
        totalContratado,
        totalSaving,
        ordensCount: ocsObra.length,
        scsAbertas,
        entregasConfirmadas,
        progressoEstimado: progressoCalc,
      };
    }
    return map;
  }, [obras, ordens, solicitacoes]);

  const handleUploadFoto = async (obraId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await comprimirImagemParaBase64(file);
      onAtualizarFotoObra(obraId, base64);
    } catch {
      // ignore
    } finally {
      e.target.value = "";
    }
  };

  /* ======================================================================= */
  /* MODO 2: PAINEL EXCLUSIVO DA OBRA SELECIONADA                            */
  /* ======================================================================= */
  if (obraSelecionada) {
    const idxObra = obras.findIndex((o) => o.id === obraSelecionada.id);
    const capaUrl =
      obraSelecionada.fotoCapa ||
      FALLBACK_COVERS[(idxObra >= 0 ? idxObra : 0) % FALLBACK_COVERS.length];
    const m = metricasPorObra[obraSelecionada.id] || {
      totalContratado: 0,
      totalSaving: 0,
      ordensCount: 0,
      scsAbertas: 0,
      entregasConfirmadas: 0,
      progressoEstimado: 0,
    };

    const ordensDaObra = ordens.filter((o) => o.obraId === obraSelecionada.id);
    const scsDaObra = solicitacoes.filter((s) => s.obraId === obraSelecionada.id);
    const estoqueDaObra = estoque.filter((e) => e.obraId === obraSelecionada.id);

    const disciplinasDados = categoriasConstrucao.map((catNome) => {
      const matchCat = (cat: string) => {
        const a = (cat || "").toLowerCase();
        const b = catNome.toLowerCase();
        if (!a) return false;
        return a === b || a.includes(b.split(" ")[0]) || b.includes(a.split(" ")[0]);
      };
      const ocsCat = ordensDaObra.filter((o) => matchCat(o.categoria));
      const scsCat = scsDaObra.filter((s) => matchCat(s.categoria));
      const valor = ocsCat.reduce((acc, o) => acc + (Number(o.valorTotal) || 0), 0);
      const entregues = ocsCat.filter((o) =>
        String(o.status || "").toLowerCase().includes("entregue")
      ).length;
      const perc = ocsCat.length > 0 ? Math.round((entregues / ocsCat.length) * 100) : 0;
      return {
        nome: catNome,
        ocsCount: ocsCat.length,
        scsCount: scsCat.length,
        valor,
        perc,
      };
    });

    const disciplinasVisiveis = mostrarTodasDisciplinas
      ? disciplinasDados
      : disciplinasDados.filter((d) => d.ocsCount > 0 || d.scsCount > 0);

    return (
      <div className="space-y-6 animate-bauer-up">
        {/* BANNER IMERSIVO COM A FOTO REAL DA OBRA */}
        <div className="relative h-72 sm:h-80 rounded-3xl overflow-hidden shadow-architectural-lg border border-[#E5E1D8] dark:border-[#243B2B] group">
          <img
            src={capaUrl}
            alt={obraSelecionada.nome}
            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08110B] via-[#08110B]/55 to-[#08110B]/25" />

          {/* Barra Superior Flutuante sobre a Foto */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setObraFiltro("ALL")}
              className="px-3.5 py-2 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white text-xs font-bold border border-white/15 flex items-center gap-2 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Todas as Obras</span>
            </button>

            <div className="flex items-center gap-2">
              <input
                ref={(el) => {
                  fileInputMapRef.current[obraSelecionada.id] = el;
                }}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadFoto(obraSelecionada.id, e)}
              />
              <button
                type="button"
                onClick={() => fileInputMapRef.current[obraSelecionada.id]?.click()}
                className="px-3.5 py-2 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md text-white text-xs font-semibold border border-white/15 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#DFC07A]" />
                <span>Trocar Foto Real</span>
              </button>
              <button
                type="button"
                onClick={() => onAbrirApresentacao?.(0)}
                className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-xs font-bold border border-white/20 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Presentation className="w-3.5 h-3.5 text-[#DFC07A]" />
                <span>Apresentar Obra</span>
              </button>
              <button
                type="button"
                onClick={() => onNavegarAba("EntregaObra")}
                className="px-3.5 py-2 rounded-full bg-[#C8A253] hover:bg-[#DFC07A] text-[#0E1A12] text-xs font-extrabold flex items-center gap-1.5 transition shadow-md cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Entrega das Chaves</span>
              </button>
            </div>
          </div>

          {/* Rodapé do Hero com Dados da Obra */}
          <div className="absolute bottom-5 left-5 right-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-sm">
                  {obraSelecionada.etapaAtual || "Em Execução"}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-white/90 text-[10px] font-mono font-bold backdrop-blur-sm">
                  {obraSelecionada.sigla}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {obraSelecionada.nome}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-200/90">
                {obraSelecionada.endereco && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#DFC07A]" />
                    {obraSelecionada.endereco}
                  </span>
                )}
                {obraSelecionada.engenheiro && (
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#DFC07A]" />
                    {obraSelecionada.engenheiro}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onAbrirPilotoAutomatico}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/20 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 text-[#DFC07A]" />
                <span>Pedido WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={onAbrirNovaSc}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#08110B] text-xs font-extrabold flex items-center gap-1.5 transition shadow-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Solicitação</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 MÉTRICAS EXCLUSIVAS DA OBRA */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 shadow-architectural">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Volume Contratado
            </span>
            <div className="text-2xl font-extrabold text-[#141916] dark:text-white mt-1.5 font-mono tabular-nums">
              {formatBRL(m.totalContratado)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {m.ordensCount} ordem(ns) emitida(s)
            </div>
          </div>

          <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 shadow-architectural">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Saving na Obra
            </span>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5 font-mono tabular-nums">
              {formatBRL(m.totalSaving)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Economia direta nas negociações
            </div>
          </div>

          <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 shadow-architectural">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Pedidos em Aberto
            </span>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1.5 font-mono tabular-nums">
              {m.scsAbertas}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Aguardando cotação / entrega
            </div>
          </div>

          <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 shadow-architectural">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Entregas Concluídas
            </span>
            <div className="text-2xl font-extrabold text-[#141916] dark:text-white mt-1.5 font-mono tabular-nums">
              {m.progressoEstimado}%
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-[#1F3124] rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-[#C8A253] rounded-full transition-all"
                style={{ width: `${m.progressoEstimado}%` }}
              />
            </div>
          </div>
        </div>

        {/* SUB-NAVEGAÇÃO ESTILO APP DENTRO DA OBRA */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#213527] shadow-xs">
            {[
              { id: "disciplinas" as const, label: "Etapas & Disciplinas" },
              { id: "compras" as const, label: `Ordens & Pedidos (${ordensDaObra.length + scsDaObra.length})` },
              { id: "estoque" as const, label: `Almoxarifado (${estoqueDaObra.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubAbaObra(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  subAbaObra === tab.id
                    ? "bg-[#0E1A12] text-[#DFC07A] shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavegarAba("Cotacoes")}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#111D15] hover:bg-[#FAF9F6] border border-[#E5E1D8] dark:border-[#213527] text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5 text-[#9E7B34]" />
              <span>Cotações</span>
            </button>
            <button
              type="button"
              onClick={() => onNavegarAba("Logistica")}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#111D15] hover:bg-[#FAF9F6] border border-[#E5E1D8] dark:border-[#213527] text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5 text-[#9E7B34]" />
              <span>Cargas</span>
            </button>
          </div>
        </div>

        {/* CONTEÚDO DA SUB-ABA SELECIONADA */}
        {subAbaObra === "disciplinas" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {disciplinasVisiveis.length === 0
                  ? "Nenhuma disciplina com movimentação lançada nesta obra ainda."
                  : `Exibindo ${disciplinasVisiveis.length} disciplina(s)`}
              </span>
              <button
                type="button"
                onClick={() => setMostrarTodasDisciplinas((p) => !p)}
                className="text-xs font-bold text-[#9E7B34] hover:underline cursor-pointer"
              >
                {mostrarTodasDisciplinas ? "Mostrar só ativas" : "Ver todas as 11 disciplinas"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(disciplinasVisiveis.length > 0 ? disciplinasVisiveis : disciplinasDados.slice(0, 6)).map(
                (d) => (
                  <div
                    key={d.nome}
                    className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-5 shadow-architectural space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#141916] dark:text-white leading-snug">
                        {d.nome}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          d.ocsCount > 0
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {d.ocsCount} OC(s)
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                        <span>Avanço de Entregas</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-white">
                          {d.perc}%
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-[#1F3124] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all"
                          style={{ width: `${d.perc}%` }}
                        />
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#F0EDE6] dark:border-[#1E3124] flex items-center justify-between text-xs">
                      <span className="text-slate-500">Contratado</span>
                      <span className="font-mono font-bold text-[#141916] dark:text-white">
                        {formatBRL(d.valor)}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {subAbaObra === "compras" && (
          <div id="secao-pedidos-recebidos" className="space-y-4">
            {/* PEDIDOS / SOLICITAÇÕES RECEBIDOS (PLANILHA GOOGLE E CANTEIRO) */}
            {scsDaObra.length > 0 && (
              <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-amber-300/80 dark:border-amber-700/60 overflow-hidden shadow-architectural">
                <div className="px-4 py-3 bg-amber-50/90 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-800/50 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                      Pedidos &amp; Solicitações para Cotação ({scsDaObra.length})
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-800/80 dark:text-amber-300/80">
                    Recebidos da Planilha Google e Canteiro
                  </span>
                </div>
                <div className="divide-y divide-[#E5E1D8] dark:divide-[#213527]">
                  {scsDaObra.map((sc) => {
                    const veioDaPlanilha = String(sc.id || "").startsWith("sc-sheets-");
                    const aguardando =
                      sc.status === "Enviado / Aguardando Compras" || sc.novoAlertaAdmin;
                    return (
                      <div
                        key={sc.id}
                        className="p-4 hover:bg-[#FAF9F6] dark:hover:bg-[#16261B] flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-xs text-[#0E1A12] dark:text-[#DFC07A]">
                              {sc.codigo}
                            </span>
                            {veioDaPlanilha && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Planilha Google
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                aguardando
                                  ? "bg-amber-100 text-amber-900 border-amber-300"
                                  : "bg-blue-50 text-blue-700 border-blue-200"
                              }`}
                            >
                              {sc.status}
                            </span>
                            <span className="text-xs text-slate-500">
                              Solicitante: <strong className="text-slate-700 dark:text-slate-200">{sc.solicitante}</strong> • {sc.dataAbertura}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {(sc.itens || []).map((it) => (
                              <div
                                key={it.id}
                                className="text-xs text-slate-800 dark:text-slate-200 flex flex-wrap items-baseline gap-x-2"
                              >
                                <span className="font-bold">
                                  {it.quantidade} {it.unidade}
                                </span>
                                <span>— {it.descricao}</span>
                                {it.observacaoObra && (
                                  <span className="text-[11px] text-slate-500">
                                    ({it.observacaoObra})
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onAbrirCotacaoDaSc
                                ? onAbrirCotacaoDaSc(sc)
                                : onNavegarAba("Cotacoes")
                            }
                            className="px-3.5 py-2 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                          >
                            <Scale className="w-3.5 h-3.5" />
                            <span>Abrir para Cotar</span>
                          </button>
                          {onEditarSc && (
                            <button
                              type="button"
                              onClick={() => onEditarSc(sc)}
                              className="px-3 py-2 rounded-xl bg-white dark:bg-[#16261B] hover:bg-slate-100 dark:hover:bg-[#1E3325] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2C4233] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                              title="Editar itens, obra, solicitante ou status deste pedido"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>
                          )}
                          {onExcluirSc && (
                            <button
                              type="button"
                              onClick={() => onExcluirSc(sc)}
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center cursor-pointer transition"
                              title="Excluir este pedido"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ORDENS DE COMPRA EMITIDAS */}
            <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] overflow-hidden shadow-architectural">
              {ordensDaObra.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <FileText className="w-8 h-8 mx-auto text-slate-300" />
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    Nenhuma Ordem de Compra emitida ainda para {obraSelecionada.nome}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavegarAba("Cotacoes")}
                    className="px-4 py-2 rounded-xl bg-[#0E1A12] text-[#DFC07A] text-xs font-bold cursor-pointer"
                  >
                    Ir para Mapa de Cotações
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E5E1D8] dark:divide-[#213527]">
                  {ordensDaObra.map((oc) => (
                    <div
                      key={oc.id}
                      className="p-4 hover:bg-[#FAF9F6] dark:hover:bg-[#16261B] flex flex-wrap items-center justify-between gap-4 transition"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#0E1A12] dark:text-[#DFC07A]">
                            {oc.numeroOc}
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {oc.fornecedorNome}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {oc.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {oc.categoria} • Emissão: {oc.dataEmissao} • {oc.prazoPagamento}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-extrabold text-sm text-slate-900 dark:text-white">
                          {formatBRL(oc.valorTotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onVisualizarOrdem(oc)}
                          className="px-3 py-1.5 rounded-lg bg-[#F4F2EE] hover:bg-[#E5E1D8] text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Abrir</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {subAbaObra === "estoque" && (
          <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] overflow-hidden shadow-architectural">
            {estoqueDaObra.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Package className="w-8 h-8 mx-auto text-slate-300" />
                <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Nenhum insumo vinculado ao almoxarifado desta obra
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E1D8] dark:divide-[#213527]">
                {estoqueDaObra.slice(0, 15).map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAF9F6] dark:hover:bg-[#16261B]"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.descricao}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.codigo} • {item.categoria}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                        {item.saldoAtual} {item.unidade}
                      </span>
                      <div className="text-[10px] text-slate-400">
                        Mín: {item.estoqueMinimo}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* ======================================================================= */
  /* MODO 1: GALERIA VISUAL DE EMPREENDIMENTOS (TELA INICIAL ESTILO APP)     */
  /* ======================================================================= */
  return (
    <div className="space-y-7 animate-bauer-up">
      {/* CABEÇALHO EDITORIAL LIMPO */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9E7B34] mb-1">
            <Building2 className="w-3.5 h-3.5" />
            <span>Portfólio Ativo JC Bauer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141916] dark:text-white tracking-tight">
            Seus Empreendimentos
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Clique em qualquer obra para abrir o painel exclusivo de compras, entregas e custos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAbrirApresentacao?.(0)}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#111D15] hover:bg-[#FAF9F6] text-[#141916] dark:text-[#DFC07A] border border-[#C8A253]/50 text-xs font-extrabold transition flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Presentation className="w-4 h-4 text-[#9E7B34] dark:text-[#DFC07A]" />
            <span>Apresentar Diretoria</span>
          </button>
          <button
            type="button"
            onClick={() => onAbrirApresentacao?.(2)}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Boletim Semanal</span>
          </button>
          <button
            type="button"
            onClick={onAbrirPilotoAutomatico}
            className="px-4 py-2.5 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/40 text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Pedido WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={onAbrirNovaObra}
            className="px-4 py-2.5 rounded-xl bg-[#C8A253] hover:bg-[#DFC07A] text-[#0E1A12] text-xs font-extrabold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Obra</span>
          </button>
        </div>
      </div>

      {/* PEDIDOS RECEBIDOS DA PLANILHA / CANTEIRO AGUARDANDO COTAÇÃO */}
      {(() => {
        const pendentes = solicitacoes.filter(
          (s) =>
            s.status === "Enviado / Aguardando Compras" ||
            s.status === "Em Cotação" ||
            s.novoAlertaAdmin
        );
        if (pendentes.length === 0) return null;
        return (
          <div
            id="secao-pedidos-recebidos"
            className="bg-white dark:bg-[#111D15] rounded-2xl border border-amber-300/90 dark:border-amber-700/60 overflow-hidden shadow-architectural"
          >
            <div className="px-5 py-3.5 bg-amber-50/90 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-800/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  Pedidos Recebidos para Cotação ({pendentes.length})
                </span>
              </div>
              <span className="text-[11px] font-semibold text-amber-800/80 dark:text-amber-300/80">
                Clique em &quot;Abrir para Cotar&quot; para lançar no Mapa de Cotações
              </span>
            </div>
            <div className="divide-y divide-[#E5E1D8] dark:divide-[#213527]">
              {pendentes.slice(0, 12).map((sc) => {
                const obraObj = obras.find((o) => o.id === sc.obraId);
                const veioDaPlanilha = String(sc.id || "").startsWith("sc-sheets-");
                return (
                  <div
                    key={sc.id}
                    className="p-4 hover:bg-[#FAF9F6] dark:hover:bg-[#16261B] flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#0E1A12] dark:text-[#DFC07A]">
                          {sc.codigo}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0E1A12] text-[#DFC07A]">
                          {obraObj?.nome || "Obra"}
                        </span>
                        {veioDaPlanilha && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Planilha Google
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          {sc.status}
                        </span>
                        <span className="text-xs text-slate-500">
                          {sc.solicitante} • {sc.dataAbertura}
                        </span>
                      </div>
                      <div className="text-xs text-slate-800 dark:text-slate-200">
                        {(sc.itens || [])
                          .slice(0, 3)
                          .map((it) => `${it.quantidade} ${it.unidade} — ${it.descricao}`)
                          .join("  |  ")}
                        {(sc.itens || []).length > 3 && `  (+${sc.itens.length - 3} itens)`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onAbrirCotacaoDaSc
                            ? onAbrirCotacaoDaSc(sc)
                            : onNavegarAba("Cotacoes")
                        }
                        className="px-3.5 py-2 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>Abrir para Cotar</span>
                      </button>
                      {onEditarSc && (
                        <button
                          type="button"
                          onClick={() => onEditarSc(sc)}
                          className="px-3 py-2 rounded-xl bg-white dark:bg-[#16261B] hover:bg-slate-100 dark:hover:bg-[#1E3325] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2C4233] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                          title="Editar itens, obra, solicitante ou status deste pedido"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      )}
                      {onExcluirSc && (
                        <button
                          type="button"
                          onClick={() => onExcluirSc(sc)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center cursor-pointer transition"
                          title="Excluir este pedido"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* FAIXA EXECUTIVA CONSOLIDADA (CLEAN, SEM EXCESSO DE CAIXAS) */}
      <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 sm:px-6 shadow-architectural grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E1D8] dark:divide-[#213527]">
        <div className="pt-2 sm:pt-0 sm:pr-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Volume Contratado
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {formatBRL(kpisPainel.volumeContratado)}
          </div>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Saving Acumulado</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5 font-mono tabular-nums">
            {formatBRL(kpisPainel.savingTotal)}
          </div>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Cotações Fechadas</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {kpisPainel.concluidas}
          </div>
        </div>

        <div className="pt-3 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Pedidos em Aberto</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {kpisPainel.emAberto}
          </div>
        </div>
      </div>

      {/* RADAR AUTOMÁTICO DE ATRASOS & COBRANÇA 1-CLIQUE (100% GRÁTIS) */}
      {alertasRadar.length > 0 && (
        <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-rose-200/90 dark:border-rose-900/60 p-4 sm:p-5 shadow-architectural space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-[#141916] dark:text-white">
                    Atenção Hoje • Radar Automático de Atrasos
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-extrabold">
                    {alertasRadar.length} pendência(s)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Entregas vencidas, OCs em atraso ou cotações paradas — cobre o fornecedor no WhatsApp em 1 clique.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {alertasRadar.slice(0, 6).map((al) => {
              const waUrl = al.telefoneLimpo
                ? `https://wa.me/${al.telefoneLimpo}?text=${encodeURIComponent(al.mensagemWhatsApp)}`
                : `https://wa.me/?text=${encodeURIComponent(al.mensagemWhatsApp)}`;
              return (
                <div
                  key={al.id}
                  className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#16241A] border border-[#E5E1D8] dark:border-[#243B2B] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          al.severidade === "critica"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : al.severidade === "alta"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {al.tipo === "PACOTE_ENTREGA_ATRASADO"
                          ? "Entrega Vencida"
                          : al.tipo === "OC_ATRASADA"
                          ? "OC Atrasada"
                          : "Cotação Parada"}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavegarAba(al.acaoDestinoAba)}
                        className="text-[11px] font-bold text-[#9E7B34] hover:underline cursor-pointer"
                      >
                        Abrir →
                      </button>
                    </div>
                    <div className="text-xs font-extrabold text-[#141916] dark:text-white truncate" title={al.titulo}>
                      {al.titulo}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate" title={al.subtitulo}>
                      {al.subtitulo}
                    </div>
                  </div>

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Cobrar no WhatsApp</span>
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* GALERIA DE CARDS CINEMATOGRÁFICOS DAS OBRAS (COM FOTO REAL) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {obras.map((obra, index) => {
          const capa = obra.fotoCapa || FALLBACK_COVERS[index % FALLBACK_COVERS.length];
          const m = metricasPorObra[obra.id] || {
            totalContratado: 0,
            totalSaving: 0,
            ordensCount: 0,
            scsAbertas: 0,
            entregasConfirmadas: 0,
            progressoEstimado: 0,
          };

          return (
            <div
              key={obra.id}
              onClick={() => setObraFiltro(obra.id)}
              className="group bg-white dark:bg-[#111D15] rounded-3xl border border-[#E5E1D8] dark:border-[#243B2B] overflow-hidden shadow-architectural hover:shadow-architectural-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer flex flex-col"
            >
              {/* FOTO DE CAPA DA OBRA */}
              <div className="relative h-56 w-full overflow-hidden bg-[#0E1A12]">
                <img
                  src={capa}
                  alt={obra.nome}
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08110B] via-[#08110B]/35 to-transparent" />

                {/* Selos Superiores */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-emerald-300 border border-white/15 text-[10px] font-extrabold uppercase tracking-wider">
                    {obra.etapaAtual || "Em Execução"}
                  </span>

                  <div onClick={(e) => e.stopPropagation()}>
                    <input
                      ref={(el) => {
                        fileInputMapRef.current[obra.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadFoto(obra.id, e)}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputMapRef.current[obra.id]?.click()}
                      className="px-2.5 py-1 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md text-white border border-white/15 text-[10px] font-semibold flex items-center gap-1.5 transition cursor-pointer"
                      title="Enviar foto real desta obra"
                    >
                      <Camera className="w-3 h-3 text-[#DFC07A]" />
                      <span>Foto</span>
                    </button>
                  </div>
                </div>

                {/* Título Sobreposto na Base da Foto */}
                <div className="absolute bottom-3.5 left-4 right-4">
                  <div className="text-[10px] font-mono font-bold text-[#DFC07A] uppercase tracking-widest">
                    {obra.sigla || "OBRA"}
                  </div>
                  <h2 className="text-xl font-extrabold text-white tracking-tight leading-tight">
                    {obra.nome}
                  </h2>
                  {obra.endereco && (
                    <div className="text-[11px] text-slate-200/85 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 text-[#DFC07A] shrink-0" />
                      <span className="truncate">{obra.endereco}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* CORPO DO CARD COM PROGRESSO E MÉTRICAS */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                {/* Barra de Progresso Visual */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-500">
                      Progresso de Entregas
                    </span>
                    <span className="font-mono font-extrabold text-[#141916] dark:text-white">
                      {m.progressoEstimado}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#F0EDE6] dark:bg-[#1F3124] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0E1A12] to-[#C8A253] rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(4, m.progressoEstimado)}%` }}
                    />
                  </div>
                </div>

                {/* 3 Métricas Limpas */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#16261B] border border-[#F0EDE6] dark:border-[#213527]">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Contratado
                    </div>
                    <div className="text-xs font-mono font-extrabold text-[#141916] dark:text-white mt-0.5 truncate">
                      {formatBRL(m.totalContratado)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#16261B] border border-[#F0EDE6] dark:border-[#213527]">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Ordens
                    </div>
                    <div className="text-xs font-mono font-extrabold text-[#141916] dark:text-white mt-0.5">
                      {m.ordensCount} OC(s)
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#16261B] border border-[#F0EDE6] dark:border-[#213527]">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      Abertos
                    </div>
                    <div className="text-xs font-mono font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                      {m.scsAbertas} SC(s)
                    </div>
                  </div>
                </div>

                {/* Rodapé do Card */}
                <div className="pt-3 border-t border-[#F0EDE6] dark:border-[#213527] flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 truncate max-w-[55%]">
                    {obra.engenheiro || "Engenharia JC Bauer"}
                  </span>
                  <span className="text-xs font-extrabold text-[#0E1A12] dark:text-[#DFC07A] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>Entrar na Obra</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* CARD DE ATALHO PARA ADICIONAR NOVO EMPREENDIMENTO */}
        <button
          type="button"
          onClick={onAbrirNovaObra}
          className="min-h-[340px] rounded-3xl border-2 border-dashed border-[#D6CFC2] dark:border-[#2A4331] hover:border-[#C8A253] bg-[#FAF9F6]/60 dark:bg-[#0E1A12]/40 hover:bg-white dark:hover:bg-[#111D15] transition-all flex flex-col items-center justify-center p-8 text-center gap-3 cursor-pointer group"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#0E1A12] text-[#DFC07A] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Plus className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-[#141916] dark:text-white">
              Cadastrar Novo Empreendimento
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-[220px]">
              Adicione uma nova obra com foto de capa, engenheiro e controle integrado.
            </p>
          </div>
        </button>
      </div>

      {/* DOCK DE ATALHOS RÁPIDOS DO APP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        {[
          {
            label: "Notas & Boletos (QR)",
            sub: "Rastreio por obra e fila",
            icon: FileText,
            action: () => onNavegarAba("NotasBoletos"),
          },
          {
            label: "Mapa de Cotações",
            sub: `${processosCotacoes.length} processo(s) ativo(s)`,
            icon: Scale,
            action: () => onNavegarAba("Cotacoes"),
          },
          {
            label: "BI & Financeiro",
            sub: "Curvas, obras e saving",
            icon: BarChart3,
            action: () => onNavegarAba("DesempenhoFinanceiro"),
          },
          {
            label: "Calendário de Cargas",
            sub: "Logística e entregas",
            icon: Truck,
            action: () => onNavegarAba("Logistica"),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className="p-4 rounded-2xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#213527] hover:border-[#C8A253] shadow-architectural flex items-center gap-3.5 text-left transition cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F4F2EE] dark:bg-[#18291E] text-[#0E1A12] dark:text-[#DFC07A] flex items-center justify-center shrink-0 group-hover:bg-[#0E1A12] group-hover:text-[#DFC07A] transition">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#141916] dark:text-white truncate">
                  {item.label}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});
