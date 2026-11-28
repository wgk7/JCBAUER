"use client";

import React, { useState, useMemo } from "react";
import {
  FileText,
  Printer,
  ClipboardList,
  Eye,
  Edit3,
  Trash2,
  Send,
  Search,
  CheckCircle2,
  Clock,
  Wallet,
  TrendingUp,
  Building2,
} from "lucide-react";
import type { OrdemCompra } from "../../types/jcBauer";

function formatBRL(v: number): string {
  return (Number(v) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface OrdensVisualViewProps {
  ordensFiltradas: OrdemCompra[];
  onEnviarAprovacaoDiretor: (oc: OrdemCompra) => void;
  onGerarOcPdf: (oc: OrdemCompra) => void;
  onGerarRomaneioPdf: (oc: OrdemCompra) => void;
  onVisualizarOrdem: (oc: OrdemCompra) => void;
  onEditarOrdem: (oc: OrdemCompra) => void;
  onExcluirOrdem: (id: string, numeroOc: string) => void;
}

export const OrdensVisualView = React.memo(function OrdensVisualView({
  ordensFiltradas,
  onEnviarAprovacaoDiretor,
  onGerarOcPdf,
  onGerarRomaneioPdf,
  onVisualizarOrdem,
  onEditarOrdem,
  onExcluirOrdem,
}: OrdensVisualViewProps) {
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"TODAS" | "PENDENTES" | "ENTREGUES">("TODAS");

  const listaExibida = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return ordensFiltradas.filter((oc) => {
      const entregue =
        oc.status === "Entregue" ||
        oc.status === "Entregue na Obra (Confirmado pelo Almoxarifado)";
      if (filtroStatus === "PENDENTES" && entregue) return false;
      if (filtroStatus === "ENTREGUES" && !entregue) return false;
      if (!q) return true;
      return (
        (oc.numeroOc || "").toLowerCase().includes(q) ||
        (oc.fornecedorNome || "").toLowerCase().includes(q) ||
        (oc.obraNome || "").toLowerCase().includes(q) ||
        (oc.categoria || "").toLowerCase().includes(q)
      );
    });
  }, [ordensFiltradas, busca, filtroStatus]);

  const totalFechado = ordensFiltradas.reduce((acc, o) => acc + (Number(o.valorTotal) || 0), 0);
  const totalSaving = ordensFiltradas.reduce((acc, o) => acc + (Number(o.savingGerado) || 0), 0);
  const aguardandoCount = ordensFiltradas.filter(
    (o) =>
      o.status !== "Entregue" &&
      o.status !== "Entregue na Obra (Confirmado pelo Almoxarifado)"
  ).length;

  return (
    <div className="space-y-6 animate-bauer-up">
      {/* Cabeçalho Editorial */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9E7B34] mb-1">
            <FileText className="w-3.5 h-3.5" />
            <span>Pedidos Formais & Conferência Física</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#141916] dark:text-white tracking-tight">
            Ordens de Compra
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Sincronizado em tempo real com a Diretoria e o Almoxarifado de cada canteiro.
          </p>
        </div>

        {/* Filtros em Pílula */}
        <div className="inline-flex p-1 rounded-2xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#213527] shadow-xs">
          {[
            { id: "TODAS" as const, label: `Todas (${ordensFiltradas.length})` },
            { id: "PENDENTES" as const, label: `Em Trânsito (${aguardandoCount})` },
            { id: "ENTREGUES" as const, label: `Entregues (${ordensFiltradas.length - aguardandoCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroStatus(f.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filtroStatus === f.id
                  ? "bg-[#0E1A12] text-[#DFC07A]"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Faixa Consolidada Clean */}
      <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-4 sm:px-6 shadow-architectural grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E1D8] dark:divide-[#213527]">
        <div className="pt-2 sm:pt-0 sm:pr-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" />
            <span>Ordens Emitidas</span>
          </div>
          <div className="text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {ordensFiltradas.length}
          </div>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-[#9E7B34]" />
            <span>Valor Fechado</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {formatBRL(totalFechado)}
          </div>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Saving Conquistado</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5 font-mono tabular-nums">
            {formatBRL(totalSaving)}
          </div>
        </div>

        <div className="pt-3 sm:pt-0 sm:pl-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Aguardando Entrega</span>
          </div>
          <div className="text-2xl font-extrabold text-[#141916] dark:text-white mt-0.5 font-mono tabular-nums">
            {aguardandoCount}
          </div>
        </div>
      </div>

      {/* Busca Rápida */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por número da OC, fornecedor, obra ou categoria..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#213527] text-xs font-medium text-slate-900 dark:text-white shadow-xs focus:outline-none focus:border-[#C8A253]"
        />
      </div>

      {/* Lista Moderna de Ordens de Compra */}
      {listaExibida.length === 0 ? (
        <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-14 text-center shadow-architectural">
          <FileText className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="font-bold text-slate-800 dark:text-white text-sm">
            Nenhuma Ordem de Compra encontrada
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Ao aprovar fornecedores no Mapa de Cotações, as ordens de compra oficiais aparecem aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {listaExibida.map((oc) => {
            const entregue =
              oc.status === "Entregue" ||
              oc.status === "Entregue na Obra (Confirmado pelo Almoxarifado)";

            return (
              <div
                key={oc.id}
                className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] hover:border-[#C8A253]/70 p-4 sm:p-5 shadow-architectural transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Esquerda: Identificação da OC */}
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#0E1A12] text-[#DFC07A] font-mono font-bold text-xs">
                      {oc.numeroOc}
                    </span>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#141916] dark:text-white truncate">
                      {oc.fornecedorNome}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        entregue
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300"
                      }`}
                    >
                      {entregue ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>{entregue ? "Entregue na Obra" : oc.status}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                      <Building2 className="w-3.5 h-3.5 text-[#9E7B34]" />
                      {oc.obraNome}
                    </span>
                    <span>Emissão: {oc.dataEmissao}</span>
                    {oc.dataPrevistaEntrega && <span>Prev. Entrega: {oc.dataPrevistaEntrega}</span>}
                    <span>{oc.prazoPagamento}</span>
                    {oc.notaFiscalRecebida && (
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        NF: {oc.notaFiscalRecebida}
                      </span>
                    )}
                  </div>
                </div>

                {/* Direita: Valor + Ações */}
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#F0EDE6] dark:border-[#213527]">
                  <div className="text-left lg:text-right">
                    <div className="text-lg font-extrabold text-[#141916] dark:text-white font-mono tabular-nums">
                      {formatBRL(oc.valorTotal)}
                    </div>
                    {(oc.savingGerado || 0) > 0 && (
                      <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        Saving +{formatBRL(oc.savingGerado)}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEnviarAprovacaoDiretor(oc)}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Enviar link mobile de aprovação para a Diretoria via WhatsApp"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Diretor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGerarOcPdf(oc)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/35 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Imprimir Ordem de Compra PDF"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGerarRomaneioPdf(oc)}
                      className="p-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EFECE4] dark:bg-[#18291E] text-slate-700 dark:text-slate-200 border border-[#E5E1D8] dark:border-[#28402E] transition cursor-pointer"
                      title="Romaneio de Recebimento"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onVisualizarOrdem(oc)}
                      className="p-2 rounded-xl bg-[#FAF9F6] hover:bg-[#EFECE4] dark:bg-[#18291E] text-slate-700 dark:text-slate-200 border border-[#E5E1D8] dark:border-[#28402E] transition cursor-pointer"
                      title="Visualizar detalhes da OC"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditarOrdem(oc)}
                      className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition cursor-pointer"
                      title="Editar OC"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExcluirOrdem(oc.id, oc.numeroOc)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                      title="Excluir OC"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
