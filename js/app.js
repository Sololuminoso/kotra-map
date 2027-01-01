// KOTRA II — Motore Cartografico Interattivo v2: Territori Esatti, Ordine Sovrapposizione, Proposte Giocatori & Visibilità Fazioni
(function () {
  'use strict';

  const MAP_W = 2448;
  const MAP_H = 1600;

  const ICONS = {
    crown: '<path d="M3 18h18M4 15l2-9 6 5 6-5 2 9H4z"/>',
    castle: '<path d="M4 20h16V9l-3 2V6h-2v2h-2V6h-2v2H9V6H7v5L4 9v11zm6-5h4v5h-4v-5z"/>',
    shield: '<path d="M12 3l8 3.5v5.5c0 5-3.5 8.2-8 9.8-4.5-1.6-8-4.8-8-9.8V6.5L12 3z"/><path d="M12 7v10M8 11.5h8"/>',
    swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4"/>',
    anchor: '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M5 13c0 4.2 3.1 8 7 8s7-3.8 7-8M8.5 10.5h7"/>',
    compass: '<circle cx="12" cy="12" r="9"/><polygon points="16,8 13.5,13.5 8,16 10.5,10.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/>',
    sparkles: '<path d="M12 2l2.1 6.4L20.5 10.5l-6.4 2.1L12 19l-2.1-6.4L3.5 10.5l6.4-2.1L12 2z"/><circle cx="19" cy="5" r="1.4"/>',
    sword: '<path d="M12 2l2 4v9h3v2h-3v5h-4v-5H7v-2h3V6l2-4z"/>',
    monolith: '<polygon points="12,2 18,6 18,18 12,22 6,18 6,6"/><line x1="12" y1="2" x2="12" y2="22"/>',
    flame: '<path d="M12 2c1.5 3.5 5 5.5 5 10.2a5 5 0 0 1-10 0C7 8.5 9.5 6.8 10 4.5c.8 1.5 2 2 2-2.5z"/>',
    biohazard: '<circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="7" r="4"/><circle cx="7.7" cy="14.5" r="4"/><circle cx="16.3" cy="14.5" r="4"/>',
    skull: '<path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.8 3.5 6V19h7v-3c2.1-1.2 3.5-3.4 3.5-6a7 7 0 0 0-7-7z"/><circle cx="9.5" cy="10.5" r="1.3"/><circle cx="14.5" cy="10.5" r="1.3"/>',
    eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };

  const ICON_LABELS = {
    crown: 'Corona / Capitale',
    castle: 'Castello / Città',
    shield: 'Scudo / Round',
    swords: 'Fortezza / Spade',
    anchor: 'Porto / Ancora',
    compass: 'Bussola / Pionieri',
    book: 'Archivi / Sapere',
    sparkles: 'Mistico / Avalon',
    sword: 'Reliquia / Spada',
    monolith: 'Monolito / Torre',
    flame: 'Industria / Fornace',
    biohazard: 'Mutageno / Quarantena',
    skull: 'Pericolo / Rovine',
    eye: 'Segreto / Culto'
  };

  // Icone sicure prive di connotazioni spoiler per le proposte dei Giocatori
  const PLAYER_SAFE_ICONS = ['castle', 'compass', 'anchor', 'swords', 'book', 'sparkles', 'skull', 'flame'];

  const FX_TYPES = {
    storm: 'Tempesta Cinetica & Fulmini',
    necrosis: 'Impulsi Cremisi & Filamenti',
    cryo: 'Zero Assoluto & Cristalli',
    monolith: 'Barriera Prismatica',
    abyss: 'Marea & Onde Concentriche',
    forge: 'Ingranaggi Termici',
    nanite: 'Sciame Esagonale',
    aether: 'Anelli Eterei'
  };

  const STATUS_LABELS = {
    active: 'Attiva',
    regenerating: 'Instabile',
    sealed: 'Sigillata',
    neutralized: 'Neutralizzata'
  };

  const state = {
    world: null,
    hiddenIds: window.KotraSync.loadHiddenIds(),
    isMaster: false,
    mapStyle: 'illustrated',
    showRhumbGrid: true,
    showCoastInk: true,
    layers: {
      political: true,
      influence: true,
      calamities: true,
      markers: true
    },
    activeTags: new Set(),
    searchQuery: '',
    drawerTab: 'markers',
    selectedItem: null,
    activeTool: null, // null | 'add-marker' | 'add-calamity' | 'draw-territory' | 'edit-vertices' | 'propose-marker' | 'propose-territory'
    draftPoints: [],
    editingTerritoryId: null,
    masterPin: null,
    liveSaveTimer: null,
    camera: { x: 0, y: 0, zoom: 1 }
  };

  const els = {
    viewport: document.getElementById('map-viewport'),
    stage: document.getElementById('map-stage'),
    baseImg: document.getElementById('base-map-img'),
    svg: document.getElementById('map-svg'),
    svgDefs: document.getElementById('svg-defs'),
    layerVectorBase: document.getElementById('layer-vector-base'),
    layerCoastInk: document.getElementById('layer-coast-ink'),
    layerTerritories: document.getElementById('layer-territories'),
    layerCalamities: document.getElementById('layer-calamities'),
    layerTerritoryLabels: document.getElementById('layer-territory-labels'),
    layerEditorHandles: document.getElementById('layer-editor-handles'),
    markersOverlay: document.getElementById('markers-overlay'),
    tagStrip: document.getElementById('tag-filter-strip'),
    searchInput: document.getElementById('search-input'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    btnModeToggle: document.getElementById('btn-mode-toggle'),
    modeLabel: document.getElementById('mode-label'),
    playerToolbar: document.getElementById('player-toolbar'),
    masterToolbar: document.getElementById('master-toolbar'),
    proposalsBadge: document.getElementById('proposals-badge'),
    toolBanner: document.getElementById('tool-banner'),
    toolBannerText: document.getElementById('tool-banner-text'),
    btnPolyUndo: document.getElementById('btn-poly-undo'),
    btnPolyFinish: document.getElementById('btn-poly-finish'),
    btnToolCancel: document.getElementById('btn-tool-cancel'),
    atlasDrawer: document.getElementById('atlas-drawer'),
    drawerList: document.getElementById('drawer-list'),
    detailSheet: document.getElementById('detail-sheet'),
    detailContent: document.getElementById('detail-content'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalDialog: document.getElementById('modal-dialog'),
    zoomReadout: document.getElementById('zoom-readout'),
    coordsReadout: document.getElementById('coords-readout'),
    syncDot: document.getElementById('sync-dot'),
    stylePopover: document.getElementById('style-popover'),
    toastContainer: document.getElementById('toast-container'),
    btnInstallPwa: document.getElementById('btn-install-pwa')
  };

  let deferredInstallPrompt = null;

  // ==================== INIZIALIZZAZIONE ====================
  async function init() {
    const local = window.KotraSync.loadLocalWorld();
    state.world = local || JSON.parse(JSON.stringify(window.KOTRA_DEFAULT_WORLD));
    state.world.proposals = state.world.proposals || [];
    state.world.meta = state.world.meta || {};

    if (!state.world.meta.era) {
      state.world.meta.era = "Anno III dalla Caduta di Sax'on";
    }

    try {
      const remote = await window.KotraSync.fetchOnlineWorld();
      if (remote && remote.markers && remote.markers.length > 0) {
        const hasUnlinkedLocalEdits = Boolean(local && !local.meta?.liveUpdatedAt && local.markers?.length > 0);
        const localStamp = state.world.meta?.liveUpdatedAt || '';
        const remoteStamp = remote.meta?.liveUpdatedAt || '';
        if (!hasUnlinkedLocalEdits && (!local || !local.markers?.length || (remoteStamp && remoteStamp !== localStamp))) {
          state.world = window.KotraSync.mergePublicIntoLocal(state.world, remote, false);
          state.world.meta = state.world.meta || {};
          state.world.meta.liveUpdatedAt = remoteStamp;
          window.KotraSync.saveLocalWorld(state.world);
        }
        els.syncDot.classList.add('online');
      }
    } catch (_) {}

    const eraEl = document.getElementById('atlas-era-subtitle');
    if (eraEl && state.world.meta?.era) eraEl.textContent = state.world.meta.era;

    buildStaticVectorLayers();
    bindUIEvents();
    bindMapInteraction();
    fitMapToScreen(false);
    renderAll();
    setupPWA();
    setupLivePolling();

    // Controlla se il link aperto contiene una mappa condivisa (#s=...) o una proposta di un giocatore (#prop=...)
    const incoming = await window.KotraSync.parseIncomingUrlHash();
    if (incoming) {
      if (incoming.type === 'proposal') {
        const prop = incoming.proposal;
        if (!state.world.proposals.some((p) => p.id === prop.id)) {
          state.world.proposals.push(prop);
          window.KotraSync.saveLocalWorld(state.world);
        }
        history.replaceState(null, '', window.location.pathname);
        renderAll();
        showToast(`Nuova proposta ricevuta da ${prop.author || 'un giocatore'}: "${prop.name}"! Sblocca Master per approvarla.`);
      } else if (incoming.type === 'shared_map') {
        openConfirmLoadModal(
          'Caricare la Mappa dal Link Condiviso?',
          'Hai aperto un link con aggiornamenti della mappa di Britain. Sei sicuro di voler applicare questa versione? Eventuali tue modifiche locali non salvate verranno sostituite.',
          () => {
            state.world = window.KotraSync.mergePublicIntoLocal(state.world, incoming.world, true);
            window.KotraSync.saveLocalWorld(state.world);
            history.replaceState(null, '', window.location.pathname);
            renderAll();
            showToast('Mappa aggiornata dal link condiviso!');
          }
        );
      }
    }
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    els.toastContainer.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity 0.3s ease';
      setTimeout(() => t.remove(), 320);
    }, 3100);
  }

  function saveState() {
    window.KotraSync.saveLocalWorld(state.world);
    updateProposalsBadge();
    if (state.isMaster && state.masterPin) {
      // Salvataggio live automatico (raggruppa modifiche ravvicinate)
      els.syncDot.classList.remove('online');
      els.syncDot.classList.add('dirty');
      clearTimeout(state.liveSaveTimer);
      state.liveSaveTimer = setTimeout(pushLiveSave, 1200);
    } else {
      els.syncDot.classList.add('online');
    }
  }

  async function pushLiveSave(showFeedback = false) {
    if (!state.isMaster || !state.masterPin) return false;
    clearTimeout(state.liveSaveTimer);
    const quickBtn = document.getElementById('btn-quick-publish');
    if (quickBtn && showFeedback) quickBtn.innerHTML = '<span>Salvataggio...</span>';
    try {
      const stamp = await window.KotraSync.masterSave(state.masterPin, state.world);
      state.world.meta = state.world.meta || {};
      state.world.meta.liveUpdatedAt = stamp;
      window.KotraSync.saveLocalWorld(state.world);
      els.syncDot.classList.remove('dirty');
      els.syncDot.classList.add('online');
      if (quickBtn && showFeedback) {
        quickBtn.innerHTML = '<span>✓ Salvato!</span>';
        setTimeout(() => {
          quickBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg><span>Salva</span>';
        }, 2200);
      }
      if (showFeedback) showToast('✓ Salvato e applicato online per tutti!');
      return true;
    } catch (err) {
      if (quickBtn && showFeedback) quickBtn.innerHTML = '<span>Salva</span>';
      showToast('Salvataggio online non riuscito: ' + err.message);
      return false;
    }
  }

  async function refreshRemoteProposals() {
    if (!state.isMaster || !state.masterPin) return;
    try {
      const remoteProps = await window.KotraSync.masterListProposals(state.masterPin);
      const localOnly = (state.world.proposals || []).filter((p) => !p.remote);
      state.world.proposals = [...localOnly, ...remoteProps];
      updateProposalsBadge();
      renderTerritories();
      renderMarkers();
    } catch (_) {}
  }

  // Giocatori: controlla ogni 20 secondi se il Master ha pubblicato modifiche. Master: controlla nuove proposte.
  function setupLivePolling() {
    setInterval(async () => {
      if (document.hidden) return;
      if (state.isMaster) {
        refreshRemoteProposals();
        return;
      }
      try {
        const stamp = await window.KotraSync.fetchLiveMeta();
        if (stamp && stamp !== state.world.meta?.liveUpdatedAt) {
          const remote = await window.KotraSync.fetchOnlineWorld();
          state.world = window.KotraSync.mergePublicIntoLocal(state.world, remote, false);
          state.world.meta.liveUpdatedAt = remote.meta?.liveUpdatedAt || stamp;
          window.KotraSync.saveLocalWorld(state.world);
          renderAll();
          showToast('Il Master ha aggiornato la mappa di Britain!');
        }
      } catch (_) {}
    }, 20000);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function svgIcon(name, size = 18) {
    const body = ICONS[name] || ICONS.castle;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  function eyeButtonSvg(isHidden) {
    return isHidden
      ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
      : `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }

  function toggleItemHidden(id) {
    if (state.hiddenIds.has(id)) state.hiddenIds.delete(id);
    else state.hiddenIds.add(id);
    window.KotraSync.saveHiddenIds(state.hiddenIds);
    renderTerritories();
    renderCalamities();
    renderMarkers();
    renderDrawerList();
  }

  // Risolve una fazione solo se è visibile all'utente corrente (nasconde fazioni Solo-Master ai giocatori!)
  function getVisibleFaction(factionId) {
    if (!factionId) return null;
    const f = (state.world.factions || []).find((x) => x.id === factionId);
    if (!f) return null;
    if (f.visibility === 'master' && !state.isMaster) return null;
    return f;
  }

  function updateProposalsBadge() {
    const count = (state.world.proposals || []).length;
    els.proposalsBadge.textContent = count;
    els.proposalsBadge.classList.toggle('hidden', count === 0);
  }

  // ==================== CARTOGRAFIA PURA SVG ====================
  function buildRhumbLinesSvg(strokeColor, strokeOpacity) {
    const hubs = [
      [530, 215], [1165, 215], [1800, 215],
      [530, 1410], [1165, 1410], [1800, 1410],
      [1165, 812]
    ];
    const lines = [];
    hubs.forEach(([hx, hy]) => {
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        const x2 = hx + Math.cos(ang) * 2900;
        const y2 = hy + Math.sin(ang) * 2900;
        lines.push(`<line x1="${hx}" y1="${hy}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" stroke="${strokeColor}" stroke-opacity="${strokeOpacity}" stroke-width="0.9"/>`);
      }
      lines.push(`<circle cx="${hx}" cy="${hy}" r="5" fill="none" stroke="${strokeColor}" stroke-opacity="${strokeOpacity * 1.6}" stroke-width="1"/>`);
    });

    const cx = 240, cy = 1320;
    const compass = `
      <g transform="translate(${cx},${cy})" opacity="${Math.min(0.85, strokeOpacity * 3.2)}">
        <circle cx="0" cy="0" r="96" fill="none" stroke="${strokeColor}" stroke-width="1.6"/>
        <circle cx="0" cy="0" r="88" fill="none" stroke="${strokeColor}" stroke-width="0.9" stroke-dasharray="5 4"/>
        <circle cx="0" cy="0" r="56" fill="none" stroke="${strokeColor}" stroke-width="1.4"/>
        <circle cx="0" cy="0" r="24" fill="none" stroke="${strokeColor}" stroke-width="1.8"/>
        <path d="M0,-112 L13,-22 L112,0 L13,22 L0,112 L-13,22 L-112,0 L-13,-22 Z" fill="${strokeColor}" fill-opacity="0.18" stroke="${strokeColor}" stroke-width="1.4"/>
        <path d="M-68,-68 L-10,-18 L68,-68 L18,-10 L68,68 L10,18 L-68,68 L-18,10 Z" fill="none" stroke="${strokeColor}" stroke-width="1"/>
        <text x="0" y="-118" text-anchor="middle" fill="${strokeColor}" font-family="Cinzel, serif" font-size="18" font-weight="700">N</text>
      </g>
    `;
    return `<g class="svg-rhumb-grid" pointer-events="none">${lines.join('')}${compass}</g>`;
  }

  function buildStaticVectorLayers() {
    const vec = window.BRITAIN_VECTOR_MAP;
    if (!vec) return;
    const coastPaths = vec.landPaths.concat(vec.lakePaths).map(
      (d) => `<path d="${d}" fill="none" stroke="#101c1a" stroke-width="1.55" stroke-opacity="0.62" vector-effect="non-scaling-stroke"/>`
    ).join('');
    els.layerCoastInk.innerHTML = coastPaths;
  }

  function renderMapStyle() {
    const vec = window.BRITAIN_VECTOR_MAP;
    const style = state.mapStyle;

    if (style === 'illustrated' || style === 'vintage') {
      els.baseImg.classList.remove('hidden');
      const targetSrc = style === 'illustrated'
        ? './assets/britain-illustrated-hd.webp'
        : './assets/britain-parchment-hd.webp';
      if (!els.baseImg.getAttribute('src').endsWith(targetSrc.slice(2))) {
        els.baseImg.src = targetSrc;
      }
      els.layerCoastInk.style.display = (style === 'illustrated' && state.showCoastInk) ? 'block' : 'none';
      els.layerVectorBase.innerHTML = state.showRhumbGrid
        ? buildRhumbLinesSvg('#d8e8f8', 0.11)
        : '';
      return;
    }

    els.baseImg.classList.add('hidden');
    els.layerCoastInk.style.display = 'none';
    if (!vec) return;

    const isHolo = style === 'vector-tactical';
    const bgFill = isHolo ? 'url(#ocean-holo-grad)' : 'url(#ocean-parchment-grad)';
    const landFill = isHolo ? '#0c2338' : 'url(#land-parchment-grad)';
    const coastStroke = isHolo ? '#4de1f2' : '#2b1e10';
    const shallowStroke = isHolo ? 'rgba(77, 225, 242, 0.24)' : 'rgba(92, 206, 208, 0.28)';
    const forestFill = isHolo ? 'rgba(67, 217, 140, 0.16)' : 'rgba(74, 132, 68, 0.42)';
    const snowFill = isHolo ? 'rgba(195, 240, 255, 0.26)' : 'rgba(244, 248, 252, 0.72)';
    const ridgeStroke = isHolo ? 'rgba(77, 225, 242, 0.28)' : 'rgba(84, 58, 30, 0.34)';
    const rhumbColor = isHolo ? '#4de1f2' : '#d7c399';
    const rhumbOp = isHolo ? 0.13 : 0.16;

    const forestsSvg = (vec.forestPaths || []).map((d) => `<path d="${d}" fill="${forestFill}" stroke="none"/>`).join('');
    const snowSvg = (vec.snowPaths || []).map((d) => `<path d="${d}" fill="${snowFill}" stroke="none"/>`).join('');
    const ridgesSvg = (vec.ridgePaths || []).map((d) => `<path d="${d}" fill="none" stroke="${ridgeStroke}" stroke-width="1.15" stroke-linecap="round"/>`).join('');
    const holoGrid = isHolo
      ? `<g opacity="0.14" stroke="#4de1f2" stroke-width="0.7">
          ${Array.from({ length: 24 }, (_, i) => `<line x1="${i * 102}" y1="0" x2="${i * 102}" y2="${MAP_H}"/>`).join('')}
          ${Array.from({ length: 16 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="${MAP_W}" y2="${i * 100}"/>`).join('')}
         </g>`
      : '';

    els.layerVectorBase.innerHTML = `
      <rect x="0" y="0" width="${MAP_W}" height="${MAP_H}" rx="12" fill="${bgFill}" stroke="${coastStroke}" stroke-opacity="0.4" stroke-width="3"/>
      ${holoGrid}
      ${state.showRhumbGrid ? buildRhumbLinesSvg(rhumbColor, rhumbOp) : ''}
      <path d="${vec.landCompoundPath}" fill="none" stroke="${shallowStroke}" stroke-width="14" stroke-linejoin="round"/>
      <path d="${vec.landCompoundPath}" fill="${landFill}" fill-rule="evenodd" stroke="${coastStroke}" stroke-width="${isHolo ? 2.1 : 2.3}" stroke-linejoin="round" filter="url(#land-shadow)"/>
      <g pointer-events="none">${forestsSvg}${snowSvg}${ridgesSvg}</g>
      <path d="${vec.landCompoundPath}" fill="none" stroke="${coastStroke}" stroke-width="${isHolo ? 1.4 : 1.6}" stroke-linejoin="round" pointer-events="none"/>
    `;
  }

  // ==================== GEOMETRIA POLIGONI & ORDINE SOVRAPPOSIZIONE ====================
  function computePolygonAreaAbs(points) {
    if (!points || points.length < 3) return 0;
    let sum = 0;
    for (let i = 0, n = points.length; i < n; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % n];
      sum += x0 * y1 - x1 * y0;
    }
    return Math.abs(sum) * 0.5;
  }

  function computeCentroid(points) {
    if (!points || !points.length) return [0, 0];
    let area = 0, cx = 0, cy = 0;
    for (let i = 0, n = points.length; i < n; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % n];
      const cross = x0 * y1 - x1 * y0;
      area += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
    }
    if (Math.abs(area) < 1e-3) {
      const sx = points.reduce((s, p) => s + p[0], 0) / points.length;
      const sy = points.reduce((s, p) => s + p[1], 0) / points.length;
      return [sx, sy];
    }
    area *= 0.5;
    return [cx / (6 * area), cy / (6 * area)];
  }

  function polygonToSmoothPath(points, closed = true) {
    if (!points || points.length === 0) return '';
    if (points.length < 3) {
      return 'M' + points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L') + (closed ? ' Z' : '');
    }
    // Se il poligono ha molti vertici estratti da costa (>= 20), usa segmenti precisi leggermente arrotondati
    const ratio = points.length >= 20 ? 0.88 : 0.78;
    const inv = 1 - ratio;
    const n = points.length;
    const cmds = [];
    for (let i = 0; i < n; i++) {
      const prev = points[(i - 1 + n) % n];
      const curr = points[i];
      const next = points[(i + 1) % n];
      const pA = [curr[0] * ratio + prev[0] * inv, curr[1] * ratio + prev[1] * inv];
      const pB = [curr[0] * ratio + next[0] * inv, curr[1] * ratio + next[1] * inv];
      if (i === 0) cmds.push(`M${pA[0].toFixed(1)},${pA[1].toFixed(1)}`);
      else cmds.push(`L${pA[0].toFixed(1)},${pA[1].toFixed(1)}`);
      cmds.push(`Q${curr[0].toFixed(1)},${curr[1].toFixed(1)} ${pB[0].toFixed(1)},${pB[1].toFixed(1)}`);
    }
    cmds.push('Z');
    return cmds.join(' ');
  }

  function ensureTerritoryPatterns(territories) {
    Array.from(els.svgDefs.querySelectorAll('.dyn-pattern')).forEach((el) => el.remove());
    territories.forEach((t) => {
      if (t.pattern === 'stripes') {
        const pat = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
        pat.setAttribute('id', `pat-${t.id}`);
        pat.setAttribute('class', 'dyn-pattern');
        pat.setAttribute('width', '18');
        pat.setAttribute('height', '18');
        pat.setAttribute('patternUnits', 'userSpaceOnUse');
        pat.setAttribute('patternTransform', 'rotate(38)');
        pat.innerHTML = `
          <rect width="18" height="18" fill="${t.color}" fill-opacity="0.24"/>
          <line x1="0" y1="0" x2="0" y2="18" stroke="${t.color}" stroke-width="5" stroke-opacity="0.85"/>
        `;
        els.svgDefs.appendChild(pat);
      } else if (t.pattern === 'dots') {
        const pat = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
        pat.setAttribute('id', `pat-${t.id}`);
        pat.setAttribute('class', 'dyn-pattern');
        pat.setAttribute('width', '16');
        pat.setAttribute('height', '16');
        pat.setAttribute('patternUnits', 'userSpaceOnUse');
        pat.innerHTML = `
          <rect width="16" height="16" fill="${t.color}" fill-opacity="0.16"/>
          <circle cx="8" cy="8" r="2.5" fill="${t.color}" fill-opacity="0.9"/>
        `;
        els.svgDefs.appendChild(pat);
      }
    });
  }

  function renderTerritories() {
    const filtered = (state.world.territories || []).filter((t) => {
      if (state.hiddenIds.has(t.id)) return false;
      if (t.visibility === 'master' && !state.isMaster) return false;
      if (t.kind === 'influence' && !state.layers.influence) return false;
      if (t.kind !== 'influence' && !state.layers.political) return false;
      return true;
    });

    // ORDINA DAL PIÙ GRANDE AL PIÙ PICCOLO: i confini più piccoli vengono disegnati DOPO (sopra i grandi!)
    const sorted = [...filtered].sort((a, b) => computePolygonAreaAbs(b.points) - computePolygonAreaAbs(a.points));

    ensureTerritoryPatterns(sorted);

    const polysSvg = [];
    const labelsSvg = [];

    sorted.forEach((t) => {
      if (!t.points || t.points.length < 3) return;
      const d = polygonToSmoothPath(t.points, true);
      const isSelected = state.selectedItem?.type === 'territory' && state.selectedItem?.id === t.id;
      const fillAttr = (t.pattern === 'stripes' || t.pattern === 'dots')
        ? `url(#pat-${t.id})`
        : (t.pattern === 'none' ? 'transparent' : t.color);
      const dash = t.borderStyle === 'dashed' ? '12 7' : (t.kind === 'influence' ? '9 6' : '');
      const strokeW = isSelected ? 4.4 : (t.borderStyle === 'double' ? 3.2 : 2.3);

      // Alone di contrasto scuro sotto la linea di confine così due confini sovrapposti restano entrambi leggibili
      polysSvg.push(`<path d="${d}" fill="none" stroke="rgba(7,13,23,0.62)" stroke-width="${strokeW + 2.6}" stroke-linejoin="round" pointer-events="none"/>`);

      polysSvg.push(`
        <path
          class="territory-poly ${isSelected ? 'selected' : ''}"
          data-territory-id="${t.id}"
          d="${d}"
          fill="${fillAttr}"
          fill-opacity="${t.opacity ?? 0.22}"
          stroke="${t.color}"
          stroke-width="${strokeW}"
          stroke-opacity="0.95"
          ${dash ? `stroke-dasharray="${dash}"` : ''}
          stroke-linejoin="round"
        />
      `);

      const [cx, cy] = Array.isArray(t.labelPos) && t.labelPos.length === 2
        ? t.labelPos
        : computeCentroid(t.points);
      const isInfluence = t.kind === 'influence';
      const scale = Number(t.labelScale) || 1;
      const fontSize = (isInfluence ? 12.5 : 15) * scale;
      const subSize = 10 * scale;
      const secretPrefix = t.visibility === 'master' ? '♛ ' : '';
      const labelText = secretPrefix + t.name;
      const hitW = Math.max(labelText.length, (t.subtitle || '').length * 0.7) * fontSize * 0.72 + 16;
      const hitH = fontSize + (t.subtitle ? subSize + 8 : 6) + 8;
      labelsSvg.push(`
        <g class="terr-label-g" data-label-terr="${t.id}" transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})" opacity="${isInfluence ? '0.86' : '0.96'}">
          ${state.isMaster ? `<rect class="terr-label-hit" x="${(-hitW / 2).toFixed(1)}" y="${(-fontSize - 4).toFixed(1)}" width="${hitW.toFixed(1)}" height="${hitH.toFixed(1)}" rx="6"/>` : ''}
          <text class="territory-label" fill="${t.color}" font-size="${fontSize.toFixed(1)}" y="0">${escapeHtml(labelText)}</text>
          ${t.subtitle ? `<text class="territory-sublabel" fill="#dbe7f7" font-size="${subSize.toFixed(1)}" y="${(13.5 * scale).toFixed(1)}" opacity="0.82">${escapeHtml(t.subtitle)}</text>` : ''}
        </g>
      `);
    });

    // In Modalità Master mostra anche l'anteprima tratteggiata di eventuali confini proposti dai giocatori
    if (state.isMaster && (state.world.proposals || []).length > 0) {
      state.world.proposals.filter((p) => p.propType === 'territory' && p.points?.length >= 3).forEach((p) => {
        const d = polygonToSmoothPath(p.points, true);
        const [cx, cy] = computeCentroid(p.points);
        polysSvg.push(`<path d="${d}" fill="${p.color || '#4de1f2'}" fill-opacity="0.16" stroke="${p.color || '#4de1f2'}" stroke-width="3" stroke-dasharray="6 5" pointer-events="none"/>`);
        labelsSvg.push(`
          <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
            <text class="territory-label" fill="#ffe08c" font-size="13" y="0">[PROPOSTA] ${escapeHtml(p.name)}</text>
          </g>
        `);
      });
    }

    els.layerTerritories.innerHTML = polysSvg.join('');
    els.layerTerritoryLabels.innerHTML = labelsSvg.join('');

    // Master: trascina le scritte per spostarle, rotellina (o pulsanti A−/A+) per ridimensionarle
    if (state.isMaster) {
      els.layerTerritoryLabels.querySelectorAll('.terr-label-g').forEach((g) => {
        const tid = g.getAttribute('data-label-terr');
        g.addEventListener('pointerdown', (e) => {
          if (state.activeTool) return;
          startDragLabel(e, tid);
        });
        g.addEventListener('wheel', (e) => {
          e.preventDefault();
          e.stopPropagation();
          changeLabelScale(tid, e.deltaY < 0 ? 0.1 : -0.1);
        }, { passive: false });
      });
    }
  }

  function changeLabelScale(tid, delta) {
    const t = state.world.territories.find((x) => x.id === tid);
    if (!t) return;
    t.labelScale = Math.max(0.4, Math.min(4, Math.round(((Number(t.labelScale) || 1) + delta) * 10) / 10));
    saveState();
    renderTerritories();
  }

  function startDragLabel(e, tid) {
    e.stopPropagation();
    const t = state.world.territories.find((x) => x.id === tid);
    if (!t) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = Array.isArray(t.labelPos) && t.labelPos.length === 2 ? [...t.labelPos] : computeCentroid(t.points);
    let dragging = false;

    function onMove(ev) {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 5) dragging = true;
      if (!dragging) return;
      t.labelPos = [
        Math.round(Math.max(0, Math.min(MAP_W, orig[0] + dx / state.camera.zoom))),
        Math.round(Math.max(0, Math.min(MAP_H, orig[1] + dy / state.camera.zoom)))
      ];
      const g = els.layerTerritoryLabels.querySelector(`[data-label-terr="${tid}"]`);
      if (g) g.setAttribute('transform', `translate(${t.labelPos[0]}, ${t.labelPos[1]})`);
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      if (dragging) {
        saveState();
        renderTerritories();
      } else {
        selectItem('territory', tid);
      }
    }

    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
  }


  // ==================== 8 EFFETTI ANIMATI SVG CALAMITÀ ====================
  function buildCalamityFxSvg(cal) {
    const r = Number(cal.radius) || 90;
    const c = cal.color || '#ff4f67';
    const isNeutralized = cal.status === 'neutralized';
    const baseOpacity = isNeutralized ? 0.35 : 0.95;

    let innerFx = '';
    switch (cal.fxType) {
      case 'storm':
        innerFx = `
          <g class="fx-spin-cw">
            <circle cx="0" cy="0" r="${r * 0.88}" fill="none" stroke="${c}" stroke-width="2.6" stroke-dasharray="${r * 0.7} ${r * 0.35}"/>
            <circle cx="0" cy="0" r="${r * 0.62}" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="18 14 6 14"/>
            <path d="M0,-${r * 0.78} A${r * 0.78},${r * 0.78} 0 0,1 ${r * 0.78},0" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
            <path d="M0,${r * 0.78} A${r * 0.78},${r * 0.78} 0 0,1 -${r * 0.78},0" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
          </g>
          <path class="fx-flicker" d="M-12,-${r * 0.55} L4,-8 L-8,-4 L14,${r * 0.55} L-2,6 L9,2 Z" fill="#e0f7ff" stroke="${c}" stroke-width="1.5"/>
        `;
        break;
      case 'necrosis':
        innerFx = `
          <circle class="fx-ripple" cx="0" cy="0" r="${r * 0.92}" fill="none" stroke="${c}" stroke-width="2.5"/>
          <g class="fx-spin-ccw" stroke="${c}" stroke-width="2" fill="none">
            <path d="M-${r * 0.85},-${r * 0.25} Q-15,20 0,0 T${r * 0.85},${r * 0.25}"/>
            <path d="M-${r * 0.25},${r * 0.85} Q20,-15 0,0 T${r * 0.25},-${r * 0.85}"/>
            <polygon points="0,-${r * 0.5} ${r * 0.44},${r * 0.28} -${r * 0.44},${r * 0.28}" stroke-dasharray="7 5" stroke="#ff94c2"/>
          </g>
        `;
        break;
      case 'cryo':
        innerFx = `
          <g class="fx-spin-cw" stroke="${c}" fill="none">
            <polygon points="0,-${r * 0.85} ${r * 0.74},-${r * 0.42} ${r * 0.74},${r * 0.42} 0,${r * 0.85} -${r * 0.74},${r * 0.42} -${r * 0.74},-${r * 0.42}" stroke-width="2.2" fill="${c}" fill-opacity="0.08"/>
            <line x1="0" y1="-${r * 0.88}" x2="0" y2="${r * 0.88}" stroke-width="1.6" stroke="#e0f7ff" stroke-opacity="0.7"/>
            <line x1="-${r * 0.76}" y1="-${r * 0.44}" x2="${r * 0.76}" y2="${r * 0.44}" stroke-width="1.6" stroke="#e0f7ff" stroke-opacity="0.7"/>
            <line x1="${r * 0.76}" y1="-${r * 0.44}" x2="-${r * 0.76}" y2="${r * 0.44}" stroke-width="1.6" stroke="#e0f7ff" stroke-opacity="0.7"/>
          </g>
        `;
        break;
      case 'monolith':
        innerFx = `
          <g class="fx-spin-ccw" stroke="${c}" fill="none">
            <circle cx="0" cy="0" r="${r * 0.88}" stroke-width="2.2" stroke-dasharray="4 8"/>
            <rect x="-${r * 0.52}" y="-${r * 0.52}" width="${r * 1.04}" height="${r * 1.04}" stroke-width="2"/>
            <rect x="-${r * 0.52}" y="-${r * 0.52}" width="${r * 1.04}" height="${r * 1.04}" transform="rotate(45)" stroke-width="2" stroke="#f5d0fe"/>
          </g>
          <polygon class="fx-pulse" points="0,-${r * 0.42} ${r * 0.25},0 0,${r * 0.42} -${r * 0.25},0" fill="${c}" fill-opacity="0.38" stroke="#ffffff" stroke-width="1.8"/>
        `;
        break;
      case 'abyss':
        innerFx = `
          <circle class="fx-ripple" cx="0" cy="0" r="${r * 0.94}" fill="none" stroke="${c}" stroke-width="2.8"/>
          <circle class="fx-ripple-delay" cx="0" cy="0" r="${r * 0.94}" fill="none" stroke="#99f6e4" stroke-width="2"/>
          <g class="fx-spin-cw" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round">
            <path d="M0,0 Q${r * 0.4},-${r * 0.2} ${r * 0.65},-${r * 0.55}"/>
            <path d="M0,0 Q${r * 0.2},${r * 0.4} ${r * 0.55},${r * 0.65}"/>
            <path d="M0,0 Q-${r * 0.4},${r * 0.2} -${r * 0.65},${r * 0.55}"/>
            <path d="M0,0 Q-${r * 0.2},-${r * 0.4} -${r * 0.55},-${r * 0.65}"/>
          </g>
        `;
        break;
      case 'forge':
        innerFx = `
          <g class="fx-spin-cw">
            <circle cx="0" cy="0" r="${r * 0.84}" fill="none" stroke="${c}" stroke-width="6" stroke-dasharray="14 10"/>
            <circle cx="0" cy="0" r="${r * 0.56}" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="8 6"/>
          </g>
          <circle class="fx-pulse" cx="0" cy="0" r="${r * 0.34}" fill="${c}" fill-opacity="0.45" stroke="#fef08a" stroke-width="2"/>
        `;
        break;
      case 'nanite':
        innerFx = `
          <g class="fx-spin-fast" stroke="${c}" fill="none">
            <polygon points="0,-${r * 0.76} ${r * 0.66},-${r * 0.38} ${r * 0.66},${r * 0.38} 0,${r * 0.76} -${r * 0.66},${r * 0.38} -${r * 0.66},-${r * 0.38}" stroke-width="2.2" stroke-dasharray="10 5"/>
            <circle cx="0" cy="-${r * 0.76}" r="5.5" fill="#fff" stroke="${c}" stroke-width="2"/>
            <circle cx="${r * 0.66}" cy="${r * 0.38}" r="5.5" fill="#fff" stroke="${c}" stroke-width="2"/>
            <circle cx="-${r * 0.66}" cy="${r * 0.38}" r="5.5" fill="#fff" stroke="${c}" stroke-width="2"/>
          </g>
        `;
        break;
      default:
        innerFx = `
          <g class="fx-spin-cw" fill="none" stroke="${c}">
            <ellipse cx="0" cy="0" rx="${r * 0.88}" ry="${r * 0.42}" stroke-width="2.2"/>
            <ellipse cx="0" cy="0" rx="${r * 0.88}" ry="${r * 0.42}" transform="rotate(60)" stroke-width="2.2" stroke="#d1fae5"/>
            <ellipse cx="0" cy="0" rx="${r * 0.88}" ry="${r * 0.42}" transform="rotate(120)" stroke-width="2.2"/>
          </g>
        `;
        break;
    }

    const gradId = `cal-grad-${cal.id}`;
    return `
      <defs>
        <radialGradient id="${gradId}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${c}" stop-opacity="0.44"/>
          <stop offset="65%" stop-color="${c}" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="${c}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g class="calamity-group" data-calamity-id="${cal.id}" transform="translate(${cal.x}, ${cal.y})" opacity="${baseOpacity}">
        <circle class="fx-pulse" cx="0" cy="0" r="${r}" fill="url(#${gradId})" stroke="${c}" stroke-opacity="0.45" stroke-width="1.5"/>
        ${innerFx}
        <circle cx="0" cy="0" r="13" fill="#09111d" stroke="${c}" stroke-width="2.6" filter="url(#glow-soft)"/>
        <text x="0" y="4.5" text-anchor="middle" fill="#ffffff" font-family="Cinzel, serif" font-size="12.5" font-weight="700">${escapeHtml(cal.number || '!')}</text>
      </g>
    `;
  }

  function renderCalamities() {
    if (!state.layers.calamities) {
      els.layerCalamities.innerHTML = '';
      return;
    }
    const q = state.searchQuery.trim().toLowerCase();
    const list = (state.world.calamities || []).filter((c) => {
      if (state.hiddenIds.has(c.id)) return false;
      if (c.visibility === 'master' && !state.isMaster) return false;
      if (q && !`${c.name} ${c.region} ${c.threat}`.toLowerCase().includes(q)) return false;
      return true;
    });

    els.layerCalamities.innerHTML = list.map(buildCalamityFxSvg).join('');

    els.layerCalamities.querySelectorAll('.calamity-group').forEach((g) => {
      const id = g.getAttribute('data-calamity-id');
      g.addEventListener('pointerdown', (e) => {
        if (!state.isMaster || state.activeTool) return;
        startDragEntity(e, 'calamity', id);
      });
    });
  }

  // ==================== LUOGHI, TAG CUSTOM & ANTEPRIMA PROPOSTE ====================
  function markerMatchesFilters(m) {
    if (m.visibility === 'master' && !state.isMaster) return false;
    if (state.activeTags.size > 0) {
      const mTags = m.tags || [];
      for (const reqTag of state.activeTags) {
        if (!mTags.includes(reqTag)) return false;
      }
    }
    if (state.searchQuery.trim()) {
      const q = state.searchQuery.trim().toLowerCase().replace(/^#/, '');
      const tagNames = (m.tags || [])
        .map((tid) => state.world.tags.find((t) => t.id === tid)?.label || tid)
        .join(' ');
      const hay = `${m.name} ${m.subtitle || ''} ${m.description || ''} ${tagNames}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function updatePinScale() {
    const z = state.camera.zoom;
    const scale = Math.max(0.12, Math.min(1.08, 0.85 / Math.pow(z, 0.8)));
    els.markersOverlay.style.setProperty('--pin-scale', scale.toFixed(4));
    els.markersOverlay.classList.toggle('lod-overview', z < 0.88);
  }

  function renderMarkers() {
    if (!state.layers.markers) {
      els.markersOverlay.innerHTML = '';
      return;
    }

    const visibleMarkers = (state.world.markers || []).filter(
      (m) => !state.hiddenIds.has(m.id) && (m.visibility !== 'master' || state.isMaster)
    );

    const hasActiveFilter = state.activeTags.size > 0 || state.searchQuery.trim().length > 0;

    let html = visibleMarkers.map((m) => {
      const matches = markerMatchesFilters(m);
      const isSelected = state.selectedItem?.type === 'marker' && state.selectedItem?.id === m.id;
      const isMajor = m.category === 'capital' || m.icon === 'sword' || m.icon === 'monolith';
      const cls = [
        'map-pin',
        isMajor ? 'is-capital' : '',
        m.visibility === 'master' ? 'is-master' : '',
        isSelected ? 'selected' : '',
        hasActiveFilter && !matches ? 'dimmed' : ''
      ].filter(Boolean).join(' ');

      return `
        <div
          class="${cls}"
          data-marker-id="${m.id}"
          style="left:${m.x}px; top:${m.y}px; --pin-color:${m.color || '#eec163'}"
        >
          <div class="pin-badge">${svgIcon(m.icon || 'castle', isMajor ? 18 : 15)}</div>
          <div class="pin-label">${escapeHtml(m.name)}</div>
        </div>
      `;
    }).join('');

    // Mostra in anteprima al Master anche eventuali luoghi proposti dai giocatori
    if (state.isMaster && (state.world.proposals || []).length > 0) {
      const propPins = state.world.proposals.filter((p) => p.propType === 'marker').map((p) => `
        <div
          class="map-pin is-capital"
          data-proposal-id="${p.id}"
          style="left:${p.x}px; top:${p.y}px; --pin-color:${p.color || '#4de1f2'}"
        >
          <div class="pin-badge" style="border-style:dashed">${svgIcon(p.icon || 'castle', 16)}</div>
          <div class="pin-label" style="border-color:#ffe08c;color:#ffe08c">[PROPOSTA] ${escapeHtml(p.name)}</div>
        </div>
      `).join('');
      html += propPins;
    }

    els.markersOverlay.innerHTML = html;
    updatePinScale();

    els.markersOverlay.querySelectorAll('.map-pin[data-marker-id]').forEach((pin) => {
      const id = pin.getAttribute('data-marker-id');
      pin.addEventListener('pointerdown', (e) => {
        if (!state.isMaster || state.activeTool) return;
        startDragEntity(e, 'marker', id);
      });
    });

    els.markersOverlay.querySelectorAll('.map-pin[data-proposal-id]').forEach((pin) => {
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        openProposalsQueueModal();
      });
    });
  }

  function renderTagFilterChips() {
    const tags = (state.world.tags || []).filter((t) => !t.masterOnly || state.isMaster);
    els.tagStrip.innerHTML = tags.map((t) => {
      const active = state.activeTags.has(t.id);
      return `
        <button
          class="tag-chip ${active ? 'active' : ''}"
          data-tag-id="${t.id}"
          style="--chip-color:${t.color}"
        >
          <span class="chip-swatch" style="background:${t.color}"></span>
          #${escapeHtml(t.label)}
        </button>
      `;
    }).join('');

    els.tagStrip.querySelectorAll('.tag-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-tag-id');
        if (state.activeTags.has(tid)) state.activeTags.delete(tid);
        else state.activeTags.add(tid);
        renderTagFilterChips();
        renderMarkers();
        renderDrawerList();
      });
    });
  }

  // ==================== DISEGNO & MODIFICA VERTICI POLIGONI ====================
  function renderEditorHandles() {
    if (state.activeTool === 'draw-territory' || state.activeTool === 'propose-territory') {
      const pts = state.draftPoints;
      if (!pts.length) {
        els.layerEditorHandles.innerHTML = '';
        return;
      }
      const polyPath = polygonToSmoothPath(pts, pts.length >= 3);
      const circles = pts.map(
        (p, idx) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${idx === 0 ? '#eec163' : '#ffffff'}" stroke="#169bb8" stroke-width="3"/>`
      ).join('');
      els.layerEditorHandles.innerHTML = `
        <path d="${polyPath}" fill="rgba(77,225,242,0.22)" stroke="#eec163" stroke-width="3" stroke-dasharray="8 5"/>
        ${circles}
      `;
      return;
    }

    if (state.activeTool === 'edit-vertices' && state.editingTerritoryId) {
      const terr = state.world.territories.find((t) => t.id === state.editingTerritoryId);
      if (!terr || !terr.points) {
        els.layerEditorHandles.innerHTML = '';
        return;
      }
      const pts = terr.points;
      const midpoints = pts.map((p, idx) => {
        const nxt = pts[(idx + 1) % pts.length];
        const mx = (p[0] + nxt[0]) / 2;
        const my = (p[1] + nxt[1]) / 2;
        return `<circle class="midpoint-handle" data-mid-idx="${idx}" cx="${mx}" cy="${my}" r="5.5"><title>Clicca per inserire un nuovo vertice</title></circle>`;
      }).join('');

      const vertices = pts.map(
        (p, idx) => `<circle class="vertex-handle" data-vert-idx="${idx}" cx="${p[0]}" cy="${p[1]}" r="8"><title>Trascina per spostare • Doppio clic per eliminare</title></circle>`
      ).join('');

      els.layerEditorHandles.innerHTML = `${midpoints}${vertices}`;

      els.layerEditorHandles.querySelectorAll('.midpoint-handle').forEach((mh) => {
        mh.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = Number(mh.getAttribute('data-mid-idx'));
          const a = terr.points[idx];
          const b = terr.points[(idx + 1) % terr.points.length];
          terr.points.splice(idx + 1, 0, [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]);
          saveState();
          renderTerritories();
          renderEditorHandles();
        });
      });

      els.layerEditorHandles.querySelectorAll('.vertex-handle').forEach((vh) => {
        const vIdx = Number(vh.getAttribute('data-vert-idx'));
        vh.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          startDragVertex(e, terr, vIdx);
        });
        vh.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          if (terr.points.length <= 3) {
            showToast('Un confine deve avere almeno 3 vertici');
            return;
          }
          terr.points.splice(vIdx, 1);
          saveState();
          renderTerritories();
          renderEditorHandles();
        });
      });
      return;
    }

    els.layerEditorHandles.innerHTML = '';
  }

  function renderAll() {
    updateProposalsBadge();
    renderMapStyle();
    renderTagFilterChips();
    renderTerritories();
    renderCalamities();
    renderMarkers();
    renderEditorHandles();
    renderDrawerList();
    if (state.selectedItem) renderDetailSheet();
  }

  // ==================== CAMERA PAN & PINCH-TO-ZOOM ====================
  function applyCamera() {
    const { x, y, zoom } = state.camera;
    els.stage.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${zoom})`;
    els.zoomReadout.textContent = `${Math.round(zoom * 100)}%`;
    updatePinScale();
  }

  function screenToWorld(clientX, clientY) {
    const rect = els.viewport.getBoundingClientRect();
    const wx = (clientX - rect.left - state.camera.x) / state.camera.zoom;
    const wy = (clientY - rect.top - state.camera.y) / state.camera.zoom;
    return [Math.max(0, Math.min(MAP_W, wx)), Math.max(0, Math.min(MAP_H, wy))];
  }

  function zoomAroundPoint(newZoom, screenX, screenY) {
    const clamped = Math.max(0.28, Math.min(18, newZoom));
    const wx = (screenX - state.camera.x) / state.camera.zoom;
    const wy = (screenY - state.camera.y) / state.camera.zoom;
    state.camera.zoom = clamped;
    state.camera.x = screenX - wx * clamped;
    state.camera.y = screenY - wy * clamped;
    applyCamera();
  }

  function fitMapToScreen(animate = true) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padX = vw < 768 ? 16 : 60;
    const padTop = vw < 768 ? 105 : 110;
    const padBottom = vw < 768 ? 75 : 58;
    const availW = Math.max(200, vw - padX * 2);
    const availH = Math.max(200, vh - padTop - padBottom);
    const zoom = Math.min(availW / MAP_W, availH / MAP_H);
    const x = (vw - MAP_W * zoom) / 2;
    const y = padTop + (availH - MAP_H * zoom) / 2;

    if (animate) {
      els.stage.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)';
      setTimeout(() => { els.stage.style.transition = ''; }, 380);
    }
    state.camera = { x, y, zoom };
    applyCamera();
  }

  function flyToWorldPoint(wx, wy, targetZoom = null) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const z = targetZoom ?? Math.max(state.camera.zoom, vw < 768 ? 1.15 : 1.45);
    const centerY = vw < 768 ? vh * 0.33 : vh * 0.5;
    const centerX = vw < 768 ? vw * 0.5 : vw * 0.46;

    els.stage.style.transition = 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)';
    setTimeout(() => { els.stage.style.transition = ''; }, 440);

    state.camera.zoom = z;
    state.camera.x = centerX - wx * z;
    state.camera.y = centerY - wy * z;
    applyCamera();
  }

  function bindMapInteraction() {
    const activePointers = new Map();
    let lastPanMid = null;
    let lastPinchDist = null;
    let pointerDownPos = null;
    let movedSignificantly = false;

    els.viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        pointerDownPos = { x: e.clientX, y: e.clientY };
        movedSignificantly = false;
        lastPanMid = { x: e.clientX, y: e.clientY };
        lastPinchDist = null;
      } else if (activePointers.size === 2) {
        movedSignificantly = true;
        try { els.viewport.setPointerCapture(e.pointerId); } catch (_) {}
        const pts = Array.from(activePointers.values());
        lastPanMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    });

    els.viewport.addEventListener('pointermove', (e) => {
      if (state.isMaster) {
        const [wx, wy] = screenToWorld(e.clientX, e.clientY);
        els.coordsReadout.textContent = `X:${Math.round(wx)} Y:${Math.round(wy)}`;
      }
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1 && lastPanMid) {
        const dx = e.clientX - lastPanMid.x;
        const dy = e.clientY - lastPanMid.y;
        if (!movedSignificantly && pointerDownPos && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) {
          movedSignificantly = true;
          try { els.viewport.setPointerCapture(e.pointerId); } catch (_) {}
          if (!state.activeTool) els.viewport.classList.add('grabbing');
        }
        if (movedSignificantly) {
          state.camera.x += dx;
          state.camera.y += dy;
          lastPanMid = { x: e.clientX, y: e.clientY };
          applyCamera();
        }
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);

        if (lastPanMid) {
          state.camera.x += mid.x - lastPanMid.x;
          state.camera.y += mid.y - lastPanMid.y;
        }
        if (lastPinchDist && lastPinchDist > 8) {
          zoomAroundPoint(state.camera.zoom * (dist / lastPinchDist), mid.x, mid.y);
        } else {
          applyCamera();
        }
        lastPanMid = mid;
        lastPinchDist = dist;
      }
    });

    function onPointerUp(e) {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      els.viewport.classList.remove('grabbing');

      if (activePointers.size === 1) {
        const rem = Array.from(activePointers.values())[0];
        lastPanMid = { x: rem.x, y: rem.y };
        lastPinchDist = null;
      } else if (activePointers.size === 0) {
        lastPanMid = null;
        lastPinchDist = null;
        if (!movedSignificantly && pointerDownPos) {
          handleMapTap(e.clientX, e.clientY, e.target);
        }
        pointerDownPos = null;
      }
    }

    els.viewport.addEventListener('pointerup', onPointerUp);
    els.viewport.addEventListener('pointercancel', onPointerUp);

    els.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0016);
      zoomAroundPoint(state.camera.zoom * factor, e.clientX, e.clientY);
    }, { passive: false });

    els.viewport.addEventListener('dblclick', (e) => {
      if (state.activeTool) return;
      zoomAroundPoint(state.camera.zoom * 1.65, e.clientX, e.clientY);
    });

    window.addEventListener('resize', () => applyCamera());
  }

  function startDragEntity(e, entityType, id) {
    const startX = e.clientX;
    const startY = e.clientY;
    const list = entityType === 'marker' ? state.world.markers : state.world.calamities;
    const item = list.find((x) => x.id === id);
    if (!item) return;

    const origWx = item.x;
    const origWy = item.y;
    let dragging = false;

    function onMove(ev) {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) > 7) {
        dragging = true;
        e.stopPropagation();
      }
      if (dragging) {
        ev.stopPropagation();
        item.x = Math.round(Math.max(0, Math.min(MAP_W, origWx + dx / state.camera.zoom)));
        item.y = Math.round(Math.max(0, Math.min(MAP_H, origWy + dy / state.camera.zoom)));
        if (entityType === 'marker') renderMarkers();
        else renderCalamities();
      }
    }

    function onUp(ev) {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      if (dragging) {
        ev.stopPropagation();
        saveState();
        showToast(`${item.name} spostato (${item.x}, ${item.y})`);
      }
    }

    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
  }

  function startDragVertex(e, territory, vertexIndex) {
    const startX = e.clientX;
    const startY = e.clientY;
    const origPt = [...territory.points[vertexIndex]];

    function onMove(ev) {
      ev.stopPropagation();
      const dx = (ev.clientX - startX) / state.camera.zoom;
      const dy = (ev.clientY - startY) / state.camera.zoom;
      territory.points[vertexIndex] = [
        Math.round(Math.max(0, Math.min(MAP_W, origPt[0] + dx))),
        Math.round(Math.max(0, Math.min(MAP_H, origPt[1] + dy)))
      ];
      renderTerritories();
      renderEditorHandles();
    }

    function onUp() {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      saveState();
    }

    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
  }

  function handleMapTap(clientX, clientY, target) {
    const [wx, wy] = screenToWorld(clientX, clientY).map(Math.round);

    if (state.activeTool === 'place-label' && state.editingTerritoryId) {
      const terr = state.world.territories.find((t) => t.id === state.editingTerritoryId);
      if (terr) {
        terr.labelPos = [wx, wy];
        saveState();
        renderTerritories();
        showToast(`Scritta "${terr.name}" spostata!`);
      }
      setActiveTool(null);
      return;
    }

    if (state.activeTool === 'add-marker') {
      setActiveTool(null);
      openMarkerEditorModal(null, wx, wy);
      return;
    }

    if (state.activeTool === 'propose-marker') {
      setActiveTool(null);
      openPlayerProposalModal('marker', { x: wx, y: wy });
      return;
    }

    if (state.activeTool === 'add-calamity') {
      setActiveTool(null);
      openCalamityEditorModal(null, wx, wy);
      return;
    }

    if (state.activeTool === 'draw-territory' || state.activeTool === 'propose-territory') {
      state.draftPoints.push([wx, wy]);
      els.btnPolyUndo.classList.toggle('hidden', state.draftPoints.length === 0);
      els.btnPolyFinish.classList.toggle('hidden', state.draftPoints.length < 3);
      els.toolBannerText.textContent = state.draftPoints.length < 3
        ? `Vertici: ${state.draftPoints.length}/3 minimi — Tocca il prossimo punto`
        : `Vertici: ${state.draftPoints.length} — Continua o premi "Completa Poligono"`;
      renderEditorHandles();
      return;
    }

    els.stylePopover.classList.add('hidden');
    const hitEl = document.elementFromPoint(clientX, clientY) || target;
    const pinEl = hitEl?.closest?.('[data-marker-id]');
    if (pinEl) {
      selectItem('marker', pinEl.getAttribute('data-marker-id'));
      return;
    }
    const calEl = hitEl?.closest?.('[data-calamity-id]');
    if (calEl) {
      selectItem('calamity', calEl.getAttribute('data-calamity-id'));
      return;
    }
    const terrEl = hitEl?.closest?.('[data-territory-id]');
    if (terrEl) {
      selectItem('territory', terrEl.getAttribute('data-territory-id'));
      return;
    }
    if (hitEl === els.viewport || hitEl === els.svg || hitEl?.closest?.('#layer-vector-base')) {
      closeDetailSheet();
    }
  }

  // ==================== INDICE CON NASCONDI SINGOLO ELEMENTO & GESTIONE FAZIONI ====================
  function selectItem(type, id, fly = false) {
    // Se l'elemento era nascosto e lo clicchi per ispezionarlo, mostralo
    if (state.hiddenIds.has(id)) {
      state.hiddenIds.delete(id);
      window.KotraSync.saveHiddenIds(state.hiddenIds);
    }
    state.selectedItem = { type, id };
    renderTerritories();
    renderCalamities();
    renderMarkers();
    renderDrawerList();
    renderDetailSheet();
    els.detailSheet.classList.remove('hidden');

    if (fly) {
      if (type === 'marker') {
        const m = state.world.markers.find((x) => x.id === id);
        if (m) flyToWorldPoint(m.x, m.y);
      } else if (type === 'calamity') {
        const c = state.world.calamities.find((x) => x.id === id);
        if (c) flyToWorldPoint(c.x, c.y);
      } else if (type === 'territory') {
        const t = state.world.territories.find((x) => x.id === id);
        if (t && t.points) {
          const [cx, cy] = computeCentroid(t.points);
          flyToWorldPoint(cx, cy, Math.max(state.camera.zoom, 0.95));
        }
      }
    }
  }

  function closeDetailSheet() {
    state.selectedItem = null;
    els.detailSheet.classList.add('hidden');
    renderTerritories();
    renderMarkers();
  }

  function renderDetailSheet() {
    const sel = state.selectedItem;
    if (!sel) return;

    if (sel.type === 'marker') {
      const m = state.world.markers.find((x) => x.id === sel.id);
      if (!m || (m.visibility === 'master' && !state.isMaster)) {
        closeDetailSheet();
        return;
      }
      const faction = getVisibleFaction(m.factionId);
      const tagsHtml = (m.tags || []).map((tid) => {
        const tag = state.world.tags.find((t) => t.id === tid);
        if (!tag || (tag.masterOnly && !state.isMaster)) return '';
        return `<span class="mini-tag" style="border-color:${tag.color};color:${tag.color}">#${escapeHtml(tag.label)}</span>`;
      }).join('');

      els.detailContent.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div>
            <div class="detail-kicker">${m.visibility === 'master' ? '♛ LUOGO SEGRETO MASTER' : (faction ? escapeHtml(faction.name) : 'LUOGO DI BRITAIN')}</div>
            <h3 class="detail-title">${escapeHtml(m.name)}</h3>
            <p class="detail-sub">${escapeHtml(m.subtitle || '')}</p>
          </div>
          <button class="icon-close-btn" id="btn-close-detail">&times;</button>
        </div>
        ${tagsHtml ? `<div class="tag-row" style="margin-bottom:12px">${tagsHtml}</div>` : ''}
        <div class="detail-body">${escapeHtml(m.description || 'Nessuna descrizione inserita.')}</div>
        ${state.isMaster && m.masterNotes ? `
          <div class="master-secret-box">
            <strong>♛ SEGRETI & APPUNTI MASTER</strong>
            ${escapeHtml(m.masterNotes)}
          </div>
        ` : ''}
        <div class="detail-actions">
          <button class="btn" id="btn-detail-fly">Centra</button>
          <button class="btn" id="btn-detail-hide">Nascondi dalla Mappa</button>
          ${state.isMaster ? `
            <button class="btn btn-master" id="btn-detail-edit">Modifica</button>
            <button class="btn btn-danger" id="btn-detail-delete">Elimina</button>
          ` : ''}
        </div>
      `;

      document.getElementById('btn-close-detail').onclick = closeDetailSheet;
      document.getElementById('btn-detail-fly').onclick = () => flyToWorldPoint(m.x, m.y, 2.2);
      document.getElementById('btn-detail-hide').onclick = () => {
        toggleItemHidden(m.id);
        closeDetailSheet();
        showToast(`"${m.name}" nascosto (riattivalo dall'Indice)`);
      };
      if (state.isMaster) {
        document.getElementById('btn-detail-edit').onclick = () => openMarkerEditorModal(m);
        document.getElementById('btn-detail-delete').onclick = () => {
          state.world.markers = state.world.markers.filter((x) => x.id !== m.id);
          saveState();
          closeDetailSheet();
          renderAll();
          showToast('Punto rimosso');
        };
      }
      return;
    }

    if (sel.type === 'calamity') {
      const c = state.world.calamities.find((x) => x.id === sel.id);
      if (!c || (c.visibility === 'master' && !state.isMaster)) {
        closeDetailSheet();
        return;
      }
      els.detailContent.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div>
            <div class="detail-kicker" style="color:${c.color}">CALAMITÀ #${escapeHtml(c.number || '?')}</div>
            <h3 class="detail-title">${escapeHtml(c.name)}</h3>
            <p class="detail-sub">${escapeHtml(c.region || '')} • <span class="status-badge status-${c.status}">${escapeHtml(STATUS_LABELS[c.status] || c.status)}</span></p>
          </div>
          <button class="icon-close-btn" id="btn-close-detail">&times;</button>
        </div>
        <div class="detail-body">${escapeHtml(c.threat || '')}</div>
        ${state.isMaster && c.gimmick ? `
          <div class="master-secret-box">
            <strong>♛ APPUNTI SEGRETI MASTER</strong>
            ${escapeHtml(c.gimmick)}
          </div>
        ` : ''}
        <div class="detail-actions">
          <button class="btn" id="btn-detail-fly">Centra</button>
          <button class="btn" id="btn-detail-hide">Nascondi</button>
          ${state.isMaster ? `
            <button class="btn btn-master" id="btn-detail-edit">Modifica Calamità & Effetti</button>
            <button class="btn btn-danger" id="btn-detail-delete">Elimina</button>
          ` : ''}
        </div>
      `;

      document.getElementById('btn-close-detail').onclick = closeDetailSheet;
      document.getElementById('btn-detail-fly').onclick = () => flyToWorldPoint(c.x, c.y, 1.9);
      document.getElementById('btn-detail-hide').onclick = () => {
        toggleItemHidden(c.id);
        closeDetailSheet();
        showToast(`"${c.name}" nascosta dalla mappa`);
      };
      if (state.isMaster) {
        document.getElementById('btn-detail-edit').onclick = () => openCalamityEditorModal(c);
        document.getElementById('btn-detail-delete').onclick = () => {
          state.world.calamities = state.world.calamities.filter((x) => x.id !== c.id);
          saveState();
          closeDetailSheet();
          renderAll();
          showToast('Calamità rimossa');
        };
      }
      return;
    }

    if (sel.type === 'territory') {
      const t = state.world.territories.find((x) => x.id === sel.id);
      if (!t || (t.visibility === 'master' && !state.isMaster)) {
        closeDetailSheet();
        return;
      }
      const faction = getVisibleFaction(t.factionId);
      const curScalePct = Math.round((Number(t.labelScale) || 1) * 100);
      els.detailContent.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div>
            <div class="detail-kicker" style="color:${t.color}">${t.kind === 'influence' ? 'SFERA D\'INFLUENZA' : 'CONFINE POLITICO / DUCATO'}</div>
            <h3 class="detail-title">${escapeHtml(t.name)}</h3>
            <p class="detail-sub">${escapeHtml(t.subtitle || '')}${faction ? ` • ${escapeHtml(faction.name)}` : ''}</p>
          </div>
          <button class="icon-close-btn" id="btn-close-detail">&times;</button>
        </div>
        <div class="detail-body">${escapeHtml(t.description || '')}</div>
        ${state.isMaster ? `
          <div style="margin-top:12px;padding:9px 11px;border-radius:11px;background:rgba(255,255,255,0.04);border:1px solid var(--border-subtle)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span style="font-size:0.75rem;color:var(--text-muted)">Scritta Territorio: <strong id="lbl-det-scale" style="color:var(--gold-bright)">${curScalePct}%</strong> <small>(trascinala sulla mappa)</small></span>
              <div style="display:flex;gap:5px">
                <button class="btn" id="btn-lbl-move" style="padding:4px 9px;font-size:0.73rem" title="Clicca un punto sulla mappa per spostare qui la scritta">Sposta Scritta</button>
                <button class="btn" id="btn-lbl-smaller" style="padding:4px 9px;font-size:0.75rem">A−</button>
                <button class="btn" id="btn-lbl-bigger" style="padding:4px 9px;font-size:0.75rem">A+</button>
                <button class="btn" id="btn-lbl-reset" style="padding:4px 9px;font-size:0.73rem" title="Riporta scritta al centro">Centra</button>
              </div>
            </div>
          </div>
        ` : ''}
        ${state.isMaster && t.masterNotes ? `
          <div class="master-secret-box">
            <strong>♛ NOTE POLITICHE MASTER</strong>
            ${escapeHtml(t.masterNotes)}
          </div>
        ` : ''}
        <div class="detail-actions">
          <button class="btn" id="btn-detail-hide">Nascondi Confine</button>
          ${state.isMaster ? `
            <button class="btn btn-master" id="btn-detail-edit">Proprietà</button>
            <button class="btn" id="btn-detail-vertices">Modifica Vertici</button>
            <button class="btn btn-danger" id="btn-detail-delete">Elimina</button>
          ` : ''}
        </div>
      `;

      document.getElementById('btn-close-detail').onclick = closeDetailSheet;
      document.getElementById('btn-detail-hide').onclick = () => {
        toggleItemHidden(t.id);
        closeDetailSheet();
        showToast(`"${t.name}" nascosto (riattivalo dall'Indice → Domini)`);
      };
      if (state.isMaster) {
        document.getElementById('btn-lbl-move').onclick = () => {
          state.editingTerritoryId = t.id;
          closeDetailSheet();
          setActiveTool('place-label');
        };
        document.getElementById('btn-lbl-smaller').onclick = () => {
          changeLabelScale(t.id, -0.15);
          document.getElementById('lbl-det-scale').textContent = `${Math.round((Number(t.labelScale) || 1) * 100)}%`;
        };
        document.getElementById('btn-lbl-bigger').onclick = () => {
          changeLabelScale(t.id, 0.15);
          document.getElementById('lbl-det-scale').textContent = `${Math.round((Number(t.labelScale) || 1) * 100)}%`;
        };
        document.getElementById('btn-lbl-reset').onclick = () => {
          delete t.labelPos;
          t.labelScale = 1;
          saveState();
          renderTerritories();
          document.getElementById('lbl-det-scale').textContent = '100%';
          showToast('Scritta riportata al centro');
        };
        document.getElementById('btn-detail-edit').onclick = () => openTerritoryEditorModal(t);
        document.getElementById('btn-detail-vertices').onclick = () => {
          state.editingTerritoryId = t.id;
          closeDetailSheet();
          setActiveTool('edit-vertices');
        };
        document.getElementById('btn-detail-delete').onclick = () => {
          state.world.territories = state.world.territories.filter((x) => x.id !== t.id);
          saveState();
          closeDetailSheet();
          renderAll();
          showToast('Confine rimosso');
        };
      }
    }
  }

  function renderDrawerList() {
    const visibleMarkers = (state.world.markers || []).filter(markerMatchesFilters);
    const visibleCals = (state.world.calamities || []).filter((c) => c.visibility !== 'master' || state.isMaster);
    const visibleTerrs = (state.world.territories || []).filter((t) => t.visibility !== 'master' || state.isMaster);
    const visibleFacs = (state.world.factions || []).filter((f) => f.visibility !== 'master' || state.isMaster);

    document.getElementById('count-markers').textContent = visibleMarkers.length;
    document.getElementById('count-calamities').textContent = visibleCals.length;
    document.getElementById('count-territories').textContent = visibleTerrs.length;

    const facTabBtn = document.querySelector('.drawer-tab[data-tab="factions"]');
    if (facTabBtn) {
      facTabBtn.classList.toggle('hidden', !state.isMaster && visibleFacs.length === 0);
      if (!state.isMaster && visibleFacs.length === 0 && state.drawerTab === 'factions') {
        state.drawerTab = 'markers';
      }
    }

    const unhideBanner = state.hiddenIds.size > 0 && state.drawerTab !== 'factions'
      ? `
        <div class="unhide-all-bar">
          <span>${state.hiddenIds.size} element${state.hiddenIds.size === 1 ? 'o nascosto' : 'i nascosti'}</span>
          <button class="btn" id="btn-unhide-all" style="padding:3px 9px;font-size:0.72rem">Mostra tutti</button>
        </div>
      `
      : '';

    if (state.drawerTab === 'markers') {
      els.drawerList.innerHTML = unhideBanner + (visibleMarkers.map((m) => {
        const isHid = state.hiddenIds.has(m.id);
        const tagsHtml = (m.tags || []).map((tid) => {
          const tag = state.world.tags.find((t) => t.id === tid);
          if (!tag || (tag.masterOnly && !state.isMaster)) return '';
          return `<span class="mini-tag" style="color:${tag.color};border-color:${tag.color}">#${escapeHtml(tag.label)}</span>`;
        }).join('');
        return `
          <div class="list-card ${isHid ? 'item-hidden' : ''}" data-jump-type="marker" data-jump-id="${m.id}">
            <div class="list-card-top">
              <div class="list-card-title" style="color:${m.color}">
                ${svgIcon(m.icon, 16)}
                <span>${escapeHtml(m.visibility === 'master' ? '♛ ' + m.name : m.name)}</span>
              </div>
              <button class="eye-toggle-btn ${isHid ? 'is-hidden' : ''}" data-hide-id="${m.id}" title="${isHid ? 'Mostra sulla mappa' : 'Nascondi dalla mappa'}">
                ${eyeButtonSvg(isHid)}
              </button>
            </div>
            <div class="list-card-sub">${escapeHtml(m.subtitle || '')}</div>
            ${tagsHtml ? `<div class="tag-row">${tagsHtml}</div>` : ''}
          </div>
        `;
      }).join('') || '<p style="color:var(--text-muted);padding:12px;font-size:0.82rem">Nessun luogo corrisponde ai filtri attivi.</p>');
    } else if (state.drawerTab === 'calamities') {
      els.drawerList.innerHTML = unhideBanner + visibleCals.map((c) => {
        const isHid = state.hiddenIds.has(c.id);
        return `
          <div class="list-card ${isHid ? 'item-hidden' : ''}" data-jump-type="calamity" data-jump-id="${c.id}">
            <div class="list-card-top">
              <div class="list-card-title" style="color:${c.color}">
                <span>#${escapeHtml(c.number)} ${escapeHtml(c.name)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <span class="status-badge status-${c.status}">${escapeHtml(STATUS_LABELS[c.status] || c.status)}</span>
                <button class="eye-toggle-btn ${isHid ? 'is-hidden' : ''}" data-hide-id="${c.id}" title="${isHid ? 'Mostra sulla mappa' : 'Nascondi dalla mappa'}">
                  ${eyeButtonSvg(isHid)}
                </button>
              </div>
            </div>
            <div class="list-card-sub">${escapeHtml(c.region)}</div>
          </div>
        `;
      }).join('');
    } else if (state.drawerTab === 'territories') {
      els.drawerList.innerHTML = unhideBanner + visibleTerrs.map((t) => {
        const isHid = state.hiddenIds.has(t.id);
        return `
          <div class="list-card ${isHid ? 'item-hidden' : ''}" data-jump-type="territory" data-jump-id="${t.id}">
            <div class="list-card-top">
              <div class="list-card-title" style="color:${t.color}">
                <span>${escapeHtml(t.visibility === 'master' ? '♛ ' + t.name : t.name)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <span class="mini-tag">${t.kind === 'influence' ? 'Influenza' : 'Dominio'}</span>
                <button class="eye-toggle-btn ${isHid ? 'is-hidden' : ''}" data-hide-id="${t.id}" title="${isHid ? 'Mostra sulla mappa' : 'Nascondi dalla mappa'}">
                  ${eyeButtonSvg(isHid)}
                </button>
              </div>
            </div>
            <div class="list-card-sub">${escapeHtml(t.subtitle || '')}</div>
          </div>
        `;
      }).join('');
    } else {
      // TAB FAZIONI: Il Master può decidere quali Fazioni i giocatori possono vedere e quali sono segrete!
      const masterFactionBar = state.isMaster
        ? `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 2px 6px">
            <span style="font-size:0.74rem;color:#d8b9ff">♛ Controllo Visibilità Fazioni</span>
            <button class="btn btn-master" id="btn-add-faction" style="padding:5px 10px;font-size:0.74rem">+ Nuova Fazione</button>
          </div>
        `
        : '';

      els.drawerList.innerHTML = masterFactionBar + visibleFacs.map((f) => {
        const isSecret = f.visibility === 'master';
        return `
          <div class="list-card" style="cursor:default">
            <div class="list-card-top">
              <div class="list-card-title" style="color:${f.color}">${escapeHtml(isSecret ? '♛ ' + f.name : f.name)}</div>
              ${state.isMaster ? `
                <button
                  class="btn ${isSecret ? 'btn-master' : ''}"
                  data-toggle-fac-vis="${f.id}"
                  style="padding:3px 9px;font-size:0.69rem"
                  title="Cambia visibilità di questa fazione per i Giocatori"
                >
                  ${isSecret ? '♛ Nascosta ai Giocatori' : '👁 Visibile ai Giocatori'}
                </button>
              ` : ''}
            </div>
            <div class="list-card-sub" style="color:var(--gold-bright);margin-top:4px">Guida: ${escapeHtml(f.leader)}</div>
            <div class="list-card-sub" style="margin-top:6px;line-height:1.45">${escapeHtml(f.summary)}</div>
            ${state.isMaster ? `
              <div style="display:flex;gap:6px;margin-top:8px">
                <button class="btn" data-edit-fac="${f.id}" style="padding:3px 9px;font-size:0.7rem">Modifica</button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    const unhideAllBtn = document.getElementById('btn-unhide-all');
    if (unhideAllBtn) {
      unhideAllBtn.onclick = () => {
        state.hiddenIds.clear();
        window.KotraSync.saveHiddenIds(state.hiddenIds);
        renderAll();
      };
    }

    els.drawerList.querySelectorAll('[data-hide-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleItemHidden(btn.getAttribute('data-hide-id'));
      });
    });

    els.drawerList.querySelectorAll('[data-jump-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const tp = card.getAttribute('data-jump-type');
        const id = card.getAttribute('data-jump-id');
        if (window.innerWidth < 768) els.atlasDrawer.classList.add('hidden');
        selectItem(tp, id, true);
      });
    });

    if (state.isMaster && state.drawerTab === 'factions') {
      const addFacBtn = document.getElementById('btn-add-faction');
      if (addFacBtn) addFacBtn.onclick = () => openFactionEditorModal(null);

      els.drawerList.querySelectorAll('[data-toggle-fac-vis]').forEach((btn) => {
        btn.onclick = () => {
          const fid = btn.getAttribute('data-toggle-fac-vis');
          const fac = state.world.factions.find((x) => x.id === fid);
          if (!fac) return;
          fac.visibility = fac.visibility === 'master' ? 'public' : 'master';
          saveState();
          renderAll();
          showToast(fac.visibility === 'master'
            ? `"${fac.name}" ora è SEGRETA (nascosta ai Giocatori)`
            : `"${fac.name}" ora è VISIBILE ai Giocatori`);
        };
      });

      els.drawerList.querySelectorAll('[data-edit-fac]').forEach((btn) => {
        btn.onclick = () => {
          const fac = state.world.factions.find((x) => x.id === btn.getAttribute('data-edit-fac'));
          if (fac) openFactionEditorModal(fac);
        };
      });
    }
  }

  // ==================== STRUMENTI, PROPOSTE GIOCATORI & MODALI ====================
  function setActiveTool(tool) {
    state.activeTool = tool;
    document.querySelectorAll('.tool-btn[data-tool]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tool') === tool);
    });
    document.getElementById('tool-propose-marker').classList.toggle('active', tool === 'propose-marker');
    document.getElementById('tool-propose-territory').classList.toggle('active', tool === 'propose-territory');

    if (!tool) {
      state.draftPoints = [];
      state.editingTerritoryId = null;
      els.toolBanner.classList.add('hidden');
      els.viewport.classList.remove('crosshair');
      renderEditorHandles();
      return;
    }

    els.viewport.classList.add('crosshair');
    els.toolBanner.classList.remove('hidden');
    els.btnPolyUndo.classList.add('hidden');
    els.btnPolyFinish.classList.add('hidden');

    if (tool === 'add-marker') {
      els.toolBannerText.textContent = 'Tocca la mappa per aggiungere un Luogo (puoi cliccare anche sopra i territori)';
    } else if (tool === 'propose-marker') {
      els.toolBannerText.textContent = 'Tocca la mappa nel punto in cui vuoi proporre un nuovo Luogo al Master';
    } else if (tool === 'add-calamity') {
      els.toolBannerText.textContent = 'Tocca la mappa per posizionare l\'epicentro della Calamità';
    } else if (tool === 'draw-territory') {
      state.draftPoints = [];
      els.toolBannerText.textContent = 'Tocca la mappa per tracciare i vertici del confine (i confini più piccoli staranno automaticamente sopra)';
    } else if (tool === 'propose-territory') {
      state.draftPoints = [];
      els.toolBannerText.textContent = 'Tocca la mappa per tracciare il confine da proporre al Master (min. 3 punti)';
    } else if (tool === 'edit-vertices') {
      els.toolBannerText.textContent = 'Trascina i vertici bianchi • Clicca (+) per aggiungere • Doppio clic per eliminare';
    } else if (tool === 'place-label') {
      els.toolBannerText.textContent = 'Tocca il punto esatto sulla mappa dove vuoi posizionare la scritta del territorio';
    }
    renderEditorHandles();
  }

  function openModal(html) {
    els.modalDialog.innerHTML = html;
    els.modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('hidden');
    els.modalDialog.innerHTML = '';
  }

  // Finestra "Sei sicuro?" riutilizzabile
  function openConfirmLoadModal(title, message, onConfirm) {
    openModal(`
      <h3>${escapeHtml(title)}</h3>
      <p class="modal-lead" style="line-height:1.55;font-size:0.85rem;color:#e2ebf7">${escapeHtml(message)}</p>
      <div class="modal-footer">
        <button class="btn" id="btn-conf-no">Annulla</button>
        <button class="btn btn-primary" id="btn-conf-yes">Sì, sono sicuro</button>
      </div>
    `);
    document.getElementById('btn-conf-no').onclick = closeModal;
    document.getElementById('btn-conf-yes').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  // MODALE PROPOSTA GIOCATORI (100% Spoiler-Free: NESSUNA fazione/affiliazione o tag segreto!)
  function openPlayerProposalModal(propType, geom) {
    const isMarker = propType === 'marker';
    const prop = {
      id: uid('prop'),
      propType,
      author: localStorage.getItem('kotra2_player_name') || '',
      name: '',
      subtitle: '',
      color: '#4de1f2',
      icon: 'castle',
      pattern: 'solid',
      description: '',
      createdAt: new Date().toISOString(),
      ...(isMarker ? { x: geom.x, y: geom.y } : { points: geom.points })
    };

    function renderPropForm() {
      const safeIconsHtml = isMarker
        ? `
          <div>
            <label class="field-label">Icona</label>
            <div class="icon-picker-grid" style="grid-template-columns:repeat(8,1fr)">
              ${PLAYER_SAFE_ICONS.map((k) => `
                <button type="button" class="icon-pick-btn ${prop.icon === k ? 'selected' : ''}" data-picon="${k}">
                  ${svgIcon(k, 18)}
                </button>
              `).join('')}
            </div>
          </div>
        `
        : `
          <div>
            <label class="field-label">Stile Area Proposta</label>
            <select id="fp-pat" class="field-select">
              <option value="solid" ${prop.pattern === 'solid' ? 'selected' : ''}>Area Continua</option>
              <option value="stripes" ${prop.pattern === 'stripes' ? 'selected' : ''}>Area Tratteggiata</option>
              <option value="none" ${prop.pattern === 'none' ? 'selected' : ''}>Solo Linea di Confine</option>
            </select>
          </div>
        `;

      openModal(`
        <h3>${isMarker ? 'Proponi un Nuovo Luogo al Master' : 'Proponi un Nuovo Confine al Master'}</h3>
        <p class="modal-lead">Il Master riceverà la tua proposta, potrà esaminarla sulla mappa e decidere se approvarla o rifiutarla.</p>
        <div class="form-grid">
          <div class="form-row-2">
            <div>
              <label class="field-label">Il tuo Nome (Giocatore) *</label>
              <input id="fp-author" class="field-input" value="${escapeHtml(prop.author)}" placeholder="Es. Simo / Ragna" />
            </div>
            <div style="display:flex;gap:8px">
              <div style="flex:1">
                <label class="field-label">Nome ${isMarker ? 'Luogo' : 'Territorio'} *</label>
                <input id="fp-name" class="field-input" value="${escapeHtml(prop.name)}" placeholder="${isMarker ? 'Es. Accampamento Esploratori' : 'Es. Zona Sicura Sud'}" />
              </div>
              <div style="width:60px">
                <label class="field-label">Colore</label>
                <input type="color" id="fp-color" class="field-input" style="height:38px;padding:3px" value="${prop.color}" />
              </div>
            </div>
          </div>

          <div>
            <label class="field-label">Sottotitolo breve</label>
            <input id="fp-sub" class="field-input" value="${escapeHtml(prop.subtitle)}" placeholder="Es. Scoperto durante la sessione" />
          </div>

          ${safeIconsHtml}

          <div>
            <label class="field-label">Descrizione / Appunti per il Master</label>
            <textarea id="fp-desc" class="field-textarea" placeholder="Descrivi cosa avete trovato o perché proponi questo elemento...">${escapeHtml(prop.description)}</textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" id="fp-cancel">Annulla</button>
          <button class="btn btn-primary" id="fp-submit">Crea & Invia Proposta al Master</button>
        </div>
      `);

      const syncFields = () => {
        prop.author = document.getElementById('fp-author').value.trim();
        prop.name = document.getElementById('fp-name').value.trim();
        prop.color = document.getElementById('fp-color').value;
        prop.subtitle = document.getElementById('fp-sub').value.trim();
        prop.description = document.getElementById('fp-desc').value.trim();
        const patEl = document.getElementById('fp-pat');
        if (patEl) prop.pattern = patEl.value;
      };

      els.modalDialog.querySelectorAll('[data-picon]').forEach((b) => {
        b.onclick = () => {
          syncFields();
          prop.icon = b.getAttribute('data-picon');
          renderPropForm();
        };
      });

      document.getElementById('fp-cancel').onclick = closeModal;
      document.getElementById('fp-submit').onclick = async () => {
        syncFields();
        if (!prop.author || !prop.name) {
          showToast('Inserisci il tuo nome e il nome della proposta');
          return;
        }
        localStorage.setItem('kotra2_player_name', prop.author);

        const submitBtn = document.getElementById('fp-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Invio in corso...';

        try {
          await window.KotraSync.submitProposal(prop);
          closeModal();
          showToast('Proposta inviata direttamente al Master!');
        } catch (err) {
          // Fallback offline/link se la rete non risponde
          state.world.proposals = state.world.proposals || [];
          state.world.proposals.push(prop);
          window.KotraSync.saveLocalWorld(state.world);
          const propUrl = await window.KotraSync.buildProposalShareUrl(prop);
          openModal(`
            <h3>Database offline — Link di Emergenza</h3>
            <p class="modal-lead">Non è stato possibile contattare il server (${escapeHtml(err.message)}). Puoi comunque mandare questo link al Master:</p>
            <div style="display:flex;gap:6px">
              <input class="field-input" readonly value="${escapeHtml(propUrl)}" />
              <button class="btn btn-primary" id="fp-copy-btn">Copia</button>
            </div>
            <div class="modal-footer"><button class="btn" id="fp-done">Chiudi</button></div>
          `);
          document.getElementById('fp-copy-btn').onclick = () => {
            navigator.clipboard?.writeText(propUrl);
            showToast('Link copiato');
          };
          document.getElementById('fp-done').onclick = closeModal;
        }
      };
    }

    renderPropForm();
  }

  // CODA DI MODERAZIONE PROPOSTE DEL MASTER (Accetta / Rifiuta)
  function openProposalsQueueModal() {
    const list = state.world.proposals || [];
    const cardsHtml = list.length === 0
      ? '<p style="color:var(--text-muted);font-size:0.84rem;padding:12px 0">Nessuna proposta dei giocatori in attesa.</p>'
      : list.map((p) => `
          <div class="sync-card" style="border-color:${p.color || '#4de1f2'}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div>
                <h4 style="color:${p.color || '#ffe08c'}">${p.propType === 'marker' ? '📍 Luogo:' : '🗺️ Confine:'} ${escapeHtml(p.name)}</h4>
                <p style="margin-bottom:4px">Proposto da <strong>${escapeHtml(p.author || 'Giocatore')}</strong>${p.subtitle ? ` • ${escapeHtml(p.subtitle)}` : ''}</p>
              </div>
            </div>
            <p style="color:#dde6f2;margin-top:4px">${escapeHtml(p.description || 'Nessuna nota aggiuntiva.')}</p>
            <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px">
              <button class="btn" data-prop-fly="${p.id}">Vedi sulla Mappa</button>
              <button class="btn btn-primary" data-prop-accept="${p.id}">✓ Accetta & Aggiungi</button>
              <button class="btn btn-danger" data-prop-reject="${p.id}">✕ Rifiuta</button>
            </div>
          </div>
        `).join('');

    openModal(`
      <h3>♛ Proposte dei Giocatori (${list.length})</h3>
      <p class="modal-lead">Approva per trasformare la proposta in un elemento ufficiale della mappa (potrai poi assegnargli fazione o tag Master), oppure rifiutala.</p>
      <div style="max-height:58vh;overflow-y:auto">${cardsHtml}</div>
      <div class="modal-footer">
        <button class="btn" id="btn-propq-close">Chiudi</button>
      </div>
    `);

    document.getElementById('btn-propq-close').onclick = closeModal;

    els.modalDialog.querySelectorAll('[data-prop-fly]').forEach((btn) => {
      btn.onclick = () => {
        const p = state.world.proposals.find((x) => x.id === btn.getAttribute('data-prop-fly'));
        if (!p) return;
        closeModal();
        if (p.propType === 'marker') flyToWorldPoint(p.x, p.y, 1.8);
        else if (p.points?.length) {
          const [cx, cy] = computeCentroid(p.points);
          flyToWorldPoint(cx, cy, 1.2);
        }
      };
    });

    els.modalDialog.querySelectorAll('[data-prop-accept]').forEach((btn) => {
      btn.onclick = async () => {
        const pid = btn.getAttribute('data-prop-accept');
        const p = state.world.proposals.find((x) => x.id === pid);
        if (!p) return;

        if (p.propType === 'marker') {
          state.world.markers.push({
            id: uid('poi'),
            name: p.name,
            subtitle: p.subtitle || `Scoperto da ${p.author}`,
            category: 'city',
            icon: p.icon || 'castle',
            color: p.color || '#4de1f2',
            x: p.x,
            y: p.y,
            tags: ['proposta'],
            factionId: '',
            visibility: 'public',
            description: p.description || '',
            masterNotes: `Proposta approvata di ${p.author}`
          });
        } else {
          state.world.territories.push({
            id: uid('terr'),
            name: p.name,
            subtitle: p.subtitle || `Tracciato da ${p.author}`,
            kind: 'political',
            factionId: '',
            color: p.color || '#4de1f2',
            opacity: 0.24,
            pattern: p.pattern || 'solid',
            borderStyle: 'solid',
            visibility: 'public',
            description: p.description || '',
            masterNotes: `Confine proposto da ${p.author}`,
            points: p.points
          });
        }

        if (p.remote && state.masterPin) {
          try { await window.KotraSync.masterDeleteProposal(state.masterPin, pid); } catch (_) {}
        }
        state.world.proposals = state.world.proposals.filter((x) => x.id !== pid);
        saveState();
        await pushLiveSave(false);
        renderAll();
        openProposalsQueueModal();
        showToast(`Proposta "${p.name}" accettata e pubblicata online!`);
      };
    });

    els.modalDialog.querySelectorAll('[data-prop-reject]').forEach((btn) => {
      btn.onclick = async () => {
        const pid = btn.getAttribute('data-prop-reject');
        const p = state.world.proposals.find((x) => x.id === pid);
        if (p?.remote && state.masterPin) {
          try { await window.KotraSync.masterDeleteProposal(state.masterPin, pid); } catch (_) {}
        }
        state.world.proposals = state.world.proposals.filter((x) => x.id !== pid);
        saveState();
        renderAll();
        openProposalsQueueModal();
        showToast(`Proposta "${p?.name || ''}" rifiutata`);
      };
    });
  }

  // Editor Fazione (Con visibilità Giocatori vs Solo Master)
  function openFactionEditorModal(existing) {
    const isEdit = Boolean(existing);
    const f = existing ? { ...existing } : {
      id: uid('fac'),
      name: '',
      color: '#eec163',
      leader: '',
      summary: '',
      visibility: 'public'
    };

    openModal(`
      <h3>${isEdit ? '♛ Modifica Fazione' : '♛ Nuova Fazione'}</h3>
      <p class="modal-lead">Scegli se questa fazione deve essere visibile ai giocatori o mantenuta segreta.</p>
      <div class="form-grid">
        <div class="form-row-2">
          <div>
            <label class="field-label">Nome Fazione *</label>
            <input id="ff-name" class="field-input" value="${escapeHtml(f.name)}" placeholder="Es. Fir Bolg" />
          </div>
          <div style="display:flex;gap:8px">
            <div style="flex:1">
              <label class="field-label">Visibilità ai Giocatori</label>
              <select id="ff-vis" class="field-select">
                <option value="public" ${f.visibility !== 'master' ? 'selected' : ''}>👁 Visibile ai Giocatori</option>
                <option value="master" ${f.visibility === 'master' ? 'selected' : ''}>♛ Segreta (Solo Master)</option>
              </select>
            </div>
            <div style="width:62px">
              <label class="field-label">Colore</label>
              <input type="color" id="ff-col" class="field-input" style="height:38px;padding:3px" value="${f.color}" />
            </div>
          </div>
        </div>
        <div>
          <label class="field-label">Leader / Guida</label>
          <input id="ff-leader" class="field-input" value="${escapeHtml(f.leader)}" />
        </div>
        <div>
          <label class="field-label">Descrizione Fazione</label>
          <textarea id="ff-sum" class="field-textarea">${escapeHtml(f.summary)}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        ${isEdit ? '<button class="btn btn-danger" id="ff-del" style="margin-right:auto">Elimina Fazione</button>' : ''}
        <button class="btn" id="ff-cancel">Annulla</button>
        <button class="btn btn-primary" id="ff-save">Salva Fazione</button>
      </div>
    `);

    document.getElementById('ff-cancel').onclick = closeModal;
    if (isEdit) {
      document.getElementById('ff-del').onclick = () => {
        state.world.factions = state.world.factions.filter((x) => x.id !== f.id);
        saveState();
        closeModal();
        renderAll();
        showToast('Fazione eliminata');
      };
    }
    document.getElementById('ff-save').onclick = () => {
      f.name = document.getElementById('ff-name').value.trim();
      f.visibility = document.getElementById('ff-vis').value;
      f.color = document.getElementById('ff-col').value;
      f.leader = document.getElementById('ff-leader').value.trim();
      f.summary = document.getElementById('ff-sum').value.trim();
      if (!f.name) {
        showToast('Inserisci il nome della fazione');
        return;
      }
      if (isEdit) {
        const idx = state.world.factions.findIndex((x) => x.id === f.id);
        if (idx >= 0) state.world.factions[idx] = f;
      } else {
        state.world.factions.push(f);
      }
      saveState();
      closeModal();
      renderAll();
      showToast('Fazione salvata');
    };
  }

  // Sblocco Modalità Master con PIN
  function toggleMasterMode() {
    if (state.isMaster) {
      state.isMaster = false;
      state.masterPin = null;
      document.body.classList.remove('master-active');
      setActiveTool(null);
      els.btnModeToggle.classList.remove('mode-master');
      els.modeLabel.textContent = 'Giocatore';
      els.masterToolbar.classList.add('hidden');
      els.playerToolbar.classList.remove('hidden');
      els.coordsReadout.classList.add('hidden');
      closeDetailSheet();
      renderAll();
      showToast('Vista Giocatore attiva (Segreti e fazioni occulte nascosti)');
      return;
    }

    openModal(`
      <h3>♛ Accesso Modalità Master</h3>
      <p class="modal-lead">Inserisci il PIN Master per sbloccare gli strumenti di modifica.</p>
      <div class="form-grid">
        <div>
          <label class="field-label">PIN Master</label>
          <input type="password" id="inp-master-pin" class="field-input" placeholder="Inserisci PIN..." autofocus />
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn" id="btn-modal-cancel">Annulla</button>
        <button class="btn btn-master" id="btn-pin-unlock">Sblocca Master</button>
      </div>
    `);

    const inp = document.getElementById('inp-master-pin');
    const unlock = async () => {
      const pin = inp.value.trim();
      if (!pin) return;
      const btn = document.getElementById('btn-pin-unlock');
      btn.disabled = true;
      btn.textContent = 'Verifica...';

      try {
        await window.KotraSync.masterVerify(pin);
        window.KotraSync.setMasterPin(pin);
        state.masterPin = pin;

        const remoteMaster = await window.KotraSync.masterLoad(pin);
        if (remoteMaster && remoteMaster.markers && remoteMaster.markers.length > 0) {
          state.world = remoteMaster;
          state.world.proposals = [];
          window.KotraSync.saveLocalWorld(state.world);
        }

        closeModal();
        state.isMaster = true;
        document.body.classList.add('master-active');
        setActiveTool(null);
        els.btnModeToggle.classList.add('mode-master');
        els.modeLabel.textContent = 'Master ♛';
        els.masterToolbar.classList.remove('hidden');
        els.playerToolbar.classList.add('hidden');
        els.coordsReadout.classList.remove('hidden');

        if (!remoteMaster || !remoteMaster.markers || remoteMaster.markers.length === 0) {
          await pushLiveSave(true);
        }
        await refreshRemoteProposals();
        renderAll();

        const pCount = (state.world.proposals || []).length;
        showToast(pCount > 0 ? `Modalità Master attiva! Hai ${pCount} propost${pCount === 1 ? 'a' : 'e'} dei giocatori.` : 'Modalità Master live attiva! Puoi trascinare pin e scritte dei territori.');
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Sblocca Master';
        showToast(err.message || 'PIN errato');
      }
    };
    document.getElementById('btn-modal-cancel').onclick = closeModal;
    document.getElementById('btn-pin-unlock').onclick = unlock;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') unlock(); });
  }

  // Editor Città / Punto Custom (Master)
  function openMarkerEditorModal(existing, defaultX = 830, defaultY = 860) {
    const isEdit = Boolean(existing);
    const m = existing ? { ...existing, tags: [...(existing.tags || [])] } : {
      id: uid('poi'),
      name: '',
      subtitle: '',
      category: 'city',
      icon: 'castle',
      color: '#eec163',
      x: defaultX,
      y: defaultY,
      tags: [],
      factionId: 'crown',
      visibility: 'public',
      description: '',
      masterNotes: ''
    };

    function renderModalBody() {
      const iconsGrid = Object.keys(ICONS).map((k) => `
        <button type="button" class="icon-pick-btn ${m.icon === k ? 'selected' : ''}" data-icon="${k}" title="${escapeHtml(ICON_LABELS[k])}">
          ${svgIcon(k, 19)}
        </button>
      `).join('');

      const tagsPills = (state.world.tags || []).map((t) => `
        <button type="button" class="tag-select-pill ${m.tags.includes(t.id) ? 'selected' : ''}" data-tid="${t.id}" style="border-color:${t.color}">
          #${escapeHtml(t.label)}${t.masterOnly ? ' ♛' : ''}
        </button>
      `).join('');

      const facOpts = `<option value="">Nessuna Fazione</option>` + (state.world.factions || []).map((f) =>
        `<option value="${f.id}" ${m.factionId === f.id ? 'selected' : ''}>${escapeHtml(f.name)}${f.visibility === 'master' ? ' (♛ Segreta)' : ''}</option>`
      ).join('');

      openModal(`
        <h3>${isEdit ? 'Modifica Luogo / Punto' : 'Nuovo Luogo sulla Mappa'}</h3>
        <p class="modal-lead">Coordinate mappa: X ${m.x} • Y ${m.y}</p>
        <div class="form-grid">
          <div class="form-row-2">
            <div>
              <label class="field-label">Nome Città / Punto *</label>
              <input id="f-m-name" class="field-input" value="${escapeHtml(m.name)}" />
            </div>
            <div>
              <label class="field-label">Sottotitolo / Ruolo</label>
              <input id="f-m-sub" class="field-input" value="${escapeHtml(m.subtitle)}" />
            </div>
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label">Importanza / Scala</label>
              <select id="f-m-cat" class="field-select">
                <option value="capital" ${m.category === 'capital' ? 'selected' : ''}>Capitale / Luogo Chiave (Etichetta sempre visibile)</option>
                <option value="city" ${m.category === 'city' ? 'selected' : ''}>Città / Ducato</option>
                <option value="fortress" ${m.category === 'fortress' ? 'selected' : ''}>Fortezza / Avamposto</option>
                <option value="port" ${m.category === 'port' ? 'selected' : ''}>Porto / Scalo</option>
                <option value="ruins" ${m.category === 'ruins' ? 'selected' : ''}>Rovine / Santuario</option>
                <option value="industrial" ${m.category === 'industrial' ? 'selected' : ''}>Polo Industriale</option>
                <option value="secret" ${m.category === 'secret' ? 'selected' : ''}>Nodo Segreto</option>
              </select>
            </div>
            <div style="display:flex;gap:8px">
              <div style="flex:1">
                <label class="field-label">Visibilità</label>
                <select id="f-m-vis" class="field-select">
                  <option value="public" ${m.visibility === 'public' ? 'selected' : ''}>Pubblico (Giocatori)</option>
                  <option value="master" ${m.visibility === 'master' ? 'selected' : ''}>Solo Master ♛</option>
                </select>
              </div>
              <div style="width:66px">
                <label class="field-label">Colore</label>
                <input type="color" id="f-m-color" class="field-input" style="height:38px;padding:3px" value="${m.color}" />
              </div>
            </div>
          </div>

          <div>
            <label class="field-label">Fazione / Affiliazione (se la fazione è ♛ Segreta, l'affiliazione sarà nascosta ai giocatori)</label>
            <select id="f-m-fac" class="field-select">${facOpts}</select>
          </div>

          <div>
            <label class="field-label">Icona sulla Mappa</label>
            <div class="icon-picker-grid">${iconsGrid}</div>
          </div>

          <div>
            <label class="field-label">Tag Custom</label>
            <div class="tag-selector-wrap">${tagsPills}</div>
            <div class="inline-add-tag">
              <input id="f-new-tag-label" class="field-input" placeholder="Nuovo tag custom..." />
              <input type="color" id="f-new-tag-color" class="field-input" style="width:52px;padding:3px" value="#4de1f2" />
              <button type="button" class="btn" id="btn-inline-create-tag">+ Tag</button>
            </div>
          </div>

          <div>
            <label class="field-label">Descrizione Pubblica</label>
            <textarea id="f-m-desc" class="field-textarea">${escapeHtml(m.description)}</textarea>
          </div>

          <div>
            <label class="field-label" style="color:#d4b3ff">♛ Note Segrete Master</label>
            <textarea id="f-m-notes" class="field-textarea">${escapeHtml(m.masterNotes || '')}</textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn" id="btn-m-cancel">Annulla</button>
          <button class="btn btn-primary" id="btn-m-save">Salva Punto</button>
        </div>
      `);

      function syncDraftFields() {
        m.name = document.getElementById('f-m-name').value;
        m.subtitle = document.getElementById('f-m-sub').value;
        m.category = document.getElementById('f-m-cat').value;
        m.visibility = document.getElementById('f-m-vis').value;
        m.color = document.getElementById('f-m-color').value;
        m.factionId = document.getElementById('f-m-fac').value;
        m.description = document.getElementById('f-m-desc').value;
        m.masterNotes = document.getElementById('f-m-notes').value;
      }

      els.modalDialog.querySelectorAll('.icon-pick-btn').forEach((b) => {
        b.onclick = () => {
          syncDraftFields();
          m.icon = b.getAttribute('data-icon');
          renderModalBody();
        };
      });

      els.modalDialog.querySelectorAll('.tag-select-pill').forEach((b) => {
        b.onclick = () => {
          syncDraftFields();
          const tid = b.getAttribute('data-tid');
          if (m.tags.includes(tid)) m.tags = m.tags.filter((x) => x !== tid);
          else m.tags.push(tid);
          renderModalBody();
        };
      });

      document.getElementById('btn-inline-create-tag').onclick = () => {
        syncDraftFields();
        const lbl = document.getElementById('f-new-tag-label').value.trim().replace(/^#/, '');
        const col = document.getElementById('f-new-tag-color').value;
        if (!lbl) return;
        const id = lbl.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).slice(2, 4);
        state.world.tags.push({ id, label: lbl, color: col });
        m.tags.push(id);
        renderModalBody();
      };

      document.getElementById('btn-m-cancel').onclick = closeModal;
      document.getElementById('btn-m-save').onclick = () => {
        syncDraftFields();
        if (!m.name.trim()) {
          showToast('Inserisci un nome per il luogo');
          return;
        }
        if (isEdit) {
          const idx = state.world.markers.findIndex((x) => x.id === m.id);
          if (idx >= 0) state.world.markers[idx] = m;
        } else {
          state.world.markers.push(m);
        }
        saveState();
        closeModal();
        renderAll();
        selectItem('marker', m.id);
        showToast(isEdit ? 'Luogo aggiornato' : 'Nuovo luogo aggiunto');
      };
    }

    renderModalBody();
  }

  // Editor Calamità (Master)
  function openCalamityEditorModal(existing, defaultX = 1200, defaultY = 800) {
    const isEdit = Boolean(existing);
    const c = existing ? { ...existing } : {
      id: uid('cal'),
      number: (state.world.calamities?.length || 0) + 1,
      name: '',
      region: '',
      x: defaultX,
      y: defaultY,
      radius: 95,
      fxType: 'storm',
      color: '#ff4f67',
      status: 'active',
      visibility: 'public',
      threat: '',
      gimmick: ''
    };

    const fxOpts = Object.entries(FX_TYPES).map(([k, label]) =>
      `<option value="${k}" ${c.fxType === k ? 'selected' : ''}>${escapeHtml(label)}</option>`
    ).join('');
    const statusOpts = Object.entries(STATUS_LABELS).map(([k, label]) =>
      `<option value="${k}" ${c.status === k ? 'selected' : ''}>${escapeHtml(label)}</option>`
    ).join('');

    openModal(`
      <h3>${isEdit ? 'Modifica Calamità & Effetti' : 'Nuova Calamità'}</h3>
      <div class="form-grid">
        <div class="form-row-2">
          <div>
            <label class="field-label">Nome Calamità *</label>
            <input id="f-c-name" class="field-input" value="${escapeHtml(c.name)}" />
          </div>
          <div style="display:flex;gap:8px">
            <div style="width:74px">
              <label class="field-label">N°</label>
              <input id="f-c-num" class="field-input" value="${escapeHtml(c.number)}" />
            </div>
            <div style="flex:1">
              <label class="field-label">Regione</label>
              <input id="f-c-reg" class="field-input" value="${escapeHtml(c.region)}" />
            </div>
          </div>
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Effetto Animato SVG</label>
            <select id="f-c-fx" class="field-select">${fxOpts}</select>
          </div>
          <div>
            <label class="field-label">Stato</label>
            <select id="f-c-status" class="field-select">${statusOpts}</select>
          </div>
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Raggio: <span id="lbl-rad">${c.radius}</span> px</label>
            <input type="range" id="f-c-rad" min="45" max="260" value="${c.radius}" style="width:100%" />
          </div>
          <div style="display:flex;gap:8px">
            <div style="flex:1">
              <label class="field-label">Visibilità</label>
              <select id="f-c-vis" class="field-select">
                <option value="public" ${c.visibility === 'public' ? 'selected' : ''}>Pubblica</option>
                <option value="master" ${c.visibility === 'master' ? 'selected' : ''}>Segreta Master ♛</option>
              </select>
            </div>
            <div style="width:66px">
              <label class="field-label">Colore</label>
              <input type="color" id="f-c-color" class="field-input" style="height:38px;padding:3px" value="${c.color}" />
            </div>
          </div>
        </div>
        <div>
          <label class="field-label">Minaccia Pubblica</label>
          <textarea id="f-c-threat" class="field-textarea">${escapeHtml(c.threat)}</textarea>
        </div>
        <div>
          <label class="field-label" style="color:#d4b3ff">♛ Appunti Segreti Master</label>
          <textarea id="f-c-gimmick" class="field-textarea">${escapeHtml(c.gimmick || '')}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn" id="btn-c-cancel">Annulla</button>
        <button class="btn btn-primary" id="btn-c-save">Salva Calamità</button>
      </div>
    `);

    const radInput = document.getElementById('f-c-rad');
    radInput.oninput = () => { document.getElementById('lbl-rad').textContent = radInput.value; };
    document.getElementById('btn-c-cancel').onclick = closeModal;
    document.getElementById('btn-c-save').onclick = () => {
      c.name = document.getElementById('f-c-name').value.trim();
      c.number = document.getElementById('f-c-num').value.trim() || '!';
      c.region = document.getElementById('f-c-reg').value.trim();
      c.fxType = document.getElementById('f-c-fx').value;
      c.status = document.getElementById('f-c-status').value;
      c.radius = Number(radInput.value) || 95;
      c.visibility = document.getElementById('f-c-vis').value;
      c.color = document.getElementById('f-c-color').value;
      c.threat = document.getElementById('f-c-threat').value.trim();
      c.gimmick = document.getElementById('f-c-gimmick').value.trim();
      if (!c.name) { showToast('Inserisci il nome'); return; }
      if (isEdit) {
        const idx = state.world.calamities.findIndex((x) => x.id === c.id);
        if (idx >= 0) state.world.calamities[idx] = c;
      } else {
        state.world.calamities.push(c);
      }
      saveState();
      closeModal();
      renderAll();
      selectItem('calamity', c.id);
    };
  }

  // Editor Confine / Influenza (Master)
  function openTerritoryEditorModal(existing, pointsFromDraft = null) {
    const isEdit = Boolean(existing);
    const t = existing ? { ...existing } : {
      id: uid('terr'),
      name: '',
      subtitle: '',
      kind: 'political',
      factionId: 'crown',
      color: '#eec163',
      opacity: 0.24,
      pattern: 'solid',
      borderStyle: 'solid',
      visibility: 'public',
      description: '',
      masterNotes: '',
      points: pointsFromDraft || []
    };

    const facOpts = `<option value="">Nessuna Fazione</option>` + (state.world.factions || []).map((f) =>
      `<option value="${f.id}" ${t.factionId === f.id ? 'selected' : ''}>${escapeHtml(f.name)}${f.visibility === 'master' ? ' (♛ Segreta)' : ''}</option>`
    ).join('');

    openModal(`
      <h3>${isEdit ? 'Modifica Dominio / Influenza' : 'Nuovo Confine o Influenza'}</h3>
      <p class="modal-lead">I confini più piccoli vengono disegnati automaticamente sopra quelli più grandi senza essere coperti.</p>
      <div class="form-grid">
        <div class="form-row-2">
          <div>
            <label class="field-label">Nome Territorio / Zona *</label>
            <input id="f-t-name" class="field-input" value="${escapeHtml(t.name)}" />
          </div>
          <div>
            <label class="field-label">Sottotitolo</label>
            <input id="f-t-sub" class="field-input" value="${escapeHtml(t.subtitle || '')}" />
          </div>
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Tipologia</label>
            <select id="f-t-kind" class="field-select">
              <option value="political" ${t.kind === 'political' ? 'selected' : ''}>Confine Politico / Ducato</option>
              <option value="influence" ${t.kind === 'influence' ? 'selected' : ''}>Sfera d'Influenza</option>
            </select>
          </div>
          <div>
            <label class="field-label">Fazione</label>
            <select id="f-t-fac" class="field-select">${facOpts}</select>
          </div>
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Trama Riempimento</label>
            <select id="f-t-pat" class="field-select">
              <option value="solid" ${t.pattern === 'solid' ? 'selected' : ''}>Colore Uniforme</option>
              <option value="stripes" ${t.pattern === 'stripes' ? 'selected' : ''}>Bande Diagonali (Sovrapposizione / Influenza)</option>
              <option value="dots" ${t.pattern === 'dots' ? 'selected' : ''}>Puntinato</option>
              <option value="none" ${t.pattern === 'none' ? 'selected' : ''}>Solo Confine Esterno</option>
            </select>
          </div>
          <div>
            <label class="field-label">Stile Confine</label>
            <select id="f-t-border" class="field-select">
              <option value="solid" ${t.borderStyle === 'solid' ? 'selected' : ''}>Continuo</option>
              <option value="double" ${t.borderStyle === 'double' ? 'selected' : ''}>Doppio Reale</option>
              <option value="dashed" ${t.borderStyle === 'dashed' ? 'selected' : ''}>Tratteggiato</option>
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Opacità: <span id="lbl-t-op">${Math.round((t.opacity ?? 0.24) * 100)}%</span></label>
            <input type="range" id="f-t-op" min="5" max="60" value="${Math.round((t.opacity ?? 0.24) * 100)}" style="width:100%" />
          </div>
          <div>
            <label class="field-label">Dimensione Scritta: <span id="lbl-t-scale">${Math.round((Number(t.labelScale) || 1) * 100)}%</span></label>
            <input type="range" id="f-t-scale" min="40" max="300" step="10" value="${Math.round((Number(t.labelScale) || 1) * 100)}" style="width:100%" />
          </div>
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Visibilità</label>
            <select id="f-t-vis" class="field-select">
              <option value="public" ${t.visibility === 'public' ? 'selected' : ''}>Pubblico</option>
              <option value="master" ${t.visibility === 'master' ? 'selected' : ''}>Solo Master ♛</option>
            </select>
          </div>
          <div>
            <label class="field-label">Colore</label>
            <input type="color" id="f-t-col" class="field-input" style="height:38px;padding:3px" value="${t.color}" />
          </div>
        </div>
        <div>
          <label class="field-label">Descrizione Pubblica</label>
          <textarea id="f-t-desc" class="field-textarea">${escapeHtml(t.description || '')}</textarea>
        </div>
        <div>
          <label class="field-label" style="color:#d4b3ff">♛ Note Segrete Master</label>
          <textarea id="f-t-notes" class="field-textarea">${escapeHtml(t.masterNotes || '')}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn" id="btn-t-cancel">Annulla</button>
        <button class="btn btn-primary" id="btn-t-save">Salva Dominio</button>
      </div>
    `);

    const opSlider = document.getElementById('f-t-op');
    opSlider.oninput = () => { document.getElementById('lbl-t-op').textContent = `${opSlider.value}%`; };
    const scSlider = document.getElementById('f-t-scale');
    scSlider.oninput = () => { document.getElementById('lbl-t-scale').textContent = `${scSlider.value}%`; };
    document.getElementById('btn-t-cancel').onclick = closeModal;
    document.getElementById('btn-t-save').onclick = () => {
      t.name = document.getElementById('f-t-name').value.trim();
      t.subtitle = document.getElementById('f-t-sub').value.trim();
      t.kind = document.getElementById('f-t-kind').value;
      t.factionId = document.getElementById('f-t-fac').value;
      t.pattern = document.getElementById('f-t-pat').value;
      t.borderStyle = document.getElementById('f-t-border').value;
      t.opacity = Number(opSlider.value) / 100;
      t.labelScale = Number(scSlider.value) / 100;
      t.visibility = document.getElementById('f-t-vis').value;
      t.color = document.getElementById('f-t-col').value;
      t.description = document.getElementById('f-t-desc').value.trim();
      t.masterNotes = document.getElementById('f-t-notes').value.trim();
      if (!t.name) { showToast('Inserisci un nome'); return; }
      if (isEdit) {
        const idx = state.world.territories.findIndex((x) => x.id === t.id);
        if (idx >= 0) state.world.territories[idx] = t;
      } else {
        state.world.territories.push(t);
      }
      saveState();
      closeModal();
      renderAll();
      selectItem('territory', t.id);
    };
  }

  // Gestore Tag Custom
  function openTagManagerModal() {
    function renderTagsModal() {
      const rows = (state.world.tags || []).map((t) => `
        <div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,0.04)">
          <input type="color" data-tcol="${t.id}" value="${t.color}" style="width:34px;height:30px;border:none;background:none;cursor:pointer"/>
          <input class="field-input" data-tlbl="${t.id}" value="${escapeHtml(t.label)}" style="flex:1;padding:6px 9px"/>
          <label style="font-size:0.73rem;color:#d4b3ff;display:flex;align-items:center;gap:4px;white-space:nowrap">
            <input type="checkbox" data-tmaster="${t.id}" ${t.masterOnly ? 'checked' : ''}/> ♛ Master
          </label>
          <button class="btn btn-danger" data-tdel="${t.id}" style="padding:5px 9px">&times;</button>
        </div>
      `).join('');

      openModal(`
        <h3>Gestione Tag Custom</h3>
        <div style="display:flex;flex-direction:column;gap:7px;max-height:46vh;overflow-y:auto;margin-bottom:12px">${rows}</div>
        <div class="inline-add-tag">
          <input id="tm-new-lbl" class="field-input" placeholder="Nome nuovo tag..." />
          <input type="color" id="tm-new-col" class="field-input" style="width:50px;padding:3px" value="#eec163" />
          <button class="btn btn-master" id="tm-btn-add">+ Crea</button>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="tm-btn-done">Salva & Chiudi</button>
        </div>
      `);

      function commitEdits() {
        els.modalDialog.querySelectorAll('[data-tlbl]').forEach((inp) => {
          const tag = state.world.tags.find((x) => x.id === inp.getAttribute('data-tlbl'));
          if (tag) tag.label = inp.value.trim() || tag.label;
        });
        els.modalDialog.querySelectorAll('[data-tcol]').forEach((inp) => {
          const tag = state.world.tags.find((x) => x.id === inp.getAttribute('data-tcol'));
          if (tag) tag.color = inp.value;
        });
        els.modalDialog.querySelectorAll('[data-tmaster]').forEach((chk) => {
          const tag = state.world.tags.find((x) => x.id === chk.getAttribute('data-tmaster'));
          if (tag) tag.masterOnly = chk.checked;
        });
      }

      els.modalDialog.querySelectorAll('[data-tdel]').forEach((btn) => {
        btn.onclick = () => {
          commitEdits();
          const id = btn.getAttribute('data-tdel');
          state.world.tags = state.world.tags.filter((x) => x.id !== id);
          state.world.markers.forEach((m) => { m.tags = (m.tags || []).filter((tid) => tid !== id); });
          state.activeTags.delete(id);
          saveState();
          renderTagsModal();
        };
      });

      document.getElementById('tm-btn-add').onclick = () => {
        commitEdits();
        const lbl = document.getElementById('tm-new-lbl').value.trim().replace(/^#/, '');
        const col = document.getElementById('tm-new-col').value;
        if (!lbl) return;
        const id = lbl.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).slice(2, 4);
        state.world.tags.push({ id, label: lbl, color: col, masterOnly: false });
        saveState();
        renderTagsModal();
      };

      document.getElementById('tm-btn-done').onclick = () => {
        commitEdits();
        saveState();
        closeModal();
        renderAll();
      };
    }
    renderTagsModal();
  }

  // ==================== MODALE CONDIVIDI UNIFICATO (1 SOLA MODALITÀ + "SEI SICURO?") ====================
  async function openSyncModal() {
    const fixedUrl = window.location.origin + window.location.pathname;

    openModal(`
      <h3>Condividi & Sincronizza Online</h3>
      <p class="modal-lead">Il database live è attivo: tutte le modifiche salvate dal Master e le proposte dei giocatori si sincronizzano sullo stesso link fisso.</p>

      <div class="sync-card">
        <h4>Link Unico della Mappa (Sempre Aggiornato)</h4>
        <p>Manda questo link una sola volta ai giocatori: ogni volta che premi <strong>Salva</strong> in Modalità Master, i loro telefoni ricevono gli aggiornamenti in automatico (senza segreti Master).</p>
        <div style="display:flex;gap:6px">
          <input id="sync-share-link" class="field-input" readonly value="${escapeHtml(fixedUrl)}" />
          <button class="btn btn-primary" id="btn-copy-link">Copia Link</button>
        </div>
        ${navigator.share ? `<button class="btn btn-master" id="btn-native-share" style="width:100%;margin-top:8px">Invia su WhatsApp / Discord...</button>` : ''}
      </div>

      <div class="sync-card">
        <h4>Sincronizzazione Database Online</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${state.isMaster ? `<button class="btn btn-primary" id="btn-push-live-now">♛ Salva Mappa Online Ora</button>` : ''}
          <button class="btn" id="btn-pull-online">Carica Mappa da Online</button>
        </div>
      </div>

      ${state.isMaster ? `
        <div class="sync-card">
          <h4>♛ Strumenti Backup Master & PIN</h4>
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button class="btn" id="btn-export-master">Scarica Backup Master (.json)</button>
            <label class="btn" style="cursor:pointer">
              Importa Backup <input type="file" id="inp-import-json" accept=".json" class="hidden" />
            </label>
          </div>
          <div style="margin-top:10px;display:flex;gap:8px;align-items:center">
            <input type="password" id="inp-new-pin" class="field-input" placeholder="Nuovo PIN Master (min. 4)..." style="max-width:210px" />
            <button class="btn" id="btn-change-pin">Cambia PIN</button>
          </div>
        </div>
      ` : ''}

      <div class="modal-footer">
        <button class="btn" id="btn-sync-close">Chiudi</button>
      </div>
    `);

    document.getElementById('btn-sync-close').onclick = closeModal;
    document.getElementById('btn-copy-link').onclick = () => {
      navigator.clipboard?.writeText(fixedUrl);
      showToast('Link della mappa copiato!');
    };

    const natShare = document.getElementById('btn-native-share');
    if (natShare) {
      natShare.onclick = () => {
        navigator.share({
          title: 'BRITAIN // KOTRA II — Atlante Interattivo',
          url: fixedUrl
        }).catch(() => {});
      };
    }

    const pushBtn = document.getElementById('btn-push-live-now');
    if (pushBtn) {
      pushBtn.onclick = async () => {
        pushBtn.disabled = true;
        pushBtn.textContent = 'Salvataggio...';
        await pushLiveSave(true);
        pushBtn.disabled = false;
        pushBtn.textContent = '♛ Salva Mappa Online Ora';
      };
    }

    // Conferma "Sei sicuro?" obbligatoria prima di caricare da online!
    document.getElementById('btn-pull-online').onclick = () => {
      openConfirmLoadModal(
        'Sei sicuro di voler caricare la mappa da online?',
        'Caricando la versione dal database online sovrascriverai eventuali modifiche locali su questo dispositivo. Vuoi procedere?',
        async () => {
          try {
            if (state.isMaster && state.masterPin) {
              const masterData = await window.KotraSync.masterLoad(state.masterPin);
              if (masterData && masterData.markers) state.world = masterData;
              await refreshRemoteProposals();
            } else {
              const remote = await window.KotraSync.fetchOnlineWorld();
              state.world = window.KotraSync.mergePublicIntoLocal(state.world, remote, false);
            }
            window.KotraSync.saveLocalWorld(state.world);
            renderAll();
            showToast('Mappa aggiornata da online!');
          } catch (err) {
            showToast(err.message);
          }
        }
      );
    };

    if (state.isMaster) {
      document.getElementById('btn-export-master').onclick = () => {
        window.KotraSync.downloadJson(state.world, 'kotra2-britain-master-backup.json');
      };

      document.getElementById('inp-import-json').onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            if (!parsed.markers || !parsed.territories) throw new Error('File non valido');
            state.world = parsed;
            state.world.proposals = state.world.proposals || [];
            saveState();
            closeModal();
            renderAll();
            showToast('Backup Master importato e salvato online!');
          } catch (err) {
            showToast('Errore JSON: ' + err.message);
          }
        };
        reader.readAsText(file);
      };

      document.getElementById('btn-change-pin').onclick = async () => {
        const np = document.getElementById('inp-new-pin').value.trim();
        if (np.length < 4) { showToast('Scegli un PIN di almeno 4 caratteri'); return; }
        try {
          await window.KotraSync.masterChangePin(state.masterPin, np);
          state.masterPin = np;
          window.KotraSync.setMasterPin(np);
          showToast('PIN Master aggiornato sul database online!');
        } catch (err) {
          showToast(err.message);
        }
      };
    }
  }

  // ==================== BINDINGS UI & PWA ====================
  function bindUIEvents() {
    els.searchInput.addEventListener('input', () => {
      state.searchQuery = els.searchInput.value;
      els.btnClearSearch.classList.toggle('hidden', !state.searchQuery);
      renderMarkers();
      renderCalamities();
      renderDrawerList();
    });
    els.btnClearSearch.onclick = () => {
      els.searchInput.value = '';
      state.searchQuery = '';
      els.btnClearSearch.classList.add('hidden');
      renderMarkers();
      renderCalamities();
      renderDrawerList();
    };

    document.querySelectorAll('.chip-toggle[data-layer]').forEach((btn) => {
      btn.onclick = () => {
        const l = btn.getAttribute('data-layer');
        state.layers[l] = !state.layers[l];
        btn.classList.toggle('active', state.layers[l]);
        renderTerritories();
        renderCalamities();
        renderMarkers();
      };
    });

    els.btnModeToggle.onclick = toggleMasterMode;
    document.getElementById('btn-sync-modal').onclick = openSyncModal;

    // Strumenti Proposta Giocatori
    document.getElementById('tool-propose-marker').onclick = () =>
      setActiveTool(state.activeTool === 'propose-marker' ? null : 'propose-marker');
    document.getElementById('tool-propose-territory').onclick = () =>
      setActiveTool(state.activeTool === 'propose-territory' ? null : 'propose-territory');

    // Strumenti Master
    document.getElementById('tool-add-marker').onclick = () =>
      setActiveTool(state.activeTool === 'add-marker' ? null : 'add-marker');
    document.getElementById('tool-add-calamity').onclick = () =>
      setActiveTool(state.activeTool === 'add-calamity' ? null : 'add-calamity');
    document.getElementById('tool-draw-territory').onclick = () =>
      setActiveTool(state.activeTool === 'draw-territory' ? null : 'draw-territory');
    document.getElementById('btn-manage-tags').onclick = openTagManagerModal;
    document.getElementById('btn-open-proposals').onclick = openProposalsQueueModal;

    document.getElementById('btn-quick-publish').onclick = async () => {
      await pushLiveSave(true);
    };

    els.btnPolyUndo.onclick = () => {
      state.draftPoints.pop();
      els.btnPolyFinish.classList.toggle('hidden', state.draftPoints.length < 3);
      renderEditorHandles();
    };
    els.btnPolyFinish.onclick = () => {
      if (state.draftPoints.length < 3) return;
      const pts = [...state.draftPoints];
      const wasPlayerProposal = state.activeTool === 'propose-territory';
      setActiveTool(null);
      if (wasPlayerProposal) openPlayerProposalModal('territory', { points: pts });
      else openTerritoryEditorModal(null, pts);
    };
    els.btnToolCancel.onclick = () => setActiveTool(null);

    document.getElementById('btn-zoom-in').onclick = () =>
      zoomAroundPoint(state.camera.zoom * 1.45, window.innerWidth / 2, window.innerHeight / 2);
    document.getElementById('btn-zoom-out').onclick = () =>
      zoomAroundPoint(state.camera.zoom / 1.45, window.innerWidth / 2, window.innerHeight / 2);
    document.getElementById('btn-zoom-reset').onclick = () => fitMapToScreen(true);

    document.getElementById('btn-style-menu').onclick = (e) => {
      e.stopPropagation();
      els.stylePopover.classList.toggle('hidden');
    };

    document.querySelectorAll('.style-opt').forEach((opt) => {
      opt.onclick = () => {
        state.mapStyle = opt.getAttribute('data-style');
        document.querySelectorAll('.style-opt').forEach((o) => o.classList.toggle('active', o === opt));
        renderMapStyle();
      };
    });

    document.getElementById('chk-rhumb-grid').onchange = (e) => {
      state.showRhumbGrid = e.target.checked;
      renderMapStyle();
    };
    document.getElementById('chk-coast-ink').onchange = (e) => {
      state.showCoastInk = e.target.checked;
      renderMapStyle();
    };

    const toggleDrawer = () => els.atlasDrawer.classList.toggle('hidden');
    document.getElementById('btn-open-drawer').onclick = toggleDrawer;
    document.getElementById('btn-toggle-atlas').onclick = toggleDrawer;
    document.getElementById('btn-close-drawer').onclick = () => els.atlasDrawer.classList.add('hidden');

    document.querySelectorAll('.drawer-tab').forEach((tab) => {
      tab.onclick = () => {
        state.drawerTab = tab.getAttribute('data-tab');
        document.querySelectorAll('.drawer-tab').forEach((t) => t.classList.toggle('active', t === tab));
        renderDrawerList();
      };
    });

    els.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.modalBackdrop) closeModal();
    });
  }

  function setupPWA() {
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      els.btnInstallPwa.classList.remove('hidden');
    });
    els.btnInstallPwa.onclick = async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        els.btnInstallPwa.classList.add('hidden');
      }
    };
  }

  init();
})();
