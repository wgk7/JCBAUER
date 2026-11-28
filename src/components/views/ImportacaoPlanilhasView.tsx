"use client";

import React from "react";
import {
  ItemPlanilhaImportada,
  DuplicidadeFornecedor,
  ColaboradorMapeado,
} from "../../types/jcBauer";

function formatBRL(valor: number): string {
  return (Number(valor) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface ImportacaoPlanilhasViewProps {
  itensPlanilha: ItemPlanilhaImportada[];
  setItensPlanilha: React.Dispatch<React.SetStateAction<ItemPlanilhaImportada[]>>;
  duplicidades: DuplicidadeFornecedor[];
  setDuplicidades: React.Dispatch<React.SetStateAction<DuplicidadeFornecedor[]>>;
  colaboradores: ColaboradorMapeado[];
  setColaboradores: React.Dispatch<React.SetStateAction<ColaboradorMapeado[]>>;
  subAbaImportacao: "itens" | "duplicados" | "colaboradores";
  setSubAbaImportacao: (aba: "itens" | "duplicados" | "colaboradores") => void;
  editingImportRowId: string | null;
  setEditingImportRowId: (id: string | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleUploadPlanilha: (files: FileList | null) => void;
  handleAprovarTodosItensPlanilha: () => void;
  handleLimparPlanilhaImportada: () => void;
  handleAprovarTodasDuplicidades: () => void;
  handleLimparDuplicidades: () => void;
}

export const ImportacaoPlanilhasView = React.memo(function ImportacaoPlanilhasView({
  itensPlanilha,
  setItensPlanilha,
  duplicidades,
  setDuplicidades,
  colaboradores,
  setColaboradores,
  subAbaImportacao,
  setSubAbaImportacao,
  editingImportRowId,
  setEditingImportRowId,
  fileInputRef,
  handleUploadPlanilha,
  handleAprovarTodosItensPlanilha,
  handleLimparPlanilhaImportada,
  handleAprovarTodasDuplicidades,
  handleLimparDuplicidades,
}: ImportacaoPlanilhasViewProps) {
  return (
    <div>
      {/* Topo com 3 Cards de Números Simples */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Linhas Lidas
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {itensPlanilha.length}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            Itens extraídos de planilhas (.xlsx / .csv)
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Fornecedores Identificados
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {new Set(itensPlanilha.map((i) => i.fornecedor)).size}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            Cadastros identificados nas planilhas
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Pendências para Revisão
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {itensPlanilha.filter((i) => i.status === "Pendente").length}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            Itens aguardando aprovação
          </div>
        </div>
      </div>

      {/* Área de Upload Funcional */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Importar Planilhas Antigas (.xlsx, .xls, .csv)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Selecione uma planilha do computador para higienizar fornecedores, insumos e histórico de preços
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => handleUploadPlanilha(e.target.files)}
            className="text-xs text-slate-700 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800 cursor-pointer"
          />
        </div>
      </div>

      {/* Sub-Abas Simples */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSubAbaImportacao("itens")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition ${
                subAbaImportacao === "itens"
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 border border-slate-300"
              }`}
            >
              Itens Lidos ({itensPlanilha.length})
            </button>
            <button
              onClick={() => setSubAbaImportacao("duplicados")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition ${
                subAbaImportacao === "duplicados"
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 border border-slate-300"
              }`}
            >
              Fornecedores Duplicados ({duplicidades.length})
            </button>
            <button
              onClick={() => setSubAbaImportacao("colaboradores")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition ${
                subAbaImportacao === "colaboradores"
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 border border-slate-300"
              }`}
            >
              Colaboradores ({colaboradores.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            {subAbaImportacao === "itens" && itensPlanilha.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleAprovarTodosItensPlanilha}
                  className="px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
                  title="Aprovar todos os itens pendentes"
                >
                  <span>✅</span> Aprovar Todos (
                  {itensPlanilha.filter((i) => i.status === "Pendente").length})
                </button>
                <button
                  type="button"
                  onClick={handleLimparPlanilhaImportada}
                  className="px-3 py-1.5 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-semibold transition flex items-center gap-1.5"
                  title="Limpar todos os itens da tabela de importação"
                >
                  <span>🗑️</span> Limpar Tabela
                </button>
              </>
            )}

            {subAbaImportacao === "duplicados" && duplicidades.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleAprovarTodasDuplicidades}
                  className="px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
                  title="Aprovar e unificar todas as duplicidades"
                >
                  <span>✅</span> Unificar Todas (
                  {duplicidades.filter((d) => d.status === "Pendente").length})
                </button>
                <button
                  type="button"
                  onClick={handleLimparDuplicidades}
                  className="px-3 py-1.5 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-semibold transition flex items-center gap-1.5"
                  title="Limpar lista de duplicidades"
                >
                  <span>🗑️</span> Limpar
                </button>
              </>
            )}
          </div>
        </div>

        {/* Sub-aba 1: Itens Lidos */}
        {subAbaImportacao === "itens" && (
          <table className="w-full text-sm border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Fornecedor</th>
                <th className="py-3 px-4">Insumo / Material</th>
                <th className="py-3 px-4 text-center">Qtd / Unid</th>
                <th className="py-3 px-4 text-right">Preço Unit.</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {itensPlanilha.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-slate-500 font-medium"
                  >
                    Nenhum item importado. Faça o upload de uma planilha (.xlsx / .csv) acima para importar histórico.
                  </td>
                </tr>
              ) : (
                itensPlanilha.map((item) => {
                  const editando = editingImportRowId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums text-slate-700">
                        {item.data}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {editando ? (
                          <input
                            value={item.fornecedor}
                            onChange={(e) =>
                              setItensPlanilha((prev) =>
                                prev.map((r) =>
                                  r.id === item.id
                                    ? { ...r, fornecedor: e.target.value }
                                    : r
                                )
                              )
                            }
                            className="border border-slate-400 rounded-sm px-2 py-1 text-xs w-full"
                          />
                        ) : (
                          item.fornecedor
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        {editando ? (
                          <input
                            value={item.insumo}
                            onChange={(e) =>
                              setItensPlanilha((prev) =>
                                prev.map((r) =>
                                  r.id === item.id
                                    ? { ...r, insumo: e.target.value }
                                    : r
                                )
                              )
                            }
                            className="border border-slate-400 rounded-sm px-2 py-1 text-xs w-full"
                          />
                        ) : (
                          item.insumo
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap tabular-nums">
                        {item.quantidade} {item.unidade}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                        {item.precoUnitario > 0 ? (
                          formatBRL(item.precoUnitario)
                        ) : (
                          <span className="text-slate-400 font-normal italic">
                            — (Sem valor)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            item.status === "Aprovado"
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => {
                              setItensPlanilha((prev) =>
                                prev.map((r) =>
                                  r.id === item.id
                                    ? { ...r, status: "Aprovado" }
                                    : r
                                )
                              );
                              setEditingImportRowId(null);
                            }}
                            className="px-2.5 py-1 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                          >
                            Aprovar
                          </button>
                          <button
                            onClick={() =>
                              setEditingImportRowId(editando ? null : item.id)
                            }
                            className="px-2.5 py-1 rounded-sm bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-semibold"
                          >
                            {editando ? "Salvar" : "Corrigir"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}

        {/* Sub-aba 2: Fornecedores Duplicados */}
        {subAbaImportacao === "duplicados" && (
          <table className="w-full text-sm border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Cadastro Unificado</th>
                <th className="py-3 px-4">CNPJ</th>
                <th className="py-3 px-4">Variações nas Planilhas</th>
                <th className="py-3 px-4 text-center">Similaridade</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {duplicidades.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-slate-500 font-medium"
                  >
                    Nenhum fornecedor duplicado identificado nas planilhas.
                  </td>
                </tr>
              ) : (
                duplicidades.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {d.nomeSugerido}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap tabular-nums text-slate-700">
                      {d.cnpj}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {d.variacoesPlanilha}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-700">
                      {d.similaridade}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          d.status === "Unificado"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() =>
                          setDuplicidades((prev) =>
                            prev.map((x) =>
                              x.id === d.id ? { ...x, status: "Unificado" } : x
                            )
                          )
                        }
                        className="px-3 py-1 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                      >
                        Aprovar Unificação
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {/* Sub-aba 3: Colaboradores */}
        {subAbaImportacao === "colaboradores" && (
          <table className="w-full text-sm border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Cargo / Função</th>
                <th className="py-3 px-4">Obra Principal</th>
                <th className="py-3 px-4 text-right">Pedidos Históricos</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {colaboradores.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-slate-500 font-medium"
                  >
                    Nenhum colaborador mapeado em planilhas antigas.
                  </td>
                </tr>
              ) : (
                colaboradores.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {c.nome}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{c.cargo}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {c.obraPrincipal}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                      {c.pedidosHistoricos}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() =>
                          setColaboradores((prev) =>
                            prev.map((x) =>
                              x.id === c.id ? { ...x, status: "Validado" } : x
                            )
                          )
                        }
                        className="px-3 py-1 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                      >
                        {c.status === "Validado" ? "Validado ✓" : "Aprovar"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
});
