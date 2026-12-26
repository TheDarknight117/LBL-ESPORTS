/**
 * pickem-registry.js
 * Registro modular de torneos con sistema Pick'em para LBL Esports.
 * - Preserva 100% la compatibilidad con los datos históricos de Scouting 3 (pickems_scouting3).
 * - Permite habilitar nuevos Pick'ems dinámicamente desde /dashboard (pickemHabilitado: true)
 *   guardando sus entradas en la subcolección genérica: pickems/{torneoId}/entries/{uid}.
 */

export const LEGACY_PICKEM_TOURNAMENTS = [
    {
        id: 'scouting3',
        slug: 'TS3LBL',
        aliases: ['scouting3', 'ts3lbl', 'copa-legion', 'copalegion'],
        torneoDocId: 'scouting3',
        torneoFallbackDocId: 'ts3lbl',
        challongeId: '18498275',
        title: "PICK'EM",
        accentTitle: 'COPA LEGION',
        fullName: 'Copa Legion x Torneo Scouting 3',
        subtitle: 'Scouting Tournament 3 • Doble Eliminación desde Octavos WB / R3 LB',
        categoryLabel: 'Clasificación LBL',
        formatLabel: 'Doble Eliminación',
        statusDefault: 'finalizado',
        collectionType: 'root',
        collectionPath: 'pickems_scouting3',
        configDocId: 'scouting3',
        heroImage: '/assets/LEGION_X_SC3.png',
        watermarkImage: '/assets/logo_copa_legion.png',
        usesSc3Logos: true,
        roundsRule: 'scouting3_double_elim',
        legacyLocalKeys: {
            confirmedPrefix: 'lbl_pickem_confirmed_',
            draftPrefix: 'lbl_pickem_draft_',
            leaderboardKey: 'lbl_pickems_scouting3_local_list',
            bracketCacheKey: 'lbl_scouting3_bracket_cache_v2'
        }
    }
];

export const PICKEM_TOURNAMENTS = LEGACY_PICKEM_TOURNAMENTS;

/**
 * Normaliza un identificador o slug para comparaciones seguras.
 */
export function normalizarSlugPickem(value) {
    return String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '');
}

/**
 * Resuelve el estado visual de un torneo Pick'em ('en_curso' | 'finalizado' | 'proximamente').
 */
export function resolverEstadoPickem(torneoDoc, cfgFallback = null) {
    const pickemCfgState = String(cfgFallback?.pickemEstado || '').toLowerCase().trim();
    if (pickemCfgState === 'finalizado' || pickemCfgState === 'complete') return 'finalizado';
    if (pickemCfgState === 'proximamente' || pickemCfgState === 'pending') return 'proximamente';
    if (pickemCfgState === 'en_curso' || pickemCfgState === 'vivo') return 'en_curso';

    if (torneoDoc) {
        const localState = String(torneoDoc.estado || '').toLowerCase().trim();
        const chState = String(torneoDoc.datosChallonge?.estado || '').toLowerCase().trim();
        if (torneoDoc.estadoManual === true && localState) {
            if (localState === 'finalizado' || localState === 'complete' || localState === 'ended') return 'finalizado';
            if (localState === 'proximamente' || localState === 'pending') return 'proximamente';
            return 'en_curso';
        }
        if (['finalizado', 'complete', 'ended', 'awaiting_review'].includes(localState) || ['complete', 'ended', 'awaiting_review'].includes(chState)) {
            return 'finalizado';
        }
        if (['proximamente', 'pending'].includes(localState) || chState === 'pending') {
            return 'proximamente';
        }
        return 'en_curso';
    }

    const def = String(cfgFallback?.statusDefault || 'finalizado').toLowerCase().trim();
    if (def === 'en_curso' || def === 'vivo') return 'en_curso';
    if (def === 'proximamente' || def === 'pending') return 'proximamente';
    return 'finalizado';
}

/**
 * Convierte un documento de `torneos_registrados` con `pickemHabilitado: true`
 * en una configuración compatible con el motor Pick'em modular.
 */
export function construirConfigDesdeTorneoDoc(tDoc) {
    if (!tDoc || !tDoc.id) return null;
    const idClean = String(tDoc.id).trim();
    const slugClean = String(tDoc.slug || idClean).trim();

    const legacy = LEGACY_PICKEM_TOURNAMENTS.find(item =>
        normalizarSlugPickem(item.id) === normalizarSlugPickem(idClean) ||
        normalizarSlugPickem(item.slug) === normalizarSlugPickem(slugClean) ||
        (item.aliases || []).includes(normalizarSlugPickem(idClean))
    );

    if (legacy) {
        return {
            ...legacy,
            fullName: tDoc.nombre || legacy.fullName,
            formatLabel: tDoc.formatoLabel || legacy.formatLabel,
            challongeId: tDoc.challongeId || legacy.challongeId,
            torneoDoc: tDoc,
            // Scouting 3 se lista en Pasados salvo que pickemEstado fuerce explícitamente otro valor
            estado: resolverEstadoPickem(
                { ...tDoc, estado: tDoc.pickemEstado || legacy.statusDefault },
                legacy
            )
        };
    }

    const isSc3 = slugClean.toLowerCase().includes('sc3') || String(tDoc.nombre || '').toLowerCase().includes('scouting 3');
    return {
        id: idClean,
        slug: slugClean,
        aliases: [normalizarSlugPickem(idClean), normalizarSlugPickem(slugClean)].filter(Boolean),
        torneoDocId: idClean,
        torneoFallbackDocId: null,
        challongeId: tDoc.challongeId || '',
        title: "PICK'EM",
        accentTitle: String(tDoc.nombre || slugClean).toUpperCase().slice(0, 32),
        fullName: tDoc.nombre || slugClean,
        subtitle: `${tDoc.division || 'Oficial LBL'} • ${tDoc.formatoLabel || 'Doble Eliminación'}`,
        categoryLabel: tDoc.categoria === 'liga_lbl'
            ? 'Liga LBL'
            : (tDoc.categoria === 'clasificacion_lbl' ? 'Clasificación LBL' : (tDoc.categoria === 'lbl_series' ? 'LBL Series' : 'Torneo Abierto')),
        formatLabel: tDoc.formatoLabel || 'Doble Eliminación',
        statusDefault: resolverEstadoPickem(tDoc),
        collectionType: 'subcollection',
        collectionPath: `pickems/${idClean}/entries`,
        configDocId: idClean,
        heroImage: isSc3 ? '/assets/LEGION_X_SC3.png' : '/assets/logo.webp',
        watermarkImage: isSc3 ? '/assets/logo_copa_legion.png' : '/assets/logo.webp',
        usesSc3Logos: isSc3,
        roundsRule: 'generic_double_elim',
        legacyLocalKeys: null,
        torneoDoc: tDoc,
        estado: resolverEstadoPickem(tDoc)
    };
}

/**
 * Fusiona los torneos Pick'em legados con cualquier torneo de Firestore que tenga `pickemHabilitado === true`.
 */
export function combinarCatalogoPickems(torneosRegistradosDocs = []) {
    const mapa = new Map();

    // 1. Base legada (Scouting 3 en Pasados por defecto)
    LEGACY_PICKEM_TOURNAMENTS.forEach(item => {
        mapa.set(item.id, {
            ...item,
            estado: item.statusDefault,
            torneoDoc: null
        });
    });

    // 2. Enriquecer o añadir desde torneos_registrados
    if (Array.isArray(torneosRegistradosDocs)) {
        torneosRegistradosDocs.forEach(tDoc => {
            if (!tDoc || !tDoc.id) return;
            const normId = normalizarSlugPickem(tDoc.id);
            const normSlug = normalizarSlugPickem(tDoc.slug);

            const matchLegacy = LEGACY_PICKEM_TOURNAMENTS.find(item =>
                normalizarSlugPickem(item.id) === normId ||
                normalizarSlugPickem(item.slug) === normSlug ||
                (item.aliases || []).includes(normId)
            );

            if (matchLegacy) {
                const current = mapa.get(matchLegacy.id);
                // Respetar el estado legacy ('finalizado') salvo que Staff cambie pickemEstado explícitamente
                const estadoFinal = tDoc.pickemEstado
                    ? resolverEstadoPickem(tDoc, { pickemEstado: tDoc.pickemEstado })
                    : (tDoc.pickemHabilitado === true ? resolverEstadoPickem(tDoc, matchLegacy) : matchLegacy.statusDefault);
                mapa.set(matchLegacy.id, {
                    ...current,
                    torneoDoc: tDoc,
                    challongeId: tDoc.challongeId || current.challongeId,
                    fullName: tDoc.nombre || current.fullName,
                    formatLabel: tDoc.formatoLabel || current.formatLabel,
                    estado: estadoFinal
                });
                return;
            }

            // Nuevos torneos dinámicos: solo aparecen en el Hub si Staff activó pickemHabilitado === true
            if (tDoc.pickemHabilitado === true) {
                const cfg = construirConfigDesdeTorneoDoc(tDoc);
                if (cfg) mapa.set(cfg.id, cfg);
            }
        });
    }

    return Array.from(mapa.values());
}

/**
 * Busca un torneo Pick'em por id, slug o alias (case-insensitive).
 */
export function obtenerPickemPorSlugOId(ref, catalog = PICKEM_TOURNAMENTS) {
    const key = normalizarSlugPickem(ref);
    if (!key) return null;
    const list = Array.isArray(catalog) && catalog.length > 0 ? catalog : PICKEM_TOURNAMENTS;
    return list.find(item => {
        if (normalizarSlugPickem(item.id) === key) return true;
        if (normalizarSlugPickem(item.slug) === key) return true;
        if (Array.isArray(item.aliases) && item.aliases.some(a => normalizarSlugPickem(a) === key)) return true;
        return false;
    }) || null;
}

/**
 * Devuelve las claves de `localStorage` aisladas por torneo (retrocompatibles para Scouting 3).
 */
export function obtenerClavesStoragePickem(cfg, uid = '') {
    const safeId = normalizarSlugPickem(cfg?.id || 'scouting3') || 'scouting3';
    if (cfg?.legacyLocalKeys) {
        return {
            confirmedKey: uid ? `${cfg.legacyLocalKeys.confirmedPrefix}${uid}` : `${cfg.legacyLocalKeys.confirmedPrefix}guest`,
            draftKey: uid ? `${cfg.legacyLocalKeys.draftPrefix}${uid}` : `${cfg.legacyLocalKeys.draftPrefix}guest`,
            leaderboardKey: cfg.legacyLocalKeys.leaderboardKey,
            bracketCacheKey: cfg.legacyLocalKeys.bracketCacheKey
        };
    }
    return {
        confirmedKey: uid ? `lbl_pickem_${safeId}_confirmed_${uid}` : `lbl_pickem_${safeId}_confirmed_guest`,
        draftKey: uid ? `lbl_pickem_${safeId}_draft_${uid}` : `lbl_pickem_${safeId}_draft_guest`,
        leaderboardKey: `lbl_pickems_${safeId}_local_list`,
        bracketCacheKey: `lbl_pickem_${safeId}_bracket_cache_v1`
    };
}

/**
 * Resuelve la referencia de colección Firestore (compatibilidad raíz vs subcolección).
 */
export function resolverSegmentosColeccionPickem(cfg) {
    if (cfg?.collectionType === 'subcollection' || String(cfg?.collectionPath || '').includes('/')) {
        return String(cfg.collectionPath).split('/').filter(Boolean);
    }
    return [String(cfg?.collectionPath || 'pickems_scouting3')];
}

/**
 * Extrae el slug de torneo desde la URL (`/pickem/TS3LBL`, `/pickems/TS3LBL`, o `?t=TS3LBL`).
 */
export function extraerSlugDesdeUrlPickem(pathname = '', search = '') {
    const params = new URLSearchParams(search || '');
    const qVal = params.get('t') || params.get('torneo');
    if (qVal) return qVal.trim();

    const cleanPath = String(pathname || '').replace(/\/+$/, '');
    const match = cleanPath.match(/^\/pickems?\/([^/]+)$/i);
    if (match && match[1]) {
        const seg = decodeURIComponent(match[1]).trim();
        if (seg && !seg.endsWith('.html')) return seg;
    }
    return null;
}

/**
 * Calcula los puntos y aciertos reales de un Pick'em a partir de los resultados
 * oficiales del torneo (`cfg.torneoDoc`), replicando exactamente las reglas de `pickem.html`.
 */
export function calcularPuntajeEntryPickem(entry, cfg) {
    const picksMap = entry?.picks || {};
    const fallbackPoints = Number(entry?.totalPoints ?? 0) || 0;
    const fallbackHits = Number(entry?.totalHits ?? 0) || 0;
    const picksCount = Number(entry?.picksCount || Object.keys(picksMap).length) || 0;

    let tDoc = cfg?.torneoDoc || null;
    if (!tDoc && typeof localStorage !== 'undefined') {
        try {
            const keys = obtenerClavesStoragePickem(cfg);
            const cached = localStorage.getItem(keys.bracketCacheKey);
            if (cached) tDoc = JSON.parse(cached);
        } catch (_) {}
    }

    const rawMatches = tDoc?.datosChallonge?.matches || tDoc?.matches || [];
    const matches = Array.isArray(rawMatches) ? rawMatches.filter(m => m && !m.group_id) : [];
    if (matches.length === 0 || Object.keys(picksMap).length === 0) {
        return { totalPoints: fallbackPoints, totalHits: fallbackHits, picksCount, computedLive: false };
    }

    const wbRounds = [...new Set(matches.filter(m => m.round > 0).map(m => m.round))].sort((a, b) => a - b);
    if (wbRounds.length === 0) {
        return { totalPoints: fallbackPoints, totalHits: fallbackHits, picksCount, computedLive: false };
    }

    const foundWb8 = wbRounds.find(r => matches.filter(m => m.round === r).length === 8);
    const wbStartRound = foundWb8 !== undefined
        ? foundWb8
        : (cfg?.roundsRule === 'scouting3_double_elim' ? 3 : wbRounds[0]);
    const grandFinalRound = Math.max(...wbRounds);
    const wbRoundsList = wbRounds.filter(r => r >= wbStartRound && r < grandFinalRound);

    const lbRounds = [...new Set(matches.filter(m => m.round < 0).map(m => m.round))].sort((a, b) => b - a);
    const foundLb8 = lbRounds.find(r => Math.abs(r) >= 3 && matches.filter(m => m.round === r).length === 8);
    const lbStartRound = foundLb8 !== undefined
        ? foundLb8
        : (cfg?.roundsRule === 'scouting3_double_elim' ? -3 : (lbRounds[0] ?? -1));
    const lbRoundsList = lbRounds.filter(r => r <= lbStartRound);

    const gfCandidates = matches.filter(m => m.round === grandFinalRound);
    const grandFinalMatch = gfCandidates.find(m => !m.optional) || gfCandidates[0] || null;

    const matchById = new Map();
    const pickemMatchIds = new Set();
    matches.forEach(m => {
        matchById.set(String(m.id), m);
        if (wbRoundsList.includes(m.round) || lbRoundsList.includes(m.round)) {
            pickemMatchIds.add(String(m.id));
        }
    });
    if (grandFinalMatch) pickemMatchIds.add(String(grandFinalMatch.id));

    const getPuntosMatch = (m) => {
        const r = m.round;
        if (grandFinalMatch && String(m.id) === String(grandFinalMatch.id)) return 100;
        if (r === wbStartRound || r === -3 || r === -4) return 10;
        if (r === wbStartRound + 1 || r === -5 || r === -6) return 20;
        if (r === wbStartRound + 2 || r === -7 || r === -8) return 40;
        if (r === wbStartRound + 3 || r === -9 || r === -10) return 60;
        return 20;
    };

    let totalPoints = 0;
    let totalHits = 0;
    pickemMatchIds.forEach(mId => {
        const m = matchById.get(mId);
        const pick = picksMap[mId];
        if (!m || !pick || !pick.winnerId) return;
        const st = String(m.state || '').toLowerCase();
        if ((st !== 'completed' && st !== 'complete') || !m.winner_id) return;
        if (String(m.winner_id) === String(pick.winnerId)) {
            totalPoints += getPuntosMatch(m);
            totalHits += 1;
        }
    });

    return { totalPoints, totalHits, picksCount, computedLive: true };
}

/**
 * Carga en paralelo el resumen de "Mis Pick'ems" para un usuario autenticado.
 * Recibe helpers de Firestore (`doc`, `getDoc`) para mantenerse testable y desacoplado.
 */
export async function cargarResumenPickemsUsuario(db, uid, catalog, firestoreApi) {
    if (!db || !uid || !Array.isArray(catalog) || !firestoreApi?.doc || !firestoreApi?.getDoc) {
        return [];
    }
    const { doc, getDoc } = firestoreApi;

    const results = await Promise.all(catalog.map(async (cfg) => {
        const segments = resolverSegmentosColeccionPickem(cfg);
        let entry = null;

        try {
            const snap = await getDoc(doc(db, ...segments, uid));
            if (snap.exists()) {
                entry = snap.data();
            }
        } catch (_) {}

        if (!entry) {
            try {
                const keys = obtenerClavesStoragePickem(cfg, uid);
                const localList = JSON.parse(localStorage.getItem(keys.leaderboardKey) || '[]');
                if (Array.isArray(localList)) {
                    entry = localList.find(x => x && x.uid === uid) || null;
                }
            } catch (_) {}
        }

        if (!entry || !entry.picks || Object.keys(entry.picks).length === 0) {
            return null;
        }

        const evalScore = calcularPuntajeEntryPickem(entry, cfg);
        return {
            tournament: cfg,
            entry: {
                ...entry,
                livePoints: evalScore.totalPoints,
                liveHits: evalScore.totalHits,
                picksCount: evalScore.picksCount
            }
        };
    }));

    return results.filter(Boolean);
}
