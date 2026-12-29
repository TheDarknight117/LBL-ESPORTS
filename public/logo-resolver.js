/**
 * ==============================================================================
 * RESOLVEDOR CENTRALIZADO DE LOGOS E IDENTIDADES DE EQUIPOS (LBL ESPORTS)
 * ==============================================================================
 * Principio arquitectónico único:
 *   1. Una URL explícita subida por el equipo (Firestore / formulario / ImgBB)
 *      SIEMPRE tiene prioridad sobre cualquier logo local estático.
 *   2. Los archivos locales WebP/PNG solo se usan como:
 *        a) Optimización exacta del MISMO hash/archivo legado conocido.
 *        b) Respaldo (fallback) cuando NO existe URL explícita y el TAG o nombre
 *           coincide de forma EXACTA (nunca por subcadena suelta como .includes('snake')).
 *   3. Las academias, sedes y divisiones de color nunca heredan el logo del equipo matriz.
 */

export const LEGACY_TEAM_LOGO_MAP = [
    // Equipos principales / históricos con WebP local
    { tag: 'ATA', exactNames: ['aether core academy', 'aether academy'], local: '/assets/teams/aether_core_academy.webp', legacyTokens: ['mfcwgplq', 'aether-core-academy'] },
    { tag: 'ATC', exactNames: ['aether core'], local: '/assets/teams/aether_core.webp', legacyTokens: ['kjpdt5kb', 'atcv3'] },
    { tag: 'AKX', exactNames: ['anti kaox', 'antikaox'], local: '/assets/teams/anti_kaox.webp', legacyTokens: ['wnqj4xh8', 'antikaox3'] },
    { tag: 'KXE', altTags: ['KX'], exactNames: ['kaox esports', 'kaox e-sports'], local: '/assets/teams/kaox_esports.webp', legacyTokens: ['ymkntgg2', 'kaox-esports-of'] },
    { tag: 'KAT', exactNames: ['katz e-sports', 'katz esports', 'katz'], local: '/assets/teams/katz_esports.webp', legacyTokens: ['wnstqlw3'] },
    { tag: 'RNK', altTags: ['RK'], exactNames: ['ruined king', 'ruined kings'], local: '/assets/teams/ruined_kings.webp', legacyTokens: ['d05k5q18', 'prrd4nkh', 'ruined-kings'] },
    { tag: 'KXB', exactNames: ['kaox blue'], local: '/assets/teams/kaox_blue.webp', legacyTokens: ['fbydnqm5', 'kaox-blue'] },
    { tag: 'KXP', exactNames: ['kaox purple'], local: '/assets/teams/kaox_purple.webp', legacyTokens: ['zwzwfbrh', 'kao-x-purple'] },
    { tag: 'VKT', exactNames: ['viktus'], local: '/assets/teams/viktus.webp', legacyTokens: ['wnxgsrmt', 'viktus-o'] },
    { tag: 'SKP', exactNames: ['solo kill pro'], local: '/assets/teams/solo_kill_pro.webp', legacyTokens: ['spm5rqxf', 'solo-kill-pro'] },
    // Separación estricta [NRE] (nueva identidad SC3) vs [NOX] (antiguo Liga LBL)
    { tag: 'NRE', exactNames: ['nox reign esports sc3'], local: '/assets/Equipos%20SC3/NOX%20REIGN%20ESPORTS.png', legacyTokens: [] },
    { tag: 'NOX', exactNames: ['nox reign esports', 'nox reign'], local: '/assets/teams/nox_reign.webp', legacyTokens: ['nmpb9pmw', 'nox-reign-nuevo'] },
    // Snake Dynasty [SKD] vs Snake Nest [SKN] (sin coincidencia por subcadena "snake")
    { tag: 'SKD', exactNames: ['snake dynasty', 'snake dinasty'], local: '/assets/teams/snake_dynasty.webp', legacyTokens: ['fqy1yxj0', 'snake-dinasty-2', 'snake_dynasty.webp'] },
    { tag: 'SKN', altTags: ['SNK'], exactNames: ['snake nest'], local: '/assets/Equipos%20SC3/snake%20nest.png', legacyTokens: [] },
    // Resto de equipos oficiales con respaldo WebP
    { tag: 'SGE', exactNames: ['strugglers e-sports', 'strugglers esports', 'strugglers'], local: '/assets/teams/strugglers_esports.webp', legacyTokens: ['nm64w9kn'] },
    { tag: 'RKO', exactNames: ['rise of kings order', 'rise of king order'], local: '/assets/teams/rise_of_kings_order.webp', legacyTokens: ['pvsvjxs6', 'rise-of-king-order2'] },
    { tag: 'T1N', exactNames: ['t1nacotas', 'tinacotas'], local: '/assets/teams/t1nacotas.webp', legacyTokens: ['84b0wzy7', 't1-nacotas'] },
    { tag: 'MDA', exactNames: ['marines del altiplano'], local: '/assets/teams/marines_del_altiplano.webp', legacyTokens: ['5g3pwqcy', 'mda-nuevo'] },
    { tag: 'KPK', exactNames: ['kaox pink'], local: '/assets/teams/kaox_pink.webp', legacyTokens: ['ccdss4ck', 'kaox-pink'] },
    { tag: 'KXG', exactNames: ['kaox green'], local: '/assets/teams/kaox_green.webp', legacyTokens: ['shv7g65'] },
    { tag: 'KXRED', exactNames: ['kaox red'], local: '/assets/teams/kaox_red.webp', legacyTokens: ['nqkx7wdb'] },
    { tag: 'KXY', exactNames: ['kaox yellow'], local: '/assets/teams/kaox_yellow.webp', legacyTokens: ['ckls7ml6'] },
    { tag: 'MAP', exactNames: ['mapaches apaches'], local: '/assets/teams/mapaches_apaches.webp', legacyTokens: ['qfxxj74y', 'mapaches-apaches'] },
    { tag: 'UKAT', exactNames: ['uka kitties'], local: '/assets/teams/uka_kitties.webp', legacyTokens: ['bvs51ddc', 'ukakitties'] },
    { tag: 'TFK', exactNames: ['team first kill'], local: '/assets/teams/team_first_kill.webp', legacyTokens: ['yfjf62yw', 'first-kill'] },
    { tag: 'QDN', exactNames: ['quinteto de nos'], local: '/assets/teams/quinteto_de_nos.webp', legacyTokens: ['sxd2qzwf', 'quinteto-de-nos2'] },
    { tag: 'CRW', exactNames: ['crimson weasels'], local: '/assets/teams/crimson_weasels.webp', legacyTokens: ['xtnylw23', 'crimson-weasels'] },
    { tag: 'GRC', exactNames: ['grieta cumbiera'], local: '/assets/teams/grieta_cumbiera.webp', legacyTokens: ['ldvwgvq3', 'grieta-cumbiera'] },
    { tag: 'TDK', exactNames: ['team dark'], local: '/assets/teams/team_dark.webp', legacyTokens: ['ckk956sh', 'team-dark-4'] },
    { tag: 'CRN', exactNames: ['condor nexus'], local: '/assets/teams/condor_nexus.webp', legacyTokens: ['yb1tm3gt', 'condor-nexus'] },
    { tag: 'RPG', exactNames: ['riot pls game'], local: '/assets/teams/riot_pls_game.webp', legacyTokens: ['21yw1qxc', 'riot-plis'] }
];

const IDENTITY_QUALIFIERS = [
    'academy', 'academia', 'acad', 'jr', 'junior', 'rising', 'nest',
    'lp', 'la paz', 'cbba', 'cochabamba', 'scz', 'santa cruz', 'oru', 'oruro',
    'blue', 'red', 'pink', 'green', 'yellow', 'purple', 'white', 'black', 'skyblue',
    'alpha', 'omega', 'prime', 'next', 'b', 'ii'
];

export function normalizarTextoEquipo(str) {
    return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

export function extraerCalificadoresIdentidad(str) {
    const clean = normalizarTextoEquipo(str);
    if (!clean) return new Set();
    const found = new Set();
    for (const q of IDENTITY_QUALIFIERS) {
        const rx = new RegExp(`(?:^|\\s|-)${q.replace(/\s+/g, '\\s+')}(?:$|\\s|-)`, 'i');
        if (rx.test(clean)) found.add(q);
    }
    return found;
}

/**
 * Evita mezclar un equipo principal con su academia, división de color o sede regional.
 */
export function sonIdentidadesCompatibles(nameA, nameB) {
    const qa = extraerCalificadoresIdentidad(nameA);
    const qb = extraerCalificadoresIdentidad(nameB);
    if (qa.size !== qb.size) return false;
    for (const q of qa) {
        if (!qb.has(q)) return false;
    }
    return true;
}

export function esUrlImagenExplicita(rawUrl) {
    const clean = String(rawUrl || '').trim().toLowerCase();
    return clean.startsWith('http://')
        || clean.startsWith('https://')
        || clean.startsWith('data:image/')
        || clean.startsWith('/assets/');
}

function matchEntryByLegacyUrl(cleanUrl) {
    if (!cleanUrl) return null;
    for (const entry of LEGACY_TEAM_LOGO_MAP) {
        if (entry.legacyTokens.some(tok => tok && cleanUrl.includes(tok))) {
            return entry;
        }
    }
    return null;
}

function matchEntryByExactIdentity(cleanName, cleanTag) {
    // 1. Coincidencia exacta por TAG (y si ambos tienen nombre, verificar que sean compatibles)
    if (cleanTag) {
        const byTag = LEGACY_TEAM_LOGO_MAP.find(e => e.tag === cleanTag || (e.altTags || []).includes(cleanTag));
        if (byTag) {
            if (!cleanName || byTag.exactNames.some(n => n === cleanName) || sonIdentidadesCompatibles(cleanName, byTag.exactNames[0])) {
                return byTag;
            }
        }
    }
    // 2. Coincidencia EXACTA por nombre normalizado (nunca includes)
    if (cleanName) {
        const byName = LEGACY_TEAM_LOGO_MAP.find(e => e.exactNames.includes(cleanName));
        if (byName) return byName;
    }
    return null;
}

/**
 * Resuelve el logo óptimo de un equipo garantizando que:
 * - Un logo nuevo subido por el equipo (http/https/data/local) JAMÁS sea sobrescrito.
 * - Un enlace legado exacto (hash antiguo de ImgBB) se optimice a su WebP local.
 * - Solo si NO hay URL explícita se recurre al respaldo exacto por TAG o nombre.
 */
export function resolverLogoEquipoLBL(url, nameStr = '', tagStr = '') {
    const rawUrl = String(url || '').trim();
    const cleanUrl = rawUrl.toLowerCase();
    const cleanName = normalizarTextoEquipo(nameStr);
    const cleanTag = String(tagStr || '').trim().toUpperCase();

    // 1. Si ya es una ruta local /assets/ válida, conservarla intacta
    if (cleanUrl.startsWith('/assets/')) {
        return rawUrl;
    }

    // 2. Si el enlace corresponde exactamente a un archivo legado optimizado en local, usar el WebP local
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
        const legacyHit = matchEntryByLegacyUrl(cleanUrl);
        if (legacyHit) {
            return legacyHit.local;
        }
        // Cualquier OTRA URL externa explícita es un logo nuevo/propio → RESPETAR SIEMPRE
        return rawUrl;
    }

    // 3. Imagen en base64 explícita → RESPETAR SIEMPRE
    if (cleanUrl.startsWith('data:image/')) {
        return rawUrl;
    }

    // 4. Sin URL explícita: usar respaldo local únicamente por coincidencia EXACTA de TAG o nombre
    const fallback = matchEntryByExactIdentity(cleanName, cleanTag);
    if (fallback) {
        return fallback.local;
    }

    return '';
}
