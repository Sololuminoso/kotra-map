// KOTRA II — Modulo Unificato di Condivisione, Link Compressi Istantanei, Proposte Giocatori & Protezione Spoiler
(function () {
  const STORAGE_WORLD_KEY = 'kotra2_britain_world_v2';
  const STORAGE_PIN_KEY = 'kotra2_britain_master_pin_v1';
  const STORAGE_HIDDEN_KEY = 'kotra2_britain_hidden_ids_v1';

  // Database live Supabase (chiave pubblicabile: sicura nel browser, i permessi sono imposti lato server)
  const SUPABASE_URL = 'https://pmdtniyeshulngngljjb.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_2jV6osnEP6lemuxAaQewmg_Mnx3oGw5';

  async function sbFetch(path, options = {}) {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      ...options,
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_KEY,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      let msg = `Errore database (${res.status})`;
      try {
        const err = await res.json();
        if (err && err.message) msg = err.message;
      } catch (_) {}
      const e = new Error(msg);
      e.status = res.status;
      throw e;
    }
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }

  function rpc(fn, args) {
    return sbFetch(`/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args || {}) });
  }

  async function fetchLiveMeta() {
    const rows = await sbFetch('/rest/v1/world_public?id=eq.britain&select=updated_at');
    return rows && rows[0] ? rows[0].updated_at : null;
  }

  async function masterVerify(pin) {
    return rpc('master_verify', { p_pin: pin });
  }

  async function masterLoad(pin) {
    return rpc('master_load', { p_pin: pin });
  }

  async function masterSave(pin, world) {
    const masterCopy = deepClone(world);
    // Le proposte vivono nella loro tabella dedicata, non nel salvataggio della mappa
    masterCopy.proposals = [];
    const pub = sanitizeWorldForPlayers(world);
    return rpc('master_save', { p_pin: pin, p_master: masterCopy, p_public: pub });
  }

  async function masterListProposals(pin) {
    const rows = await rpc('master_list_proposals', { p_pin: pin });
    return (rows || []).map((r) => ({
      id: r.id,
      remote: true,
      propType: r.prop_type,
      author: r.author,
      name: r.name,
      subtitle: r.subtitle || '',
      description: r.description || '',
      color: r.color || '#4de1f2',
      icon: r.icon || 'castle',
      pattern: r.pattern || 'solid',
      x: r.x != null ? Number(r.x) : undefined,
      y: r.y != null ? Number(r.y) : undefined,
      points: r.points || undefined,
      createdAt: r.created_at
    }));
  }

  async function masterDeleteProposal(pin, id) {
    return rpc('master_delete_proposal', { p_pin: pin, p_id: id });
  }

  async function masterChangePin(pin, newPin) {
    return rpc('master_change_pin', { p_pin: pin, p_new_pin: newPin });
  }

  // I giocatori inviano SOLO campi innocui (nessuna fazione, tag o visibilità)
  async function submitProposal(p) {
    const row = {
      prop_type: p.propType,
      author: String(p.author || '').slice(0, 60),
      name: String(p.name || '').slice(0, 80),
      subtitle: String(p.subtitle || '').slice(0, 120),
      description: String(p.description || '').slice(0, 2000),
      color: /^#[0-9a-fA-F]{6}$/.test(p.color || '') ? p.color : '#4de1f2',
      icon: p.propType === 'marker' ? (p.icon || 'castle') : null,
      pattern: p.propType === 'territory' ? (p.pattern || 'solid') : null,
      x: p.propType === 'marker' ? Math.round(p.x) : null,
      y: p.propType === 'marker' ? Math.round(p.y) : null,
      points: p.propType === 'territory' ? p.points.map((pt) => [Math.round(pt[0]), Math.round(pt[1])]) : null
    };
    return sbFetch('/rest/v1/proposals', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(row)
    });
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Produce una copia "Giocatori" priva di qualsiasi spoiler, fazione segreta o nota Master
  function sanitizeWorldForPlayers(world) {
    const clean = deepClone(world);
    clean.meta = clean.meta || {};
    clean.meta.sanitizedForPlayers = true;
    clean.meta.updatedAt = new Date().toISOString();

    const masterTagIds = new Set(
      (clean.tags || []).filter((t) => t.masterOnly).map((t) => t.id)
    );
    const hiddenFactionIds = new Set(
      (clean.factions || []).filter((f) => f.visibility === 'master').map((f) => f.id)
    );

    clean.tags = (clean.tags || []).filter((t) => !t.masterOnly);
    clean.factions = (clean.factions || []).filter((f) => f.visibility !== 'master');

    clean.territories = (clean.territories || [])
      .filter((t) => t.visibility !== 'master')
      .map((t) => {
        const copy = { ...t };
        delete copy.masterNotes;
        if (hiddenFactionIds.has(copy.factionId)) copy.factionId = '';
        return copy;
      });

    clean.markers = (clean.markers || [])
      .filter((m) => m.visibility !== 'master')
      .map((m) => {
        const copy = { ...m };
        delete copy.masterNotes;
        copy.tags = (copy.tags || []).filter((tid) => !masterTagIds.has(tid));
        if (hiddenFactionIds.has(copy.factionId)) copy.factionId = '';
        return copy;
      });

    clean.calamities = (clean.calamities || [])
      .filter((c) => c.visibility !== 'master')
      .map((c) => {
        const copy = { ...c };
        delete copy.gimmick;
        return copy;
      });

    // Le proposte in sospeso non vengono esposte pubblicamente finché il Master non le accetta
    delete clean.proposals;
    return clean;
  }

  // Unisce una mappa pubblica caricata da online preservando tutti i segreti locali del Master
  function mergePublicIntoLocal(localWorld, remoteWorld, preserveMasterSecrets) {
    if (!preserveMasterSecrets || !localWorld) {
      const base = deepClone(remoteWorld);
      base.proposals = localWorld?.proposals || [];
      return base;
    }
    const merged = deepClone(remoteWorld);
    merged.proposals = localWorld.proposals || [];

    // Preserva i tag solo-master
    const existingTagIds = new Set((merged.tags || []).map((t) => t.id));
    (localWorld.tags || []).filter((t) => t.masterOnly).forEach((t) => {
      if (!existingTagIds.has(t.id)) merged.tags.push(t);
    });

    // Preserva le fazioni solo-master e lo stato di visibilità impostato dal Master
    const remoteFacIds = new Set((merged.factions || []).map((f) => f.id));
    (localWorld.factions || []).forEach((locF) => {
      if (locF.visibility === 'master' && !remoteFacIds.has(locF.id)) {
        merged.factions.push(locF);
      }
    });

    // Preserva note master e affiliazioni segrete su territori, punti e calamità
    const localTerrMap = new Map((localWorld.territories || []).map((t) => [t.id, t]));
    merged.territories = (merged.territories || []).map((t) => {
      const loc = localTerrMap.get(t.id);
      if (loc) {
        if (loc.masterNotes && !t.masterNotes) t.masterNotes = loc.masterNotes;
        if (!t.factionId && loc.factionId) t.factionId = loc.factionId;
      }
      return t;
    });
    (localWorld.territories || []).filter((t) => t.visibility === 'master').forEach((t) => {
      if (!merged.territories.some((x) => x.id === t.id)) merged.territories.push(t);
    });

    const localMarkMap = new Map((localWorld.markers || []).map((m) => [m.id, m]));
    merged.markers = (merged.markers || []).map((m) => {
      const loc = localMarkMap.get(m.id);
      if (loc) {
        if (loc.masterNotes && !m.masterNotes) m.masterNotes = loc.masterNotes;
        if (!m.factionId && loc.factionId) m.factionId = loc.factionId;
      }
      return m;
    });
    (localWorld.markers || []).filter((m) => m.visibility === 'master').forEach((m) => {
      if (!merged.markers.some((x) => x.id === m.id)) merged.markers.push(m);
    });

    const localCalMap = new Map((localWorld.calamities || []).map((c) => [c.id, c]));
    merged.calamities = (merged.calamities || []).map((c) => {
      const loc = localCalMap.get(c.id);
      if (loc && loc.gimmick && !c.gimmick) c.gimmick = loc.gimmick;
      return c;
    });
    (localWorld.calamities || []).filter((c) => c.visibility === 'master').forEach((c) => {
      if (!merged.calamities.some((x) => x.id === c.id)) merged.calamities.push(c);
    });

    return merged;
  }

  // ==================== COMPRESSIONE URL NATIVA (ZERO-SERVER LINK SHARING) ====================
  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(b64url) {
    let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function compressObjectToParam(obj) {
    const jsonStr = JSON.stringify(obj);
    const rawBytes = new TextEncoder().encode(jsonStr);
    if (typeof CompressionStream !== 'undefined') {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return 'z.' + bytesToBase64Url(new Uint8Array(buf));
    }
    return 'u.' + bytesToBase64Url(rawBytes);
  }

  async function decompressParamToObject(param) {
    if (!param) return null;
    if (param.startsWith('z.') && typeof DecompressionStream !== 'undefined') {
      const compressed = base64UrlToBytes(param.slice(2));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(compressed);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return JSON.parse(new TextDecoder().decode(buf));
    }
    const raw = base64UrlToBytes(param.startsWith('u.') ? param.slice(2) : param);
    return JSON.parse(new TextDecoder().decode(raw));
  }

  // Calcola solo le differenze rispetto a KOTRA_DEFAULT_WORLD per avere link cortissimi!
  function computeCompactDelta(publicWorld) {
    const defPub = sanitizeWorldForPlayers(window.KOTRA_DEFAULT_WORLD);
    const delta = { v: 2 };

    const diffCollection = (currList, defList) => {
      const defMap = new Map(defList.map((x) => [x.id, JSON.stringify(x)]));
      const currIds = new Set(currList.map((x) => x.id));
      const upserts = currList.filter((x) => defMap.get(x.id) !== JSON.stringify(x));
      const removed = defList.filter((x) => !currIds.has(x.id)).map((x) => x.id);
      return (upserts.length || removed.length) ? { u: upserts, r: removed } : null;
    };

    const dTags = diffCollection(publicWorld.tags || [], defPub.tags || []);
    const dFacs = diffCollection(publicWorld.factions || [], defPub.factions || []);
    const dTerr = diffCollection(publicWorld.territories || [], defPub.territories || []);
    const dMark = diffCollection(publicWorld.markers || [], defPub.markers || []);
    const dCal  = diffCollection(publicWorld.calamities || [], defPub.calamities || []);

    if (dTags) delta.tg = dTags;
    if (dFacs) delta.fc = dFacs;
    if (dTerr) delta.tr = dTerr;
    if (dMark) delta.mk = dMark;
    if (dCal)  delta.cl = dCal;

    const hasAnyDiff = Boolean(dTags || dFacs || dTerr || dMark || dCal);
    return hasAnyDiff ? delta : null;
  }

  function applyCompactDelta(delta) {
    const base = sanitizeWorldForPlayers(window.KOTRA_DEFAULT_WORLD);
    const patchCollection = (list, diff) => {
      if (!diff) return list;
      const removed = new Set(diff.r || []);
      let out = list.filter((x) => !removed.has(x.id));
      (diff.u || []).forEach((item) => {
        const idx = out.findIndex((x) => x.id === item.id);
        if (idx >= 0) out[idx] = item;
        else out.push(item);
      });
      return out;
    };
    base.tags = patchCollection(base.tags, delta.tg);
    base.factions = patchCollection(base.factions, delta.fc);
    base.territories = patchCollection(base.territories, delta.tr);
    base.markers = patchCollection(base.markers, delta.mk);
    base.calamities = patchCollection(base.calamities, delta.cl);
    base.meta.updatedAt = new Date().toISOString();
    return base;
  }

  async function buildInstantShareUrl(world) {
    const base = window.location.origin + window.location.pathname;
    const pub = sanitizeWorldForPlayers(world);
    const delta = computeCompactDelta(pub);
    if (!delta) return base;
    const encoded = await compressObjectToParam(delta);
    return `${base}#s=${encoded}`;
  }

  async function buildProposalShareUrl(proposal) {
    const base = window.location.origin + window.location.pathname;
    const encoded = await compressObjectToParam(proposal);
    return `${base}#prop=${encoded}`;
  }

  async function parseIncomingUrlHash() {
    const hash = window.location.hash || '';
    if (!hash || hash.length < 4) return null;
    const params = new URLSearchParams(hash.slice(1));
    if (params.has('s')) {
      try {
        const delta = await decompressParamToObject(params.get('s'));
        if (delta) return { type: 'shared_map', world: applyCompactDelta(delta) };
      } catch (e) {
        console.warn('Impossibile decodificare stato mappa dal link:', e);
      }
    }
    if (params.has('prop')) {
      try {
        const proposal = await decompressParamToObject(params.get('prop'));
        if (proposal && proposal.name) return { type: 'proposal', proposal };
      } catch (e) {
        console.warn('Impossibile decodificare proposta dal link:', e);
      }
    }
    return null;
  }

  // ==================== STORAGE LOCALE & CARICAMENTO ONLINE UNIFICATO ====================
  function saveLocalWorld(world) {
    world.meta = world.meta || {};
    world.meta.version = 2;
    world.meta.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_WORLD_KEY, JSON.stringify(world));
  }

  function loadLocalWorld() {
    try {
      const raw = localStorage.getItem(STORAGE_WORLD_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if ((parsed.meta?.version || 1) < 2) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function loadHiddenIds() {
    try {
      const raw = localStorage.getItem(STORAGE_HIDDEN_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveHiddenIds(setObj) {
    localStorage.setItem(STORAGE_HIDDEN_KEY, JSON.stringify(Array.from(setObj)));
  }

  function getMasterPin() {
    return localStorage.getItem(STORAGE_PIN_KEY) || '';
  }

  function setMasterPin(newPin) {
    localStorage.setItem(STORAGE_PIN_KEY, String(newPin).trim());
  }

  // Unico canale di caricamento online: database live
  async function fetchOnlineWorld() {
    const rows = await sbFetch('/rest/v1/world_public?id=eq.britain&select=payload,updated_at');
    if (rows && rows[0] && rows[0].payload && rows[0].payload.markers) {
      const data = rows[0].payload;
      data.meta = data.meta || {};
      data.meta.liveUpdatedAt = rows[0].updated_at;
      return data;
    }
    return JSON.parse(JSON.stringify(window.KOTRA_DEFAULT_WORLD));
  }

  function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  window.KotraSync = {
    sanitizeWorldForPlayers,
    mergePublicIntoLocal,
    saveLocalWorld,
    loadLocalWorld,
    loadHiddenIds,
    saveHiddenIds,
    fetchOnlineWorld,
    buildInstantShareUrl,
    buildProposalShareUrl,
    parseIncomingUrlHash,
    downloadJson,
    getMasterPin,
    setMasterPin,
    fetchLiveMeta,
    masterVerify,
    masterLoad,
    masterSave,
    masterListProposals,
    masterDeleteProposal,
    masterChangePin,
    submitProposal
  };
})();
