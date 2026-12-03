// ============================================================================
// INTEGRAÇÃO AUTOMÁTICA: GOOGLE SHEETS -> SISTEMA JC BAUER (SUPABASE)
// 100% Gratuito | Pedidos em aberto (SOLICITADO) >= 01/10/2026
// Detecta automaticamente a opção exata da lista suspensa (ex: ORÇANDO / ANALISANDO / EM COTAÇÃO)
// ============================================================================

const CONFIG = {
  SUPABASE_URL: "https://vetuphedvhpvhoassnwz.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_tsBEF9j8kYzaoQvhL-PXXA_ig6kakut",
  STATUS_ENTRADA: "SOLICITADO",
  // Preferência de status após envio (o script detecta automaticamente a grafia exata da sua lista suspensa!)
  STATUS_APOS_ENVIO: "ORÇANDO",
  // Somente pedidos com DATA igual ou posterior a 01/10/2026 (ano, mês 1-12, dia)
  DATA_MINIMA_ANO: 2026,
  DATA_MINIMA_MES: 10,
  DATA_MINIMA_DIA: 1,
  // Abas de anos anteriores são ignoradas automaticamente
  ABAS_IGNORADAS: ["EBENEZER 25", "EFRATA 25"],
  TIMEZONE: "America/Sao_Paulo",
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("JC Bauer Compras")
    .addItem("Enviar Pedidos para Cotação Agora", "enviarPedidosParaCotacaoManual")
    .addItem("Simular Leitura (Ver o que será enviado)", "simularLeituraPedidos")
    .addSeparator()
    .addItem("Ativar Envio Automático (a cada 5 min)", "ativarEnvioAutomatico")
    .addItem("Desativar Envio Automático", "desativarEnvioAutomatico")
    .addSeparator()
    .addItem("Testar Conexão com o Sistema", "testarConexaoJCBauer")
    .addToUi();
}

function simularLeituraPedidos() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getDocumentProperties();
  const enviadosMap = carregarMapaEnviados_(props);
  const coleta = coletarItensElegiveis_(ss, enviadosMap);
  const ui = SpreadsheetApp.getUi();

  if (coleta.itens.length === 0 && coleta.jaEnviadosParaCorrigirStatus.length === 0) {
    ui.alert(
      "Simulação JC Bauer",
      "Nenhum pedido em aberto ('" + CONFIG.STATUS_ENTRADA + "') encontrado a partir de 01/10/2026.\n\n" +
        "• Abas analisadas: " + (coleta.abasLidas.join(", ") || "nenhuma") + "\n" +
        "• Abas antigas ignoradas: " + (coleta.abasIgnoradas.join(", ") || "nenhuma") + "\n" +
        "• Linhas ignoradas por data anterior a 01/10/2026: " + coleta.ignoradosPorData,
      ui.ButtonSet.OK
    );
    return;
  }

  const resumoPorAba = {};
  for (let i = 0; i < coleta.itens.length; i++) {
    const it = coleta.itens[i];
    resumoPorAba[it.sheetName] = (resumoPorAba[it.sheetName] || 0) + 1;
  }

  const linhasResumo = Object.keys(resumoPorAba).map(function (aba) {
    return "• " + aba + ": " + resumoPorAba[aba] + " item(ns) novo(s)";
  });

  ui.alert(
    "Simulação JC Bauer (prontos para envio)",
    "Total de itens novos encontrados (>= 01/10/2026): " +
      coleta.itens.length +
      "\n" +
      (linhasResumo.length > 0 ? "\n" + linhasResumo.join("\n") + "\n" : "") +
      (coleta.jaEnviadosParaCorrigirStatus.length > 0
        ? "\n• Pedidos já enviados antes que terão o status corrigido na planilha: " +
          coleta.jaEnviadosParaCorrigirStatus.length +
          "\n"
        : "") +
      "\n• Abas antigas ignoradas: " +
      (coleta.abasIgnoradas.join(", ") || "nenhuma") +
      "\n• Ignorados por data < 01/10/2026: " +
      coleta.ignoradosPorData,
    ui.ButtonSet.OK
  );
}

function enviarPedidosParaCotacaoManual() {
  const resultado = enviarPedidosParaCotacao(true);
  const ui = SpreadsheetApp.getUi();
  if (resultado.erro) {
    ui.alert("Erro na integração JC Bauer", resultado.erro, ui.ButtonSet.OK);
    return;
  }
  if (resultado.totalItens === 0 && resultado.linhasAtualizadas === 0) {
    ui.alert(
      "JC Bauer Compras",
      "Nenhum pedido novo em aberto encontrado a partir de 01/10/2026 com status '" +
        CONFIG.STATUS_ENTRADA +
        "' e PRODUTO preenchido.",
      ui.ButtonSet.OK
    );
    return;
  }

  let msg =
    "Integração concluída!\n\n" +
    "• Novas solicitações enviadas ao sistema: " + resultado.totalScs + "\n" +
    "• Novos itens enviados para cotação: " + resultado.totalItens + "\n" +
    "• Linhas atualizadas na planilha: " + resultado.linhasAtualizadas +
    (resultado.statusUsado ? " (para '" + resultado.statusUsado + "')" : "");

  if (resultado.avisoValidacao) {
    msg +=
      "\n\nAviso: A lista suspensa da coluna ANALISE não tinha uma opção compatível. Opções encontradas na lista: " +
      (resultado.opcoesDetectadas || "não detectadas");
  }

  ui.alert("JC Bauer Compras", msg, ui.ButtonSet.OK);
}

function enviarPedidosParaCotacao(modoManual) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(15000)) {
    return { totalScs: 0, totalItens: 0, linhasAtualizadas: 0, erro: null };
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const props = PropertiesService.getDocumentProperties();
    const enviadosMap = carregarMapaEnviados_(props);

    const coleta = coletarItensElegiveis_(ss, enviadosMap);
    const itensEncontrados = coleta.itens;
    const paraCorrigirStatus = coleta.jaEnviadosParaCorrigirStatus;

    if (itensEncontrados.length === 0 && paraCorrigirStatus.length === 0) {
      Logger.log("Nenhum pedido novo elegível (>= 01/10/2026).");
      return { totalScs: 0, totalItens: 0, linhasAtualizadas: 0, erro: null };
    }

    let novasScsCount = 0;

    if (itensEncontrados.length > 0) {
      const obrasAtuais = lerChaveSupabase_("jc_bauer_obras_v3") || [];
      const solicitacoesAtuais = lerChaveSupabase_("jc_bauer_solicitacoes_v3") || [];

      const grupos = {};
      const ordemGrupos = [];
      for (let k = 0; k < itensEncontrados.length; k++) {
        const it = itensEncontrados[k];
        const chaveGrupo =
          normalizarTexto_(it.obraNomeLimpo) +
          "|" +
          it.dataAbertura +
          "|" +
          normalizarTexto_(it.solicitante) +
          "|" +
          normalizarTexto_(it.finalidade || "geral");

        if (!grupos[chaveGrupo]) {
          grupos[chaveGrupo] = [];
          ordemGrupos.push(chaveGrupo);
        }
        grupos[chaveGrupo].push(it);
      }

      let obrasAlteradas = false;
      const novasScs = [];
      const agora = new Date();
      const anoAtual = Utilities.formatDate(agora, CONFIG.TIMEZONE, "yyyy");
      const horarioFmt =
        Utilities.formatDate(agora, CONFIG.TIMEZONE, "dd/MM/yyyy") +
        " às " +
        Utilities.formatDate(agora, CONFIG.TIMEZONE, "HH:mm");

      let seqBase = solicitacoesAtuais.length;

      for (let g = 0; g < ordemGrupos.length; g++) {
        const lista = grupos[ordemGrupos[g]];
        const primeiro = lista[0];

        let obra = encontrarObra_(obrasAtuais, primeiro.obraNomeLimpo);
        if (!obra) {
          const slug = normalizarTexto_(primeiro.obraNomeLimpo).replace(/[^a-z0-9]+/g, "-");
          obra = {
            id: "obra-sheets-" + (slug || Date.now()),
            nome: primeiro.obraNomeLimpo,
            sigla: primeiro.obraNomeLimpo.substring(0, 3).toUpperCase(),
            endereco: "Cadastrada via Planilha Google",
            engenheiro: primeiro.solicitante,
          };
          obrasAtuais.push(obra);
          obrasAlteradas = true;
        }

        seqBase++;
        const scTimestamp = Date.now() + g;
        const codigoSc = "SC-" + anoAtual + "-" + String(seqBase).padStart(4, "0");

        const temUrgencia = lista.some(function (x) {
          const p = normalizarTexto_(x.prazo);
          return (
            p.indexOf("urg") !== -1 ||
            p.indexOf("imed") !== -1 ||
            p.indexOf("hoje") !== -1 ||
            p.indexOf("crit") !== -1
          );
        });

        const itensSc = lista.map(function (item, idx) {
          const obsPartes = [];
          if (item.finalidade) obsPartes.push(item.finalidade);
          if (item.prazo && normalizarTexto_(item.prazo) !== "aguardar") {
            obsPartes.push("Prazo: " + item.prazo);
          }
          obsPartes.push("Planilha: " + item.sheetName + " (Linha " + item.rowNumber + ")");

          return {
            id: "it-sheets-" + scTimestamp + "-" + idx,
            codigo: "PLN-" + String(item.rowNumber).padStart(3, "0"),
            descricao: item.produto,
            unidade: item.unidade,
            quantidade: item.quantidade,
            orcamentoUnitario: 0,
            observacaoObra: obsPartes.join(" • "),
          };
        });

        const categoriaFinal = primeiro.finalidade
          ? primeiro.finalidade.substring(0, 48)
          : "Planilha Google (" + primeiro.sheetName + ")";

        novasScs.push({
          id: "sc-sheets-" + scTimestamp,
          codigo: codigoSc,
          obraId: obra.id,
          categoria: categoriaFinal,
          solicitante: primeiro.solicitante,
          solicitanteCargo: "Engenheiro",
          urgencia: temUrgencia ? "Alta" : "Normal",
          dataNecessaria: primeiro.dataNecessaria || "",
          dataAbertura: primeiro.dataAbertura,
          horarioPedido: horarioFmt,
          origemCanteiro: true,
          novoAlertaAdmin: true,
          status: "Enviado / Aguardando Compras",
          itens: itensSc,
          propostas: [],
        });
      }

      if (obrasAlteradas) {
        salvarChaveSupabase_("jc_bauer_obras_v3", obrasAtuais);
      }
      const listaFinalSolicitacoes = novasScs.concat(solicitacoesAtuais);
      salvarChaveSupabase_("jc_bauer_solicitacoes_v3", listaFinalSolicitacoes);
      novasScsCount = novasScs.length;
    }

    // Atualiza coluna ANALISE tanto dos novos quanto dos que já haviam sido enviados mas ainda estavam como SOLICITADO
    const todosParaAtualizarStatus = itensEncontrados.concat(paraCorrigirStatus);
    let linhasAtualizadas = 0;
    let avisoValidacao = false;
    let statusUsado = "";
    let opcoesDetectadas = "";

    for (let m = 0; m < todosParaAtualizarStatus.length; m++) {
      const item = todosParaAtualizarStatus[m];
      enviadosMap[item.assinaturaLinha] = new Date().toISOString();

      try {
        const sh = ss.getSheetByName(item.sheetName);
        if (sh) {
          const celula = sh.getRange(item.rowNumber, item.colAnalise1Based);
          const resolucao = resolverStatusDestino_(celula);
          if (resolucao.opcoes.length > 0 && !opcoesDetectadas) {
            opcoesDetectadas = resolucao.opcoes.join(", ");
          }
          celula.setValue(resolucao.valor);
          statusUsado = resolucao.valor;
          linhasAtualizadas++;
        }
      } catch (errCelula) {
        avisoValidacao = true;
        Logger.log(
          "Aviso de validação na linha " +
            item.rowNumber +
            " (" +
            item.sheetName +
            "): " +
            errCelula.message
        );
      }
    }

    SpreadsheetApp.flush();
    salvarMapaEnviados_(props, enviadosMap);

    return {
      totalScs: novasScsCount,
      totalItens: itensEncontrados.length,
      linhasAtualizadas: linhasAtualizadas,
      statusUsado: statusUsado,
      avisoValidacao: avisoValidacao,
      opcoesDetectadas: opcoesDetectadas,
      erro: null,
    };
  } catch (e) {
    Logger.log("Erro na integração JC Bauer: " + e.message);
    return { totalScs: 0, totalItens: 0, linhasAtualizadas: 0, erro: e.message };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Lê a validação de dados (lista suspensa) da própria célula ANALISE e escolhe a grafia exata aceita
 * (ex.: "ORÇANDO", "ORÇANDO / ANALISANDO", "ANALISANDO", "EM COTAÇÃO", etc.)
 */
function resolverStatusDestino_(celula) {
  let opcoes = [];
  try {
    const rule = celula.getDataValidation();
    if (rule) {
      const tipo = rule.getCriteriaType();
      const args = rule.getCriteriaValues();
      if (tipo === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST && Array.isArray(args[0])) {
        opcoes = args[0].map(function (v) { return String(v || "").trim(); }).filter(Boolean);
      } else if (tipo === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE && args[0]) {
        const vals = args[0].getValues();
        for (let r = 0; r < vals.length; r++) {
          for (let c = 0; c < vals[r].length; c++) {
            const s = String(vals[r][c] || "").trim();
            if (s) opcoes.push(s);
          }
        }
      }
    }
  } catch (e) {
    // Segue com padrão caso não haja validação
  }

  if (opcoes.length === 0) {
    return { valor: CONFIG.STATUS_APOS_ENVIO, opcoes: [] };
  }

  // 1. Busca exata por prioridade
  const prioridades = [
    CONFIG.STATUS_APOS_ENVIO,
    "ORÇANDO",
    "ORCANDO",
    "ORÇANDO E ANALISANDO",
    "ORÇANDO / ANALISANDO",
    "ANALISANDO",
    "EM ANÁLISE",
    "EM ANALISE",
    "EM COTAÇÃO",
    "EM COTACAO",
    "COTAÇÃO",
    "COTACAO",
    "ORÇAMENTO",
    "ORCAMENTO",
  ];

  for (let p = 0; p < prioridades.length; p++) {
    const alvo = normalizarTexto_(prioridades[p]);
    for (let i = 0; i < opcoes.length; i++) {
      if (normalizarTexto_(opcoes[i]) === alvo) {
        return { valor: opcoes[i], opcoes: opcoes };
      }
    }
  }

  // 2. Busca parcial (qualquer opção que contenha "orcand", "orcament", "cotac" ou "analis")
  for (let i = 0; i < opcoes.length; i++) {
    const norm = normalizarTexto_(opcoes[i]);
    if (
      norm.indexOf("orcand") !== -1 ||
      norm.indexOf("orcament") !== -1 ||
      norm.indexOf("cotac") !== -1 ||
      norm.indexOf("analis") !== -1
    ) {
      return { valor: opcoes[i], opcoes: opcoes };
    }
  }

  return { valor: CONFIG.STATUS_APOS_ENVIO, opcoes: opcoes };
}

function coletarItensElegiveis_(ss, enviadosMap) {
  const sheets = ss.getSheets();
  const dataMinimaMs = new Date(
    CONFIG.DATA_MINIMA_ANO,
    CONFIG.DATA_MINIMA_MES - 1,
    CONFIG.DATA_MINIMA_DIA,
    0,
    0,
    0
  ).getTime();

  const itens = [];
  const jaEnviadosParaCorrigirStatus = [];
  const abasLidas = [];
  const abasIgnoradas = [];
  let ignoradosPorData = 0;

  for (let s = 0; s < sheets.length; s++) {
    const sheet = sheets[s];
    const nomeAba = sheet.getName();

    if (sheet.isSheetHidden()) continue;

    if (ehAbaIgnoradaOuAntiga_(nomeAba)) {
      abasIgnoradas.push(nomeAba);
      continue;
    }

    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 4 || lastCol < 6) continue;

    const data = sheet.getRange(1, 1, lastRow, Math.min(lastCol, 15)).getValues();
    const mapaCol = detectarCabecalho_(data);
    if (!mapaCol) continue;

    abasLidas.push(nomeAba);

    for (let i = mapaCol.headerRowIndex + 1; i < data.length; i++) {
      const row = data[i];
      const statusCell = normalizarTexto_(row[mapaCol.analise]);
      const produto = String(row[mapaCol.produto] || "").trim();

      if (statusCell !== normalizarTexto_(CONFIG.STATUS_ENTRADA)) continue;
      if (!produto) continue;

      const dataBruta = row[mapaCol.data];
      const dataObj = parseDataPedido_(dataBruta);
      if (dataObj) {
        const dataLinhaMs = new Date(
          dataObj.getFullYear(),
          dataObj.getMonth(),
          dataObj.getDate(),
          0,
          0,
          0
        ).getTime();
        if (dataLinhaMs < dataMinimaMs) {
          ignoradosPorData++;
          continue;
        }
      } else if (String(dataBruta || "").trim() !== "") {
        ignoradosPorData++;
        continue;
      }

      const rowNumber = i + 1;
      const quantidade = parseNumero_(row[mapaCol.qtd], 1);
      const unidade = String(row[mapaCol.un] || "UN").trim().toUpperCase() || "UN";
      const solicitante = String(row[mapaCol.solicitante] || "").trim() || "Equipe de Obra";
      const finalidade = String(row[mapaCol.finalidade] || "").trim();
      const prazo = String(row[mapaCol.prazo] || "").trim();
      const dataAbertura = dataObj ? formatarDataBR_(dataObj) : formatarDataBR_(new Date());
      const dataNecessaria = mapaCol.dataChegar !== -1 ? formatarDataBR_(row[mapaCol.dataChegar]) : "";

      const assinaturaLinha =
        nomeAba + "|" + rowNumber + "|" + normalizarTexto_(produto) + "|" + quantidade;

      const registro = {
        sheetName: nomeAba,
        rowNumber: rowNumber,
        colAnalise1Based: mapaCol.analise + 1,
        assinaturaLinha: assinaturaLinha,
        obraNomeLimpo: limparNomeObra_(nomeAba),
        prazo: prazo,
        dataAbertura: dataAbertura,
        solicitante: solicitante,
        produto: produto,
        quantidade: quantidade,
        unidade: unidade,
        finalidade: finalidade,
        dataNecessaria: dataNecessaria,
      };

      if (enviadosMap[assinaturaLinha]) {
        // Já foi enviado ao sistema antes, mas ainda está como SOLICITADO na planilha: corrige só o status sem duplicar!
        jaEnviadosParaCorrigirStatus.push(registro);
        continue;
      }

      itens.push(registro);
    }
  }

  return {
    itens: itens,
    jaEnviadosParaCorrigirStatus: jaEnviadosParaCorrigirStatus,
    abasLidas: abasLidas,
    abasIgnoradas: abasIgnoradas,
    ignoradosPorData: ignoradosPorData,
  };
}

function ehAbaIgnoradaOuAntiga_(nomeAba) {
  const norm = normalizarTexto_(nomeAba);
  for (let i = 0; i < CONFIG.ABAS_IGNORADAS.length; i++) {
    if (normalizarTexto_(CONFIG.ABAS_IGNORADAS[i]) === norm) return true;
  }
  const match4 = norm.match(/\b(20\d{2})\b/);
  if (match4 && parseInt(match4[1], 10) < CONFIG.DATA_MINIMA_ANO) {
    return true;
  }
  const match2 = norm.match(/(?:^|\s|[-_])(\d{2})$/);
  if (match2) {
    const ano2 = 2000 + parseInt(match2[1], 10);
    if (ano2 < CONFIG.DATA_MINIMA_ANO) return true;
  }
  return false;
}

function parseDataPedido_(val) {
  if (!val) return null;
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return val;
  }
  const str = String(val).trim();
  if (!str) return null;

  const br = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (br) {
    const dia = parseInt(br[1], 10);
    const mes = parseInt(br[2], 10);
    let ano = parseInt(br[3], 10);
    if (ano < 100) ano += 2000;
    const d = new Date(ano, mes - 1, dia);
    if (!isNaN(d.getTime())) return d;
  }

  const iso = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (iso) {
    const d = new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
    if (!isNaN(d.getTime())) return d;
  }

  return null;
}

function ativarEnvioAutomatico() {
  desativarEnvioAutomatico(true);
  ScriptApp.newTrigger("enviarPedidosParaCotacao")
    .timeBased()
    .everyMinutes(5)
    .create();

  SpreadsheetApp.getUi().alert(
    "Automação Ativada!",
    "A planilha agora verifica automaticamente novos pedidos em aberto (>= 01/10/2026) a cada 5 minutos e envia para o JC Bauer.",
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function desativarEnvioAutomatico(silencioso) {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "enviarPedidosParaCotacao") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  if (!silencioso) {
    SpreadsheetApp.getUi().alert(
      "Automação Desativada",
      "O envio automático foi pausado. Você ainda pode enviar manualmente pelo menu.",
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  }
}

function testarConexaoJCBauer() {
  const ui = SpreadsheetApp.getUi();
  try {
    const obras = lerChaveSupabase_("jc_bauer_obras_v3") || [];
    const scs = lerChaveSupabase_("jc_bauer_solicitacoes_v3") || [];
    ui.alert(
      "Conexão OK!",
      "Planilha conectada com sucesso ao sistema JC Bauer!\n\n" +
        "• Obras no sistema: " + obras.length + "\n" +
        "• Solicitações registradas: " + scs.length,
      ui.ButtonSet.OK
    );
  } catch (e) {
    ui.alert("Falha na Conexão", "Não foi possível conectar: " + e.message, ui.ButtonSet.OK);
  }
}

function lerChaveSupabase_(key) {
  const url =
    CONFIG.SUPABASE_URL +
    "/rest/v1/system_store?key=eq." +
    encodeURIComponent(key) +
    "&select=value";

  const res = UrlFetchApp.fetch(url, {
    method: "get",
    headers: {
      apikey: CONFIG.SUPABASE_ANON_KEY,
      Authorization: "Bearer " + CONFIG.SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
    },
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() < 200 || res.getResponseCode() >= 300) {
    throw new Error("Erro ao ler Supabase (HTTP " + res.getResponseCode() + "): " + res.getContentText());
  }

  const rows = JSON.parse(res.getContentText());
  if (Array.isArray(rows) && rows.length > 0 && Array.isArray(rows[0].value)) {
    return rows[0].value;
  }
  return [];
}

function salvarChaveSupabase_(key, value) {
  const url = CONFIG.SUPABASE_URL + "/rest/v1/system_store";
  const payload = [
    {
      key: key,
      value: value,
      updated_at: new Date().toISOString(),
    },
  ];

  const res = UrlFetchApp.fetch(url, {
    method: "post",
    headers: {
      apikey: CONFIG.SUPABASE_ANON_KEY,
      Authorization: "Bearer " + CONFIG.SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() < 200 || res.getResponseCode() >= 300) {
    throw new Error("Erro ao salvar no Supabase (HTTP " + res.getResponseCode() + "): " + res.getContentText());
  }
}

function detectarCabecalho_(data) {
  const limite = Math.min(data.length, 6);
  for (let r = 0; r < limite; r++) {
    const row = data[r];
    let colAnalise = -1;
    let colProduto = -1;
    let colPrazo = -1;
    let colData = -1;
    let colSolicitante = -1;
    let colQtd = -1;
    let colUn = -1;
    let colFinalidade = -1;
    let colDataChegar = -1;

    for (let c = 0; c < row.length; c++) {
      const h = normalizarTexto_(row[c]);
      if (h === "analise") colAnalise = c;
      else if (h === "produto" || h === "material" || h === "descricao") colProduto = c;
      else if (h === "prazo") colPrazo = c;
      else if (h === "data") colData = c;
      else if (h === "solicitante") colSolicitante = c;
      else if (h === "qtd" || h === "qtde" || h === "quantidade") colQtd = c;
      else if (h === "un" || h === "und" || h === "unidade") colUn = c;
      else if (h === "finalidade" || h === "observacao") colFinalidade = c;
      else if (h.indexOf("chegar") !== -1) colDataChegar = c;
    }

    if (colAnalise !== -1 && colProduto !== -1) {
      return {
        headerRowIndex: r,
        prazo: colPrazo !== -1 ? colPrazo : 1,
        analise: colAnalise,
        data: colData !== -1 ? colData : 3,
        solicitante: colSolicitante !== -1 ? colSolicitante : 4,
        produto: colProduto,
        qtd: colQtd !== -1 ? colQtd : 6,
        un: colUn !== -1 ? colUn : 7,
        finalidade: colFinalidade !== -1 ? colFinalidade : 8,
        dataChegar: colDataChegar,
      };
    }
  }
  return null;
}

function normalizarTexto_(val) {
  return String(val || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function limparNomeObra_(nomeAba) {
  const limpo = String(nomeAba || "")
    .replace(/\b20\d{2}\b/g, "")
    .replace(/\b\d{2}\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return limpo || String(nomeAba || "Obra");
}

function encontrarObra_(obras, nomeProcurado) {
  const alvo = normalizarTexto_(nomeProcurado);
  const aliases = {
    efrata: "enfrata",
    enfrata: "efrata",
  };
  const alvoAlt = aliases[alvo] || "";

  for (let i = 0; i < obras.length; i++) {
    const o = obras[i];
    if (!o) continue;
    const nome = normalizarTexto_(o.nome);
    const sigla = normalizarTexto_(o.sigla);
    if (
      nome === alvo ||
      sigla === alvo ||
      nome.indexOf(alvo) !== -1 ||
      alvo.indexOf(nome) !== -1 ||
      (alvoAlt && (nome === alvoAlt || nome.indexOf(alvoAlt) !== -1))
    ) {
      return o;
    }
  }
  return null;
}

function parseNumero_(val, padrao) {
  if (typeof val === "number" && !isNaN(val) && val > 0) return val;
  const limpo = String(val || "").replace(/\./g, "").replace(",", ".").trim();
  const num = parseFloat(limpo);
  return !isNaN(num) && num > 0 ? num : padrao;
}

function formatarDataBR_(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, "dd/MM/yyyy");
  }
  const str = String(val).trim();
  if (!str) return "";
  return str;
}

function carregarMapaEnviados_(props) {
  try {
    const raw = props.getProperty("JC_BAUER_ENVIADOS_V1");
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function salvarMapaEnviados_(props, mapa) {
  const chaves = Object.keys(mapa);
  if (chaves.length > 400) {
    const excesso = chaves.length - 400;
    for (let i = 0; i < excesso; i++) {
      delete mapa[chaves[i]];
    }
  }
  props.setProperty("JC_BAUER_ENVIADOS_V1", JSON.stringify(mapa));
}
