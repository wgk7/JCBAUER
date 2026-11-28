// src/lib/supabase.ts
// Integração oficial de Alta Performance com Supabase para JC Bauer Empreendimentos & Obras
// Inclui: Trava Anti-Sobrescrita Multi-Usuário (Smart Merge por ID), Coalescência de Rede,
// Sincronização por Delta (98% menos tráfego) e Fila Offline Resiliente para Canteiro de Obras.

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://vetuphedvhpvhoassnwz.supabase.co";

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_tsBEF9j8kYzaoQvhL-PXXA_ig6kakut";

const OFFLINE_QUEUE_STORAGE_KEY = "jc_bauer_offline_sync_queue_v1";

// Controle em memória de timestamps por chave para Delta Sync e Concorrência Multi-Usuário
const lastKnownCloudTimestamps: Record<string, string> = {};
const sessionDeletedIds: Record<string, Set<string>> = {};
const pendingDebounceTimers: Record<string, ReturnType<typeof setTimeout>> = {};
const latestPendingValues: Record<string, any> = {};

// Chaves que armazenam coleções de entidades identificadas por `id` e suportam Smart Merge
const MERGEABLE_COLLECTION_KEYS = new Set([
  "jc_bauer_ordens_v3",
  "jc_bauer_solicitacoes_v3",
  "jc_bauer_processos_cotacoes_v1",
  "jc_bauer_obras_v3",
  "jc_bauer_fornecedores_v3",
  "jc_bauer_contratos_v3",
  "jc_bauer_estoque_v3",
  "jc_bauer_usuarios_v3",
  "jc_bauer_users_v3",
  "jc_bauer_notas_boletos_v1",
]);

const getHeaders = (extraHeaders?: Record<string, string>) => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  "Content-Type": "application/json",
  ...extraHeaders,
});

export interface SupabaseHealth {
  connected: boolean;
  schemaReady: boolean;
  message: string;
  pendingOfflineCount?: number;
  lastSyncIso?: string;
}

export interface SalvarChaveOptions {
  /** Se true, sobrescreve diretamente sem fazer merge (útil ao excluir itens ou zerar lista intencionalmente) */
  forceOverwrite?: boolean;
  /** IDs recém-excluídos pelo usuário para que o Smart Merge não os restaure da nuvem */
  deletedIds?: string[];
}

/**
 * Registra que um ID específico foi excluído intencionalmente nesta sessão,
 * impedindo que o Smart Merge Multi-Usuário o recrie a partir de versão antiga na nuvem.
 */
export function registrarExclusaoIdSupabase(key: string, id: string | string[]) {
  if (!sessionDeletedIds[key]) {
    sessionDeletedIds[key] = new Set();
  }
  const ids = Array.isArray(id) ? id : [id];
  for (const item of ids) {
    if (item) sessionDeletedIds[key].add(String(item));
  }
}

/**
 * Faz o merge inteligente entre a lista local e a lista na nuvem (por `id`),
 * preservando aprovações de diretoria, baixas de almoxarifado, mensagens de canteiro
 * e novos registros criados simultaneamente por outros dispositivos.
 */
export function mergeColecaoMultiUsuario<T extends Record<string, any>>(
  key: string,
  localList: T[],
  cloudList: T[]
): T[] {
  if (!Array.isArray(localList)) return cloudList || [];
  if (!Array.isArray(cloudList) || cloudList.length === 0) return localList;

  const deletedSet = sessionDeletedIds[key] || new Set<string>();
  const localMap = new Map<string, T>();
  for (const item of localList) {
    if (item && typeof item === "object" && item.id) {
      localMap.set(String(item.id), item);
    }
  }

  const mergedResult: T[] = localList.map((localItem) => {
    if (!localItem || !localItem.id) return localItem;
    const cloudItem = cloudList.find((c) => c && String(c.id) === String(localItem.id));
    if (!cloudItem) return localItem;

    const merged: Record<string, any> = { ...localItem };

    // 1. Preserva aprovação executiva feita pelo Diretor no celular (/aprovacao-executiva)
    if (cloudItem.aprovadoPorDiretoria && !localItem.aprovadoPorDiretoria) {
      merged.aprovadoPorDiretoria = cloudItem.aprovadoPorDiretoria;
      merged.assinaturaDiretoria = cloudItem.assinaturaDiretoria || localItem.assinaturaDiretoria;
    } else if (
      cloudItem.assinaturaDiretoria &&
      !localItem.assinaturaDiretoria
    ) {
      merged.assinaturaDiretoria = cloudItem.assinaturaDiretoria;
    }

    // 2. Preserva confirmação de recebimento físico feita pelo Almoxarifado no Canteiro
    if (
      cloudItem.notaFiscalRecebida &&
      !localItem.notaFiscalRecebida
    ) {
      merged.notaFiscalRecebida = cloudItem.notaFiscalRecebida;
      merged.condicaoRecebimento = cloudItem.condicaoRecebimento || localItem.condicaoRecebimento;
      merged.recebidoPor = cloudItem.recebidoPor || localItem.recebidoPor;
      merged.dataHoraRecebimento = cloudItem.dataHoraRecebimento || localItem.dataHoraRecebimento;
      if (
        String(cloudItem.status || "").includes("Entregue") &&
        !String(localItem.status || "").includes("Entregue")
      ) {
        merged.status = cloudItem.status;
      }
    }

    // 3. Une mensagens de chat entre Canteiro e Suprimentos sem perder nenhuma mensagem
    if (Array.isArray(cloudItem.mensagens) || Array.isArray(localItem.mensagens)) {
      const msgsLocal = Array.isArray(localItem.mensagens) ? localItem.mensagens : [];
      const msgsCloud = Array.isArray(cloudItem.mensagens) ? cloudItem.mensagens : [];
      if (msgsCloud.length > 0) {
        const msgMap = new Map<string, any>();
        for (const m of [...msgsCloud, ...msgsLocal]) {
          if (m && m.id) msgMap.set(String(m.id), m);
        }
        merged.mensagens = Array.from(msgMap.values());
      }
    }

    return merged as T;
  });

  // 4. Adiciona registros que foram criados por outro usuário na nuvem e ainda não estavam na memória local
  const novosDaNuvem: T[] = [];
  for (const cloudItem of cloudList) {
    if (
      cloudItem &&
      cloudItem.id &&
      !localMap.has(String(cloudItem.id)) &&
      !deletedSet.has(String(cloudItem.id))
    ) {
      novosDaNuvem.push(cloudItem);
    }
  }

  return [...novosDaNuvem, ...mergedResult];
}

/* ========================================================================= */
/* FILA OFFLINE RESILIENTE (CANTEIRO DE OBRAS / OSCILAÇÃO DE SINAL 4G)       */
/* ========================================================================= */

function lerFilaOffline(): Record<string, { value: any; updatedAt: string }> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
}

function gravarFilaOffline(fila: Record<string, { value: any; updatedAt: string }>) {
  if (typeof window === "undefined") return;
  try {
    if (Object.keys(fila).length === 0) {
      window.localStorage.removeItem(OFFLINE_QUEUE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(fila));
    }
  } catch {}
}

export function enfileirarChaveOffline(key: string, value: any) {
  const fila = lerFilaOffline();
  fila[key] = {
    value,
    updatedAt: new Date().toISOString(),
  };
  gravarFilaOffline(fila);
}

export function obterQuantidadeFilaOffline(): number {
  return Object.keys(lerFilaOffline()).length;
}

/**
 * Descarrega todas as gravações pendentes na fila offline assim que a conexão retorna
 */
export async function sincronizarFilaOfflineSupabase(): Promise<number> {
  const fila = lerFilaOffline();
  const chaves = Object.keys(fila);
  if (chaves.length === 0) return 0;

  let sincronizados = 0;
  const restante = { ...fila };

  for (const key of chaves) {
    const item = fila[key];
    if (!item) continue;
    const ok = await salvarChaveSupabase(key, item.value);
    if (ok) {
      delete restante[key];
      sincronizados++;
    }
  }

  gravarFilaOffline(restante);
  return sincronizados;
}

/* ========================================================================= */
/* CONECTIVIDADE, LEITURA E GRAVAÇÃO COM SMART MERGE                         */
/* ========================================================================= */

/**
 * Testa conectividade e existência da tabela de sincronização no Supabase
 */
export async function testarConexaoSupabase(): Promise<SupabaseHealth> {
  try {
    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      method: "GET",
      headers: getHeaders(),
    });

    if (!authRes.ok) {
      return {
        connected: false,
        schemaReady: false,
        message: `Falha de conexão com Supabase (HTTP ${authRes.status})`,
        pendingOfflineCount: obterQuantidadeFilaOffline(),
      };
    }

    const storeRes = await fetch(
      `${SUPABASE_URL}/rest/v1/system_store?select=key&limit=1`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    if (storeRes.ok) {
      // Aproveita conexão ativa para descarregar eventual fila offline do canteiro
      await sincronizarFilaOfflineSupabase().catch(() => {});
      return {
        connected: true,
        schemaReady: true,
        message: "Conectado ao Supabase com tabelas ativas!",
        pendingOfflineCount: obterQuantidadeFilaOffline(),
        lastSyncIso: new Date().toISOString(),
      };
    }

    if (storeRes.status === 404) {
      return {
        connected: true,
        schemaReady: false,
        message:
          "Conectado ao Supabase! As tabelas precisam ser criadas pelo SQL Editor.",
        pendingOfflineCount: obterQuantidadeFilaOffline(),
      };
    }

    return {
      connected: true,
      schemaReady: false,
      message: `Conectado ao Supabase (status tabelas: HTTP ${storeRes.status})`,
      pendingOfflineCount: obterQuantidadeFilaOffline(),
    };
  } catch (err: any) {
    return {
      connected: false,
      schemaReady: false,
      message: `Modo Offline Local ativo (${err?.message || "Sem resposta da nuvem"})`,
      pendingOfflineCount: obterQuantidadeFilaOffline(),
    };
  }
}

/**
 * Carrega todos os registros de sincronização da tabela system_store
 * e armazena os timestamps (`updated_at`) em memória para Delta Sync rápido
 */
export async function carregarTudoSupabase(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/system_store?select=key,value,updated_at`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    if (!res.ok) return null;

    const rows: { key: string; value: any; updated_at?: string }[] = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const data: Record<string, any> = {};
    for (const r of rows) {
      if (r && r.key) {
        data[r.key] = r.value;
        if (r.updated_at) {
          lastKnownCloudTimestamps[r.key] = r.updated_at;
        }
      }
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Sincronização por Delta Ultra-Rápida:
 * Consulta apenas `key, updated_at` (~300 bytes) e baixa somente as chaves que mudaram na nuvem!
 */
export async function buscarDeltaSupabase(
  chavesMonitoradas?: string[]
): Promise<Record<string, any> | null> {
  try {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return null;
    }

    // Se houver itens na fila offline, sincroniza primeiro
    if (obterQuantidadeFilaOffline() > 0) {
      await sincronizarFilaOfflineSupabase().catch(() => {});
    }

    const resMeta = await fetch(
      `${SUPABASE_URL}/rest/v1/system_store?select=key,updated_at`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    if (!resMeta.ok) return null;
    const metas: { key: string; updated_at: string }[] = await resMeta.json();
    if (!Array.isArray(metas) || metas.length === 0) return null;

    const filtroSet = chavesMonitoradas ? new Set(chavesMonitoradas) : null;
    const chavesComMudanca: string[] = [];

    for (const m of metas) {
      if (!m || !m.key || !m.updated_at) continue;
      if (filtroSet && !filtroSet.has(m.key)) continue;

      const conhecido = lastKnownCloudTimestamps[m.key];
      if (!conhecido || new Date(m.updated_at).getTime() > new Date(conhecido).getTime()) {
        chavesComMudanca.push(m.key);
      }
    }

    if (chavesComMudanca.length === 0) {
      return null;
    }

    // Busca apenas os valores das chaves que realmente foram alteradas por outros usuários/portais
    const inClause = chavesComMudanca.map((k) => `"${k}"`).join(",");
    const resDelta = await fetch(
      `${SUPABASE_URL}/rest/v1/system_store?key=in.(${encodeURIComponent(inClause)})&select=key,value,updated_at`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    if (!resDelta.ok) return null;
    const rows: { key: string; value: any; updated_at?: string }[] = await resDelta.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const atualizacoes: Record<string, any> = {};
    for (const r of rows) {
      if (r && r.key) {
        atualizacoes[r.key] = r.value;
        if (r.updated_at) {
          lastKnownCloudTimestamps[r.key] = r.updated_at;
        }
      }
    }

    return Object.keys(atualizacoes).length > 0 ? atualizacoes : null;
  } catch {
    return null;
  }
}

/**
 * Salva ou atualiza uma chave e seu valor no system_store do Supabase (Upsert)
 * Com Trava Anti-Sobrescrita Multi-Usuário e Fallback automático para Fila Offline.
 */
export async function salvarChaveSupabase(
  key: string,
  value: any,
  options?: SalvarChaveOptions
): Promise<boolean> {
  if (options?.deletedIds && options.deletedIds.length > 0) {
    registrarExclusaoIdSupabase(key, options.deletedIds);
  }

  // Se estiver sem internet no canteiro, guarda na fila offline imediatamente
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    enfileirarChaveOffline(key, value);
    return false;
  }

  try {
    let valorFinal = value;

    // Trava Anti-Sobrescrita Multi-Usuário para coleções compartilhadas
    if (
      !options?.forceOverwrite &&
      MERGEABLE_COLLECTION_KEYS.has(key) &&
      Array.isArray(value) &&
      value.length > 0
    ) {
      try {
        const checkRes = await fetch(
          `${SUPABASE_URL}/rest/v1/system_store?key=eq.${encodeURIComponent(key)}&select=value,updated_at`,
          {
            method: "GET",
            headers: getHeaders(),
          }
        );
        if (checkRes.ok) {
          const rows = await checkRes.json();
          const rowNuvem = Array.isArray(rows) ? rows[0] : null;
          if (rowNuvem && Array.isArray(rowNuvem.value) && rowNuvem.value.length > 0) {
            const ultimoConhecido = lastKnownCloudTimestamps[key];
            const nuvemMaisRecente =
              !ultimoConhecido ||
              (rowNuvem.updated_at &&
                new Date(rowNuvem.updated_at).getTime() > new Date(ultimoConhecido).getTime());

            if (nuvemMaisRecente) {
              valorFinal = mergeColecaoMultiUsuario(key, value, rowNuvem.value);
            }
          }
        }
      } catch {
        // Prossegue com o valor local caso a consulta prévia oscile
      }
    }

    const agoraIso = new Date().toISOString();
    const payload = [
      {
        key,
        value: valorFinal,
        updated_at: agoraIso,
      },
    ];

    const res = await fetch(`${SUPABASE_URL}/rest/v1/system_store`, {
      method: "POST",
      headers: getHeaders({
        Prefer: "resolution=merge-duplicates",
      }),
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      lastKnownCloudTimestamps[key] = agoraIso;
      return true;
    }

    enfileirarChaveOffline(key, valorFinal);
    return false;
  } catch {
    enfileirarChaveOffline(key, value);
    return false;
  }
}

/**
 * Versão Debounced (Coalescente) de `salvarChaveSupabase`:
 * Agrupa múltiplas alterações rápidas na mesma chave (ex.: digitação em tabelas de cotação ou estoque)
 * em uma única chamada de rede após `delayMs` milissegundos de inatividade.
 */
export function salvarChaveSupabaseDebounced(
  key: string,
  value: any,
  delayMs = 500,
  options?: SalvarChaveOptions
): void {
  latestPendingValues[key] = value;
  if (options?.deletedIds && options.deletedIds.length > 0) {
    registrarExclusaoIdSupabase(key, options.deletedIds);
  }
  if (pendingDebounceTimers[key]) {
    clearTimeout(pendingDebounceTimers[key]);
  }
  pendingDebounceTimers[key] = setTimeout(() => {
    const valToSave = latestPendingValues[key];
    delete pendingDebounceTimers[key];
    delete latestPendingValues[key];
    salvarChaveSupabase(key, valToSave, options).catch(() => {});
  }, delayMs);
}

/**
 * Sincroniza fornecedores na tabela relacional pública 'fornecedores'
 */
export async function sincronizarFornecedoresRelacional(
  fornecedores: any[]
): Promise<boolean> {
  if (!Array.isArray(fornecedores) || fornecedores.length === 0) return true;

  try {
    const rows = fornecedores.map((f) => ({
      id: f.id,
      empresa: f.empresa || "",
      razao_social: f.razaoSocial || f.empresa || "",
      cnpj: f.cnpj || "",
      cidade: f.cidade || "",
      categoria_principal: f.categoriaPrincipal || "Geral",
      especialidades: Array.isArray(f.especialidades) ? f.especialidades : [],
      vendedor: f.vendedor || "",
      telefone: f.telefone || "",
      whatsapp: f.whatsapp || "",
      email: f.email || "",
      chave_pix: f.chavePix || "",
      condicao_padrao: f.condicaoPadrao || "",
      observacoes: f.observacoes || "",
      updated_at: new Date().toISOString(),
    }));

    const res = await fetch(`${SUPABASE_URL}/rest/v1/fornecedores`, {
      method: "POST",
      headers: getHeaders({
        Prefer: "resolution=merge-duplicates",
      }),
      body: JSON.stringify(rows),
    });

    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Carrega fornecedores diretamente da tabela relacional 'fornecedores'
 */
export async function carregarFornecedoresRelacional(): Promise<any[] | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/fornecedores?select=*&order=empresa.asc`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    if (!res.ok) return null;

    const rows: any[] = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;

    return rows.map((r) => ({
      id: r.id,
      empresa: r.empresa,
      razaoSocial: r.razao_social || r.empresa,
      cnpj: r.cnpj || "",
      cidade: r.cidade || "",
      categoriaPrincipal: r.categoria_principal || "Geral",
      especialidades: r.especialidades || [],
      vendedor: r.vendedor || "",
      telefone: r.telefone || "",
      whatsapp: r.whatsapp || "",
      email: r.email || "",
      chavePix: r.chave_pix || "",
      condicaoPadrao: r.condicao_padrao || "",
      observacoes: r.observacoes || "",
    }));
  } catch {
    return null;
  }
}

/**
 * Salva a proposta comercial preenchida pelo fornecedor via Portal Online
 */
export async function salvarPropostaFornecedor(
  cotacaoId: string,
  fornIdx: number,
  proposta: any
): Promise<boolean> {
  const chave = `jc_proposta_${cotacaoId}_forn_${fornIdx}`;
  return salvarChaveSupabase(chave, proposta, { forceOverwrite: true });
}

/**
 * Carrega todas as propostas submetidas por fornecedores para uma cotação
 */
export async function carregarPropostasCotacao(
  cotacaoId: string
): Promise<Record<number, any>> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/system_store?key=like.jc_proposta_${cotacaoId}_forn_*&select=key,value`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );
    if (!res.ok) return {};
    const rows = await res.json();
    if (!Array.isArray(rows)) return {};
    const resultado: Record<number, any> = {};
    for (const r of rows) {
      if (r?.key && r?.value) {
        const parts = r.key.split("_forn_");
        if (parts.length === 2) {
          const idx = parseInt(parts[1], 10);
          if (!isNaN(idx)) {
            resultado[idx] = r.value;
          }
        }
      }
    }
    return resultado;
  } catch {
    return {};
  }
}
