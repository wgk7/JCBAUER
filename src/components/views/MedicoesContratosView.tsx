"use client";

import React from "react";
import { Obra, ContratoSubempreitada } from "../../types/jcBauer";

function formatBRL(valor: number): string {
  return (Number(valor) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface MedicoesContratosViewProps {
  obras: Obra[];
  obraFiltro: string;
  setObraFiltro: (id: string) => void;
  contratos: ContratoSubempreitada[];
  setShowNovoContratoModal: (v: boolean) => void;
  setShowNovoBmModalContrato: (c: ContratoSubempreitada | null) => void;
  handleAprovarPagarBm: (
    contratoId: string,
    bmId: string,
    novoStatus: "Aprovado para Pagamento" | "Pago"
  ) => void;
}

export const MedicoesContratosView = React.memo(function MedicoesContratosView({
  obras,
  obraFiltro,
  setObraFiltro,
  contratos,
  setShowNovoContratoModal,
  setShowNovoBmModalContrato,
  handleAprovarPagarBm,
}: MedicoesContratosViewProps) {
  const contratosFiltrados = contratos.filter(
    (c) => obraFiltro === "ALL" || c.obraId === obraFiltro
  );

  return (
    <div className="space-y-6">
      {/* KPIs de Contratos e Medições */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Contratos Ativos
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {contratos.filter((c) => c.status === "Ativo").length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Subempreiteiros em execução
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Valor Global Contratado
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatBRL(contratos.reduce((acc, c) => acc + c.valorTotal, 0))}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Total em carteira de contratos
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Total Medido Acumulado
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatBRL(
              contratos.reduce(
                (acc, c) =>
                  acc +
                  (c?.medicoes || []).reduce(
                    (bmAcc, bm) => bmAcc + bm.valorBruto,
                    0
                  ),
                0
              )
            )}
          </div>
          <div className="text-xs text-emerald-800 font-medium mt-1">
            Avanço físico financeiro apurado
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Retenções Técnicas (5% / 11%)
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {formatBRL(
              contratos.reduce(
                (acc, c) =>
                  acc +
                  (c?.medicoes || []).reduce(
                    (bmAcc, bm) => bmAcc + bm.valorRetencao,
                    0
                  ),
                0
              )
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Fundo de reserva de garantia retido
          </div>
        </div>
      </div>

      {/* Barra de Ações e Filtro de Obra */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-700">
            Filtrar por Obra:
          </span>
          <select
            value={obraFiltro}
            onChange={(e) => setObraFiltro(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="ALL">Todas as Obras (Global)</option>
            {obras.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome} ({o.sigla})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowNovoContratoModal(true)}
          className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5"
        >
          <span>+ Novo Contrato de Subempreitada</span>
        </button>
      </div>

      {/* Lista Detalhada de Contratos e seus Boletins de Medição */}
      <div className="space-y-5">
        {contratosFiltrados.length === 0 ? (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center shadow-xs">
            <span className="text-3xl mb-2 inline-block">📐</span>
            <p className="font-semibold text-slate-700 text-sm">
              Nenhum contrato de subempreiteiro cadastrado
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Cadastre contratos de mão de obra e subempreitada para gerenciar retenções técnicas, avanço físico e boletins de medição (BM).
            </p>
          </div>
        ) : (
          contratosFiltrados.map((contrato) => {
            const totalMedidoBruto = contrato.medicoes.reduce(
              (acc, bm) => acc + bm.valorBruto,
              0
            );
            const percentualTotalMedido =
              contrato.valorTotal > 0
                ? Math.min(100, (totalMedidoBruto / contrato.valorTotal) * 100)
                : 0;
            const saldoContratual = Math.max(
              0,
              contrato.valorTotal - totalMedidoBruto
            );

            return (
              <div
                key={contrato.id}
                className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden"
              >
                <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-slate-900 text-base">
                        {contrato.numeroContrato}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="font-semibold text-slate-900 text-base">
                        {contrato.empreiteiro}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                        {contrato.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      <strong>Objeto:</strong> {contrato.objeto}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-3">
                      <span>CNPJ: {contrato.cnpj}</span>
                      <span>•</span>
                      <span>
                        Obra: <strong>{contrato.obraNome}</strong>
                      </span>
                      <span>•</span>
                      <span>Disciplina: {contrato.categoria}</span>
                      <span>•</span>
                      <span>
                        Vigência: {contrato.dataInicio} a {contrato.previsaoFim}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs text-slate-500 font-medium">
                        Valor Total do Contrato
                      </div>
                      <div className="text-lg font-bold text-slate-900 tabular-nums">
                        {formatBRL(contrato.valorTotal)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Retenção Técnica: {contrato.percentualRetencao}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNovoBmModalContrato(contrato)}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <span>+ Lançar Medição (BM)</span>
                    </button>
                  </div>
                </div>

                <div className="px-5 py-3 bg-white border-b border-slate-100 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-4 text-slate-700">
                    <span>
                      Medido:{" "}
                      <strong className="text-emerald-700">
                        {formatBRL(totalMedidoBruto)} (
                        {percentualTotalMedido.toFixed(1)}%)
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Saldo a Medir:{" "}
                      <strong className="text-slate-900">
                        {formatBRL(saldoContratual)}
                      </strong>
                    </span>
                  </div>
                  <div className="w-48 bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2 rounded-full transition-all"
                      style={{ width: `${percentualTotalMedido}%` }}
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 font-semibold text-slate-600">
                        <th className="py-2.5 px-4">Nº BM</th>
                        <th className="py-2.5 px-4">Data / Período</th>
                        <th className="py-2.5 px-4 text-center">% Medido</th>
                        <th className="py-2.5 px-4 text-right">Valor Bruto</th>
                        <th className="py-2.5 px-4 text-right">
                          Retenção ({contrato.percentualRetencao}%)
                        </th>
                        <th className="py-2.5 px-4 text-right">Valor Líquido</th>
                        <th className="py-2.5 px-4">Engenheiro / Obra</th>
                        <th className="py-2.5 px-4 text-center">Status</th>
                        <th className="py-2.5 px-4 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {contrato.medicoes.length === 0 ? (
                        <tr>
                          <td
                            colSpan={9}
                            className="py-4 text-center text-slate-400 italic"
                          >
                            Nenhum boletim de medição lançado ainda para este contrato.
                          </td>
                        </tr>
                      ) : (
                        contrato.medicoes.map((bm) => (
                          <tr key={bm.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-bold text-slate-900 tabular-nums">
                              {bm.numeroBm}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">
                                {bm.dataMedicao}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {bm.periodoReferencia}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="font-semibold text-slate-800">
                                {bm.percentualMedidoPeriodo}%
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                (Acum. {bm.percentualAcumulado}%)
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-medium text-slate-900 tabular-nums">
                              {formatBRL(bm.valorBruto)}
                            </td>
                            <td className="py-3 px-4 text-right text-blue-700 font-medium tabular-nums">
                              - {formatBRL(bm.valorRetencao)}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-emerald-800 tabular-nums">
                              {formatBRL(bm.valorLiquido)}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">
                                {bm.engenheiroResponsavel}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate max-w-xs">
                                {bm.observacoes}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold inline-block ${
                                  bm.status === "Pago"
                                    ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                    : bm.status === "Aprovado para Pagamento"
                                    ? "bg-blue-100 text-blue-900 border border-blue-300"
                                    : "bg-amber-100 text-amber-900 border border-amber-300"
                                }`}
                              >
                                {bm.status === "Pago"
                                  ? "🟢 Pago"
                                  : bm.status === "Aprovado para Pagamento"
                                  ? "🔵 Aprovado"
                                  : "🟡 Pendente"}
                              </span>
                              {bm.notaFiscal && (
                                <div className="text-[10px] text-slate-600 font-medium mt-0.5">
                                  {bm.notaFiscal}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {bm.status === "Pendente Aprovação" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAprovarPagarBm(
                                      contrato.id,
                                      bm.id,
                                      "Aprovado para Pagamento"
                                    )
                                  }
                                  className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition"
                                >
                                  Aprovar BM
                                </button>
                              )}
                              {bm.status === "Aprovado para Pagamento" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAprovarPagarBm(
                                      contrato.id,
                                      bm.id,
                                      "Pago"
                                    )
                                  }
                                  className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold transition"
                                >
                                  Confirmar Pagamento
                                </button>
                              )}
                              {bm.status === "Pago" && (
                                <span className="text-[11px] font-semibold text-emerald-800">
                                  ✓ Liquidado
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});
