"use client";

import React from "react";
import {
  Obra,
  SlumpOpcaoConcreto,
  ConcreteiraCotada,
} from "../../types/jcBauer";

function formatBRL(valor: number): string {
  return (Number(valor) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface QuadroConcreteirasViewProps {
  obras: Obra[];
  concretoObraId: string;
  setConcretoObraId: (id: string) => void;
  concretoObraNomeCustom: string;
  setConcretoObraNomeCustom: (nome: string) => void;
  concretoElemento: string;
  setConcretoElemento: (el: string) => void;
  concretoVolumeM3: number;
  setConcretoVolumeM3: (v: number) => void;
  concretoVolumeBombaM3: number;
  setConcretoVolumeBombaM3: (v: number) => void;
  concretoIncluirBombaNoTotal: boolean;
  setConcretoIncluirBombaNoTotal: (b: boolean) => void;
  concretoSlumpSelecionadoId: string;
  setConcretoSlumpSelecionadoId: (id: string) => void;
  concretoSlumps: SlumpOpcaoConcreto[];
  concreteiras: ConcreteiraCotada[];
  concretoNomeBomba: string;
  setConcretoNomeBomba: (nome: string) => void;
  concretoDescricaoBomba: string;
  setConcretoDescricaoBomba: (desc: string) => void;
  concretoUndBomba: string;
  setConcretoUndBomba: (und: string) => void;
  resumoConcreteiras: {
    slumpEscolhido?: SlumpOpcaoConcreto;
    calculados: Array<{
      id: string;
      nome: string;
      contatoNome: string;
      precoSlumpM3: number;
      precoBombaM3: number;
      somaUnitariaM3: number;
      subtotalConcreto: number;
      subtotalBomba: number;
      valorTotal: number;
    }>;
    vencedor: {
      id: string;
      nome: string;
      valorTotal: number;
      somaUnitariaM3: number;
    } | null;
    maior: {
      id: string;
      nome: string;
      valorTotal: number;
    } | null;
    saving: number;
  };
  handleAdicionarSlumpConcreto: () => void;
  handleAdicionarConcreteira: () => void;
  handleSalvarCotacaoConcreto: () => void;
  handleLimparCotacaoConcreto: () => void;
  handleAtualizarNomeConcreteira: (id: string, nome: string) => void;
  handleRemoverConcreteira: (id: string) => void;
  handleAtualizarContatoConcreteira: (id: string, contato: string) => void;
  handleAtualizarDescricaoSlump: (id: string, desc: string) => void;
  handleRemoverSlumpConcreto: (id: string) => void;
  handleAtualizarUndSlump: (id: string, und: string) => void;
  handleAtualizarPrecoSlump: (concId: string, slumpId: string, valor: number) => void;
  handleAtualizarPrecoBomba: (concId: string, valor: number) => void;
  handleEmitirOrdemConcreteira: (concId: string) => void;
}

export const QuadroConcreteirasView = React.memo(function QuadroConcreteirasView({
  obras,
  concretoObraId,
  setConcretoObraId,
  concretoObraNomeCustom,
  setConcretoObraNomeCustom,
  concretoElemento,
  setConcretoElemento,
  concretoVolumeM3,
  setConcretoVolumeM3,
  concretoVolumeBombaM3,
  setConcretoVolumeBombaM3,
  concretoIncluirBombaNoTotal,
  setConcretoIncluirBombaNoTotal,
  concretoSlumpSelecionadoId,
  setConcretoSlumpSelecionadoId,
  concretoSlumps,
  concreteiras,
  concretoNomeBomba,
  setConcretoNomeBomba,
  concretoDescricaoBomba,
  setConcretoDescricaoBomba,
  concretoUndBomba,
  setConcretoUndBomba,
  resumoConcreteiras,
  handleAdicionarSlumpConcreto,
  handleAdicionarConcreteira,
  handleSalvarCotacaoConcreto,
  handleLimparCotacaoConcreto,
  handleAtualizarNomeConcreteira,
  handleRemoverConcreteira,
  handleAtualizarContatoConcreteira,
  handleAtualizarDescricaoSlump,
  handleRemoverSlumpConcreto,
  handleAtualizarUndSlump,
  handleAtualizarPrecoSlump,
  handleAtualizarPrecoBomba,
  handleEmitirOrdemConcreteira,
}: QuadroConcreteirasViewProps) {
  return (
    <div className="space-y-6">
      {/* Barra Superior de Gestão da Cotação de Concreto */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-4 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 text-xl">🏗️</span>
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <span>Quadro de Equalização de Concreteiras</span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Usinado & Bomba
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Cálculo de volume real, seleção de slump/traço e bombeamento integrado — 100% editável na tabela
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleAdicionarSlumpConcreto}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Adicionar uma nova opção de traço/slump de concreto"
          >
            <span>➕</span> Novo Traço / Slump
          </button>
          <button
            type="button"
            onClick={handleAdicionarConcreteira}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Adicionar uma nova concreteira para cotação lado a lado"
          >
            <span>🏢</span> + Concreteira
          </button>
          <button
            type="button"
            onClick={handleSalvarCotacaoConcreto}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            title="Salvar alterações no banco de dados e nuvem"
          >
            <span>💾</span> Salvar Cotação
          </button>
          <button
            type="button"
            onClick={handleLimparCotacaoConcreto}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-rose-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Redefinir volumes e valores para o padrão inicial"
          >
            <span>↺</span> Redefinir Padrão
          </button>
        </div>
      </div>

      {/* Metadados da Concretagem: Obra, Peça/Elemento, Volume Concreto, Volume Bomba */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Empreendimento / Obra:
            </label>
            <div className="space-y-1">
              <input
                type="text"
                value={concretoObraNomeCustom}
                onChange={(e) => {
                  setConcretoObraNomeCustom(e.target.value);
                  const achada = obras.find(
                    (o) => o.nome.toLowerCase() === e.target.value.toLowerCase()
                  );
                  if (achada) setConcretoObraId(achada.id);
                }}
                placeholder="Digite o nome da Obra..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
              />
              {obras.length > 0 && (
                <select
                  value={concretoObraId}
                  onChange={(e) => {
                    setConcretoObraId(e.target.value);
                    const oSel = obras.find((o) => o.id === e.target.value);
                    if (oSel) setConcretoObraNomeCustom(oSel.nome);
                  }}
                  className="w-full bg-slate-100 border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-600 focus:outline-none"
                >
                  <option value="">(Ou selecione obra cadastrada...)</option>
                  {obras.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nome}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Peça / Elemento Concretado:
            </label>
            <input
              type="text"
              value={concretoElemento}
              onChange={(e) => setConcretoElemento(e.target.value)}
              placeholder="Ex: Laje 3º Pavimento, Pilares..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Volume Concreto (m³):
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={concretoVolumeM3 === 0 ? "" : concretoVolumeM3}
              onChange={(e) => setConcretoVolumeM3(parseFloat(e.target.value) || 0)}
              placeholder="0"
              className="w-full bg-emerald-50 border-2 border-emerald-300 rounded-lg px-3 py-2 text-xs font-black text-emerald-950 focus:outline-none focus:border-emerald-600 text-right"
              title="Também editável diretamente na tabela abaixo"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Volume Bomba (m³):
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={concretoVolumeBombaM3 === 0 ? "" : concretoVolumeBombaM3}
              onChange={(e) => setConcretoVolumeBombaM3(parseFloat(e.target.value) || 0)}
              placeholder="0"
              className="w-full bg-amber-50 border-2 border-amber-300 rounded-lg px-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-amber-600 text-right"
              title="Também editável diretamente na tabela abaixo"
            />
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={concretoIncluirBombaNoTotal}
              onChange={(e) => setConcretoIncluirBombaNoTotal(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>Incluir Serviço de Bomba no Valor Total e no Preço Un./m³</span>
          </label>
          <span className="text-[11px] text-slate-500 font-medium">
            💡 Dica: Todos os campos, nomes, volumes (QUANT) e valores são editáveis diretamente dentro das células da tabela.
          </span>
        </div>
      </div>

      {/* Resumo e Indicadores do Melhor Fornecedor */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide flex items-center justify-between">
            <span>🏆 Melhor Cotação (Vencedor)</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-900 text-[10px]">
              1º Lugar
            </span>
          </div>
          <div className="text-lg font-black text-emerald-950 mt-1">
            {resumoConcreteiras.vencedor?.nome || "A Definir"}
          </div>
          <div className="text-xs text-emerald-700 font-semibold mt-0.5">
            Total: {formatBRL(resumoConcreteiras.vencedor?.valorTotal || 0)}
          </div>
        </div>

        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-sky-800 uppercase tracking-wide">
            💡 Saving em Relação ao Maior
          </div>
          <div className="text-lg font-black text-sky-950 mt-1">
            {formatBRL(resumoConcreteiras.saving)}
          </div>
          <div className="text-xs text-sky-700 font-semibold mt-0.5">
            Economia direta na concretagem
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
            📏 Traço Selecionado
          </div>
          <div
            className="text-sm font-bold text-slate-900 mt-1 truncate"
            title={resumoConcreteiras.slumpEscolhido?.descricao}
          >
            {resumoConcreteiras.slumpEscolhido?.descricao || "Nenhum selecionado"}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Volume: <strong>{concretoVolumeM3} m³</strong>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
            🚚 Concreteiras Equalizadas
          </div>
          <div className="text-lg font-black text-slate-900 mt-1">
            {concreteiras.length} Fornecedores
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Bomba programada: {concretoVolumeBombaM3} m³
          </div>
        </div>
      </div>

      {/* TABELA COMPARATIVA DE CONCRETEIRAS (100% EDITÁVEL) */}
      <div className="bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-900 text-white border-b border-slate-800 font-bold">
                <th
                  rowSpan={2}
                  className="py-3 px-3 text-center border-r-2 border-slate-700 bg-slate-800 align-middle w-52"
                >
                  <div className="text-[10px] uppercase text-emerald-400 font-extrabold tracking-wider mb-1">
                    OBRA:
                  </div>
                  <input
                    type="text"
                    value={concretoObraNomeCustom}
                    onChange={(e) => {
                      setConcretoObraNomeCustom(e.target.value);
                      const enc = obras.find(
                        (o) => o.nome.toLowerCase() === e.target.value.toLowerCase()
                      );
                      if (enc) setConcretoObraId(enc.id);
                    }}
                    placeholder="Nome da Obra..."
                    className="w-full bg-slate-900/90 border border-slate-600 hover:border-slate-400 focus:border-emerald-400 text-white font-black text-center text-sm rounded px-2 py-1 outline-none transition uppercase"
                    title="Editar nome da Obra diretamente aqui"
                  />
                </th>
                <th
                  colSpan={2}
                  className="py-2 px-3 text-center border-r-2 border-slate-700 bg-slate-800 uppercase tracking-wider text-[11px] w-32"
                >
                  ESPECIFICAÇÕES
                </th>
                {concreteiras.map((c) => (
                  <th
                    key={c.id}
                    className="py-2.5 px-3 text-center border-r border-slate-700 bg-slate-900 font-extrabold text-sm"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="text"
                        value={c.nome}
                        onChange={(e) =>
                          handleAtualizarNomeConcreteira(c.id, e.target.value)
                        }
                        placeholder="Concreteira"
                        className="bg-slate-800/90 border border-slate-700 hover:border-slate-500 focus:border-emerald-400 focus:bg-slate-950 text-white font-black text-center text-sm w-full outline-none uppercase py-1 px-1.5 rounded transition shadow-inner"
                        title="Editar nome da concreteira/fornecedor"
                      />
                      {concreteiras.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoverConcreteira(c.id)}
                          className="text-slate-400 hover:text-rose-400 text-xs px-1 font-bold"
                          title="Remover esta concreteira"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-center gap-1 mt-1 text-[11px] font-normal text-slate-300">
                      <span className="text-slate-400 text-[10px]">Nome:</span>
                      <input
                        type="text"
                        value={c.contatoNome}
                        onChange={(e) =>
                          handleAtualizarContatoConcreteira(c.id, e.target.value)
                        }
                        placeholder="Contato..."
                        className="bg-slate-800/80 border border-slate-700 hover:border-slate-500 focus:border-emerald-400 text-slate-200 text-xs text-center w-28 outline-none py-0.5 px-1.5 rounded transition"
                        title="Editar nome do contato/vendedor"
                      />
                    </div>
                  </th>
                ))}
              </tr>

              <tr className="bg-slate-100 text-slate-700 border-b-2 border-slate-300 font-black text-[11px]">
                <th className="py-2 px-2 text-center border-r border-slate-300 w-20">
                  QUANT:
                </th>
                <th className="py-2 px-2 text-center border-r-2 border-slate-400 w-14">
                  UND:
                </th>
                {concreteiras.map((c) => (
                  <th
                    key={`sub-${c.id}`}
                    className="py-2 px-2 text-center border-r border-slate-300 bg-emerald-50 text-emerald-950 font-black tracking-wide"
                  >
                    VALOR UN / M:
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {concretoSlumps.map((slump) => {
                const isAtivo = slump.id === concretoSlumpSelecionadoId;
                return (
                  <tr
                    key={slump.id}
                    className={`transition-colors ${
                      isAtivo
                        ? "bg-emerald-50/70 font-semibold text-slate-900"
                        : "bg-white hover:bg-slate-50/60 text-slate-700"
                    }`}
                  >
                    <td className="py-2 px-3 border-r-2 border-slate-300">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="slump_ativo"
                          checked={isAtivo}
                          onChange={() => setConcretoSlumpSelecionadoId(slump.id)}
                          className="text-emerald-600 focus:ring-emerald-500 cursor-pointer h-4 w-4 shrink-0"
                          title="Marcar este slump como o traço a ser executado"
                        />
                        <input
                          type="text"
                          value={slump.descricao}
                          onChange={(e) =>
                            handleAtualizarDescricaoSlump(slump.id, e.target.value)
                          }
                          placeholder="Ex: Concreto 14+-20 40mpa"
                          className="bg-slate-50/90 border border-slate-200 hover:border-slate-400 focus:border-slate-900 focus:bg-white text-xs font-bold text-slate-900 w-full outline-none px-2 py-1 rounded transition"
                          title="Editar descrição do traço de concreto"
                        />
                        {isAtivo && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0 border border-emerald-200">
                            Ativo
                          </span>
                        )}
                        {concretoSlumps.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoverSlumpConcreto(slump.id)}
                            className="text-slate-300 hover:text-rose-500 text-xs px-1 font-bold"
                            title="Remover este traço"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-2 px-2 text-center border-r border-slate-300">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={
                          isAtivo
                            ? concretoVolumeM3 === 0
                              ? ""
                              : concretoVolumeM3
                            : ""
                        }
                        placeholder={isAtivo ? "0" : "—"}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setConcretoSlumpSelecionadoId(slump.id);
                          setConcretoVolumeM3(val);
                        }}
                        onFocus={() => {
                          if (!isAtivo) {
                            setConcretoSlumpSelecionadoId(slump.id);
                          }
                        }}
                        className={`w-18 text-center font-black text-xs py-1 px-1 rounded-md border-2 outline-none transition ${
                          isAtivo
                            ? "bg-emerald-50 border-emerald-400 text-emerald-950 ring-1 ring-emerald-300"
                            : "bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-400 focus:border-slate-900"
                        }`}
                        title={
                          isAtivo
                            ? "Volume em m³ para este traço (editável)"
                            : "Clique ou digite para ativar este traço e definir seu volume"
                        }
                      />
                    </td>

                    <td className="py-2 px-1 text-center border-r-2 border-slate-400">
                      <input
                        type="text"
                        value={slump.unidade || "m³"}
                        onChange={(e) =>
                          handleAtualizarUndSlump(slump.id, e.target.value)
                        }
                        className="w-10 text-center font-bold text-xs bg-transparent border-b border-transparent hover:border-slate-300 focus:border-slate-900 outline-none text-slate-700 py-0.5"
                        title="Editar unidade de medida"
                      />
                    </td>

                    {concreteiras.map((c) => {
                      const preco = c.precosSlumps[slump.id] || 0;
                      return (
                        <td
                          key={`${slump.id}-${c.id}`}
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
                                handleAtualizarPrecoSlump(
                                  c.id,
                                  slump.id,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              placeholder="0,00"
                              className="w-24 text-right font-bold text-xs bg-slate-50 border border-slate-200 hover:border-slate-400 focus:border-slate-900 focus:bg-white rounded px-2 py-1 outline-none text-slate-900 transition"
                              title="Editar preço do concreto desta empresa"
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* LINHA DE BOMBA */}
              <tr className="bg-amber-50/40 text-slate-900 font-medium border-t border-slate-300">
                <td className="py-2 px-3 border-r-2 border-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="text-amber-600 font-bold">🚚</span>
                    <input
                      type="text"
                      value={concretoNomeBomba}
                      onChange={(e) => setConcretoNomeBomba(e.target.value)}
                      placeholder="Bomba"
                      className="bg-slate-50 border border-slate-200 hover:border-slate-400 focus:border-slate-900 rounded px-2 py-1 text-xs font-bold text-slate-900 outline-none w-24"
                      title="Editar nome do serviço de bomba"
                    />
                    <input
                      type="text"
                      value={concretoDescricaoBomba}
                      onChange={(e) => setConcretoDescricaoBomba(e.target.value)}
                      placeholder="(Serviço de Bombeamento)"
                      className="bg-transparent border-b border-transparent hover:border-slate-300 focus:border-slate-900 text-[11px] text-slate-500 outline-none flex-1 py-0.5"
                      title="Editar subtítulo da bomba"
                    />
                  </div>
                </td>

                <td className="py-2 px-2 text-center border-r border-slate-300">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={
                      concretoVolumeBombaM3 === 0 ? "" : concretoVolumeBombaM3
                    }
                    onChange={(e) =>
                      setConcretoVolumeBombaM3(parseFloat(e.target.value) || 0)
                    }
                    placeholder="0"
                    className="w-18 text-center font-black text-xs py-1 px-1 rounded-md bg-amber-50 border-2 border-amber-300 text-slate-900 ring-1 ring-amber-200 outline-none focus:border-slate-900"
                    title="Volume bombeado em m³ (editável)"
                  />
                </td>

                <td className="py-2 px-1 text-center border-r-2 border-slate-400">
                  <input
                    type="text"
                    value={concretoUndBomba}
                    onChange={(e) => setConcretoUndBomba(e.target.value)}
                    className="w-10 text-center font-bold text-xs bg-transparent border-b border-transparent hover:border-slate-300 focus:border-slate-900 outline-none text-slate-700 py-0.5"
                    title="Editar unidade da bomba"
                  />
                </td>

                {concreteiras.map((c) => (
                  <td
                    key={`bomba-${c.id}`}
                    className="py-2 px-3 text-right border-r border-slate-300 bg-amber-50/20"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span className="text-[10px] text-slate-400 font-bold">
                        R$
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={c.precoBomba === 0 ? "" : c.precoBomba}
                        onChange={(e) =>
                          handleAtualizarPrecoBomba(
                            c.id,
                            parseFloat(e.target.value) || 0
                          )
                        }
                        placeholder="0,00"
                        className="w-24 text-right font-bold text-xs bg-slate-50 border border-slate-200 hover:border-slate-400 focus:border-slate-900 focus:bg-white rounded px-2 py-1 outline-none text-slate-900 transition"
                        title="Editar preço da bomba desta empresa"
                      />
                    </div>
                  </td>
                ))}
              </tr>

              {/* LINHA AZUL: VALOR UN / M */}
              <tr className="bg-sky-200/90 border-t-2 border-b-2 border-sky-600 font-black text-sky-950">
                <td
                  colSpan={3}
                  className="py-2.5 px-3 border-r-2 border-slate-900 text-right uppercase tracking-wider text-[11px]"
                >
                  VALOR UN / M: (
                  {resumoConcreteiras.slumpEscolhido?.descricao || "Concreto"} +{" "}
                  {concretoNomeBomba || "Bomba"}):
                </td>
                {resumoConcreteiras.calculados.map((c) => {
                  const isMelhorUnit =
                    resumoConcreteiras.vencedor?.id === c.id;
                  return (
                    <td
                      key={c.id}
                      className={`py-2.5 px-3 text-right border-r border-slate-800 text-sm ${
                        isMelhorUnit
                          ? "bg-emerald-200 text-emerald-950 font-black"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {isMelhorUnit && <span>🏆</span>}
                        <span>{formatBRL(c.somaUnitariaM3)}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>

            <tfoot>
              <tr className="bg-slate-900 text-white font-black">
                <td
                  colSpan={3}
                  className="py-3 px-3 text-right border-r-2 border-slate-700 uppercase tracking-wider text-xs"
                >
                  VALOR TOTAL: ({concretoVolumeM3} m³)
                </td>
                {resumoConcreteiras.calculados.map((c) => {
                  const isVencedor =
                    resumoConcreteiras.vencedor?.id === c.id;
                  return (
                    <td
                      key={c.id}
                      className={`py-3 px-3 text-right border-r border-slate-800 ${
                        isVencedor
                          ? "bg-emerald-900/90 text-emerald-300 ring-2 ring-emerald-400 inset-0"
                          : ""
                      }`}
                    >
                      <div className="text-base font-black tabular-nums">
                        {formatBRL(c.valorTotal)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                        Mat: {formatBRL(c.subtotalConcreto)} + Bomba:{" "}
                        {formatBRL(c.subtotalBomba)}
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr className="bg-slate-100">
                <td
                  colSpan={3}
                  className="py-2.5 px-3 border-r-2 border-slate-300 text-slate-600 text-right text-[11px] font-semibold"
                >
                  Ações Comerciais:
                </td>
                {resumoConcreteiras.calculados.map((c) => {
                  const isVencedor =
                    resumoConcreteiras.vencedor?.id === c.id;
                  return (
                    <td
                      key={c.id}
                      className="py-2.5 px-3 border-r border-slate-300 text-center"
                    >
                      <button
                        type="button"
                        onClick={() => handleEmitirOrdemConcreteira(c.id)}
                        className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 shadow-2xs ${
                          isVencedor
                            ? "bg-emerald-700 hover:bg-emerald-800 text-white"
                            : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                        }`}
                      >
                        <span>📄</span> Emitir OC
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
});
