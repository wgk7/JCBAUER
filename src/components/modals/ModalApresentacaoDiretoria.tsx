"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  TrendingUp,
  Award,
  KeyRound,
  AlertTriangle,
  MessageCircle,
  Copy,
  Check,
  Printer,
  Building2,
  Sparkles,
  Calendar,
} from "lucide-react";
import type {
  Obra,
  OrdemCompra,
  SolicitacaoCompra,
  ProcessoCotacao,
  CronogramaEntregaEmpreendimento,
  UserSettings,
} from "../../types/jcBauer";
import {
  AlertaRadarAtraso,
  calcularRoiCompras,
  gerarBoletimExecutivoDiretoria,
} from "../../lib/automationEngine";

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

function diasAteDataIso(iso?: string): number | null {
  if (!iso) return null;
  const alvo = new Date(iso.slice(0, 10) + "T00:00:00");
  if (isNaN(alvo.getTime())) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.ceil((alvo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
}

export interface ModalApresentacaoDiretoriaProps {
  aberto: boolean;
  slideInicial?: 0 | 1 | 2;
  onFechar: () => void;
  obras: Obra[];
  obraFiltro: string;
  setObraFiltro: (id: string) => void;
  ordens: OrdemCompra[];
  solicitacoes: SolicitacaoCompra[];
  processosCotacoes: ProcessoCotacao[];
  cronogramasEntrega: Record<string, CronogramaEntregaEmpreendimento>;
  alertasRadar: AlertaRadarAtraso[];
  settings: UserSettings;
}

export const ModalApresentacaoDiretoria: React.FC<ModalApresentacaoDiretoriaProps> = ({
  aberto,
  slideInicial = 0,
  onFechar,
  obras,
  obraFiltro,
  setObraFiltro,
  ordens,
  solicitacoes,
  processosCotacoes,
  cronogramasEntrega,
  alertasRadar,
  settings,
}) => {
  const [slide, setSlide] = useState<0 | 1 | 2>(slideInicial);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [telDiretor, setTelDiretor] = useState("");
  const [textoBoletimCustom, setTextoBoletimCustom] = useState<string | null>(null);

  useEffect(() => {
    if (aberto) {
      setSlide(slideInicial);
      setTextoBoletimCustom(null);
    }
  }, [aberto, slideInicial]);

  const obraAtual = useMemo(
    () => (obraFiltro !== "ALL" ? obras.find((o) => o.id === obraFiltro) || null : null),
    [obras, obraFiltro]
  );

  useEffect(() => {
    if (obraAtual?.telefoneDiretor) {
      setTelDiretor(obraAtual.telefoneDiretor);
    }
  }, [obraAtual]);

  // Navegação por teclado (Setas e ESC)
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
      if (e.key === "ArrowRight") setSlide((s) => (s < 2 ? ((s + 1) as 0 | 1 | 2) : 0));
      if (e.key === "ArrowLeft") setSlide((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2) : 2));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aberto, onFechar]);

  const roi = useMemo(
    () =>
      calcularRoiCompras({
        obras,
        ordens,
        processosCotacoes,
        obraFiltro,
      }),
    [obras, ordens, processosCotacoes, obraFiltro]
  );

  const ordensEscopo = useMemo(
    () => ordens.filter((o) => obraFiltro === "ALL" || o.obraId === obraFiltro),
    [ordens, obraFiltro]
  );
  const scsEscopo = useMemo(
    () => solicitacoes.filter((s) => obraFiltro === "ALL" || s.obraId === obraFiltro),
    [solicitacoes, obraFiltro]
  );

  const entregasConcluidas = ordensEscopo.filter((o) =>
    String(o.status || "").toLowerCase().includes("entregue")
  ).length;

  const pedidosAbertos = scsEscopo.filter(
    (s) => s.status !== "Entregue na Obra" && s.status !== "Não Aprovada / Recusada"
  ).length;

  const cronoAtual = obraAtual ? cronogramasEntrega[obraAtual.id] : undefined;
  const diasEntregaChaves = diasAteDataIso(cronoAtual?.dataEntregaChaves || obraAtual?.previsaoEntrega);

  const boletimPadrao = useMemo(
    () =>
      gerarBoletimExecutivoDiretoria({
        companyName: settings.companyName || "JC Bauer Empreendimentos",
        obraNomeEscopo: obraAtual ? obraAtual.nome : `Portfólio Consolidado (${obras.length} Obras)`,
        roi,
        alertasRadar,
        entregasConcluidas,
        pedidosAbertos,
      }),
    [settings.companyName, obraAtual, obras.length, roi, alertasRadar, entregasConcluidas, pedidosAbertos]
  );

  const textoBoletimFinal = textoBoletimCustom !== null ? textoBoletimCustom : boletimPadrao;

  if (!aberto) return null;

  const idxObra = obraAtual ? obras.findIndex((o) => o.id === obraAtual.id) : 0;
  const capaSlide1 =
    obraAtual?.fotoCapa || FALLBACK_COVERS[(idxObra >= 0 ? idxObra : 0) % FALLBACK_COVERS.length];

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleCopiarBoletim = async () => {
    try {
      await navigator.clipboard.writeText(textoBoletimFinal);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {}
  };

  const handleEnviarWhatsAppDiretoria = () => {
    const digits = telDiretor.replace(/\D/g, "");
    const fone = digits.length >= 10 ? (digits.startsWith("55") ? digits : `55${digits}`) : "";
    const url = fone
      ? `https://wa.me/${fone}?text=${encodeURIComponent(textoBoletimFinal)}`
      : `https://wa.me/?text=${encodeURIComponent(textoBoletimFinal)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const SLIDES = [
    { id: 0 as const, label: "1. Visão Executiva" },
    { id: 1 as const, label: "2. ROI & Economia Real" },
    { id: 2 as const, label: "3. Boletim Semanal" },
  ];

  return (
    <div className="fixed inset-0 z-[100] bg-[#07100A] text-[#FAF8F3] flex flex-col overflow-hidden animate-fade-in">
      {/* BARRA SUPERIOR KEYNOTE */}
      <header className="h-16 px-5 sm:px-8 border-b border-white/10 bg-[#0B160F]/95 backdrop-blur-md flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1.5 rounded-xl border border-[#C8A253]/50">
            <img src="/logo.png" alt="JC Bauer" className="h-7 w-auto object-contain" />
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-extrabold tracking-[0.18em] uppercase text-white">
              {settings.companyName || "JC BAUER"}
            </div>
            <div className="text-[10px] text-[#DFC07A] font-semibold uppercase tracking-widest">
              Apresentação Executiva • Diretoria
            </div>
          </div>
        </div>

        {/* Navegação de Slides */}
        <div className="inline-flex p-1 rounded-2xl bg-white/[0.06] border border-white/10">
          {SLIDES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlide(s.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                slide === s.id
                  ? "bg-[#C8A253] text-[#07100A] shadow-md"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Controles Direita */}
        <div className="flex items-center gap-2">
          <select
            value={obraFiltro}
            onChange={(e) => {
              setObraFiltro(e.target.value);
              setTextoBoletimCustom(null);
            }}
            className="bg-white/10 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none cursor-pointer"
          >
            <option value="ALL" className="text-slate-900">Todas as Obras ({obras.length})</option>
            {obras.map((o) => (
              <option key={o.id} value={o.id} className="text-slate-900">
                {o.nome}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Tela Cheia (TV / Projetor)"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onFechar}
            className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white transition cursor-pointer"
            title="Sair da Apresentação (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ÁREA DO SLIDE ATIVO */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 relative">
        <div className="max-w-7xl mx-auto h-full flex flex-col justify-center">
          {/* =============================================================== */}
          {/* SLIDE 1: VISÃO EXECUTIVA CINEMATOGRÁFICA                        */}
          {/* =============================================================== */}
          {slide === 0 && (
            <div className="space-y-6 animate-bauer-up">
              <div className="relative h-64 sm:h-80 rounded-3xl overflow-hidden border border-[#C8A253]/30 shadow-2xl">
                <img
                  src={capaSlide1}
                  alt="Empreendimento JC Bauer"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#07100A] via-[#07100A]/75 to-transparent" />

                <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C8A253]/20 border border-[#C8A253]/40 text-[#DFC07A] text-xs font-bold uppercase tracking-widest backdrop-blur-sm">
                      <Building2 className="w-3.5 h-3.5" />
                      {obraAtual ? `Empreendimento • ${obraAtual.sigla}` : "Portfólio Consolidado"}
                    </span>

                    {diasEntregaChaves !== null && (
                      <div className="px-4 py-2 rounded-2xl bg-black/55 backdrop-blur-md border border-[#C8A253]/40 flex items-center gap-2.5">
                        <KeyRound className="w-4 h-4 text-[#DFC07A]" />
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                            Entrega das Chaves
                          </div>
                          <div className="text-sm font-mono font-extrabold text-[#DFC07A]">
                            {diasEntregaChaves > 0
                              ? `Faltam ${diasEntregaChaves} dias`
                              : diasEntregaChaves === 0
                              ? "Hoje!"
                              : "Prazo concluído"}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="max-w-2xl">
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                      {obraAtual ? obraAtual.nome : "Panorama Executivo JC Bauer"}
                    </h1>
                    <p className="text-sm text-slate-300 mt-2">
                      {obraAtual
                        ? `${obraAtual.endereco || "Canteiro Ativo"} • Eng. Responsável: ${obraAtual.engenheiro || "Engenharia JC Bauer"}`
                        : `Consolidado ao vivo de ${obras.length} empreendimento(s) em andamento com governança de suprimentos.`}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 Números Gigantes para Reunião */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Volume Contratado
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold text-white mt-2">
                    {formatBRL(roi.volumeTotalContratado)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {roi.totalOrdensEmitidas} ordem(ns) emitida(s)
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Economia Real (Saving)
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-300 mt-2">
                    {formatBRL(roi.savingTotalAcumulado)}
                  </div>
                  <div className="text-xs text-emerald-200/80 mt-1">
                    {roi.percentualEconomiaGlobal.toFixed(1)}% de margem preservada
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Entregas Confirmadas
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold text-[#DFC07A] mt-2">
                    {entregasConcluidas} / {ordensEscopo.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Conferidas pelo almoxarifado
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Pontos de Atenção
                  </div>
                  <div className={`text-2xl sm:text-3xl font-mono font-extrabold mt-2 ${alertasRadar.length > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                    {alertasRadar.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {alertasRadar.length > 0 ? "Entregas/cotações monitoradas" : "Operação 100% em dia"}
                  </div>
                </div>
              </div>

              {/* Pontos Críticos da Semana */}
              {alertasRadar.length > 0 && (
                <div className="p-5 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                        Foco Imediato da Semana ({alertasRadar.length})
                      </div>
                      <div className="text-xs text-slate-200 mt-0.5">
                        {alertasRadar
                          .slice(0, 3)
                          .map((a) => `${a.titulo} (${a.obraNome})`)
                          .join("  •  ")}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlide(2)}
                    className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 text-xs font-bold cursor-pointer"
                  >
                    Incluir no Boletim →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* SLIDE 2: PAINEL DE ROI DE COMPRAS & MARGEM PRESERVADA           */}
          {/* =============================================================== */}
          {slide === 1 && (
            <div className="space-y-6 animate-bauer-up">
              {/* Hero ROI */}
              <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#0F2417] via-[#0B1910] to-[#07100A] border border-[#C8A253]/35 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-widest">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>ROI do Departamento de Suprimentos</span>
                  </div>
                  <div className="text-4xl sm:text-6xl font-mono font-extrabold text-emerald-300 tracking-tight pt-1">
                    {formatBRL(roi.savingTotalAcumulado)}
                  </div>
                  <p className="text-sm text-slate-300">
                    Economia real preservada no caixa da construtora através de equalização de propostas e negociações diretas.
                  </p>
                </div>

                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10">
                    <div className="text-[11px] font-bold uppercase text-slate-400">
                      Margem Preservada
                    </div>
                    <div className="text-3xl font-mono font-extrabold text-[#DFC07A] mt-1">
                      {roi.percentualEconomiaGlobal.toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Sobre o volume cotado
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/[0.05] border border-white/10">
                    <div className="text-[11px] font-bold uppercase text-slate-400">
                      Equivalência (CUB)
                    </div>
                    <div className="text-3xl font-mono font-extrabold text-white mt-1">
                      {roi.equivalenciaM2Obra.toFixed(1)} m²
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Pagos só com negociação
                    </div>
                  </div>
                </div>
              </div>

              {/* Duas Colunas: Top Negociações + Saving por Obra */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-2xl bg-white/[0.04] border border-white/10 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <Award className="w-4 h-4 text-[#DFC07A]" />
                    <span>Maiores Economias Conquistadas</span>
                  </div>

                  {roi.topNegociacoes.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      As economias conquistadas ao homologar cotações aparecerão ranqueadas aqui automaticamente.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {roi.topNegociacoes.map((n, i) => (
                        <div
                          key={n.id}
                          className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-md bg-[#C8A253]/20 text-[#DFC07A] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                                {i + 1}
                              </span>
                              <span className="text-xs font-bold text-white truncate">
                                {n.titulo}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                              {n.obraNome} • {n.fornecedor}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-mono font-extrabold text-emerald-300">
                              +{formatBRL(n.saving)}
                            </div>
                            <div className="text-[10px] font-mono text-emerald-400/80">
                              -{n.percSaving.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-6 rounded-2xl bg-white/[0.04] border border-white/10 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <Sparkles className="w-4 h-4 text-[#DFC07A]" />
                    <span>Volume & Economia por Empreendimento</span>
                  </div>

                  <div className="space-y-4">
                    {roi.savingPorObra.map((ob) => {
                      const maxVol = Math.max(
                        1,
                        ...roi.savingPorObra.map((x) => x.contratado)
                      );
                      const largura = Math.max(6, Math.round((ob.contratado / maxVol) * 100));
                      return (
                        <div key={ob.obraId} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">{ob.obraNome}</span>
                            <div className="font-mono">
                              <span className="text-slate-300">{formatBRL(ob.contratado)}</span>
                              <span className="text-emerald-300 font-bold ml-2">
                                (+{formatBRL(ob.saving)})
                              </span>
                            </div>
                          </div>
                          <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#C8A253] to-emerald-400 rounded-full transition-all duration-700"
                              style={{ width: `${largura}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* SLIDE 3: BOLETIM EXECUTIVO SEMANAL DA DIRETORIA (1 CLIQUE)      */}
          {/* =============================================================== */}
          {slide === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-bauer-up items-start">
              <div className="lg:col-span-7 p-6 rounded-3xl bg-white/[0.04] border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#DFC07A]" />
                    <h2 className="text-base font-extrabold text-white">
                      Boletim Executivo Semanal (Pronto para Envio)
                    </h2>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    100% Automático • Grátis
                  </span>
                </div>

                <textarea
                  rows={16}
                  value={textoBoletimFinal}
                  onChange={(e) => setTextoBoletimCustom(e.target.value)}
                  className="w-full rounded-2xl bg-[#050C07] border border-white/15 p-4 text-xs font-mono text-slate-200 leading-relaxed focus:outline-none focus:border-[#C8A253]"
                />
              </div>

              <div className="lg:col-span-5 p-6 rounded-3xl bg-[#0E1D13] border border-[#C8A253]/35 space-y-5 shadow-2xl">
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    Disparar para a Diretoria
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Envie o resumo consolidado da semana direto no WhatsApp da Diretoria ou copie para o grupo executivo em 1 clique.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#DFC07A] mb-1.5">
                    WhatsApp do Diretor (opcional — vazio abre lista de contatos)
                  </label>
                  <input
                    type="text"
                    value={telDiretor}
                    onChange={(e) => setTelDiretor(e.target.value)}
                    placeholder="Ex: (47) 99999-9999"
                    className="w-full rounded-xl bg-[#07100A] border border-white/15 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C8A253]"
                  />
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleEnviarWhatsAppDiretoria}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07100A] text-sm font-extrabold transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar Boletim no WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopiarBoletim}
                    className="w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiado ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiado ? "Texto Copiado!" : "Copiar Texto Formatado"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir / Salvar PDF</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RODAPÉ DE NAVEGAÇÃO DE SLIDES */}
      <footer className="h-14 px-6 border-t border-white/10 bg-[#0B160F] flex items-center justify-between text-xs text-slate-400 shrink-0">
        <button
          type="button"
          onClick={() => setSlide((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2) : 2))}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white font-semibold flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Anterior</span>
        </button>

        <div className="flex items-center gap-2">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSlide(i as 0 | 1 | 2)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                slide === i ? "w-8 bg-[#C8A253]" : "w-2 bg-white/25 hover:bg-white/40"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSlide((s) => (s < 2 ? ((s + 1) as 0 | 1 | 2) : 0))}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white font-semibold flex items-center gap-1 cursor-pointer"
        >
          <span>Próximo</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
