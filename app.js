/**
 * Lei Seca no Bolso — Lógica Principal (Vanilla JS, Zero Dependências)
 * Foco: estudo mobile-first com uma mão, Modo Lacuna, persistência offline.
 */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    PROGRESS: 'leiseca_progresso_v1',
    PREFS: 'leiseca_prefs_v1'
  };

  const VALID_STATUSES = new Set(['nao_visto', 'dificil', 'dominado']);

  const STATUS_LABELS = {
    nao_visto: 'Não visto',
    dificil: 'Esqueço fácil',
    dominado: 'Dominado'
  };

  // Escala de tamanhos de fonte para leitura (15px a 22px)
  const FONT_SIZES_REM = [0.9375, 1.03125, 1.125, 1.25, 1.375];
  const DEFAULT_FONT_STEP = 2;

  /**
   * Expressão regular Unicode para o "Modo Lacuna":
   * 1. Intervalos de penas e prazos (ex: "dois a oito anos", "1 (um) a 4 (quatro) anos", "seis meses a dois anos")
   * 2. Prazos e quantidades isoladas (ex: "5 dias", "15 dias", "30 (trinta) dias", "2 (dois) anos")
   * 3. Frações numéricas e por extenso (ex: "1/3 (um terço)", "sexta parte", "terça parte", "metade", "dobro")
   * 4. Espécies de pena e cumulatividade de multa ("reclusão", "detenção", "e multa", "ou multa", "além da multa")
   * 5. Termos-chave de pegadinhas de banca (salvo, exceto, vedado, obrigatório, sempre, nunca, juiz, escrivão, de ofício, culposo, etc.)
   */
  const NUM_EXTENSO = '(?:um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|dezessete|dezoito|dezenove|vinte(?:\\s+e\\s+um|\\s+e\\s+cinco)?|trinta|quarenta(?:\\s+e\\s+oito)?|cinquenta|cinqüenta|sessenta|setenta(?:\\s+e\\s+duas)?|oitenta|noventa|cem|cento\\s+e\\s+oitenta|duzentos|mil)';
  const NUM_TOKEN = `(?:\\d+(?:\\s*\\([^)\\n]{1,35}\\))?|${NUM_EXTENSO})`;
  const UNIDADE_TEMPO = '(?:dias?\\s+úteis|dias?\\s+corridos|dias?|meses|mês|anos?|horas?|minutos?|salários?-mínimos?|vezes|por\\s+cento|%|testemunhas?|jurados?|peritos?|recusas?|empregados?)';

  const LACUNA_REGEX = new RegExp(
    '(?<![\\p{L}\\p{N}\\/])(' +
      `${NUM_TOKEN}\\s+${UNIDADE_TEMPO}\\s+a\\s+${NUM_TOKEN}\\s+${UNIDADE_TEMPO}` +
      `|${NUM_TOKEN}\\s+a\\s+${NUM_TOKEN}\\s+${UNIDADE_TEMPO}` +
      `|${NUM_TOKEN}\\s+${UNIDADE_TEMPO}` +
      '|\\d+\\s*\\([\\p{L}\\s]{2,30}\\)' +
      '|[1-9]\\/(?:[2-9]|10|12)(?:\\s*\\([^)\\n]{1,25}\\))?(?![\\/\\d])' +
      '|(?:primeiro|segundo|terceiro|quarto|\\d+[º°])\\s+grau' +
      '|arts\\.\\s*\\d+\\s+a\\s+\\d+' +
      '|um\\s+terço\\s+até\\s+a\\s+metade|sexta\\s+parte|terça\\s+parte|três\\s+quintos|um\\s+terço|dois\\s+terços|três\\s+quartos|metade|em\\s+dobro|dobro|triplo' +
      '|no\\s+mínimo|no\\s+máximo|pelo\\s+menos' +
      '|reclusão|detenção|(?:e|ou|além\\s+da)\\s+multa' +
      '|habeas\\s+corpus|habeas\\s+data|mandado\\s+de\\s+segurança(?:\\s+coletivo)?|mandado\\s+de\\s+injunção|ação\\s+popular' +
      '|inafiançáve(?:l|is)|imprescritíve(?:l|is)|insuscetíve(?:l|is)\\s+de\\s+graça\\s+ou\\s+anistia|brasileiros?\\s+natos?|naturalizados?|cargos?\\s+em\\s+comissão|funç(?:ão|ões)\\s+de\\s+confiança|maioria\\s+absoluta|compatibilidade\\s+de\\s+horários|Capital\\s+Federal|renda\\s+básica\\s+familiar|necessidades\\s+inadiáveis\\s+da\\s+comunidade|discussão\\s+e\\s+deliberação|as\\s+armas\\s+e\\s+o\\s+selo\\s+nacionais' +
      '|carta\\s+de\\s+ordem|carta\\s+arbitral|carta\\s+rogatória|carta\\s+precatória|carta\\s+testemunhável|agravo\\s+de\\s+instrumento|agravo\\s+interno|embargos\\s+de\\s+declaração|recurso\\s+em\\s+sentido\\s+estrito|recurso\\s+especial|recurso\\s+extraordinário|remessa\\s+necessária|apelação' +
      '|tutela\\s+provisória|tutela\\s+de\\s+urgência|tutela\\s+d[ae]\\s+evidência|efeito\\s+suspensivo|trânsito\\s+em\\s+julgado|homologação\\s+judicial|julgamento\\s+colegiado' +
      '|absolvição\\s+sumária|impronúncia|pronúncia|por\\s+hora\\s+certa|hora\\s+certa|por\\s+edital|por\\s+mandado|por\\s+intermédio\\s+do\\s+chefe|pessoalmente|procedimento\\s+(?:ordinário|sumário|sumaríssimo)' +
      '|Ministério\\s+Público|Defensoria\\s+Pública|Advocacia\\s+Pública|Fazenda\\s+Pública|Conselho\\s+Nacional\\s+de\\s+Justiça|chefe\\s+de\\s+secretaria|oficia(?:l|is)\\s+de\\s+justiça|governador(?:es|a)?' +
      '|de\\s+ofício|sentença\\s+irrecorrível|sem\\s+remuneração|supletivamente|subsidiariamente|gratuitamente|culposamente|culpos[oa]s?|salvo|excetuando-se|excetuad[oa]s?|exceto|exceção|ressalvad[oa]s?|vedad[oa]s?|proibid[oa]s?|vedar|não\\s+poder(?:á|ão)|nenhum(?:a)?|obrigatóri[oa]s?|obrigatoriamente|facultativ[oa]s?|facultad[oa]s?|sempre|nunca|jamais|somente|apenas|exclusivamente|independentemente|independerá|ju[ií]z(?:a|es)?|escriv(?:ão|ã|ães)' +
    ')(?![\\p{L}\\p{N}])',
    'giu'
  );

  // Ícones SVG inline para alternância de tema
  const ICONS = {
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>'
  };

  // Estado central da aplicação
  const state = {
    materias: [], // [{ arquivo, materia, sigla, artigos: [...] }]
    todosArtigos: [], // Lista achatada enriquecida com { ...artigo, materiaNome, sigla }
    progresso: {}, // { [artigoId]: 'nao_visto' | 'dificil' | 'dominado' }
    prefs: {
      theme: 'auto', // 'auto' | 'light' | 'dark'
      fontStep: DEFAULT_FONT_STEP,
      modoLacuna: false
    },
    sessao: {
      ativa: false,
      tipo: 'materia', // 'materia' | 'tiro_rapido'
      titulo: '',
      fila: [], // Array de objetos artigo
      indiceAtual: 0
    },
    sheetFilter: 'todos',
    toastTimer: null
  };

  // Referências de DOM cacheadas
  const dom = {};

  function cacheDom() {
    dom.viewHome = document.getElementById('view-home');
    dom.viewReader = document.getElementById('view-reader');
    dom.thumbDock = document.getElementById('thumb-dock');
    dom.metaThemeColor = document.getElementById('meta-theme-color');

    // Home
    dom.btnThemeHome = document.getElementById('btn-theme-home');
    dom.overallCount = document.getElementById('overall-count');
    dom.overallPercent = document.getElementById('overall-percent');
    dom.overallProgressbar = document.getElementById('overall-progressbar');
    dom.overallFillMastered = document.getElementById('overall-fill-mastered');
    dom.overallFillHard = document.getElementById('overall-fill-hard');
    dom.countDominado = document.getElementById('count-dominado');
    dom.countDificil = document.getElementById('count-dificil');
    dom.countNaoVisto = document.getElementById('count-nao-visto');
    dom.btnTiroRapido = document.getElementById('btn-tiro-rapido');
    dom.materiasCount = document.getElementById('materias-count');
    dom.materiasList = document.getElementById('materias-list');
    dom.btnExportar = document.getElementById('btn-exportar');
    dom.btnImportar = document.getElementById('btn-importar');
    dom.inputImportar = document.getElementById('input-importar');

    // Reader
    dom.btnVoltar = document.getElementById('btn-voltar');
    dom.btnFontDecrease = document.getElementById('btn-font-decrease');
    dom.btnFontIncrease = document.getElementById('btn-font-increase');
    dom.btnThemeReader = document.getElementById('btn-theme-reader');
    dom.toggleLacuna = document.getElementById('toggle-lacuna');
    dom.lacunaSub = document.getElementById('lacuna-sub');
    dom.btnResetLacunas = document.getElementById('btn-reset-lacunas');
    dom.readerSigla = document.getElementById('reader-sigla');
    dom.readerSessionMode = document.getElementById('reader-session-mode');
    dom.readerStatusBadge = document.getElementById('reader-status-badge');
    dom.artigoNumero = document.getElementById('artigo-numero');
    dom.artigoAssunto = document.getElementById('artigo-assunto');
    dom.artigoTexto = document.getElementById('artigo-texto');
    dom.btnAccordion = document.getElementById('btn-accordion');
    dom.accordionPanel = document.getElementById('accordion-panel');
    dom.artigoComentario = document.getElementById('artigo-comentario');
    dom.artigoPegadinha = document.getElementById('artigo-pegadinha');
    dom.sequenceEndCard = document.getElementById('sequence-end-card');
    dom.sequenceEndText = document.getElementById('sequence-end-text');
    dom.btnConcluirSequencia = document.getElementById('btn-concluir-sequencia');

    // Thumb Dock
    dom.btnStatusNaoVisto = document.getElementById('btn-status-nao_visto');
    dom.btnStatusDificil = document.getElementById('btn-status-dificil');
    dom.btnStatusDominado = document.getElementById('btn-status-dominado');
    dom.btnAnterior = document.getElementById('btn-anterior');
    dom.btnProximo = document.getElementById('btn-proximo');
    dom.btnIndiceSequencia = document.getElementById('btn-indice-sequencia');
    dom.dockPosicao = document.getElementById('dock-posicao');

    // Bottom Sheet & Toast
    dom.sheetBackdrop = document.getElementById('sheet-backdrop');
    dom.sheetTitle = document.getElementById('sheet-title');
    dom.sheetSearch = document.getElementById('sheet-search');
    dom.sheetFilterChips = document.querySelectorAll('.sheet-filter-chip');
    dom.sheetList = document.getElementById('sheet-list');
    dom.btnFecharSheet = document.getElementById('btn-fechar-sheet');
    dom.toast = document.getElementById('toast');
  }

  /* ========================================================================
     Persistência (localStorage)
     ======================================================================== */

  function carregarEstadoLocal() {
    try {
      const rawProg = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      if (rawProg) {
        const parsed = JSON.parse(rawProg);
        if (parsed && typeof parsed === 'object') {
          const limpo = {};
          for (const [id, st] of Object.entries(parsed)) {
            if (VALID_STATUSES.has(st)) {
              limpo[id] = st;
            }
          }
          state.progresso = limpo;
        }
      }
    } catch (err) {
      console.warn('Não foi possível ler o progresso salvo:', err);
    }

    try {
      const rawPrefs = localStorage.getItem(STORAGE_KEYS.PREFS);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs);
        if (parsed && typeof parsed === 'object') {
          if (['auto', 'light', 'dark'].includes(parsed.theme)) {
            state.prefs.theme = parsed.theme;
          }
          if (
            Number.isInteger(parsed.fontStep) &&
            parsed.fontStep >= 0 &&
            parsed.fontStep < FONT_SIZES_REM.length
          ) {
            state.prefs.fontStep = parsed.fontStep;
          }
          if (typeof parsed.modoLacuna === 'boolean') {
            state.prefs.modoLacuna = parsed.modoLacuna;
          }
        }
      }
    } catch (err) {
      console.warn('Não foi possível ler as preferências salvas:', err);
    }
  }

  function salvarProgressoLocal() {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(state.progresso));
    } catch (err) {
      mostrarToast('Erro ao salvar no armazenamento local.');
    }
  }

  function salvarPrefsLocal() {
    try {
      localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(state.prefs));
    } catch (err) {
      console.warn('Erro ao salvar preferências:', err);
    }
  }

  function obterStatusArtigo(id) {
    const st = state.progresso[id];
    return VALID_STATUSES.has(st) ? st : 'nao_visto';
  }

  function definirStatusArtigo(id, novoStatus) {
    if (!VALID_STATUSES.has(novoStatus)) return;
    if (novoStatus === 'nao_visto') {
      delete state.progresso[id];
    } else {
      state.progresso[id] = novoStatus;
    }
    salvarProgressoLocal();
  }

  function migrarProgressoArtigosFatiados(todosArtigos) {
    const idsAtuais = new Set(todosArtigos.map((a) => a.id));
    let alterou = false;

    for (const [idAntigo, st] of Object.entries({ ...state.progresso })) {
      if (idsAtuais.has(idAntigo)) continue;
      const prefixo = `${idAntigo}-`;
      const fatias = todosArtigos.filter(
        (a) => a.id.startsWith(prefixo) && /^\d+$/.test(a.id.slice(prefixo.length))
      );
      if (fatias.length > 0) {
        fatias.forEach((f) => {
          if (!state.progresso[f.id]) {
            state.progresso[f.id] = st;
          }
        });
        delete state.progresso[idAntigo];
        alterou = true;
      }
    }

    if (alterou) {
      salvarProgressoLocal();
    }
  }

  /* ========================================================================
     Tema Claro / Escuro Nativo & Tamanho da Fonte
     ======================================================================== */

  function obterTemaEfetivo() {
    if (state.prefs.theme === 'dark' || state.prefs.theme === 'light') {
      return state.prefs.theme;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function aplicarTema() {
    const root = document.documentElement;
    if (state.prefs.theme === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', state.prefs.theme);
    }

    const efetivo = obterTemaEfetivo();
    if (dom.metaThemeColor) {
      dom.metaThemeColor.setAttribute('content', efetivo === 'dark' ? '#10141c' : '#f8f5ef');
    }

    const iconeAlvo = efetivo === 'dark' ? ICONS.sun : ICONS.moon;
    const rotuloAlvo = efetivo === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro';

    document.querySelectorAll('.theme-icon-slot').forEach((slot) => {
      slot.innerHTML = iconeAlvo;
    });
    [dom.btnThemeHome, dom.btnThemeReader].forEach((btn) => {
      if (btn) {
        btn.setAttribute('aria-label', rotuloAlvo);
        btn.setAttribute('title', rotuloAlvo);
      }
    });
  }

  function alternarTema() {
    const atual = obterTemaEfetivo();
    state.prefs.theme = atual === 'dark' ? 'light' : 'dark';
    salvarPrefsLocal();
    aplicarTema();
  }

  function aplicarTamanhoFonte() {
    const step = state.prefs.fontStep;
    const rem = FONT_SIZES_REM[step] || FONT_SIZES_REM[DEFAULT_FONT_STEP];
    document.documentElement.style.setProperty('--reader-font-size', `${rem}rem`);

    if (dom.btnFontDecrease) {
      dom.btnFontDecrease.disabled = step <= 0;
    }
    if (dom.btnFontIncrease) {
      dom.btnFontIncrease.disabled = step >= FONT_SIZES_REM.length - 1;
    }
  }

  function alterarTamanhoFonte(delta) {
    const novo = state.prefs.fontStep + delta;
    if (novo < 0 || novo >= FONT_SIZES_REM.length) return;
    state.prefs.fontStep = novo;
    salvarPrefsLocal();
    aplicarTamanhoFonte();
  }

  /* ========================================================================
     Carregamento dos Arquivos JSON (/dados/indice.json -> /dados/*.json)
     ======================================================================== */

  function extrairListaArquivos(indiceData) {
    let bruta = [];
    if (Array.isArray(indiceData)) {
      bruta = indiceData;
    } else if (indiceData && typeof indiceData === 'object') {
      bruta = indiceData.arquivos || indiceData.materias || [];
    }

    return bruta
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          return String(item.arquivo || item.path || item.url || '').trim();
        }
        return '';
      })
      .filter(Boolean)
      .map((caminho) => {
        const limpo = caminho.replace(/^\.?\//, '');
        return limpo.startsWith('dados/') ? limpo : `dados/${limpo}`;
      });
  }

  async function carregarDados() {
    try {
      const respIndice = await fetch('dados/indice.json');
      if (!respIndice.ok) {
        throw new Error(`HTTP ${respIndice.status} ao buscar dados/indice.json`);
      }
      const indiceJson = await respIndice.json();
      const caminhos = extrairListaArquivos(indiceJson);

      if (caminhos.length === 0) {
        renderizarEstadoVazio('Nenhum arquivo listado em dados/indice.json.');
        return;
      }

      const resultados = await Promise.allSettled(
        caminhos.map(async (url) => {
          const resp = await fetch(url);
          if (!resp.ok) throw new Error(`${url} (${resp.status})`);
          const json = await resp.json();
          return { url, json };
        })
      );

      const materiasCarregadas = [];
      const todosArtigos = [];
      const falhas = [];

      resultados.forEach((res, idx) => {
        if (res.status !== 'fulfilled') {
          falhas.push(caminhos[idx]);
          return;
        }

        const { url, json } = res.value;
        if (!json || !Array.isArray(json.artigos)) {
          falhas.push(url);
          return;
        }

        const nomeMateria = String(json.materia || 'Matéria').trim();
        const sigla = String(json.sigla || 'LEI').trim();

        const artigosNormalizados = json.artigos
          .filter((a) => a && a.id && a.texto)
          .map((art) => ({
            id: String(art.id).trim(),
            numero: String(art.numero || '').trim(),
            assunto: String(art.assunto || '').trim(),
            texto: String(art.texto || '').trim(),
            comentario: String(art.comentario || '').trim(),
            pegadinha: String(art.pegadinha || '').trim(),
            materiaNome: nomeMateria,
            sigla
          }));

        materiasCarregadas.push({
          arquivo: url,
          materia: nomeMateria,
          sigla,
          artigos: artigosNormalizados
        });

        todosArtigos.push(...artigosNormalizados);
      });

      state.materias = materiasCarregadas;
      state.todosArtigos = todosArtigos;
      migrarProgressoArtigosFatiados(todosArtigos);

      renderizarHome();

      if (falhas.length > 0) {
        mostrarToast(`Aviso: falha ao ler ${falhas.join(', ')}`);
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      renderizarEstadoVazio(
        'Não foi possível carregar dados/indice.json. Verifique os arquivos na pasta /dados.'
      );
    }
  }

  function renderizarEstadoVazio(mensagem) {
    dom.materiasList.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.textContent = mensagem;
    dom.materiasList.appendChild(div);
    dom.materiasCount.textContent = '0 matérias';
    dom.btnTiroRapido.disabled = true;
  }

  /* ========================================================================
     Tela 1: Renderização da Tela Inicial
     ======================================================================== */

  function renderizarHome() {
    const total = state.todosArtigos.length;
    let dominados = 0;
    let dificeis = 0;
    let naoVistos = 0;

    state.todosArtigos.forEach((art) => {
      const st = obterStatusArtigo(art.id);
      if (st === 'dominado') dominados += 1;
      else if (st === 'dificil') dificeis += 1;
      else naoVistos += 1;
    });

    const pctDominado = total > 0 ? Math.round((dominados / total) * 100) : 0;
    const pctDominadoExato = total > 0 ? (dominados / total) * 100 : 0;
    const pctDificilExato = total > 0 ? (dificeis / total) * 100 : 0;

    dom.overallCount.textContent = `${dominados}/${total} artigos`;
    dom.overallPercent.textContent = `${pctDominado}%`;
    dom.overallProgressbar.setAttribute('aria-valuenow', String(pctDominado));
    dom.overallFillMastered.style.width = `${pctDominadoExato.toFixed(2)}%`;
    dom.overallFillHard.style.width = `${pctDificilExato.toFixed(2)}%`;

    dom.countDominado.textContent = `${dominados} ${dominados === 1 ? 'dominado' : 'dominados'}`;
    dom.countDificil.textContent = `${dificeis} esqueço fácil`;
    dom.countNaoVisto.textContent = `${naoVistos} ${naoVistos === 1 ? 'não visto' : 'não vistos'}`;

    dom.btnTiroRapido.disabled = total === 0;

    const qtdMaterias = state.materias.length;
    dom.materiasCount.textContent = `${qtdMaterias} ${qtdMaterias === 1 ? 'matéria' : 'matérias'}`;

    dom.materiasList.innerHTML = '';

    if (qtdMaterias === 0) {
      renderizarEstadoVazio('Nenhuma matéria cadastrada em dados/indice.json.');
      return;
    }

    state.materias.forEach((mat, index) => {
      const totalMat = mat.artigos.length;
      let domMat = 0;
      let difMat = 0;

      mat.artigos.forEach((art) => {
        const st = obterStatusArtigo(art.id);
        if (st === 'dominado') domMat += 1;
        else if (st === 'dificil') difMat += 1;
      });

      const pctMatDom = totalMat > 0 ? (domMat / totalMat) * 100 : 0;
      const pctMatDif = totalMat > 0 ? (difMat / totalMat) * 100 : 0;
      const pctMatArredondado = totalMat > 0 ? Math.round(pctMatDom) : 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'materia-card';
      card.id = `card-materia-${mat.sigla.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      card.addEventListener('click', () => abrirMateria(index));

      const topRow = document.createElement('div');
      topRow.className = 'materia-card-top';

      const badge = document.createElement('span');
      badge.className = 'sigla-badge';
      badge.textContent = mat.sigla;

      const fraction = document.createElement('span');
      fraction.className = 'materia-fraction';
      fraction.textContent = `${domMat}/${totalMat} artigos`;

      topRow.append(badge, fraction);

      const title = document.createElement('span');
      title.className = 'materia-name';
      title.textContent = mat.materia;

      const track = document.createElement('div');
      track.className = 'progress-track progress-track--sm';
      track.setAttribute('aria-hidden', 'true');

      const fillDom = document.createElement('div');
      fillDom.className = 'progress-fill-mastered';
      fillDom.style.width = `${pctMatDom.toFixed(2)}%`;

      const fillDif = document.createElement('div');
      fillDif.className = 'progress-fill-hard';
      fillDif.style.width = `${pctMatDif.toFixed(2)}%`;

      track.append(fillDom, fillDif);

      const footer = document.createElement('div');
      footer.className = 'materia-card-footer';

      const pctText = document.createElement('span');
      pctText.textContent = `${pctMatArredondado}% concluído`;
      footer.appendChild(pctText);

      if (difMat > 0) {
        const chip = document.createElement('span');
        chip.className = 'review-chip';
        chip.textContent = `${difMat} p/ revisar`;
        footer.appendChild(chip);
      } else if (domMat === totalMat && totalMat > 0) {
        const doneText = document.createElement('span');
        doneText.style.color = 'var(--st-green-text)';
        doneText.style.fontWeight = '700';
        doneText.textContent = 'Matéria dominada';
        footer.appendChild(doneText);
      }

      card.append(topRow, title, track, footer);
      dom.materiasList.appendChild(card);
    });
  }

  /* ========================================================================
     Sorteio "Tiro Rápido (5 artigos)" & Abertura de Matéria
     ======================================================================== */

  function embaralhar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  function iniciarTiroRapido() {
    if (state.todosArtigos.length === 0) return;

    const prioritarios = [];
    const dominados = [];

    state.todosArtigos.forEach((art) => {
      const st = obterStatusArtigo(art.id);
      if (st === 'nao_visto' || st === 'dificil') {
        prioritarios.push(art);
      } else {
        dominados.push(art);
      }
    });

    // Prioriza não vistos e marcados como difíceis misturando todas as matérias;
    // completa com dominados apenas se houver menos de 5 prioritários disponíveis.
    const poolOrdenado = [...embaralhar(prioritarios), ...embaralhar(dominados)];
    const sorteados = poolOrdenado.slice(0, Math.min(5, poolOrdenado.length));

    iniciarSessaoLeitura({
      tipo: 'tiro_rapido',
      titulo: 'Tiro Rápido',
      fila: sorteados,
      indiceInicial: 0
    });
  }

  function abrirMateria(indiceMateria) {
    const mat = state.materias[indiceMateria];
    if (!mat || mat.artigos.length === 0) {
      mostrarToast('Esta matéria ainda não possui artigos.');
      return;
    }

    // Abre diretamente no primeiro artigo ainda não dominado (ou no primeiro, se todos dominados)
    const primeiroPendente = mat.artigos.findIndex(
      (art) => obterStatusArtigo(art.id) !== 'dominado'
    );

    iniciarSessaoLeitura({
      tipo: 'materia',
      titulo: mat.materia,
      fila: mat.artigos,
      indiceInicial: primeiroPendente >= 0 ? primeiroPendente : 0
    });
  }

  function iniciarSessaoLeitura({ tipo, titulo, fila, indiceInicial = 0 }) {
    state.sessao.ativa = true;
    state.sessao.tipo = tipo;
    state.sessao.titulo = titulo;
    state.sessao.fila = fila;
    state.sessao.indiceAtual = indiceInicial;

    dom.viewHome.hidden = true;
    dom.viewReader.hidden = false;
    dom.thumbDock.hidden = false;

    if (window.history.state?.view !== 'reader') {
      window.history.pushState({ view: 'reader' }, '');
    }

    renderizarArtigoAtual({ rolarParaTopo: true });
  }

  function voltarParaHome({ viaPopState = false } = {}) {
    fecharSheet();
    state.sessao.ativa = false;
    dom.viewReader.hidden = true;
    dom.thumbDock.hidden = true;
    dom.viewHome.hidden = false;

    renderizarHome();
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (!viaPopState && window.history.state?.view === 'reader') {
      window.history.back();
    }
  }

  /* ========================================================================
     Tela 2: Leitura, Modo Lacuna e Controles da Zona do Polegar
     ======================================================================== */

  function renderizarArtigoAtual({ rolarParaTopo = false, preservarAccordion = false } = {}) {
    const { fila, indiceAtual, tipo } = state.sessao;
    const artigo = fila[indiceAtual];
    if (!artigo) return;

    // Cabeçalho do artigo
    dom.readerSigla.textContent = artigo.sigla;
    if (tipo === 'tiro_rapido') {
      dom.readerSessionMode.hidden = false;
      dom.readerSessionMode.textContent = 'Tiro Rápido';
    } else {
      dom.readerSessionMode.hidden = true;
    }

    dom.artigoNumero.textContent = artigo.numero;
    dom.artigoAssunto.textContent = artigo.assunto;

    // Texto legal (limpo ou com Modo Lacuna)
    renderizarTextoLegal(artigo.texto);

    // Accordion (sempre fechado por padrão ao abrir/trocar de artigo)
    dom.artigoComentario.textContent = artigo.comentario || 'Sem comentário cadastrado.';
    dom.artigoPegadinha.textContent = artigo.pegadinha || 'Sem pegadinha cadastrada.';
    if (!preservarAccordion) {
      definirEstadoAccordion(false);
    }

    // Status atual na badge e na barra inferior
    atualizarUIStatusArtigo(artigo.id);

    // Paginação Anterior / Próximo
    const totalFila = fila.length;
    dom.dockPosicao.textContent = `${indiceAtual + 1} / ${totalFila}`;
    dom.btnAnterior.disabled = indiceAtual <= 0;
    dom.btnProximo.disabled = indiceAtual >= totalFila - 1;

    // Card de encerramento quando chega ao último artigo da sequência
    if (indiceAtual === totalFila - 1) {
      dom.sequenceEndCard.hidden = false;
      dom.sequenceEndText.textContent =
        tipo === 'tiro_rapido'
          ? `Fim do Tiro Rápido (${totalFila} artigos).`
          : `Último artigo de ${artigo.sigla}.`;
    } else {
      dom.sequenceEndCard.hidden = true;
    }

    if (rolarParaTopo) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function renderizarTextoLegal(textoBruto) {
    dom.artigoTexto.innerHTML = '';
    const modoLacunaAtivo = state.prefs.modoLacuna;
    dom.toggleLacuna.setAttribute('aria-checked', String(modoLacunaAtivo));

    const paragrafos = textoBruto
      .split(/\n+/)
      .map((linha) => linha.trim())
      .filter(Boolean);

    let totalLacunas = 0;

    paragrafos.forEach((linha, idx) => {
      const p = document.createElement('p');
      p.className = 'artigo-paragrafo';

      // Destaca visualmente parágrafos (§), incisos romanos ou alíneas subordinadas
      if (/^(§|Parágrafo único|[IVXLCDM]+\s*[-–—]|[a-z]\)|\d+\s*[-–—])/i.test(linha)) {
        p.classList.add('artigo-paragrafo--sub');
      }

      if (!modoLacunaAtivo) {
        p.textContent = linha;
      } else {
        totalLacunas += preencherParagrafoComLacunas(p, linha);
      }

      dom.artigoTexto.appendChild(p);
    });

    atualizarResumoLacunas(totalLacunas);
  }

  function preencherParagrafoComLacunas(elementoParagrafo, texto) {
    LACUNA_REGEX.lastIndex = 0;
    let cursor = 0;
    let contador = 0;
    let match;

    while ((match = LACUNA_REGEX.exec(texto)) !== null) {
      const inicio = match.index;
      const termo = match[0];

      if (inicio > cursor) {
        elementoParagrafo.appendChild(document.createTextNode(texto.slice(cursor, inicio)));
      }

      const btnLacuna = document.createElement('button');
      btnLacuna.type = 'button';
      btnLacuna.className = 'lacuna';
      btnLacuna.dataset.revealed = 'false';
      btnLacuna.dataset.word = termo;
      btnLacuna.setAttribute('aria-pressed', 'false');
      btnLacuna.setAttribute('aria-label', 'Termo oculto. Toque para revelar.');

      const spanWord = document.createElement('span');
      spanWord.className = 'lacuna-word';
      spanWord.textContent = termo;
      btnLacuna.appendChild(spanWord);

      btnLacuna.addEventListener('click', () => alternarLacunaIndividual(btnLacuna));

      elementoParagrafo.appendChild(btnLacuna);
      contador += 1;
      cursor = inicio + termo.length;
    }

    if (cursor < texto.length) {
      elementoParagrafo.appendChild(document.createTextNode(texto.slice(cursor)));
    }

    return contador;
  }

  function alternarLacunaIndividual(btnLacuna) {
    const reveladaAgora = btnLacuna.dataset.revealed !== 'true';
    btnLacuna.dataset.revealed = String(reveladaAgora);
    btnLacuna.setAttribute('aria-pressed', String(reveladaAgora));
    btnLacuna.setAttribute(
      'aria-label',
      reveladaAgora
        ? `${btnLacuna.dataset.word}. Toque para ocultar novamente.`
        : 'Termo oculto. Toque para revelar.'
    );
    atualizarResumoLacunas();
  }

  function atualizarResumoLacunas() {
    if (!state.prefs.modoLacuna) {
      dom.lacunaSub.textContent = 'Oculta prazos, números e termos-chave';
      dom.btnResetLacunas.hidden = true;
      return;
    }

    const botoes = dom.artigoTexto.querySelectorAll('.lacuna');
    const total = botoes.length;

    if (total === 0) {
      dom.lacunaSub.textContent = 'Nenhum prazo ou termo-chave neste artigo';
      dom.btnResetLacunas.hidden = true;
      return;
    }

    let reveladas = 0;
    botoes.forEach((b) => {
      if (b.dataset.revealed === 'true') reveladas += 1;
    });

    const ocultas = total - reveladas;
    dom.btnResetLacunas.hidden = false;

    if (ocultas > 0) {
      dom.lacunaSub.textContent = `${ocultas} ${ocultas === 1 ? 'lacuna oculta' : 'lacunas ocultas'} • toque para revelar`;
      dom.btnResetLacunas.textContent = 'Revelar todas';
      dom.btnResetLacunas.dataset.action = 'reveal';
    } else {
      dom.lacunaSub.textContent = `Todas as ${total} lacunas reveladas`;
      dom.btnResetLacunas.textContent = 'Ocultar todas';
      dom.btnResetLacunas.dataset.action = 'hide';
    }
  }

  function alternarModoLacuna() {
    state.prefs.modoLacuna = !state.prefs.modoLacuna;
    salvarPrefsLocal();
    const artigo = state.sessao.fila[state.sessao.indiceAtual];
    if (artigo) {
      renderizarTextoLegal(artigo.texto);
    }
  }

  function revelarOuOcultarTodasLacunas() {
    const revelar = dom.btnResetLacunas.dataset.action === 'reveal';
    dom.artigoTexto.querySelectorAll('.lacuna').forEach((btn) => {
      btn.dataset.revealed = String(revelar);
      btn.setAttribute('aria-pressed', String(revelar));
      btn.setAttribute(
        'aria-label',
        revelar
          ? `${btn.dataset.word}. Toque para ocultar novamente.`
          : 'Termo oculto. Toque para revelar.'
      );
    });
    atualizarResumoLacunas();
  }

  function definirEstadoAccordion(aberto) {
    dom.btnAccordion.setAttribute('aria-expanded', String(aberto));
    dom.accordionPanel.hidden = !aberto;
  }

  function atualizarUIStatusArtigo(artigoId) {
    const statusAtual = obterStatusArtigo(artigoId);

    // Badge no topo do artigo
    dom.readerStatusBadge.className = `status-badge status-badge--${statusAtual}`;
    dom.readerStatusBadge.textContent = STATUS_LABELS[statusAtual];

    // 3 botões na zona do polegar
    [dom.btnStatusNaoVisto, dom.btnStatusDificil, dom.btnStatusDominado].forEach((btn) => {
      const ativo = btn.dataset.status === statusAtual;
      btn.setAttribute('aria-pressed', String(ativo));
    });
  }

  function aoClicarStatus(novoStatus) {
    const artigo = state.sessao.fila[state.sessao.indiceAtual];
    if (!artigo) return;
    definirStatusArtigo(artigo.id, novoStatus);
    atualizarUIStatusArtigo(artigo.id);
  }

  function navegarArtigo(delta) {
    const novoIndice = state.sessao.indiceAtual + delta;
    if (novoIndice < 0 || novoIndice >= state.sessao.fila.length) return;
    state.sessao.indiceAtual = novoIndice;
    renderizarArtigoAtual({ rolarParaTopo: true });
  }

  /* ========================================================================
     Bottom Sheet: Índice Rápido da Sequência Atual
     ======================================================================== */

  function abrirSheetIndice() {
    if (!state.sessao.ativa) return;
    dom.sheetTitle.textContent =
      state.sessao.tipo === 'tiro_rapido'
        ? 'Tiro Rápido (5 artigos)'
        : state.sessao.titulo;

    if (dom.sheetSearch) {
      dom.sheetSearch.value = '';
    }
    state.sheetFilter = 'todos';
    dom.sheetFilterChips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.filter === 'todos'));
    });

    renderizarListaSheet({ rolarParaAtual: true });
    dom.sheetBackdrop.hidden = false;
  }

  function renderizarListaSheet({ rolarParaAtual = false } = {}) {
    dom.sheetList.innerHTML = '';
    const termoBusca = (dom.sheetSearch?.value || '').trim().toLowerCase();
    const filtroStatus = state.sheetFilter;

    let itemAtualEl = null;
    let exibidos = 0;

    state.sessao.fila.forEach((art, idx) => {
      const st = obterStatusArtigo(art.id);
      if (filtroStatus !== 'todos' && st !== filtroStatus) return;

      if (termoBusca) {
        const alvo = `${art.numero} ${art.assunto} ${art.sigla}`.toLowerCase();
        if (!alvo.includes(termoBusca)) return;
      }

      exibidos += 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sheet-item';
      if (idx === state.sessao.indiceAtual) {
        btn.setAttribute('aria-current', 'true');
        itemAtualEl = btn;
      }

      const main = document.createElement('div');
      main.className = 'sheet-item-main';

      const title = document.createElement('div');
      title.className = 'sheet-item-title';
      title.textContent = `${art.sigla} • ${art.numero}`;

      const sub = document.createElement('div');
      sub.className = 'sheet-item-sub';
      sub.textContent = art.assunto;

      main.append(title, sub);

      const badge = document.createElement('span');
      badge.className = `status-badge status-badge--${st}`;
      badge.textContent = STATUS_LABELS[st];

      btn.append(main, badge);
      btn.addEventListener('click', () => {
        state.sessao.indiceAtual = idx;
        fecharSheet();
        renderizarArtigoAtual({ rolarParaTopo: true });
      });

      dom.sheetList.appendChild(btn);
    });

    if (exibidos === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'empty-state';
      vazio.textContent = 'Nenhum artigo encontrado para este filtro.';
      dom.sheetList.appendChild(vazio);
    } else if (rolarParaAtual && itemAtualEl) {
      requestAnimationFrame(() => {
        itemAtualEl.scrollIntoView({ block: 'center', behavior: 'instant' });
      });
    }
  }

  function fecharSheet() {
    dom.sheetBackdrop.hidden = true;
  }

  /* ========================================================================
     Exportar / Importar Backup de Progresso em JSON
     ======================================================================== */

  function exportarProgressoJSON() {
    const dataHoje = new Date().toISOString().slice(0, 10);
    const payload = {
      app: 'LeiSecaPWA',
      versao: 1,
      exportadoEm: new Date().toISOString(),
      progresso: state.progresso,
      preferencias: state.prefs
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `leiseca-progresso-${dataHoje}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1500);
    mostrarToast('Backup JSON exportado!');
  }

  function importarProgressoJSON(arquivo) {
    if (!arquivo) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Formato inválido');
        }

        const fonteProgresso =
          parsed.progresso && typeof parsed.progresso === 'object'
            ? parsed.progresso
            : parsed;

        const novoProgresso = {};
        let registrosValidos = 0;

        for (const [id, st] of Object.entries(fonteProgresso)) {
          if (VALID_STATUSES.has(st)) {
            registrosValidos += 1;
            if (st !== 'nao_visto') {
              novoProgresso[String(id).trim()] = st;
            }
          }
        }

        // Verifica se era um arquivo JSON legítimo de backup (mesmo vazio quando recém-exportado)
        const ehBackupApp = parsed.app === 'LeiSecaPWA' || 'progresso' in parsed;
        if (!ehBackupApp && registrosValidos === 0) {
          throw new Error('Nenhum status válido encontrado no JSON');
        }

        state.progresso = novoProgresso;
        salvarProgressoLocal();

        if (parsed.preferencias && typeof parsed.preferencias === 'object') {
          if (['auto', 'light', 'dark'].includes(parsed.preferencias.theme)) {
            state.prefs.theme = parsed.preferencias.theme;
          }
          if (
            Number.isInteger(parsed.preferencias.fontStep) &&
            parsed.preferencias.fontStep >= 0 &&
            parsed.preferencias.fontStep < FONT_SIZES_REM.length
          ) {
            state.prefs.fontStep = parsed.preferencias.fontStep;
          }
          if (typeof parsed.preferencias.modoLacuna === 'boolean') {
            state.prefs.modoLacuna = parsed.preferencias.modoLacuna;
          }
          salvarPrefsLocal();
          aplicarTema();
          aplicarTamanhoFonte();
        }

        renderizarHome();
        mostrarToast('Progresso importado com sucesso!');
      } catch (err) {
        mostrarToast('Arquivo JSON inválido para importação.');
      } finally {
        dom.inputImportar.value = '';
      }
    };

    reader.onerror = () => {
      mostrarToast('Erro ao ler o arquivo selecionado.');
      dom.inputImportar.value = '';
    };

    reader.readAsText(arquivo);
  }

  /* ========================================================================
     Toast & Gestos / Atalhos
     ======================================================================== */

  function mostrarToast(mensagem) {
    if (!dom.toast) return;
    dom.toast.textContent = mensagem;
    dom.toast.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2800);
  }

  function configurarEventos() {
    // Alternância de tema nas duas telas
    dom.btnThemeHome.addEventListener('click', alternarTema);
    dom.btnThemeReader.addEventListener('click', alternarTema);

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (state.prefs.theme === 'auto') {
        aplicarTema();
      }
    });

    // Tiro Rápido
    dom.btnTiroRapido.addEventListener('click', iniciarTiroRapido);

    // Exportar / Importar
    dom.btnExportar.addEventListener('click', exportarProgressoJSON);
    dom.btnImportar.addEventListener('click', () => dom.inputImportar.click());
    dom.inputImportar.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      importarProgressoJSON(file);
    });

    // Tela de Leitura: Topo e Fonte
    dom.btnVoltar.addEventListener('click', () => voltarParaHome());
    dom.btnConcluirSequencia.addEventListener('click', () => voltarParaHome());
    dom.btnFontDecrease.addEventListener('click', () => alterarTamanhoFonte(-1));
    dom.btnFontIncrease.addEventListener('click', () => alterarTamanhoFonte(1));

    // Modo Lacuna
    dom.toggleLacuna.addEventListener('click', alternarModoLacuna);
    dom.btnResetLacunas.addEventListener('click', revelarOuOcultarTodasLacunas);

    // Accordion
    dom.btnAccordion.addEventListener('click', () => {
      const aberto = dom.btnAccordion.getAttribute('aria-expanded') === 'true';
      definirEstadoAccordion(!aberto);
    });

    // Status na Zona do Polegar
    [dom.btnStatusNaoVisto, dom.btnStatusDificil, dom.btnStatusDominado].forEach((btn) => {
      btn.addEventListener('click', () => aoClicarStatus(btn.dataset.status));
    });

    // Navegação Anterior / Próximo e Índice
    dom.btnAnterior.addEventListener('click', () => navegarArtigo(-1));
    dom.btnProximo.addEventListener('click', () => navegarArtigo(1));
    dom.btnIndiceSequencia.addEventListener('click', abrirSheetIndice);

    // Sheet
    dom.btnFecharSheet.addEventListener('click', fecharSheet);
    dom.sheetBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.sheetBackdrop) fecharSheet();
    });
    if (dom.sheetSearch) {
      dom.sheetSearch.addEventListener('input', () => renderizarListaSheet());
    }
    dom.sheetFilterChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        state.sheetFilter = chip.dataset.filter || 'todos';
        dom.sheetFilterChips.forEach((c) => {
          c.setAttribute('aria-pressed', String(c === chip));
        });
        renderizarListaSheet();
      });
    });

    // Gesto nativo de voltar no celular (Android/iOS)
    window.addEventListener('popstate', () => {
      if (state.sessao.ativa) {
        voltarParaHome({ viaPopState: true });
      }
    });

    // Gesto de deslizar horizontal (swipe com uma mão) na tela de leitura
    let touchStartX = 0;
    let touchStartY = 0;

    dom.viewReader.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    dom.viewReader.addEventListener(
      'touchend',
      (e) => {
        if (!state.sessao.ativa || !dom.sheetBackdrop.hidden) return;
        if (e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;

        if (Math.abs(dx) > 72 && Math.abs(dy) < Math.abs(dx) * 0.55) {
          if (dx < 0) navegarArtigo(1);
          else navegarArtigo(-1);
        }
      },
      { passive: true }
    );

    // Atalhos de teclado úteis para revisão rápida
    window.addEventListener('keydown', (e) => {
      if (!state.sessao.ativa) return;
      if (e.key === 'Escape' && !dom.sheetBackdrop.hidden) {
        fecharSheet();
        return;
      }
      if (!dom.sheetBackdrop.hidden) return;

      if (e.key === 'ArrowLeft') navegarArtigo(-1);
      else if (e.key === 'ArrowRight') navegarArtigo(1);
    });
  }

  /* ========================================================================
     Registro do Service Worker (PWA Offline)
     ======================================================================== */

  function registrarServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch((err) => {
        console.warn('Registro do Service Worker ignorado neste contexto:', err);
      });
    });
  }

  /* ========================================================================
     Inicialização
     ======================================================================== */

  function init() {
    cacheDom();
    carregarEstadoLocal();
    aplicarTema();
    aplicarTamanhoFonte();
    configurarEventos();
    carregarDados();
    registrarServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
