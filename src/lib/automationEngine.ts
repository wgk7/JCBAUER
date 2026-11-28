// src/lib/automationEngine.ts
// Motor de Automação 100% Gratuito e Local — JC BAUER Suprimentos & Obras
// Zero custo de API externa: roda nativamente no navegador com regras inteligentes de construção civil.

import type {
  Obra,
  FornecedorCadastro,
  OrdemCompra,
  ItemEstoque,
  SolicitacaoCompra,
  UrgenciaPedido,
  ProcessoCotacao,
  CronogramaEntregaEmpreendimento,
} from "../types/jcBauer";

export const AUTOPILOT_CONFIG_KEY = "jc_bauer_autopilot_config_v1";
export const AUTOPILOT_LOGS_KEY = "jc_bauer_autopilot_logs_v1";

export interface AutopilotConfig {
  /** Cria mapa de cotação automaticamente ao receber ou converter pedido */
  autoMontarCotacao: boolean;
  /** Seleciona automaticamente os Top 3 fornecedores da categoria na cotação */
  autoSelecionarFornecedores: boolean;
  /** Detecta itens abaixo do estoque mínimo e sugere/gera SC de reposição */
  autoReposicaoEstoque: boolean;
  /** Dispara notificações nativas gratuitas do Windows/Android/Navegador em tempo real */
  autoNotificacoesDesktop: boolean;
  /** Preenche preço de referência automático com base no histórico de OCs */
  autoPrecoHistorico: boolean;
}

export const DEFAULT_AUTOPILOT_CONFIG: AutopilotConfig = {
  autoMontarCotacao: true,
  autoSelecionarFornecedores: true,
  autoReposicaoEstoque: true,
  autoNotificacoesDesktop: true,
  autoPrecoHistorico: true,
};

export interface AutopilotLogEntry {
  id: string;
  dataHora: string;
  tipo:
    | "WHATSAPP_PARSER"
    | "AUTO_COTACAO"
    | "AUTO_REPOSICAO"
    | "NOTIFICACAO_LIVE"
    | "AUTO_FORNECEDORES";
  titulo: string;
  detalhe: string;
}

export interface ItemExtraidoWhatsApp {
  id: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  categoriaInferida: string;
  precoReferenciaHistorico: number;
  origemPreco?: string;
}

export interface ResultadoParseWhatsApp {
  obraIdDetectada: string;
  obraNomeDetectada: string;
  urgenciaDetectada: UrgenciaPedido;
  categoriaPrincipal: string;
  solicitanteDetectado?: string;
  itens: ItemExtraidoWhatsApp[];
}

export function carregarAutopilotConfig(): AutopilotConfig {
  if (typeof window === "undefined") return DEFAULT_AUTOPILOT_CONFIG;
  try {
    const raw = window.localStorage.getItem(AUTOPILOT_CONFIG_KEY);
    if (!raw) return DEFAULT_AUTOPILOT_CONFIG;
    return { ...DEFAULT_AUTOPILOT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AUTOPILOT_CONFIG;
  }
}

export function salvarAutopilotConfig(cfg: AutopilotConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTOPILOT_CONFIG_KEY, JSON.stringify(cfg));
  } catch {}
}

export function carregarAutopilotLogs(): AutopilotLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(AUTOPILOT_LOGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function registrarAutopilotLog(
  tipo: AutopilotLogEntry["tipo"],
  titulo: string,
  detalhe: string
): AutopilotLogEntry[] {
  const atual = carregarAutopilotLogs();
  const agora =
    new Date().toLocaleDateString("pt-BR") +
    " " +
    new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  const novo: AutopilotLogEntry = {
    id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dataHora: agora,
    tipo,
    titulo,
    detalhe,
  };

  const atualizado = [novo, ...atual].slice(0, 60);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(AUTOPILOT_LOGS_KEY, JSON.stringify(atualizado));
    } catch {}
  }
  return atualizado;
}

/* ========================================================================= */
/* 1. NORMALIZAÇÃO E INFERÊNCIA DE CATEGORIA DA CONSTRUÇÃO CIVIL             */
/* ========================================================================= */

function normalizarTexto(str: string): string {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function inferirCategoriaConstrucao(descricao: string): string {
  const t = normalizarTexto(descricao);
  if (/(aco|ferro|vergalh|malha|arame|concreto|estaca|trelica|prego|estribo)/.test(t)) {
    return "Estrutura (Aço & Concreto)";
  }
  if (/(cimento|argamassa|cal|tijolo|bloco|areia|brita|pedra|rejunte|gesso)/.test(t)) {
    return "Alvenaria & Vedações";
  }
  if (/(tubo|cano|joelho|luva|registro|valvula|caixa d|ralo|sifao|pvc|esgoto|agua|tigre|amanco)/.test(t)) {
    return "Instalações Hidrossanitárias";
  }
  if (/(cabo|fio|disjuntor|eletroduto|tomada|interruptor|quadro|lampada|led|fita isolante|conduite)/.test(t)) {
    return "Instalações Elétricas & Dados";
  }
  if (/(porcelanato|piso|revestimento|azulejo|vaso|bacia|torneira|chuveiro|cuba|pia|granito|marmore|rodape)/.test(t)) {
    return "Revestimentos, Louças & Metais";
  }
  if (/(tinta|massa corrida|selador|verniz|textura|rolo de pintura|pincel|lixa|solvente|suvinil|coral)/.test(t)) {
    return "Pintura & Texturas";
  }
  if (/(manta|impermeab|vedacit|viapol|sika|bianco|silicone|pu40)/.test(t)) {
    return "Impermeabilização & Isolamento";
  }
  if (/(vidro|esquadria|janela|porta|fechadura|dobradica|aluminio|box)/.test(t)) {
    return "Esquadrias & Fachadas de Vidro";
  }
  if (/(epi|capacete|bota|luva de vaqueta|oculos|cinto|disco|broca|serra|martelo|pa|enxada|betoneira|andaime)/.test(t)) {
    return "EPIs, Ferramentas & Canteiro";
  }
  return "Alvenaria & Vedações";
}

/* ========================================================================= */
/* 2. BUSCA AUTOMÁTICA DE PREÇO HISTÓRICO (ÚLTIMA COMPRA / ESTOQUE)          */
/* ========================================================================= */

export function buscarPrecoReferenciaHistorico(
  descricao: string,
  ordens: OrdemCompra[],
  estoque: ItemEstoque[]
): { preco: number; origem?: string } {
  const alvo = normalizarTexto(descricao);
  if (alvo.length < 3) return { preco: 0 };

  const palavrasChave = alvo.split(/\s+/).filter((p) => p.length >= 3);
  if (palavrasChave.length === 0) return { preco: 0 };

  // 1. Procura nas Ordens de Compra (mais recentes primeiro)
  for (const oc of ordens || []) {
    for (const it of oc.itens || []) {
      const descNorm = normalizarTexto(it.descricao);
      const matches = palavrasChave.filter((p) => descNorm.includes(p)).length;
      if (matches >= Math.min(2, palavrasChave.length) && (it.precoUnitario || 0) > 0) {
        return {
          preco: Number(it.precoUnitario) || 0,
          origem: `Última OC ${oc.numeroOc} (${oc.fornecedorNome})`,
        };
      }
    }
  }

  // 2. Fallback no Estoque / Almoxarifado
  for (const est of estoque || []) {
    const descNorm = normalizarTexto(est.descricao);
    const matches = palavrasChave.filter((p) => descNorm.includes(p)).length;
    if (matches >= Math.min(2, palavrasChave.length) && (est.custoMedio || 0) > 0) {
      return {
        preco: Number(est.custoMedio) || 0,
        origem: `Custo Médio Almoxarifado (${est.codigo})`,
      };
    }
  }

  return { preco: 0 };
}

/* ========================================================================= */
/* 3. CONVERSOR GRATUITO DE MENSAGEM DE WHATSAPP -> PEDIDO / COTAÇÃO         */
/* ========================================================================= */

const UNIDADES_MAP: Record<string, string> = {
  saco: "sc",
  sacos: "sc",
  sc: "sc",
  barra: "br",
  barras: "br",
  br: "br",
  rolo: "rl",
  rolos: "rl",
  rl: "rl",
  caixa: "cx",
  caixas: "cx",
  cx: "cx",
  metro: "m",
  metros: "m",
  mt: "m",
  mts: "m",
  m: "m",
  m2: "m²",
  "m²": "m²",
  m3: "m³",
  "m³": "m³",
  kg: "kg",
  quilo: "kg",
  quilos: "kg",
  kilo: "kg",
  kilos: "kg",
  ton: "t",
  tonelada: "t",
  toneladas: "t",
  lata: "lt",
  latas: "lt",
  litro: "L",
  litros: "L",
  l: "L",
  galao: "gl",
  galoes: "gl",
  gl: "gl",
  balde: "bd",
  baldes: "bd",
  peca: "pç",
  pecas: "pç",
  pc: "pç",
  "pç": "pç",
  un: "un",
  und: "un",
  unid: "un",
  unidade: "un",
  unidades: "un",
  tubo: "tb",
  tubos: "tb",
  tb: "tb",
  par: "par",
  pares: "par",
  kit: "kit",
  kits: "kit",
  fardo: "fd",
  fardos: "fd",
  cento: "ct",
  milheiro: "mil",
  milheiros: "mil",
};

export function extrairPedidoDeTextoWhatsApp(
  textoBruto: string,
  obras: Obra[],
  ordens: OrdemCompra[],
  estoque: ItemEstoque[]
): ResultadoParseWhatsApp {
  const texto = (textoBruto || "").trim();
  const norm = normalizarTexto(texto);

  // 1. Detecta Urgência
  let urgenciaDetectada: UrgenciaPedido = "Normal";
  if (/(obra parada|paralisad|emergenc|agora|pra hoje|para hoje|critico|crítico)/.test(norm)) {
    urgenciaDetectada = "Crítica - Obra Parada";
  } else if (/(urgente|urgencia|amanha|rapido|prioridade|pressa)/.test(norm)) {
    urgenciaDetectada = "Alta";
  }

  // 2. Detecta Obra mencionada
  let obraIdDetectada = obras[0]?.id || "";
  let obraNomeDetectada = obras[0]?.nome || "Obra Principal";
  for (const ob of obras || []) {
    const nomeNorm = normalizarTexto(ob.nome);
    const siglaNorm = normalizarTexto(ob.sigla);
    if (
      (nomeNorm.length >= 3 && norm.includes(nomeNorm)) ||
      (siglaNorm.length >= 2 && new RegExp(`\\b${siglaNorm}\\b`, "i").test(norm))
    ) {
      obraIdDetectada = ob.id;
      obraNomeDetectada = ob.nome;
      break;
    }
  }

  // 3. Quebra em fragmentos (linhas, ponto-e-vírgula, vírgulas ou " e " antes de número)
  const fragmentos = texto
    .replace(/\r/g, "\n")
    .split(/\n|;|,(?=\s*\d)|\be\s+(?=\d)/gi)
    .map((f) => f.replace(/^[\s•\-–—*✅📦🔹▪️]+/, "").trim())
    .filter((f) => f.length >= 3);

  const itens: ItemExtraidoWhatsApp[] = [];
  const regexItem =
    /(?:preciso\s+de|manda|enviar|pedir|quero|solicito|favor\s+cotar|cotar)?\s*(\d+(?:[.,]\d+)?)\s*(sacos?|sc|barras?|br|rolos?|rl|caixas?|cx|metros?|mts?|m2|m²|m3|m³|m|kg|quilos?|kilos?|toneladas?|ton|latas?|litros?|l|gal[oõ]es?|galao|gl|baldes?|pe[çc]as?|p[çc]|unidades?|unid\.?|und\.?|un|tubos?|tb|pares?|par|kits?|fardos?|centos?|milheiros?)?\s*(?:de\s+|do\s+|da\s+)?(.+)/i;

  fragmentos.forEach((frag, idx) => {
    // Ignora cabeçalhos puros de saudação ou só nome da obra
    const fragNorm = normalizarTexto(frag);
    if (/^(bom dia|boa tarde|boa noite|ola|oi|pessoal|turma|obra\s*:|urgente!?)$/.test(fragNorm)) {
      return;
    }

    const match = frag.match(regexItem);
    if (match) {
      const qtd = parseFloat(match[1].replace(",", ".")) || 1;
      const undRaw = normalizarTexto(match[2] || "");
      const unidade = UNIDADES_MAP[undRaw.replace(/\./g, "")] || "un";
      let descricao = (match[3] || "")
        .replace(/\b(pra|para)\s+(obra|amanha|hoje|quinta|sexta|segunda|terca|quarta).*$/i, "")
        .replace(/\b(urgente|obrigado|valeu|por favor|pfv|att)\b.*$/i, "")
        .replace(/[.,;:\-]+$/, "")
        .trim();

      if (descricao.length < 2) return;
      // Capitaliza primeira letra
      descricao = descricao.charAt(0).toUpperCase() + descricao.slice(1);

      const cat = inferirCategoriaConstrucao(descricao);
      const hist = buscarPrecoReferenciaHistorico(descricao, ordens, estoque);

      itens.push({
        id: `wpp-it-${Date.now()}-${idx}`,
        descricao,
        quantidade: qtd,
        unidade,
        categoriaInferida: cat,
        precoReferenciaHistorico: hist.preco,
        origemPreco: hist.origem,
      });
    }
  });

  // Define categoria principal pelo item mais frequente
  const contagemCat: Record<string, number> = {};
  for (const it of itens) {
    contagemCat[it.categoriaInferida] = (contagemCat[it.categoriaInferida] || 0) + 1;
  }
  const categoriaPrincipal =
    Object.entries(contagemCat).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    "Alvenaria & Vedações";

  return {
    obraIdDetectada,
    obraNomeDetectada,
    urgenciaDetectada,
    categoriaPrincipal,
    itens,
  };
}

/* ========================================================================= */
/* 4. SELEÇÃO AUTOMÁTICA DE TOP 3 FORNECEDORES POR CATEGORIA                 */
/* ========================================================================= */

export function selecionarTopFornecedoresParaCategoria(
  categoria: string,
  fornecedores: FornecedorCadastro[],
  limite = 3
): FornecedorCadastro[] {
  if (!Array.isArray(fornecedores) || fornecedores.length === 0) return [];
  const catNorm = normalizarTexto(categoria);
  const palavrasCat = catNorm.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);

  const ranqueados = fornecedores.map((f) => {
    let score = 0;
    const fCat = normalizarTexto(f.categoriaPrincipal);
    const fEsp = (f.especialidades || []).map(normalizarTexto).join(" ");

    if (fCat === catNorm) score += 100;
    for (const p of palavrasCat) {
      if (fCat.includes(p)) score += 30;
      if (fEsp.includes(p)) score += 20;
    }
    if (f.whatsapp || f.telefone) score += 10;
    return { f, score };
  });

  ranqueados.sort((a, b) => b.score - a.score);
  return ranqueados.slice(0, limite).map((r) => r.f);
}

/* ========================================================================= */
/* 5. DETECTOR AUTOMÁTICO DE REPOSIÇÃO DE ESTOQUE CRÍTICO                    */
/* ========================================================================= */

export function detectarItensReposicaoAutomatica(
  estoque: ItemEstoque[],
  solicitacoes: SolicitacaoCompra[]
): ItemEstoque[] {
  if (!Array.isArray(estoque)) return [];
  const descricoesJaSolicitadas = new Set(
    (solicitacoes || [])
      .filter((s) => s.status !== "Entregue na Obra" && s.status !== "Não Aprovada / Recusada")
      .flatMap((s) => (s.itens || []).map((i) => normalizarTexto(i.descricao)))
  );

  return estoque.filter((it) => {
    const limite = Math.max(Number(it.estoqueMinimo) || 0, Number(it.pontoReposicao) || 0);
    if (limite <= 0) return false;
    const saldo = Number(it.saldoAtual) || 0;
    if (saldo > limite) return false;
    return !descricoesJaSolicitadas.has(normalizarTexto(it.descricao));
  });
}

/* ========================================================================= */
/* 6. NOTIFICAÇÕES NATIVAS GRATUITAS (WINDOWS / MAC / ANDROID / CHROME)      */
/* ========================================================================= */

export async function solicitarPermissaoNotificacaoNativa(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return "default";
  }
}

export function dispararNotificacaoNativa(titulo: string, corpo: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(`JC BAUER • ${titulo}`, {
      body: corpo,
      icon: "/logo.png",
      badge: "/logo.png",
    });
    return true;
  } catch {
    return false;
  }
}

/* ========================================================================= */
/* 7. RADAR AUTOMÁTICO DE ATRASOS & COBRANÇA 1-CLIQUE VIA WHATSAPP (GRÁTIS)  */
/* ========================================================================= */

export interface AlertaRadarAtraso {
  id: string;
  tipo: "PACOTE_ENTREGA_ATRASADO" | "OC_ATRASADA" | "COTACAO_PARADA";
  severidade: "critica" | "alta" | "media";
  obraId: string;
  obraNome: string;
  titulo: string;
  subtitulo: string;
  diasAtraso: number;
  fornecedorNome?: string;
  telefoneLimpo?: string;
  mensagemWhatsApp: string;
  acaoDestinoAba: "EntregaObra" | "Ordens" | "Cotacoes";
}

function limparTelefoneBR(tel?: string): string {
  const digits = (tel || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  if (digits.length >= 10) return `55${digits}`;
  return digits;
}

function parseDataFlexivel(dataStr?: string): Date | null {
  if (!dataStr) return null;
  const s = dataStr.trim();
  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = new Date(s.slice(0, 10) + "T00:00:00");
    return isNaN(d.getTime()) ? null : d;
  }
  // BR DD/MM/YYYY
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) {
    const d = new Date(`${m[3]}-${m[2]}-${m[1]}T00:00:00`);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function gerarRadarAtrasos(params: {
  cronogramasEntrega: Record<string, CronogramaEntregaEmpreendimento>;
  ordens: OrdemCompra[];
  processosCotacoes: ProcessoCotacao[];
  fornecedores: FornecedorCadastro[];
  obraFiltro?: string;
  companyName?: string;
}): AlertaRadarAtraso[] {
  const {
    cronogramasEntrega,
    ordens,
    processosCotacoes,
    fornecedores,
    obraFiltro = "ALL",
    companyName = "JC Bauer Empreendimentos",
  } = params;

  const alertas: AlertaRadarAtraso[] = [];
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const encontrarTelFornecedor = (nome?: string, telDireto?: string): string => {
    if (telDireto && limparTelefoneBR(telDireto)) return limparTelefoneBR(telDireto);
    if (!nome) return "";
    const nNorm = normalizarTexto(nome);
    const achado = (fornecedores || []).find(
      (f) => normalizarTexto(f.empresa) === nNorm || normalizarTexto(f.empresa).includes(nNorm)
    );
    return limparTelefoneBR(achado?.whatsapp || achado?.telefone);
  };

  // 1. Pacotes de Entrega do Empreendimento vencidos ou em atraso
  Object.values(cronogramasEntrega || {}).forEach((crono) => {
    if (!crono) return;
    if (obraFiltro !== "ALL" && crono.obraId !== obraFiltro) return;

    (crono.pacotes || []).forEach((pac) => {
      if (pac.status === "Instalado" || pac.status === "Entregue") return;
      const dtLim = parseDataFlexivel(pac.dataLimiteConclusao);
      const diasAtraso = dtLim
        ? Math.floor((hoje.getTime() - dtLim.getTime()) / (1000 * 60 * 60 * 24))
        : 0;

      if (pac.status === "Atrasado" || diasAtraso > 0) {
        const diasLabel = diasAtraso > 0 ? `${diasAtraso} dia(s) em atraso` : "Marcado como atrasado";
        const tel = encontrarTelFornecedor(pac.fornecedorNome, pac.fornecedorTelefone);
        alertas.push({
          id: `radar-pac-${pac.id}`,
          tipo: "PACOTE_ENTREGA_ATRASADO",
          severidade: diasAtraso >= 5 ? "critica" : "alta",
          obraId: crono.obraId,
          obraNome: crono.obraNome,
          titulo: pac.nomeMaterial,
          subtitulo: `${crono.obraNome} • ${pac.fornecedorNome || "Fornecedor a confirmar"} • ${diasLabel}`,
          diasAtraso: Math.max(1, diasAtraso),
          fornecedorNome: pac.fornecedorNome,
          telefoneLimpo: tel,
          mensagemWhatsApp: `Olá! Aqui é da *${companyName}*. Estamos acompanhando a entrega/instalação de *${pac.nomeMaterial}* para a obra *${crono.obraNome}* (prazo limite: ${pac.dataLimiteConclusao}). Consegue nos atualizar a previsão exata hoje?`,
          acaoDestinoAba: "EntregaObra",
        });
      }
    });
  });

  // 2. Ordens de Compra com data prevista vencida e ainda não entregues
  (ordens || []).forEach((oc) => {
    if (obraFiltro !== "ALL" && oc.obraId !== obraFiltro) return;
    const statusLower = String(oc.status || "").toLowerCase();
    if (statusLower.includes("entregue")) return;

    const dtPrev = parseDataFlexivel(oc.dataPrevistaEntrega);
    if (!dtPrev) return;
    const diasAtraso = Math.floor((hoje.getTime() - dtPrev.getTime()) / (1000 * 60 * 60 * 24));
    if (diasAtraso > 0) {
      const tel = encontrarTelFornecedor(oc.fornecedorNome, oc.whatsapp);
      alertas.push({
        id: `radar-oc-${oc.id}`,
        tipo: "OC_ATRASADA",
        severidade: diasAtraso >= 3 ? "critica" : "alta",
        obraId: oc.obraId,
        obraNome: oc.obraNome,
        titulo: `${oc.numeroOc} • ${oc.fornecedorNome}`,
        subtitulo: `${oc.obraNome} • Previsto ${oc.dataPrevistaEntrega} (${diasAtraso}d atraso)`,
        diasAtraso,
        fornecedorNome: oc.fornecedorNome,
        telefoneLimpo: tel,
        mensagemWhatsApp: `Olá ${oc.vendedorNome || ""}! Aqui é da *${companyName}*. A Ordem de Compra *${oc.numeroOc}* para a obra *${oc.obraNome}* tinha entrega prevista para ${oc.dataPrevistaEntrega}. Pode confirmar o status do envio/carregamento?`,
        acaoDestinoAba: "Ordens",
      });
    }
  });

  // 3. Cotações abertas aguardando fornecedores com itens lançados
  (processosCotacoes || []).forEach((cot) => {
    if (obraFiltro !== "ALL" && cot.obraId !== obraFiltro) return;
    if (cot.status !== "Aguardando Fornecedores") return;
    if (!Array.isArray(cot.itens) || cot.itens.length === 0) return;

    const dtCriacao = parseDataFlexivel(cot.dataCriacao);
    const diasParada = dtCriacao
      ? Math.floor((hoje.getTime() - dtCriacao.getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    if (diasParada >= 2) {
      const primeiroForn = cot.fornecedores?.find((f) => f?.nome && f.nome.trim() !== "");
      const tel = encontrarTelFornecedor(primeiroForn?.nome, primeiroForn?.telefone);
      alertas.push({
        id: `radar-cot-${cot.id}`,
        tipo: "COTACAO_PARADA",
        severidade: "media",
        obraId: cot.obraId,
        obraNome: cot.obraNome,
        titulo: `${cot.codigo} • ${cot.titulo}`,
        subtitulo: `${cot.obraNome} • ${cot.itens.length} itens • Aberta há ${diasParada} dia(s)`,
        diasAtraso: diasParada,
        fornecedorNome: primeiroForn?.nome,
        telefoneLimpo: tel,
        mensagemWhatsApp: `Olá! Aqui é da *${companyName}*. Passando para confirmar se conseguiram enviar o orçamento da cotação *${cot.codigo} (${cot.titulo})* para a obra *${cot.obraNome}*. Aguardamos retorno!`,
        acaoDestinoAba: "Cotacoes",
      });
    }
  });

  // Ordena por severidade e maior atraso
  const peso = { critica: 3, alta: 2, media: 1 };
  alertas.sort((a, b) => peso[b.severidade] - peso[a.severidade] || b.diasAtraso - a.diasAtraso);
  return alertas;
}

/* ========================================================================= */
/* 8. PAINEL DE ROI DE COMPRAS & BOLETIM EXECUTIVO SEMANAL (100% GRÁTIS)     */
/* ========================================================================= */

export interface ResumoRoiCompras {
  volumeTotalContratado: number;
  savingTotalAcumulado: number;
  percentualEconomiaGlobal: number;
  /** Equivalência aproximada em m² de obra (CUB médio SC ~ R$ 2.950/m²) */
  equivalenciaM2Obra: number;
  totalOrdensEmitidas: number;
  totalCotacoesHomologadas: number;
  topNegociacoes: Array<{
    id: string;
    titulo: string;
    obraNome: string;
    fornecedor: string;
    valorFechado: number;
    saving: number;
    percSaving: number;
  }>;
  savingPorObra: Array<{
    obraId: string;
    obraNome: string;
    contratado: number;
    saving: number;
    perc: number;
  }>;
}

export function calcularRoiCompras(params: {
  obras: Obra[];
  ordens: OrdemCompra[];
  processosCotacoes: ProcessoCotacao[];
  obraFiltro?: string;
}): ResumoRoiCompras {
  const { obras, ordens, processosCotacoes, obraFiltro = "ALL" } = params;

  const ocs = (ordens || []).filter(
    (o) => obraFiltro === "ALL" || o.obraId === obraFiltro
  );
  const cots = (processosCotacoes || []).filter(
    (c) => obraFiltro === "ALL" || c.obraId === obraFiltro
  );

  const volumeTotalContratado = ocs.reduce(
    (acc, o) => acc + (Number(o.valorTotal) || 0),
    0
  );
  const savingOcs = ocs.reduce(
    (acc, o) => acc + (Number(o.savingGerado) || 0),
    0
  );
  const savingCotsSemOc = cots
    .filter((c) => !c.ordemCompraEmitidaId && (Number(c.savingGerado) || 0) > 0)
    .reduce((acc, c) => acc + (Number(c.savingGerado) || 0), 0);

  const savingTotalAcumulado = savingOcs + savingCotsSemOc;
  const baseBruta = volumeTotalContratado + savingTotalAcumulado;
  const percentualEconomiaGlobal =
    baseBruta > 0 ? (savingTotalAcumulado / baseBruta) * 100 : 0;

  const CUB_MEDIO_M2 = 2950;
  const equivalenciaM2Obra = savingTotalAcumulado / CUB_MEDIO_M2;

  // Top 5 maiores negociações com saving
  const negociacoesMap: ResumoRoiCompras["topNegociacoes"] = [];
  for (const oc of ocs) {
    const sav = Number(oc.savingGerado) || 0;
    if (sav > 0) {
      const val = Number(oc.valorTotal) || 0;
      negociacoesMap.push({
        id: oc.id,
        titulo: `${oc.numeroOc} • ${oc.categoria}`,
        obraNome: oc.obraNome,
        fornecedor: oc.fornecedorNome,
        valorFechado: val,
        saving: sav,
        percSaving: val + sav > 0 ? (sav / (val + sav)) * 100 : 0,
      });
    }
  }
  for (const cot of cots) {
    const sav = Number(cot.savingGerado) || 0;
    if (!cot.ordemCompraEmitidaId && sav > 0) {
      const val = Number(cot.valorContratado || cot.menorValor) || 0;
      negociacoesMap.push({
        id: cot.id,
        titulo: `${cot.codigo} • ${cot.titulo}`,
        obraNome: cot.obraNome,
        fornecedor: cot.fornecedorContratadoNome || cot.melhorFornecedorNome || "Melhor Cotado",
        valorFechado: val,
        saving: sav,
        percSaving: val + sav > 0 ? (sav / (val + sav)) * 100 : 0,
      });
    }
  }
  negociacoesMap.sort((a, b) => b.saving - a.saving);

  // Saving por Obra
  const obrasAlvo =
    obraFiltro === "ALL" ? obras : obras.filter((o) => o.id === obraFiltro);

  const savingPorObra = obrasAlvo
    .map((ob) => {
      const ocsOb = ocs.filter((o) => o.obraId === ob.id);
      const contratado = ocsOb.reduce((a, b) => a + (Number(b.valorTotal) || 0), 0);
      const saving = ocsOb.reduce((a, b) => a + (Number(b.savingGerado) || 0), 0);
      const perc = contratado + saving > 0 ? (saving / (contratado + saving)) * 100 : 0;
      return {
        obraId: ob.id,
        obraNome: ob.nome,
        contratado,
        saving,
        perc,
      };
    })
    .sort((a, b) => b.contratado - a.contratado);

  return {
    volumeTotalContratado,
    savingTotalAcumulado,
    percentualEconomiaGlobal,
    equivalenciaM2Obra,
    totalOrdensEmitidas: ocs.length,
    totalCotacoesHomologadas: cots.filter((c) => c.status === "Concluída").length,
    topNegociacoes: negociacoesMap.slice(0, 5),
    savingPorObra,
  };
}

export function gerarBoletimExecutivoDiretoria(params: {
  companyName: string;
  obraNomeEscopo: string;
  roi: ResumoRoiCompras;
  alertasRadar: AlertaRadarAtraso[];
  entregasConcluidas: number;
  pedidosAbertos: number;
}): string {
  const {
    companyName,
    obraNomeEscopo,
    roi,
    alertasRadar,
    entregasConcluidas,
    pedidosAbertos,
  } = params;

  const fmt = (v: number) =>
    (Number(v) || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

  const hojeStr = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const linhas: string[] = [
    `*BOLETIM EXECUTIVO DE SUPRIMENTOS & OBRAS*`,
    `*${companyName.toUpperCase()}* • ${hojeStr}`,
    `Escopo: *${obraNomeEscopo}*`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `*RESULTADO FINANCEIRO & ROI DE COMPRAS*`,
    `• Volume Contratado: *${fmt(roi.volumeTotalContratado)}* (${roi.totalOrdensEmitidas} OCs)`,
    `• Economia Real (Saving): *${fmt(roi.savingTotalAcumulado)}* (${roi.percentualEconomiaGlobal.toFixed(1)}% de margem preservada)`,
    `• Equivalência em Obra (CUB): *${roi.equivalenciaM2Obra.toFixed(1)} m² pagos com negociação*`,
    `• Cotações Homologadas: *${roi.totalCotacoesHomologadas}* | Pedidos em Aberto: *${pedidosAbertos}*`,
    `• Entregas Confirmadas na Obra: *${entregasConcluidas}*`,
  ];

  if (roi.savingPorObra.length > 0) {
    linhas.push(``, `*DESEMPENHO POR EMPREENDIMENTO*`);
    roi.savingPorObra.slice(0, 5).forEach((ob) => {
      linhas.push(
        `• *${ob.obraNome}:* ${fmt(ob.contratado)} contratado | Saving: ${fmt(ob.saving)}`
      );
    });
  }

  if (alertasRadar.length > 0) {
    linhas.push(``, `*PONTOS DE ATENÇÃO DA SEMANA (${alertasRadar.length})*`);
    alertasRadar.slice(0, 4).forEach((al) => {
      linhas.push(`• ${al.titulo} (${al.obraNome}) — ${al.diasAtraso}d`);
    });
  } else {
    linhas.push(``, `*STATUS OPERACIONAL:* Nenhuma entrega ou cotação crítica em atraso.`);
  }

  linhas.push(
    ``,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `_Relatório gerado automaticamente pela Plataforma JC Bauer._`
  );

  return linhas.join("\n");
}
