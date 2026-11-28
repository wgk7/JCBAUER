"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Zap,
  MessageSquareText,
  Sliders,
  History,
  CheckCircle2,
  AlertTriangle,
  Bell,
  PackageCheck,
  Sparkles,
  ArrowRight,
  Building2,
  Trash2,
  RefreshCw,
} from "lucide-react";
import type {
  Obra,
  FornecedorCadastro,
  OrdemCompra,
  ItemEstoque,
  SolicitacaoCompra,
} from "../../types/jcBauer";
import {
  AutopilotConfig,
  AutopilotLogEntry,
  ResultadoParseWhatsApp,
  extrairPedidoDeTextoWhatsApp,
  selecionarTopFornecedoresParaCategoria,
  detectarItensReposicaoAutomatica,
  solicitarPermissaoNotificacaoNativa,
  dispararNotificacaoNativa,
} from "../../lib/automationEngine";

interface ModalPilotoAutomaticoProps {
  aberto: boolean;
  onFechar: () => void;
  config: AutopilotConfig;
  onAtualizarConfig: (nova: AutopilotConfig) => void;
  logs: AutopilotLogEntry[];
  obras: Obra[];
  fornecedores: FornecedorCadastro[];
  ordens: OrdemCompra[];
  estoque: ItemEstoque[];
  solicitacoes: SolicitacaoCompra[];
  onCriarScAutomatica: (parsed: ResultadoParseWhatsApp) => void;
  onCriarCotacaoAutomatica: (
    parsed: ResultadoParseWhatsApp,
    fornecedoresSugeridos: FornecedorCadastro[]
  ) => void;
  onGerarReposicaoEstoque: (itensCriticos: ItemEstoque[]) => void;
}

function formatBRL(v: number): string {
  return (Number(v) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

const EXEMPLO_WHATSAPP = `Bom dia pessoal, urgente para obra:
80 sacos cimento CP-II 50kg
35 barras ferro 10mm CA-50
4 rolos cabo flexivel 2,5mm
15 un joelho 50mm esgoto Tigre`;

export const ModalPilotoAutomatico: React.FC<ModalPilotoAutomaticoProps> = ({
  aberto,
  onFechar,
  config,
  onAtualizarConfig,
  logs,
  obras,
  fornecedores,
  ordens,
  estoque,
  solicitacoes,
  onCriarScAutomatica,
  onCriarCotacaoAutomatica,
  onGerarReposicaoEstoque,
}) => {
  const [aba, setAba] = useState<"whatsapp" | "regras" | "logs">("whatsapp");
  const [textoWpp, setTextoWpp] = useState<string>("");
  const [obraOverride, setObraOverride] = useState<string>("");
  const [permissaoNotif, setPermissaoNotif] = useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  const resultadoParse = useMemo(() => {
    if (!textoWpp.trim()) return null;
    const res = extrairPedidoDeTextoWhatsApp(textoWpp, obras, ordens, estoque);
    if (obraOverride) {
      const ob = obras.find((o) => o.id === obraOverride);
      if (ob) {
        return { ...res, obraIdDetectada: ob.id, obraNomeDetectada: ob.nome };
      }
    }
    return res;
  }, [textoWpp, obras, ordens, estoque, obraOverride]);

  const topFornecedores = useMemo(() => {
    if (!resultadoParse) return [];
    return selecionarTopFornecedoresParaCategoria(
      resultadoParse.categoriaPrincipal,
      fornecedores,
      3
    );
  }, [resultadoParse, fornecedores]);

  const itensReposicaoCritica = useMemo(
    () => detectarItensReposicaoAutomatica(estoque, solicitacoes),
    [estoque, solicitacoes]
  );

  if (!aberto) return null;

  const regrasAtivasCount = Object.values(config).filter(Boolean).length;

  const handleToggleRegra = (campo: keyof AutopilotConfig) => {
    onAtualizarConfig({ ...config, [campo]: !config[campo] });
  };

  const handleAtivarNotificacoes = async () => {
    const perm = await solicitarPermissaoNotificacaoNativa();
    setPermissaoNotif(perm);
    if (perm === "granted") {
      onAtualizarConfig({ ...config, autoNotificacoesDesktop: true });
      dispararNotificacaoNativa(
        "Alertas Ativados",
        "Você receberá avisos gratuitos em tempo real de propostas, aprovações e entregas."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-[#111D15] border border-[#E5E1D8] dark:border-[#243A2B] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Cabeçalho Arquitetônico */}
        <div className="bg-[#0E1A12] text-white px-6 py-4 flex items-center justify-between gap-4 border-b border-[#233829]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C8A253]/15 border border-[#C8A253]/40 flex items-center justify-center text-[#DFC07A]">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-white">
                  Piloto Automático JC Bauer
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">
                  100% Gratuito • Local
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {regrasAtivasCount} de 5 automações ativas rodando em tempo real sem custo de API externa
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onFechar}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navegação Interna */}
        <div className="px-6 pt-3 pb-0 bg-[#FAF9F6] dark:bg-[#0D1711] border-b border-[#E5E1D8] dark:border-[#213527] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAba("whatsapp")}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
              aba === "whatsapp"
                ? "border-[#C8A253] text-[#0E1A12] dark:text-[#DFC07A]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Conversor WhatsApp → Pedido</span>
          </button>

          <button
            type="button"
            onClick={() => setAba("regras")}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
              aba === "regras"
                ? "border-[#C8A253] text-[#0E1A12] dark:text-[#DFC07A]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Regras Automáticas</span>
            {itensReposicaoCritica.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold">
                {itensReposicaoCritica.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAba("logs")}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
              aba === "logs"
                ? "border-[#C8A253] text-[#0E1A12] dark:text-[#DFC07A]"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico ({logs.length})</span>
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {aba === "whatsapp" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Cole a mensagem do WhatsApp da obra
                  </h3>
                  <p className="text-xs text-slate-500">
                    O motor local extrai quantidades, unidades, categoria, urgência e último preço pago em 1 segundo.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTextoWpp(EXEMPLO_WHATSAPP)}
                    className="px-3 py-1.5 rounded-lg bg-[#F4F2EE] hover:bg-[#E8E4DC] dark:bg-[#18291E] text-xs font-semibold text-slate-700 dark:text-slate-200 border border-[#E5E1D8] dark:border-[#294231] transition cursor-pointer"
                  >
                    Testar com Exemplo
                  </button>
                  {textoWpp && (
                    <button
                      type="button"
                      onClick={() => setTextoWpp("")}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition cursor-pointer"
                      title="Limpar texto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={4}
                value={textoWpp}
                onChange={(e) => setTextoWpp(e.target.value)}
                placeholder="Ex: Bom dia, preciso urgente para obra Residencial Bauer: 80 sacos cimento CP-II, 30 barras ferro 10mm e 5 rolos fio 2,5mm..."
                className="w-full rounded-xl border border-[#D8D2C5] dark:border-[#2B4433] bg-[#FAF9F6] dark:bg-[#0B140E] p-3.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#C8A253] font-medium leading-relaxed"
              />

              {resultadoParse && resultadoParse.itens.length > 0 && (
                <div className="space-y-4 animate-bauer-up">
                  {/* Metadados Detectados */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#15241A] border border-[#E5E1D8] dark:border-[#243B2B]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#C8A253]" />
                        Obra de Destino
                      </div>
                      <select
                        value={obraOverride || resultadoParse.obraIdDetectada}
                        onChange={(e) => setObraOverride(e.target.value)}
                        className="mt-1.5 w-full text-xs font-bold bg-white dark:bg-[#0B140E] border border-[#E5E1D8] dark:border-[#2B4433] rounded-lg px-2 py-1 text-slate-900 dark:text-white"
                      >
                        {obras.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#15241A] border border-[#E5E1D8] dark:border-[#243B2B]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Categoria Principal
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mt-1.5">
                        {resultadoParse.categoriaPrincipal}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#15241A] border border-[#E5E1D8] dark:border-[#243B2B]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Urgência Detectada
                      </div>
                      <div className="mt-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            resultadoParse.urgenciaDetectada === "Crítica - Obra Parada"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                              : resultadoParse.urgenciaDetectada === "Alta"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {resultadoParse.urgenciaDetectada}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Itens Extraídos */}
                  <div className="rounded-xl border border-[#E5E1D8] dark:border-[#243B2B] overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F4F2EE] dark:bg-[#15241A] text-slate-600 dark:text-slate-300 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Insumo Extraído</th>
                          <th className="py-2.5 px-3 text-center">Qtd / Und</th>
                          <th className="py-2.5 px-3">Categoria</th>
                          <th className="py-2.5 px-3 text-right">Ref. Histórica</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E1D8] dark:divide-[#213527]">
                        {resultadoParse.itens.map((it) => (
                          <tr key={it.id} className="bg-white dark:bg-[#111D15]">
                            <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                              {it.descricao}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              {it.quantidade} {it.unidade}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                              {it.categoriaInferida}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {it.precoReferenciaHistorico > 0 ? (
                                <div>
                                  <span className="font-bold text-slate-900 dark:text-white">
                                    {formatBRL(it.precoReferenciaHistorico)}
                                  </span>
                                  <div className="text-[10px] text-slate-400 truncate max-w-[160px] ml-auto">
                                    {it.origemPreco}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Sem histórico</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Top 3 Fornecedores Sugeridos */}
                  {topFornecedores.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-[#0E2216] border border-emerald-200/80 dark:border-[#1E472D]">
                      <div className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5 mb-2">
                        <Sparkles className="w-3.5 h-3.5" />
                        Top {topFornecedores.length} Fornecedores selecionados automaticamente para esta categoria:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {topFornecedores.map((f) => (
                          <span
                            key={f.id}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111D15] border border-emerald-200 dark:border-[#295338] text-xs font-semibold text-slate-800 dark:text-slate-200"
                          >
                            {f.empresa}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ações de 1 Clique */}
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onCriarScAutomatica(resultadoParse);
                        setTextoWpp("");
                        onFechar();
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#F4F2EE] hover:bg-[#E7E3DA] dark:bg-[#1A2D20] dark:hover:bg-[#233B2A] text-slate-900 dark:text-white border border-[#D8D2C5] dark:border-[#2C4634] text-xs font-bold transition flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Criar Solicitação (SC)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onCriarCotacaoAutomatica(resultadoParse, topFornecedores);
                        setTextoWpp("");
                        onFechar();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#0E1A12] hover:bg-[#192F20] text-[#DFC07A] border border-[#C8A253]/40 text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                      <Zap className="w-4 h-4" />
                      <span>Abrir Mapa de Cotação Automático</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {aba === "regras" && (
            <div className="space-y-4">
              {/* Alerta de Estoque Crítico pronto para auto-reposição */}
              {itensReposicaoCritica.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-[#221A0D] border border-amber-300/80 dark:border-[#543D16] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-amber-950 dark:text-amber-200">
                        {itensReposicaoCritica.length} insumo(s) abaixo do estoque mínimo sem SC aberta
                      </div>
                      <div className="text-[11px] text-amber-800 dark:text-amber-300/80 mt-0.5">
                        {itensReposicaoCritica
                          .slice(0, 3)
                          .map((i) => `${i.descricao} (saldo: ${i.saldoAtual} ${i.unidade})`)
                          .join(" • ")}
                        {itensReposicaoCritica.length > 3 ? "..." : ""}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onGerarReposicaoEstoque(itensReposicaoCritica);
                      onFechar();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Gerar SC de Reposição</span>
                  </button>
                </div>
              )}

              {/* Lista de Regras Liga/Desliga */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  {
                    key: "autoMontarCotacao" as const,
                    titulo: "Auto-Montagem de Cotação",
                    desc: "Ao aprovar ou converter um pedido da obra, monta o mapa comparativo automaticamente.",
                  },
                  {
                    key: "autoSelecionarFornecedores" as const,
                    titulo: "Seleção Automática de Top 3 Fornecedores",
                    desc: "Preenche os 3 melhores fornecedores da categoria no mapa de preços automaticamente.",
                  },
                  {
                    key: "autoPrecoHistorico" as const,
                    titulo: "Preço de Referência Histórico",
                    desc: "Cruza cada insumo com as últimas OCs e custo médio do almoxarifado automaticamente.",
                  },
                  {
                    key: "autoReposicaoEstoque" as const,
                    titulo: "Radar de Reposição de Almoxarifado",
                    desc: "Monitora saldos abaixo do mínimo e prepara SC de reposição em 1 clique.",
                  },
                ].map((regra) => {
                  const ativa = config[regra.key];
                  return (
                    <div
                      key={regra.key}
                      onClick={() => handleToggleRegra(regra.key)}
                      className={`p-4 rounded-xl border transition cursor-pointer flex items-start justify-between gap-3 ${
                        ativa
                          ? "bg-[#FAF9F6] dark:bg-[#15241A] border-[#C8A253]/60"
                          : "bg-white dark:bg-[#111D15] border-[#E5E1D8] dark:border-[#213527] opacity-75"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {regra.titulo}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {regra.desc}
                        </p>
                      </div>
                      <div
                        className={`w-10 h-5.5 rounded-full p-0.5 transition shrink-0 ${
                          ativa ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                            ativa ? "translate-x-4.5" : "translate-x-0"
                          }`}
                          style={{ width: 18, height: 18, transform: ativa ? "translateX(18px)" : "translateX(0px)" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Card de Notificações Nativas Gratuitas */}
              <div className="p-4 rounded-xl bg-[#0E1A12] text-white border border-[#243B2B] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#C8A253]/15 border border-[#C8A253]/30 flex items-center justify-center text-[#DFC07A]">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Notificações Nativas em Tempo Real (Windows / Celular)
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Receba alertas gratuitos quando chegar proposta no Portal, aprovação da Diretoria ou novo pedido da obra.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAtivarNotificacoes}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    permissaoNotif === "granted"
                      ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-[#C8A253] hover:bg-[#DFC07A] text-[#0E1A12]"
                  }`}
                >
                  {permissaoNotif === "granted"
                    ? "Alertas Ativos ✓"
                    : "Ativar Alertas Gratuitos"}
                </button>
              </div>
            </div>
          )}

          {aba === "logs" && (
            <div className="space-y-2.5">
              {logs.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <RefreshCw className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Nenhuma execução automática registrada ainda
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Use o Conversor WhatsApp ou receba atualizações em tempo real para acompanhar o histórico aqui.
                  </p>
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#15241A] border border-[#E5E1D8] dark:border-[#223728] flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {log.titulo}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {log.detalhe}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {log.dataHora}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
