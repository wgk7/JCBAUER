"use client";

import React, { useState } from "react";
import {
  Search,
  Plus,
  Upload,
  Star,
  Phone,
  MapPin,
  User,
  Edit3,
  FileText,
  MessageCircle,
  Building2,
  LayoutGrid,
  List,
} from "lucide-react";
import type {
  FornecedorCadastro,
  OrdemCompra,
  IqfFornecedor,
  UserSettings,
} from "../../types/jcBauer";

export interface FornecedoresVisualViewProps {
  fornecedores: FornecedorCadastro[];
  fornecedoresFiltrados: FornecedorCadastro[];
  ordens: OrdemCompra[];
  settings: UserSettings;
  categoriasConstrucao: readonly string[];
  buscaFornecedor: string;
  setBuscaFornecedor: (v: string) => void;
  filtroCatFornecedor: string;
  setFiltroCatFornecedor: (v: string) => void;
  fornecedoresFileInputRef: React.RefObject<HTMLInputElement>;
  handleUploadPlanilha: (files: FileList | null) => void;
  calcularIqfFornecedor: (empresa: string, ordens: OrdemCompra[]) => IqfFornecedor;
  onNovoFornecedor: () => void;
  onEditarFornecedor: (f: FornecedorCadastro) => void;
  onVerFicha: (f: FornecedorCadastro) => void;
  onAbrirIqfModal: (empresa: string) => void;
}

export const FornecedoresVisualView = React.memo(function FornecedoresVisualView({
  fornecedores,
  fornecedoresFiltrados,
  ordens,
  settings,
  categoriasConstrucao,
  buscaFornecedor,
  setBuscaFornecedor,
  filtroCatFornecedor,
  setFiltroCatFornecedor,
  fornecedoresFileInputRef,
  handleUploadPlanilha,
  calcularIqfFornecedor,
  onNovoFornecedor,
  onEditarFornecedor,
  onVerFicha,
  onAbrirIqfModal,
}: FornecedoresVisualViewProps) {
  const [modoVisao, setModoVisao] = useState<"cards" | "lista">("cards");

  return (
    <div className="space-y-6 animate-bauer-up">
      {/* Cabeçalho Editorial & Ações */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9E7B34] mb-1">
            <Building2 className="w-3.5 h-3.5" />
            <span>Rede Homologada & Qualidade (IQF)</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#141916] dark:text-white tracking-tight">
            Fornecedores & Parceiros
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {fornecedoresFiltrados.length} de {fornecedores.length} fornecedor(es) cadastrados com contato rápido e pontuação IQF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fornecedoresFileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              handleUploadPlanilha(e.target.files);
              if (e.target) e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fornecedoresFileInputRef.current?.click()}
            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#111D15] hover:bg-[#FAF9F6] border border-[#E5E1D8] dark:border-[#243B2B] text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            title="Importar lista completa de fornecedores via Excel (.xlsx) ou CSV"
          >
            <Upload className="w-4 h-4 text-[#9E7B34]" />
            <span>Importar Excel</span>
          </button>

          <button
            type="button"
            onClick={onNovoFornecedor}
            className="px-4 py-2.5 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/40 text-xs font-extrabold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Fornecedor</span>
          </button>
        </div>
      </div>

      {/* Barra de Busca + Filtro + Alternador Cards/Lista */}
      <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-3.5 shadow-architectural flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={buscaFornecedor}
            onChange={(e) => setBuscaFornecedor(e.target.value)}
            placeholder="Buscar empresa, cidade, categoria ou vendedor..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B140E] border border-[#E5E1D8] dark:border-[#28402E] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#C8A253]"
          />
        </div>

        <select
          value={filtroCatFornecedor}
          onChange={(e) => setFiltroCatFornecedor(e.target.value)}
          className="bg-[#FAF9F6] dark:bg-[#0B140E] border border-[#E5E1D8] dark:border-[#28402E] rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-[#C8A253] cursor-pointer"
        >
          <option value="ALL">Todas as Categorias ({fornecedores.length})</option>
          {categoriasConstrucao.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="inline-flex p-1 rounded-xl bg-[#F4F2EE] dark:bg-[#0B140E] border border-[#E5E1D8] dark:border-[#243B2B]">
          <button
            type="button"
            onClick={() => setModoVisao("cards")}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              modoVisao === "cards"
                ? "bg-[#0E1A12] text-[#DFC07A]"
                : "text-slate-500 hover:text-slate-800"
            }`}
            title="Visualização em Cards"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setModoVisao("lista")}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              modoVisao === "lista"
                ? "bg-[#0E1A12] text-[#DFC07A]"
                : "text-slate-500 hover:text-slate-800"
            }`}
            title="Visualização em Tabela"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Estado Vazio */}
      {fornecedoresFiltrados.length === 0 ? (
        <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-14 text-center shadow-architectural">
          <Building2 className="w-10 h-10 mx-auto text-slate-300 mb-3" />
          <p className="font-bold text-slate-800 dark:text-white text-sm">
            Nenhum fornecedor encontrado
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Ajuste os filtros ou cadastre um novo parceiro comercial clicando em Novo Fornecedor.
          </p>
        </div>
      ) : modoVisao === "cards" ? (
        /* GRID DE CARDS LIMPOS ESTILO APP */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {fornecedoresFiltrados.map((f) => {
            const iqf = calcularIqfFornecedor(f.empresa, ordens);
            const iqfColor = iqf.classificacao.includes("Ouro")
              ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300"
              : iqf.classificacao.includes("Prata")
              ? "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300"
              : "bg-slate-100 text-slate-700 border-slate-200";

            return (
              <div
                key={f.id}
                className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] p-5 shadow-architectural hover:border-[#C8A253]/70 transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F2EE] dark:bg-[#18291E] text-slate-700 dark:text-slate-200 text-[10px] font-bold uppercase tracking-wider truncate">
                      {f.categoriaPrincipal}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAbrirIqfModal(f.empresa)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold shrink-0 cursor-pointer transition hover:opacity-85 ${iqfColor}`}
                      title="Auditar IQF deste fornecedor"
                    >
                      <Star className="w-3 h-3 fill-current" />
                      <span className="font-mono">{iqf.scoreGeral}</span>
                    </button>
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-[#141916] dark:text-white leading-snug">
                      {f.empresa}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                      {f.cidade && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#9E7B34]" />
                          {f.cidade}
                        </span>
                      )}
                      {f.vendedor && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {f.vendedor}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#16261B] border border-[#F0EDE6] dark:border-[#213527] flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-mono font-semibold truncate">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {f.telefone || f.whatsapp || "Sem telefone"}
                    </span>
                    {f.condicaoPadrao && (
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        {f.condicaoPadrao}
                      </span>
                    )}
                  </div>
                </div>

                {/* Rodapé de Ações */}
                <div className="pt-3 border-t border-[#F0EDE6] dark:border-[#213527] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditarFornecedor(f)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] hover:bg-[#EFECE4] dark:bg-[#18291E] text-slate-700 dark:text-slate-200 border border-[#E5E1D8] dark:border-[#28402E] text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerFicha(f)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] hover:bg-[#EFECE4] dark:bg-[#18291E] text-slate-700 dark:text-slate-200 border border-[#E5E1D8] dark:border-[#28402E] text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ficha</span>
                    </button>
                  </div>

                  {f.whatsapp && !f.whatsapp.includes("1199000") && (
                    <a
                      href={`https://wa.me/${f.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Olá ${f.vendedor || ""}, tudo bem? Aqui é ${settings.userName} (${settings.companyName}). Gostaria de solicitar uma cotação.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABELA LIMPA */
        <div className="bg-white dark:bg-[#111D15] rounded-2xl border border-[#E5E1D8] dark:border-[#213527] shadow-architectural overflow-x-auto">
          <table className="w-full text-xs border-collapse text-left min-w-[780px]">
            <thead>
              <tr className="bg-[#FAF9F6] dark:bg-[#15241A] border-b border-[#E5E1D8] dark:border-[#213527] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Empresa</th>
                <th className="py-3 px-4">Cidade</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4 text-center">IQF</th>
                <th className="py-3 px-4">Vendedor / Contato</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE6] dark:divide-[#1F3124]">
              {fornecedoresFiltrados.map((f) => {
                const iqf = calcularIqfFornecedor(f.empresa, ordens);
                return (
                  <tr key={f.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#16261B] transition">
                    <td className="py-3.5 px-4 font-bold text-[#141916] dark:text-white">
                      {f.empresa}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {f.cidade || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-[#F4F2EE] dark:bg-[#18291E] text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        {f.categoriaPrincipal}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onAbrirIqfModal(f.empresa)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono font-bold cursor-pointer"
                      >
                        <Star className="w-3 h-3 fill-current" />
                        {iqf.scoreGeral}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {f.vendedor || "—"}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {f.telefone || f.whatsapp || "—"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditarFornecedor(f)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] hover:bg-[#EFECE4] border border-[#E5E1D8] text-slate-700 font-bold cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onVerFicha(f)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#0E1A12] text-[#DFC07A] font-bold cursor-pointer"
                        >
                          Ficha
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});
