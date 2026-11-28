"use client";

import React from "react";
import {
  Obra,
  ItemCompraColetiva,
  FornecedorLoteColetivo,
} from "../../types/jcBauer";

function formatBRL(valor: number): string {
  return (Number(valor) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface ComprasColetivasViewProps {
  obras: Obra[];
  loteColetivoTitulo: string;
  setLoteColetivoTitulo: (titulo: string) => void;
  loteObrasParticipantes: { id: string; nome: string }[];
  loteItens: ItemCompraColetiva[];
  loteFornecedores: FornecedorLoteColetivo[];
  resumoComprasColetivas: {
    itensCalculados: Array<
      ItemCompraColetiva & {
        qtdTotalItem: number;
        custoVarejoItem: number;
      }
    >;
    custoTotalVarejo: number;
    fornecedoresCalculados: Array<
      FornecedorLoteColetivo & {
        subtotalInsumos: number;
        freteAplicado: number;
        valorTotal: number;
        savingEmRelacaoAoVarejo: number;
        percentualSaving: number;
      }
    >;
    vencedor: {
      id: string;
      nome: string;
      valorTotal: number;
      savingEmRelacaoAoVarejo: number;
      percentualSaving: number;
    } | null;
    rateioPorObra: Array<{
      obraId: string;
      obraNome: string;
      subtotalVarejoObra: number;
      subtotalNegociadoObra: number;
      savingObra: number;
      percSavingObra: number;
      totalItensObra: number;
    }>;
  };
  handlePuxarDemandasDeSCsAbertas: () => void;
  handleAdicionarItemColetivo: () => void;
  handleAdicionarFornecedorColetivo: () => void;
  handleSalvarLoteColetivo: () => void;
  handleDesmembrarEEmitirOCs: () => void;
  handleAdicionarObraAoLote: (id: string, nome: string) => void;
  handleRemoverObraDoLote: (id: string) => void;
  handleAtualizarNomeFornecedorColetivo: (id: string, nome: string) => void;
  handleRemoverFornecedorColetivo: (id: string) => void;
  handleAtualizarContatoFornecedorColetivo: (id: string, contato: string) => void;
  handleAtualizarDescricaoItemColetivo: (id: string, desc: string) => void;
  handleAtualizarUndItemColetivo: (id: string, und: string) => void;
  handleAtualizarDemandaItem: (itemId: string, obraId: string, qtd: number) => void;
  handleAtualizarPrecoReferencia: (itemId: string, preco: number) => void;
  handleAtualizarPrecoFornecedorColetivo: (
    itemId: string,
    fornId: string,
    preco: number
  ) => void;
  handleRemoverItemColetivo: (itemId: string) => void;
  handleAtualizarCondicaoFornecedorColetivo: (id: string, cond: string) => void;
  handleAtualizarFreteFornecedorColetivo: (
    id: string,
    tipo: "CIF" | "FOB",
    valor: number
  ) => void;
}

export const ComprasColetivasView = React.memo(function ComprasColetivasView({
  obras,
  loteColetivoTitulo,
  setLoteColetivoTitulo,
  loteObrasParticipantes,
  loteItens,
  loteFornecedores,
  resumoComprasColetivas,
  handlePuxarDemandasDeSCsAbertas,
  handleAdicionarItemColetivo,
  handleAdicionarFornecedorColetivo,
  handleSalvarLoteColetivo,
  handleDesmembrarEEmitirOCs,
  handleAdicionarObraAoLote,
  handleRemoverObraDoLote,
  handleAtualizarNomeFornecedorColetivo,
  handleRemoverFornecedorColetivo,
  handleAtualizarContatoFornecedorColetivo,
  handleAtualizarDescricaoItemColetivo,
  handleAtualizarUndItemColetivo,
  handleAtualizarDemandaItem,
  handleAtualizarPrecoReferencia,
  handleAtualizarPrecoFornecedorColetivo,
  handleRemoverItemColetivo,
  handleAtualizarCondicaoFornecedorColetivo,
  handleAtualizarFreteFornecedorColetivo,
}: ComprasColetivasViewProps) {
  return (
    <div className="space-y-6">
      {/* Barra Superior Executiva de Compras Coletivas */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-4 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 text-2xl">📦</span>
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <span>Central de Compras Coletivas & Sourcing Corporativo</span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Ganho de Escala Multiobra
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Unifique requisições de múltiplos canteiros para negociar preço de indústria/atacado e desmembrar OCs em 1 clique
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handlePuxarDemandasDeSCsAbertas}
            className="px-3 py-1.5 rounded-lg bg-sky-900/60 hover:bg-sky-800/80 border border-sky-700/80 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Varrer requisições de compras abertas nos canteiros e puxar insumos comuns para este lote"
          >
            <span>⚡</span> Puxar Demandas de SCs
          </button>
          <button
            type="button"
            onClick={handleAdicionarItemColetivo}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Adicionar mais um insumo ao lote corporativo"
          >
            <span>➕</span> Novo Insumo
          </button>
          <button
            type="button"
            onClick={handleAdicionarFornecedorColetivo}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Adicionar fornecedor atacadista ou indústria para cotação lado a lado"
          >
            <span>🏭</span> + Atacadista
          </button>
          <button
            type="button"
            onClick={handleSalvarLoteColetivo}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Salvar alterações no banco de dados e nuvem"
          >
            <span>💾</span> Salvar Lote
          </button>
          <button
            type="button"
            onClick={handleDesmembrarEEmitirOCs}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition"
            title="Desmembrar o lote e emitir automaticamente as Ordens de Compra oficiais para cada obra participante"
          >
            <span>🚀</span> Desmembrar e Emitir OCs por Obra
          </button>
        </div>
      </div>

      {/* Informações do Lote Corporativo e KPIs de Escala */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[280px]">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Título do Lote de Negociação Corporativa:
            </label>
            <input
              type="text"
              value={loteColetivoTitulo}
              onChange={(e) => setLoteColetivoTitulo(e.target.value)}
              placeholder="Ex: Lote Corporativo de Aço e Cimento..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex items-center gap-2">
            {obras.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  Incluir Obra no Lote:
                </span>
                <select
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const o = obras.find((ob) => ob.id === e.target.value);
                    if (o) handleAdicionarObraAoLote(o.id, o.nome);
                    e.target.value = "";
                  }}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value="">Selecionar obra para adicionar...</option>
                  {obras
                    .filter(
                      (o) => !loteObrasParticipantes.some((p) => p.id === o.id)
                    )
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        + {o.nome}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Cards de Métricas e Saving Corporativo de Escala */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 shadow-xs">
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide flex items-center justify-between">
              <span>🏆 Melhor Atacadista (Vencedor)</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-900 text-[10px] font-black">
                1º Lugar
              </span>
            </div>
            <div
              className="text-base font-black text-emerald-950 mt-1 truncate"
              title={resumoComprasColetivas.vencedor?.nome}
            >
              {resumoComprasColetivas.vencedor?.nome || "A definir cotação"}
            </div>
            <div className="text-xs text-emerald-700 font-semibold mt-0.5">
              Lote:{" "}
              <strong>
                {formatBRL(resumoComprasColetivas.vencedor?.valorTotal || 0)}
              </strong>
            </div>
          </div>

          <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 shadow-xs">
            <div className="text-[11px] font-bold text-sky-800 uppercase tracking-wide">
              💡 Economia Corporativa (Saving)
            </div>
            <div className="text-xl font-black text-sky-950 mt-1">
              {formatBRL(
                resumoComprasColetivas.vencedor?.savingEmRelacaoAoVarejo || 0
              )}
            </div>
            <div className="text-xs text-sky-700 font-semibold mt-0.5">
              Economia de{" "}
              <strong>
                {(
                  resumoComprasColetivas.vencedor?.percentualSaving || 0
                ).toFixed(1)}
                %
              </strong>{" "}
              vs Varejo
            </div>
          </div>

          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 shadow-xs">
            <div className="text-[11px] font-bold text-rose-800 uppercase tracking-wide">
              🛒 Custo Base Balcão (Sem Escala)
            </div>
            <div className="text-lg font-black text-rose-950 mt-1">
              {formatBRL(resumoComprasColetivas.custoTotalVarejo)}
            </div>
            <div className="text-xs text-rose-700 font-semibold mt-0.5">
              Se cada obra comprasse picado no balcão
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
              🏢 Obras & Insumos no Lote
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {loteObrasParticipantes.length} Obras | {loteItens.length} Insumos
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {loteFornecedores.length} fornecedores equalizados
            </div>
          </div>
        </div>
      </div>

      {/* Cards de Rateio Individual por Empreendimento */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-sky-600">📊</span>
            <span>
              Rateio por Empreendimento (Com Preço Negociado de Atacado):
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-normal">
            Cada obra paga apenas o que consome, usufruindo do desconto corporativo
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {resumoComprasColetivas.rateioPorObra.length === 0 ? (
            <div className="col-span-full text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-300">
              Nenhuma obra vinculada ao lote. Cadastre obras no sistema ou selecione-as no seletor acima para consolidar o rateio corporativo.
            </div>
          ) : (
            resumoComprasColetivas.rateioPorObra.map((r) => (
              <div
                key={r.obraId}
                className="bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-lg p-3 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-slate-900">
                    🏢 {r.obraNome}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    {r.totalItensObra} insumo(s)
                  </span>
                </div>
                <div className="text-base font-black text-slate-900 mt-1">
                  {formatBRL(r.subtotalNegociadoObra)}
                </div>
                <div className="text-[11px] text-emerald-700 font-bold mt-0.5 flex items-center justify-between">
                  <span>Economia gerada:</span>
                  <span>
                    {formatBRL(r.savingObra)} ({r.percSavingObra.toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* TABELA CORPORATIVA */}
      <div className="bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-900 text-white border-b border-slate-800 font-bold">
                <th
                  rowSpan={2}
                  className="py-3 px-3 text-left border-r-2 border-slate-700 bg-slate-800 align-middle min-w-[200px]"
                >
                  INSUMO / ESPECIFICAÇÃO
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-2 text-center border-r border-slate-700 bg-slate-800 align-middle w-12"
                >
                  UND
                </th>
                <th
                  colSpan={Math.max(1, loteObrasParticipantes.length)}
                  className="py-2 px-2 text-center border-r-2 border-slate-700 bg-sky-950 text-sky-200 font-black tracking-wider text-[11px]"
                >
                  DEMANDAS PROGRAMADAS POR OBRA
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-2 text-center border-r border-slate-700 bg-amber-500/20 text-amber-300 font-black align-middle text-xs min-w-[70px]"
                >
                  VOLUME
                  <br />
                  TOTAL
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-2 text-right border-r-2 border-slate-700 bg-rose-500/20 text-rose-300 font-bold align-middle text-xs min-w-[85px]"
                >
                  REF. VAREJO
                  <br />
                  (UN.)
                </th>
                {loteFornecedores.map((f) => (
                  <th
                    key={f.id}
                    className="py-2.5 px-3 text-center border-r border-slate-700 bg-slate-900 font-extrabold text-xs min-w-[160px]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="text"
                        value={f.nome}
                        onChange={(e) =>
                          handleAtualizarNomeFornecedorColetivo(
                            f.id,
                            e.target.value
                          )
                        }
                        placeholder="Nome Atacadista"
                        className="bg-slate-800 border border-slate-700 hover:border-slate-500 focus:border-amber-400 text-white font-black text-center text-xs w-full outline-none uppercase py-1 px-1.5 rounded"
                        title="Editar nome do fornecedor atacadista"
                      />
                      {loteFornecedores.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoverFornecedorColetivo(f.id)}
                          className="text-slate-400 hover:text-rose-400 text-xs px-1 font-bold"
                          title="Remover este fornecedor"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-center gap-1 mt-1 text-[10px] font-normal text-slate-300">
                      <input
                        type="text"
                        value={f.contato}
                        onChange={(e) =>
                          handleAtualizarContatoFornecedorColetivo(
                            f.id,
                            e.target.value
                          )
                        }
                        placeholder="Contato..."
                        className="bg-slate-800/80 border border-slate-700 hover:border-slate-500 text-slate-300 text-[10px] text-center w-24 outline-none py-0.5 rounded"
                      />
                    </div>
                  </th>
                ))}
                <th
                  rowSpan={2}
                  className="py-3 px-2 text-center bg-slate-800 align-middle w-10 text-slate-400"
                >
                  Ação
                </th>
              </tr>

              <tr className="bg-slate-100 text-slate-700 border-b-2 border-slate-300 font-black text-[11px]">
                {loteObrasParticipantes.length === 0 ? (
                  <th className="py-2 px-2 text-center border-r border-slate-300 bg-sky-50 text-slate-400 italic font-normal text-[10px]">
                    Nenhuma obra
                  </th>
                ) : (
                  loteObrasParticipantes.map((o) => (
                    <th
                      key={o.id}
                      className="py-2 px-2 text-center border-r border-slate-300 bg-sky-50 text-sky-950 font-bold min-w-[70px]"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span
                          className="truncate max-w-[80px]"
                          title={o.nome}
                        >
                          {o.nome}
                        </span>
                        {loteObrasParticipantes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoverObraDoLote(o.id)}
                            className="text-slate-400 hover:text-rose-500 text-[10px]"
                            title="Remover esta obra do lote"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </th>
                  ))
                )}
                {loteFornecedores.map((f) => (
                  <th
                    key={`sub-${f.id}`}
                    className="py-2 px-2 text-center border-r border-slate-300 bg-emerald-50 text-emerald-950 font-bold"
                  >
                    PREÇO LOTE (UN.)
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {resumoComprasColetivas.itensCalculados.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      4 +
                      Math.max(1, loteObrasParticipantes.length) +
                      Math.max(1, loteFornecedores.length)
                    }
                    className="py-12 text-center text-slate-500 bg-slate-50/50"
                  >
                    <div className="max-w-md mx-auto space-y-3">
                      <svg
                        className="w-10 h-10 mx-auto text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        />
                      </svg>
                      <div className="font-bold text-slate-800 text-sm">
                        Nenhum insumo incluído neste lote
                      </div>
                      <p className="text-xs text-slate-500">
                        Este lote está pronto para cotação real. Adicione insumos manualmente ou puxe demandas abertas das suas obras.
                      </p>
                      <div className="flex items-center justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={handleAdicionarItemColetivo}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                        >
                          <span>+</span> Adicionar Primeiro Insumo
                        </button>
                        <button
                          type="button"
                          onClick={handlePuxarDemandasDeSCsAbertas}
                          className="px-3.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                        >
                          <span>⚡ Puxar Demandas de SCs</span>
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                resumoComprasColetivas.itensCalculados.map((it) => (
                  <tr
                    key={it.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-2 px-3 border-r-2 border-slate-300">
                      <input
                        type="text"
                        value={it.descricao}
                        onChange={(e) =>
                          handleAtualizarDescricaoItemColetivo(
                            it.id,
                            e.target.value
                          )
                        }
                        placeholder="Descrição do insumo..."
                        className="w-full bg-slate-50 border border-slate-200 hover:border-slate-400 focus:border-slate-900 focus:bg-white text-xs font-bold text-slate-900 px-2 py-1 rounded outline-none"
                      />
                    </td>

                    <td className="py-2 px-1 text-center border-r border-slate-300">
                      <input
                        type="text"
                        value={it.unidade}
                        onChange={(e) =>
                          handleAtualizarUndItemColetivo(it.id, e.target.value)
                        }
                        className="w-8 text-center font-bold text-xs bg-transparent border-b border-transparent hover:border-slate-300 focus:border-slate-900 outline-none text-slate-600"
                      />
                    </td>

                    {loteObrasParticipantes.map((obra) => {
                      const qtd = it.demandasPorObra[obra.id] || 0;
                      return (
                        <td
                          key={`${it.id}-${obra.id}`}
                          className="py-2 px-1.5 text-center border-r border-slate-300 bg-sky-50/20"
                        >
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={qtd === 0 ? "" : qtd}
                            onChange={(e) =>
                              handleAtualizarDemandaItem(
                                it.id,
                                obra.id,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            placeholder="0"
                            className="w-16 text-center font-bold text-xs bg-white border border-slate-200 hover:border-sky-400 focus:border-sky-600 rounded py-1 px-1 outline-none text-slate-900"
                            title={`Quantidade necessária para ${obra.nome}`}
                          />
                        </td>
                      );
                    })}

                    <td className="py-2 px-2 text-center border-r border-slate-300 bg-amber-50 font-black text-amber-950 text-xs">
                      {it.qtdTotalItem}
                    </td>

                    <td className="py-2 px-2 text-right border-r-2 border-slate-300 bg-rose-50/40">
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-[10px] text-slate-400">R$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={
                            it.precoReferenciaVarejo === 0
                              ? ""
                              : it.precoReferenciaVarejo
                          }
                          onChange={(e) =>
                            handleAtualizarPrecoReferencia(
                              it.id,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          placeholder="0,00"
                          className="w-18 text-right font-semibold text-xs bg-white border border-rose-200 hover:border-rose-400 focus:border-slate-900 rounded py-1 px-1.5 outline-none text-rose-900"
                          title="Preço unitário de balcão/varejo para cálculo do saving de escala"
                        />
                      </div>
                    </td>

                    {loteFornecedores.map((f) => {
                      const preco = it.precosFornecedores[f.id] || 0;
                      return (
                        <td
                          key={`${it.id}-${f.id}`}
                          className="py-2 px-3 text-right border-r border-slate-300"
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-[10px] text-slate-400 font-bold">
                              R$
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={preco === 0 ? "" : preco}
                              onChange={(e) =>
                                handleAtualizarPrecoFornecedorColetivo(
                                  it.id,
                                  f.id,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              placeholder="0,00"
                              className="w-20 text-right font-bold text-xs bg-slate-50 border border-slate-200 hover:border-slate-400 focus:border-emerald-600 focus:bg-white rounded py-1 px-1.5 outline-none text-slate-900"
                              title={`Preço unitário em lote para ${f.nome}`}
                            />
                          </div>
                        </td>
                      );
                    })}

                    <td className="py-2 px-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoverItemColetivo(it.id)}
                        className="text-slate-300 hover:text-rose-500 font-bold text-xs px-1"
                        title="Remover este item do lote"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            <tfoot>
              <tr className="bg-slate-100 text-slate-700 text-xs font-semibold border-t-2 border-slate-300">
                <td
                  colSpan={2 + Math.max(1, loteObrasParticipantes.length) + 2}
                  className="py-2 px-3 text-right border-r-2 border-slate-300 text-[11px]"
                >
                  Condições Comerciais & Frete do Lote:
                </td>
                {loteFornecedores.map((f) => (
                  <td
                    key={`cond-${f.id}`}
                    className="py-2 px-2 border-r border-slate-300"
                  >
                    <div className="space-y-1 text-[10px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-slate-500">Prazo:</span>
                        <input
                          type="text"
                          value={f.condicaoPagamento}
                          onChange={(e) =>
                            handleAtualizarCondicaoFornecedorColetivo(
                              f.id,
                              e.target.value
                            )
                          }
                          placeholder="Ex: 30 DDL"
                          className="bg-white border border-slate-200 text-center text-[10px] w-20 py-0.5 rounded outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-slate-500">Frete:</span>
                        <div className="flex items-center gap-1">
                          <select
                            value={f.tipoFrete}
                            onChange={(e) =>
                              handleAtualizarFreteFornecedorColetivo(
                                f.id,
                                e.target.value as "CIF" | "FOB",
                                f.valorFreteTotal
                              )
                            }
                            className="bg-white border border-slate-200 text-[10px] py-0.5 rounded outline-none"
                          >
                            <option value="CIF">CIF</option>
                            <option value="FOB">FOB</option>
                          </select>
                          {f.tipoFrete === "FOB" && (
                            <input
                              type="number"
                              value={
                                f.valorFreteTotal === 0 ? "" : f.valorFreteTotal
                              }
                              onChange={(e) =>
                                handleAtualizarFreteFornecedorColetivo(
                                  f.id,
                                  f.tipoFrete,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              placeholder="R$"
                              className="w-12 text-right bg-white border border-slate-200 text-[10px] py-0.5 px-1 rounded outline-none"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                ))}
                <td className="bg-slate-100"></td>
              </tr>

              <tr className="bg-slate-900 text-white font-black text-xs">
                <td
                  colSpan={2 + Math.max(1, loteObrasParticipantes.length)}
                  className="py-3 px-3 text-right border-r-2 border-slate-700 uppercase tracking-wider text-xs"
                >
                  VALOR TOTAL CONSOLIDADO:
                </td>
                <td className="py-3 px-2 text-center border-r border-slate-700 bg-amber-500/10 text-amber-300">
                  -
                </td>
                <td className="py-3 px-2 text-right border-r-2 border-slate-700 bg-rose-950/60 text-rose-300 tabular-nums">
                  {formatBRL(resumoComprasColetivas.custoTotalVarejo)}
                </td>
                {resumoComprasColetivas.fornecedoresCalculados.map((f) => {
                  const isVencedor =
                    resumoComprasColetivas.vencedor?.id === f.id;
                  return (
                    <td
                      key={`total-${f.id}`}
                      className={`py-3 px-3 text-right border-r border-slate-800 ${
                        isVencedor
                          ? "bg-emerald-900/90 text-emerald-300 ring-2 ring-emerald-400 inset-0"
                          : ""
                      }`}
                    >
                      <div className="text-sm font-black tabular-nums">
                        {formatBRL(f.valorTotal)}
                      </div>
                      {isVencedor && (
                        <div className="text-[10px] text-emerald-400 font-extrabold flex items-center justify-end gap-1 mt-0.5">
                          <span>🏆 1º LUGAR</span>
                          <span>(-{f.percentualSaving.toFixed(1)}%)</span>
                        </div>
                      )}
                    </td>
                  );
                })}
                <td className="bg-slate-900"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
});
