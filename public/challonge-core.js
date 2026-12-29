/**
 * ==============================================================================
 * MOTOR CORE DE INTEGRACIÓN Y SINCRONIZACIÓN CON CHALLONGE API (LBL ESPORTS)
 * ==============================================================================
 * 
 * Funcionalidad:
 * 1. Consultar torneo y partidas mediante la API de Challonge (Pool de 2 API Keys = 1,000 req/mes).
 * 2. 1 sola petición directa por torneo (?include_participants=1&include_matches=1).
 * 3. Auto-Sync Adaptativo Inteligente por Día de la Semana (Jue-Dom: 10 min | Lun-Mié: 45 min).
 * 4. Tolerancia a fallos con AbortController de 4.5s (Cero congelamientos de navegador).
 * 5. Mapear equipos con Firestore (Logos HD, Rosters, TAGs, Podios y Standings).
 */

// POOL MULTI-KEY OFICIAL LBL (2,000 requests/mes combinados con failover automático)
export const CHALLONGE_API_KEYS = [
    '5aaec867d47e0257722c97d8088f6a5f0074af05edc49946', // Llave 1: LBL Activa Primaria (200 OK, cuota disponible)
    '9addea784754ed234a45d394f064050c7c2309c2d183731b', // Llave 2: Luico / Backup (Se reactiva al reiniciar ciclo mensual)
    '62dfc5ae3c0cd785b41ff82a0b4dc5465146abdf701892c8', // Llave 3: LBL Principal (Se reactiva al reiniciar ciclo mensual)
    '76b119b0d4615733e9e72e3b628f515551ba710deeb64f5b'  // Llave 4: LBL Backup (Se reactiva al reiniciar ciclo mensual)
];

export const DEFAULT_CHALLONGE_API_KEY = CHALLONGE_API_KEYS[0];

// Credenciales OAuth v2 (para integraciones avanzadas y extensiones futuras)
export const CHALLONGE_OAUTH_CREDENTIALS = {
    clientId: 'fcef3e4430407ffa637a49e73a0974bae962514d4ed114a931c2b1ec2ebb9118',
    clientSecret: '452b707603df73fdd695413385850b2bf467a99bf147358429b5a09711875b80'
};

// Directorio oficial de respaldo para Logos HD de Equipos LBL
export const OFFICIAL_LBL_TEAM_LOGOS = {
    'kaox pink':          { nombre: 'Kaox Pink', tag: 'KPK', logo: '/assets/teams/kaox_pink.webp', logoFallback: 'https://i.ibb.co/ccDss4cK/kaox-pink.png', tier: 'Tier 2' },
    'marines del altiplano': { nombre: 'MARINES DEL ALTIPLANO', tag: 'MDA', logo: '/assets/teams/marines_del_altiplano.webp', logoFallback: 'https://i.ibb.co/5g3pWqCY/MDA-nuevo.png', tier: 'Tier 2' },
    'uka kitties':        { nombre: 'Uka Kitties', tag: 'UKAT', logo: '/assets/teams/uka_kitties.webp', logoFallback: 'https://i.ibb.co/BVs51DdC/ukakitties.png', tier: 'Tier 1' },
    'kaox red':           { nombre: 'Kaox Red', tag: 'KXRED', logo: '/assets/teams/kaox_red.webp', logoFallback: 'https://i.ibb.co/nqkx7WDb/Red.png', tier: 'Tier 1' },
    'mapaches apaches':   { nombre: 'Mapaches Apaches', tag: 'MAP', logo: '/assets/teams/mapaches_apaches.webp', logoFallback: 'https://i.ibb.co/qFXxj74Y/mapaches-apaches.png', tier: 'Tier 1' },
    'kaox yellow':        { nombre: 'Kaox Yellow', tag: 'KXY', logo: '/assets/teams/kaox_yellow.webp', logoFallback: 'https://i.ibb.co/cKLS7ML6/Yellow.png', tier: 'Tier 2' },
    'strugglers e-sports':{ nombre: 'STRUGGLERS E-SPORTS', tag: 'SGE', logo: '/assets/teams/strugglers_esports.webp', logoFallback: 'https://i.ibb.co/nM64w9kN/SGE-1.png', tier: 'Tier 1' },
    'team first kill':    { nombre: 'Team First Kill', tag: 'TFK', logo: '/assets/teams/team_first_kill.webp', logoFallback: 'https://i.ibb.co/yFJf62yw/first-kill.png', tier: 'Tier 2' },
    'aether core academy':{ nombre: 'Aether Core Academy', tag: 'ATA', logo: '/assets/teams/aether_core_academy.webp', logoFallback: 'https://i.ibb.co/mFCWgPLq/aether-core-academy.png', tier: 'Tier 2' },
    'kaox green':         { nombre: 'Kaox Green', tag: 'KXG', logo: '/assets/teams/kaox_green.webp', logoFallback: 'https://i.ibb.co/SHV7G65/Green.png', tier: 'Tier 2' },
    'quinteto de nos':    { nombre: 'Quinteto de nos', tag: 'QDN', logo: '/assets/teams/quinteto_de_nos.webp', logoFallback: 'https://i.ibb.co/SXd2qZWf/QUINTETO-DE-NOS2.png', tier: 'Tier 2' },
    't1nacotas':          { nombre: 'T1NACOTAS', tag: 'T1N', logo: '/assets/teams/t1nacotas.webp', logoFallback: 'https://i.ibb.co/84B0WzY7/T1-NACOTAS.png', tier: 'Tier 2' },
    'crimson weasels':    { nombre: 'Crimson Weasels', tag: 'CRW', logo: '/assets/teams/crimson_weasels.webp', logoFallback: 'https://i.ibb.co/xtnyLw23/CRIMSON-WEASELS.png', tier: 'Tier 2' },
    'grieta cumbiera':    { nombre: 'Grieta Cumbiera', tag: 'GRC', logo: '/assets/teams/grieta_cumbiera.webp', logoFallback: 'https://i.ibb.co/LdVwgvQ3/Grieta-Cumbiera.png', tier: 'Tier 1' },
    'team dark':          { nombre: 'TEAM DARK', tag: 'TDK', logo: '/assets/teams/team_dark.webp', logoFallback: 'https://i.ibb.co/CKK956Sh/team-dark-4.png', tier: 'Tier 1' },
    'snake dynasty':      { nombre: 'Snake Dynasty', tag: 'SKD', logo: '/assets/teams/snake_dynasty.webp', logoFallback: 'https://i.ibb.co/Fqy1YXJ0/snake-dinasty-2.png', tier: 'Tier 2' },
    'rise of kings order':{ nombre: 'Rise Of Kings Order', tag: 'RKO', logo: '/assets/teams/rise_of_kings_order.webp', logoFallback: 'https://i.ibb.co/pvsVjxs6/Rise-Of-King-Order2.png', tier: 'Tier 2' },
    'rise of king order': { nombre: 'Rise Of Kings Order', tag: 'RKO', logo: '/assets/teams/rise_of_kings_order.webp', logoFallback: 'https://i.ibb.co/pvsVjxs6/Rise-Of-King-Order2.png', tier: 'Tier 2' },
    'aether core':        { nombre: 'Aether Core', tag: 'ATC', logo: '/assets/teams/aether_core.webp', logoFallback: 'https://i.ibb.co/Kjpdt5kB/ATCv3.png', tier: 'Tier 1' },
    'condor nexus':       { nombre: 'CONDOR NEXUS', tag: 'CRN', logo: '/assets/teams/condor_nexus.webp', logoFallback: 'https://i.ibb.co/YB1TM3GT/condor-nexus.png', tier: 'Tier 2' },
    'riot pls game':      { nombre: 'RIOT PLS GAME', tag: 'RPG', logo: '/assets/teams/riot_pls_game.webp', logoFallback: 'https://i.ibb.co/21yW1QxC/riot-plis.png', tier: 'Tier 1' },
    'anti kaox':          { nombre: 'ANTI KAOX', tag: 'AKX', logo: '/assets/teams/anti_kaox.webp', logoFallback: 'https://i.ibb.co/wNQj4xH8/antikaox3.png', tier: 'Tier 1' },
    'kaox esports':       { nombre: 'Kaox Esports', tag: 'KXE', logo: '/assets/teams/kaox_esports.webp', logoFallback: 'https://i.ibb.co/ymKntgG2/Kaox-Esports-OF.png', tier: 'Tier 1' },
    'katz e-sports':      { nombre: 'Katz E-sports', tag: 'KAT', logo: '/assets/teams/katz_esports.webp', logoFallback: 'https://i.ibb.co/WNSTqLW3/KATZ.png', tier: 'Tier 1' },
    'ruined king':        { nombre: 'RUINED KINGS', tag: 'RNK', logo: '/assets/teams/ruined_kings.webp', logoFallback: 'https://i.ibb.co/d05K5q18/Ruined-Kings.png', tier: 'Tier 2' },
    'ruined kings':       { nombre: 'RUINED KINGS', tag: 'RNK', logo: '/assets/teams/ruined_kings.webp', logoFallback: 'https://i.ibb.co/d05K5q18/Ruined-Kings.png', tier: 'Tier 2' },
    // Equipos de Torneos Pasados (Históricos)
    'kaox blue':          { nombre: 'Kaox Blue', tag: 'KXB', logo: '/assets/teams/kaox_blue.webp', logoFallback: 'https://i.ibb.co/FbYdnqM5/KAOX-BLUE.png', tier: 'Torneos Pasados' },
    'kaox purple':        { nombre: 'Kaox Purple', tag: 'KXP', logo: '/assets/teams/kaox_purple.webp', logoFallback: 'https://i.ibb.co/zWZwFbRh/Kao-X-purple.png', tier: 'Torneos Pasados' },
    'viktus':             { nombre: 'Viktus', tag: 'VKT', logo: '/assets/teams/viktus.webp', logoFallback: 'https://i.ibb.co/WNXgSRMT/Viktus-O.png', tier: 'Torneos Pasados' },
    'solo kill pro':      { nombre: 'Solo Kill Pro', tag: 'SKP', logo: '/assets/teams/solo_kill_pro.webp', logoFallback: 'https://i.ibb.co/spm5rQxf/Solo-Kill-pro.png', tier: 'Torneos Pasados' },
    'nox reign esports':  { nombre: 'NOX REIGN ESPORTS', tag: 'NRE', logo: '/assets/teams/nox_reign.webp', logoFallback: 'https://i.ibb.co/nMPB9pMw/nox-reign-nuevo.png', tier: 'Torneos Pasados' },
    'nox reign':          { nombre: 'NOX REIGN ESPORTS', tag: 'NRE', logo: '/assets/teams/nox_reign.webp', logoFallback: 'https://i.ibb.co/nMPB9pMw/nox-reign-nuevo.png', tier: 'Torneos Pasados' }
};

export const TAG_OVERRIDES = {
    'kaox pink':          'KPK',
    'condor nexus':       'CRN',
    'crimson weasels':    'CRW',
    'aether core academy':'ATA',
    'snake dynasty':      'SKD',
    'mapaches apaches':   'MAP',
    'altitude gaming':    'ATG',
    'quinteto gaming':    'QTT',
    'quinteto de nos':    'QDN',
    'lyons':              'LYN',
    'iron academy':       'IHA',
    'tfx':                'TFX',
    'lotus reborn':       'LTR',
    'dark abyssal academy':'DAA',
    'velocito gaming':     'VLG',
    'kaoxitos blue academy':'KBA',
    'los seguidores del primo':'SDP',
    'crimson twilight knights':'CTK',
    'marines del altiplano': 'MDA',
    'marines':            'MDA',
    't1nacotas':          'T1N',
    'anti kaox':          'AKX',
    'antikaox':           'AKX',
    'ruined kings':       'RNK',
    'ruined king':        'RNK',
    'rise of kings order':'RKO',
    'team first kill':    'TFK',
    'katz e-sports':      'KAT',
    'katz':               'KAT',
    'grieta cumbiera':    'GRC',
    'team dark':          'TDK',
    'kaox esports':       'KXE',
    'kaox red':           'KXR',
    'kaox yellow':        'KXY',
    'kaox green':         'KXG',
    'kaox blue':          'KXB',
    'kaox purple':        'KXP',
    'kaox':               'KXE',
    'uka kitties':        'UKT',
    'riot pls game':      'RPG',
    'aether core':        'ATC',
    'strugglers e-sports':'SGE',
    'strugglers':         'SGE'
};

export function resolverTag(equipoObj) {
    if (!equipoObj) return '';
    const nombre = (equipoObj.nombre || equipoObj.name || '').trim();
    const clean = nombre.toLowerCase();
    
    // 1. Coincidencia EXACTA en tabla de tags oficiales
    if (TAG_OVERRIDES[clean]) return TAG_OVERRIDES[clean];

    // 2. Coincidencias de frases más largas primero (ej. 'aether core academy' antes de 'aether core')
    const sortedKeys = Object.keys(TAG_OVERRIDES).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
        if (clean.includes(key)) return TAG_OVERRIDES[key];
    }

    // 3. Casos específicos para Aether Core Academy (ATA) - NUNCA para academias genéricas
    if (clean === 'aether core academy' || clean.includes('aether core academy') || clean === 'aether academy' || clean === 'ata') {
        return 'ATA';
    }

    // 4. Tag propio del participante si está definido y no es un nombre largo
    if (equipoObj.tag && equipoObj.tag.length <= 4) {
        return equipoObj.tag.toUpperCase();
    }
    return nombre.substring(0, 3).toUpperCase();
}

/**
 * Detecta si un participante o nombre corresponde a un "Equipo Fantasma" / relleno de BYE
 * (ej. identificadores numéricos "1".."64" usados para completar seeds de 54 a 64, o "BYE").
 */
export function esEquipoFantasma(pOrName) {
    if (!pOrName) return false;
    if (typeof pOrName === 'object') {
        if (pOrName.isGhost || pOrName.isBye) return true;
        const raw = (pOrName.lblInfo?.nombre || pOrName.equipo?.nombre || pOrName.nombre || pOrName.name || pOrName.display_name || pOrName.tag || '').toString().trim();
        if (!raw) return false;
        return esEquipoFantasma(raw);
    }
    const str = pOrName.toString().trim();
    if (!str) return false;
    // Números puros de 1 a 3 dígitos ("1", "2", ..., "64") usados como relleno de seed
    if (/^\d{1,3}$/.test(str)) return true;
    // Etiquetas explícitas de BYE / Fantasma
    if (/^(bye|fantasma|equipo\s*fantasma|free\s*win|slot\s*\d+|vacio|vacío)(\s*#?\d+)?$/i.test(str)) return true;
    return false;
}

/**
 * Mapea URLs de logos e identidades conocidas de equipos LBL a WebP local ultra-rápido.
 */
export function mapearLogoAWebp(url, nameStr = '', tagStr = '') {
    const rawUrl = (url || '').trim();
    const cleanUrl = rawUrl.toLowerCase();
    const cleanName = (nameStr || '').trim().toLowerCase();
    const cleanTag = (tagStr || '').trim().toUpperCase();

    // 1. Si ya es una ruta local webp existente
    if (rawUrl.startsWith('/assets/teams/') && rawUrl.endsWith('.webp')) {
        return rawUrl;
    }

    // 2. Aether Core Academy (ATA) - Estricto a la identidad de Aether Core Academy, NUNCA 'academy' genérico
    const esAetherAcademy = cleanUrl.includes('aether-core-academy') || cleanUrl.includes('mfcwgplq') ||
        cleanName === 'aether core academy' || cleanName.includes('aether core academy') || cleanName === 'aether academy' ||
        (cleanTag === 'ATA' && (cleanName.includes('aether') || !cleanName));

    if (esAetherAcademy) {
        // Si se cargó un nuevo link externo que no es el oficial de academy, servir el nuevo
        if (cleanUrl.startsWith('http') && !cleanUrl.includes('aether-core-academy') && !cleanUrl.includes('mfcwgplq')) {
            return rawUrl;
        }
        return '/assets/teams/aether_core_academy.webp';
    }

    // 3. Aether Core Tier 1 (ATC) - Solo si NO es academy
    const esAetherCore = cleanTag === 'ATC' || cleanName === 'aether core' || cleanUrl.includes('atcv3') || cleanUrl.includes('kjpdt5kb') || 
        (cleanName.includes('aether') && !cleanName.includes('academy'));

    if (esAetherCore) {
        // Si se cargó un nuevo link externo que no es ATCv3, servir el nuevo y desechar el anterior
        if (cleanUrl.startsWith('http') && !cleanUrl.includes('atcv3') && !cleanUrl.includes('kjpdt5kb')) {
            return rawUrl;
        }
        return '/assets/teams/aether_core.webp';
    }

    // 4. Anti Kaox (AKX)
    if (cleanTag === 'AKX' || cleanName.includes('anti kaox') || cleanName.includes('antikaox') || cleanUrl.includes('antikaox') || cleanUrl.includes('wnqj4xh8')) {
        if (cleanUrl.startsWith('http') && !cleanUrl.includes('antikaox') && !cleanUrl.includes('wnqj4xh8')) {
            return rawUrl;
        }
        return '/assets/teams/anti_kaox.webp';
    }

    // 5. Kaox Esports Oficial (KX / KXE)
    if (cleanUrl.includes('kaox-esports') || cleanUrl.includes('ymkntgg2') || (cleanName.includes('kaox') && cleanName.includes('esport')) || cleanTag === 'KX' || cleanTag === 'KXE') {
        if (cleanUrl.startsWith('http') && !cleanUrl.includes('kaox-esports') && !cleanUrl.includes('ymkntgg2')) {
            return rawUrl;
        }
        return '/assets/teams/kaox_esports.webp';
    }

    // 6. Katz E-sports (KAT)
    if (cleanTag === 'KAT' || cleanName.includes('katz') || cleanUrl.includes('katz') || cleanUrl.includes('wnstqlw3')) {
        if (cleanUrl.startsWith('http') && !cleanUrl.includes('katz') && !cleanUrl.includes('wnstqlw3')) {
            return rawUrl;
        }
        return '/assets/teams/katz_esports.webp';
    }

    // 7. Ruined King / Ruined Kings (RNK / RK)
    if (cleanTag === 'RNK' || cleanTag === 'RK' || cleanName.includes('ruined') || cleanUrl.includes('ruined') || cleanUrl.includes('d05k5q18') || cleanUrl.includes('prrd4nkh')) {
        if (cleanUrl.startsWith('http') && !cleanUrl.includes('ruined') && !cleanUrl.includes('d05k5q18') && !cleanUrl.includes('prrd4nkh')) {
            return rawUrl;
        }
        return '/assets/teams/ruined_kings.webp';
    }

    // 8. Equipos de Torneos Pasados
    if (cleanTag === 'KXB' || cleanName.includes('kaox blue') || cleanUrl.includes('kaox-blue') || cleanUrl.includes('fbydnqm5')) return '/assets/teams/kaox_blue.webp';
    if (cleanTag === 'KXP' || cleanName.includes('kaox purple') || cleanUrl.includes('kao-x-purple') || cleanUrl.includes('zwzwfbrh')) return '/assets/teams/kaox_purple.webp';
    if (cleanTag === 'VKT' || cleanName.includes('viktus') || cleanUrl.includes('viktus') || cleanUrl.includes('wnxgsrmt')) return '/assets/teams/viktus.webp';
    if (cleanTag === 'SKP' || cleanName.includes('solo kill') || cleanUrl.includes('solo-kill') || cleanUrl.includes('spm5rqxf')) return '/assets/teams/solo_kill_pro.webp';
    // [NOX] = equipo antiguo de Liga LBL (logo metálico), [NRE] = nueva identidad SC3 (logo amarillo/negro)
    if (cleanTag === 'NRE') {
        if ((cleanUrl.startsWith('http') || cleanUrl.startsWith('data:image/')) && !cleanUrl.includes('nox-reign-nuevo') && !cleanUrl.includes('nmpb9pmw')) {
            return rawUrl;
        }
        return '/assets/Equipos%20SC3/NOX%20REIGN%20ESPORTS.png';
    }
    if (cleanTag === 'NOX' || cleanName.includes('nox reign') || cleanUrl.includes('nox-reign') || cleanUrl.includes('nmpb9pmw')) {
        if ((cleanUrl.startsWith('http') || cleanUrl.startsWith('data:image/')) && !cleanUrl.includes('nox-reign-nuevo') && !cleanUrl.includes('nmpb9pmw')) {
            return rawUrl;
        }
        return '/assets/teams/nox_reign.webp';
    }

    // 9. Resto de equipos oficiales
    if (cleanUrl.includes('sge') || cleanUrl.includes('nm64w9kn') || cleanName.includes('strugglers') || cleanTag === 'SGE') return '/assets/teams/strugglers_esports.webp';
    if (cleanUrl.includes('rise-of-king-order') || cleanName.includes('rise of') || cleanTag === 'RKO') return '/assets/teams/rise_of_kings_order.webp';
    if (cleanUrl.includes('t1-nacotas') || cleanUrl.includes('t1_nacotas') || cleanName.includes('tinacotas') || cleanName.includes('t1nacotas') || cleanTag === 'T1N') return '/assets/teams/t1nacotas.webp';
    if (cleanUrl.includes('mda-nuevo') || cleanName.includes('marines') || cleanTag === 'MDA') return '/assets/teams/marines_del_altiplano.webp';
    if (cleanUrl.includes('kaox-pink') || cleanName.includes('pink') || cleanTag === 'KPK') return '/assets/teams/kaox_pink.webp';
    if (cleanUrl.includes('kaox-green') || cleanName.includes('green') || cleanTag === 'KXG') return '/assets/teams/kaox_green.webp';
    if (cleanUrl.includes('kaox-red') || cleanUrl.includes('red.png') || cleanName.includes('kaox red') || cleanTag === 'KXRED') return '/assets/teams/kaox_red.webp';
    if (cleanUrl.includes('kaox-yellow') || cleanUrl.includes('yellow.png') || cleanName.includes('yellow') || cleanTag === 'KXY') return '/assets/teams/kaox_yellow.webp';
    if (cleanUrl.includes('mapaches') || cleanName.includes('mapaches') || cleanTag === 'MAP') return '/assets/teams/mapaches_apaches.webp';
    if (cleanUrl.includes('ukakitties') || cleanName.includes('uka') || cleanTag === 'UKAT') return '/assets/teams/uka_kitties.webp';
    if (cleanUrl.includes('sge-logo') || cleanName.includes('strugglers') || cleanTag === 'SGE') return '/assets/teams/strugglers_esports.webp';
    if (cleanUrl.includes('first-kill') || cleanName.includes('first kill') || cleanTag === 'TFK') return '/assets/teams/team_first_kill.webp';
    if (cleanUrl.includes('quinteto') || cleanName.includes('quinteto') || cleanTag === 'QDN') return '/assets/teams/quinteto_de_nos.webp';
    if (cleanUrl.includes('crimson') || cleanName.includes('crimson') || cleanTag === 'CRW') return '/assets/teams/crimson_weasels.webp';
    if (cleanUrl.includes('grieta') || cleanName.includes('grieta') || cleanTag === 'GRC') return '/assets/teams/grieta_cumbiera.webp';
    if (cleanUrl.includes('team-dark') || cleanName.includes('team dark') || cleanTag === 'TDK') return '/assets/teams/team_dark.webp';
    if (cleanUrl.includes('snake-dinasty') || cleanUrl.includes('snake_dynasty') || cleanName.includes('snake') || cleanTag === 'SKD') return '/assets/teams/snake_dynasty.webp';
    if (cleanUrl.includes('condor') || cleanName.includes('condor') || cleanTag === 'CRN') return '/assets/teams/condor_nexus.webp';
    if (cleanUrl.includes('riot-plis') || cleanName.includes('riot pls') || cleanTag === 'RPG') return '/assets/teams/riot_pls_game.webp';

    return rawUrl || '';
}

/**
 * Mapea el TAG o Nombre de Challonge con la colección de equipos LBL de Firestore.
 */
export function buscarEquipoLBL(participantName, equiposLBL = []) {
    if (!participantName) return null;
    const cleanName = participantName.toString().trim().toLowerCase();

    let equiposLista = Array.isArray(equiposLBL) && equiposLBL.length > 0 ? equiposLBL : [];
    if (equiposLista.length === 0 && typeof localStorage !== 'undefined') {
        try {
            const cached = localStorage.getItem('lbl_equipos_aceptados_cache');
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed)) equiposLista = parsed;
            }
        } catch(e) {}
    }
    
    // 1. Coincidencia EXACTA por TAG
    let hallado = equiposLista.find(eq => {
        const tag = (eq.equipo?.tag || '').trim().toLowerCase();
        return tag && tag === cleanName;
    });

    // 2. Coincidencia EXACTA por Nombre
    if (!hallado) {
        hallado = equiposLista.find(eq => {
            const nom = (eq.equipo?.nombre || '').trim().toLowerCase();
            return nom && nom === cleanName;
        });
    }

    // 3. Coincidencia parcial estricta (no mezclar divisiones principal vs academy ni sedes LP/CBBA)
    if (!hallado) {
        hallado = equiposLista.find(eq => {
            const nom = (eq.equipo?.nombre || '').trim().toLowerCase();
            if (cleanName === 'aether core' && nom.includes('academy')) return false;
            if (cleanName.includes('academy') && !nom.includes('academy')) return false;
            if ((cleanName.includes(' lp') || cleanName.includes('la paz')) && !nom.includes(' lp') && !nom.includes('la paz')) return false;
            return nom && (nom.startsWith(cleanName) || cleanName.startsWith(nom));
        });
    }

    if (hallado) {
        const rawLogo = (hallado.equipo?.logo || '').trim();
        const optLogo = mapearLogoAWebp(rawLogo, hallado.equipo?.nombre, hallado.equipo?.tag) || rawLogo;
        return {
            id: hallado.id,
            nombre: hallado.equipo?.nombre || participantName,
            tag: hallado.equipo?.tag || participantName,
            logo: optLogo,
            tier: hallado.equipo?.tier || 'Tier 2'
        };
    }

    // 4. Búsqueda en Directorio Oficial de Respaldo LBL
    const fallbackKey = Object.keys(OFFICIAL_LBL_TEAM_LOGOS).find(k => {
        if (cleanName === 'aether core' && k.includes('academy')) return false;
        if (cleanName.includes('academy') && !k.includes('academy')) return false;
        return k === cleanName || cleanName.startsWith(k) || k.startsWith(cleanName);
    });

    if (fallbackKey && OFFICIAL_LBL_TEAM_LOGOS[fallbackKey]) {
        const fb = OFFICIAL_LBL_TEAM_LOGOS[fallbackKey];
        return {
            id: `lbl_${fallbackKey.replace(/\s+/g, '_')}`,
            nombre: fb.nombre || participantName,
            tag: fb.tag || participantName,
            logo: fb.logo || '',
            tier: fb.tier || 'Tier 2'
        };
    }

    return {
        id: `custom_${cleanName}`,
        nombre: participantName,
        tag: participantName,
        logo: '',
        tier: 'Tier 2'
    };
}

/**
 * Parsea y calcula la tabla de posiciones para torneos formato Round Robin / Fase de Grupos
 */
export function calcularTablaRoundRobin(participantsMap, matches) {
    const tabla = {};

    Object.keys(participantsMap).forEach(partId => {
        const part = participantsMap[partId];
        if (part && !tabla[part.id]) {
            tabla[part.id] = {
                id: part.id,
                equipo: part.lblInfo || { nombre: part.name, tag: part.name, logo: '' },
                pj: 0, pg: 0, pp: 0, pts: 0, diferencia: 0
            };
        }
    });

    matches.forEach(m => {
        if (m.state !== 'complete' || !m.winner_id || !m.scores_csv) return;
        const p1 = participantsMap[m.player1_id];
        const p2 = participantsMap[m.player2_id];
        if (!p1 || !p2) return;

        const p1Key = p1.id;
        const p2Key = p2.id;
        if (!tabla[p1Key] || !tabla[p2Key]) return;

        const scores = m.scores_csv.split('-').map(s => parseInt(s.trim()) || 0);
        const p1Score = scores[0] || 0;
        const p2Score = scores[1] || 0;

        tabla[p1Key].pj += 1;
        tabla[p2Key].pj += 1;

        const winnerPart = participantsMap[m.winner_id];
        if (winnerPart && winnerPart.id === p1Key) {
            tabla[p1Key].pg += 1;
            tabla[p1Key].pts += 3;
            tabla[p2Key].pp += 1;
        } else if (winnerPart && winnerPart.id === p2Key) {
            tabla[p2Key].pg += 1;
            tabla[p2Key].pts += 3;
            tabla[p1Key].pp += 1;
        }

        tabla[p1Key].diferencia += (p1Score - p2Score);
        tabla[p2Key].diferencia += (p2Score - p1Score);
    });

    return Object.values(tabla).sort((a, b) => {
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.diferencia !== a.diferencia) return b.diferencia - a.diferencia;
        return b.pg - a.pg;
    });
}

/**
 * Parsea y calcula las tablas oficiales de grupos con desglose fiel de Sets Ganados, Diferencia y Series G-P
 */
export function calcularGruposTorneo(participantsMap = {}, rawMatches = [], listaParticipantes = [], tData = {}) {
    const matches = rawMatches.map(m => m.match || m);

    // Asegurar que pMap contenga los IDs base y todos los group_player_ids
    const pMap = { ...participantsMap };
    (listaParticipantes || []).forEach(p => {
        if (!p) return;
        if (p.id !== undefined && p.id !== null) pMap[p.id] = p;
        if (Array.isArray(p.group_player_ids)) {
            p.group_player_ids.forEach(gPid => {
                pMap[gPid] = p;
            });
        }
    });

    const groupIdsSet = new Set();
    matches.forEach(m => {
        if (m.group_id !== null && m.group_id !== undefined) groupIdsSet.add(m.group_id);
    });
    (listaParticipantes || []).forEach(p => {
        if (p && p.group_id !== null && p.group_id !== undefined) groupIdsSet.add(p.group_id);
    });

    if (groupIdsSet.size === 0) {
        return [];
    }

    const sortedGroupIds = Array.from(groupIdsSet).sort((a, b) => a - b);
    const letrasGrupos = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const esMultiGrupo = sortedGroupIds.length > 1;

    const gruposResultado = [];

    sortedGroupIds.forEach((gid, idx) => {
        const nombreGrupo = esMultiGrupo ? `Grupo ${letrasGrupos[idx] || (idx + 1)}` : 'Fase de Grupos';
        const groupMatches = matches.filter(m => m.group_id === gid);

        // Extraer todos los equipos pertenecientes a este grupo:
        // 1. Por group_id del participante si está asignado
        // 2. Por presencia en las partidas de este grupo (100% infalible ante cualquier estado o caché)
        const teamsInGroupMap = new Map();

        (listaParticipantes || []).forEach(p => {
            if (p && p.group_id === gid) {
                teamsInGroupMap.set(String(p.id), p);
            }
        });

        groupMatches.forEach(m => {
            const p1 = pMap[m.player1_id];
            const p2 = pMap[m.player2_id];

            if (p1 && !teamsInGroupMap.has(String(p1.id))) {
                teamsInGroupMap.set(String(p1.id), p1);
            } else if (!p1 && m.player1 && (m.player1.nombre || m.player1.name)) {
                const p1Name = m.player1.nombre || m.player1.name;
                if (p1Name !== 'TBD' && !teamsInGroupMap.has(String(m.player1_id))) {
                    teamsInGroupMap.set(String(m.player1_id), {
                        id: m.player1_id,
                        name: p1Name,
                        lblInfo: m.player1
                    });
                }
            }

            if (p2 && !teamsInGroupMap.has(String(p2.id))) {
                teamsInGroupMap.set(String(p2.id), p2);
            } else if (!p2 && m.player2 && (m.player2.nombre || m.player2.name)) {
                const p2Name = m.player2.nombre || m.player2.name;
                if (p2Name !== 'TBD' && !teamsInGroupMap.has(String(m.player2_id))) {
                    teamsInGroupMap.set(String(m.player2_id), {
                        id: m.player2_id,
                        name: p2Name,
                        lblInfo: m.player2
                    });
                }
            }
        });

        const groupTeams = Array.from(teamsInGroupMap.values());

        const tabla = {};
        groupTeams.forEach(team => {
            const eqInfo = team.lblInfo || { nombre: team.name, tag: team.name, logo: '' };
            tabla[String(team.id)] = {
                id: team.id,
                equipo: eqInfo,
                nombre: eqInfo.nombre || team.name,
                pj: 0,
                seriesGanadas: 0,
                seriesPerdidas: 0,
                setsGanados: 0,
                setsPerdidos: 0,
                difSets: 0,
                pts: 0,
                historial: []
            };
        });

        // Ordenar partidas por ronda
        groupMatches.sort((a, b) => (a.round - b.round) || ((a.suggested_play_order || a.id) - (b.suggested_play_order || b.id)));

        groupMatches.forEach(m => {
            const isCompleted = m.state === 'complete' || m.state === 'completed' || !!m.winner_id;
            if (!isCompleted) return;

            const p1 = pMap[m.player1_id];
            const p2 = pMap[m.player2_id];
            const p1Key = p1 ? String(p1.id) : String(m.player1_id);
            const p2Key = p2 ? String(p2.id) : String(m.player2_id);

            const t1 = tabla[p1Key];
            const t2 = tabla[p2Key];
            if (!t1 || !t2) return;

            t1.pj++;
            t2.pj++;

            const winner = pMap[m.winner_id];
            const winnerKey = winner ? String(winner.id) : String(m.winner_id);
            const p1WonSeries = (winnerKey === p1Key);

            const rawScores = (m.scores_csv || '').trim();
            const isWalkover = !rawScores || rawScores === '' || rawScores === '0-0';

            // Desglose de Sets / Mapas individuales
            let p1Sets = 0;
            let p2Sets = 0;

            if (isWalkover) {
                // En Walkover (W.O.) no se jugaron partidas: 0 puntos de juego (pts = 0)
                // y se muestra marcador 0 - 0 sin inventar sets tipo 2-0.
                // Challonge asigna 1 set ganado al vencedor de la serie y 1 set perdido al no presentado.
                if (p1WonSeries) {
                    t1.setsGanados += 1;
                    t2.setsPerdidos += 1;
                } else {
                    t2.setsGanados += 1;
                    t1.setsPerdidos += 1;
                }
            } else {
                if (rawScores.includes(',')) {
                    rawScores.split(',').forEach(s => {
                        const parts = s.split('-').map(x => parseInt(x.trim()) || 0);
                        if (parts[0] > parts[1]) p1Sets++;
                        else if (parts[1] > parts[0]) p2Sets++;
                    });
                } else if (rawScores.includes('-')) {
                    const parts = rawScores.split('-').map(x => parseInt(x.trim()) || 0);
                    p1Sets = parts[0] || 0;
                    p2Sets = parts[1] || 0;
                }

                t1.setsGanados += p1Sets;
                t1.setsPerdidos += p2Sets;
                t1.pts += p1Sets;

                t2.setsGanados += p2Sets;
                t2.setsPerdidos += p1Sets;
                t2.pts += p2Sets;
            }

            const t1Tag = resolverTag(t1.equipo || t1);
            const t2Tag = resolverTag(t2.equipo || t2);

            const tooltipT1 = `${p1WonSeries ? 'Victoria' : 'Derrota'}: ${t1Tag} ${p1Sets} - ${p2Sets} ${t2Tag}${isWalkover ? ' (W.O.)' : ''}`;
            const tooltipT2 = `${!p1WonSeries ? 'Victoria' : 'Derrota'}: ${t2Tag} ${p2Sets} - ${p1Sets} ${t1Tag}${isWalkover ? ' (W.O.)' : ''}`;

            // Historial de la serie (W / L) con tags, sets y tooltip para cursor hover
            if (p1WonSeries) {
                t1.seriesGanadas++;
                t2.seriesPerdidas++;
                t1.historial.push({
                    resultado: 'W',
                    walkover: isWalkover,
                    miTag: t1Tag,
                    rivalTag: t2Tag,
                    misSets: p1Sets,
                    rivalSets: p2Sets,
                    marcador: `${p1Sets} - ${p2Sets}`,
                    tooltip: tooltipT1
                });
                t2.historial.push({
                    resultado: 'L',
                    walkover: isWalkover,
                    miTag: t2Tag,
                    rivalTag: t1Tag,
                    misSets: p2Sets,
                    rivalSets: p1Sets,
                    marcador: `${p2Sets} - ${p1Sets}`,
                    tooltip: tooltipT2
                });
            } else {
                t2.seriesGanadas++;
                t1.seriesPerdidas++;
                t2.historial.push({
                    resultado: 'W',
                    walkover: isWalkover,
                    miTag: t2Tag,
                    rivalTag: t1Tag,
                    misSets: p2Sets,
                    rivalSets: p1Sets,
                    marcador: `${p2Sets} - ${p1Sets}`,
                    tooltip: tooltipT2
                });
                t1.historial.push({
                    resultado: 'L',
                    walkover: isWalkover,
                    miTag: t1Tag,
                    rivalTag: t2Tag,
                    misSets: p1Sets,
                    rivalSets: p2Sets,
                    marcador: `${p1Sets} - ${p2Sets}`,
                    tooltip: tooltipT1
                });
            }
        });

        Object.values(tabla).forEach(t => {
            t.difSets = t.setsGanados - t.setsPerdidos;
        });

        // Orden de clasificación oficial de Challonge:
        // 1. Porcentaje de victorias de series (Match Win %)
        // 2. Series ganadas absolutas
        // 3. Puntos de juego (Pts = sets ganados en partidas jugadas)
        // 4. Diferencia de sets (Set W/L Diff)
        // 5. Sets ganados
        const sortedPosiciones = Object.values(tabla).sort((a, b) => {
            const winRateA = a.pj > 0 ? (a.seriesGanadas / a.pj) : 0;
            const winRateB = b.pj > 0 ? (b.seriesGanadas / b.pj) : 0;
            if (Math.abs(winRateB - winRateA) > 0.0001) return winRateB - winRateA;
            if (b.seriesGanadas !== a.seriesGanadas) return b.seriesGanadas - a.seriesGanadas;
            if (b.pts !== a.pts) return b.pts - a.pts;
            if (b.difSets !== a.difSets) return b.difSets - a.difSets;
            if (b.setsGanados !== a.setsGanados) return b.setsGanados - a.setsGanados;
            return a.nombre.localeCompare(b.nombre);
        });

        gruposResultado.push({
            group_id: gid,
            nombre: nombreGrupo,
            equiposCount: groupTeams.length,
            partidasCount: groupMatches.length,
            posiciones: sortedPosiciones
        });
    });

    return gruposResultado;
}

/**
 * Limpia y extrae el identificador/slug de Challonge
 */
export function extraerChallongeSlug(urlOrSlug) {
    if (!urlOrSlug) return '';
    let str = urlOrSlug.toString().trim();
    str = str.replace(/^https?:\/\//i, '');
    str = str.replace(/^(?:[a-zA-Z0-9-]+\.)?challonge\.com\//i, '');
    str = str.replace(/^(?:es|en|pt|fr|de|it|ja)\//i, '');
    return str.split('/')[0].split('?')[0].trim();
}

/**
 * Fetch con AbortController para evitar congelamientos de pantalla.
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timer);
        return response;
    } catch (err) {
        clearTimeout(timer);
        throw err;
    }
}

// Caché en sesión del proxy más rápido para respuesta sub-segundo
let _preferredProxyId = null;

/**
 * Helper centralizado con carrera inteligente de Proxies y detección inmediata de 404/422 de Challonge.
 */
async function apiCall(endpointPath, preferredApiKey = null) {
    const keysToTry = preferredApiKey 
        ? [preferredApiKey, ...CHALLONGE_API_KEYS.filter(k => k !== preferredApiKey)]
        : [...CHALLONGE_API_KEYS];

    const isLocal = typeof window !== 'undefined' && (
        ['localhost', '127.0.0.1', '0.0.0.0'].includes(window.location.hostname) ||
        window.location.hostname.startsWith('192.168.') ||
        window.location.hostname.startsWith('10.') ||
        window.location.hostname.endsWith('.local')
    );

    let quotaExceededKeysCount = 0;
    let totalKeysTried = 0;

    for (const key of keysToTry) {
        const cleanKey = (key || '').trim();
        if (!cleanKey) continue;
        totalKeysTried++;
        let keyRateLimited = false;

        const separator = endpointPath.includes('?') ? '&' : '?';
        const targetUrl = `https://api.challonge.com/v1/${endpointPath}${separator}api_key=${encodeURIComponent(cleanKey)}`;
        const encodedTarget = encodeURIComponent(targetUrl);

        // 1. PRIORIDAD MÁXIMA EN DESARROLLO LOCAL: Proxy nativo de dev-server.js
        if (isLocal && typeof window !== 'undefined') {
            try {
                const localUrl = `${window.location.origin}/api/challonge-proxy?url=${encodedTarget}`;
                const res = await fetchWithTimeout(localUrl, {}, 5000);
                if (res) {
                    if (res.status === 404 || res.status === 422) {
                        return null; // El recurso no existe en Challonge (no ciclar llaves ni proxies)
                    }
                    if (res.status === 429) {
                        keyRateLimited = true;
                    } else if (res.ok) {
                        const parsed = await res.json();
                        if (parsed && parsed.errors) {
                            const errStr = JSON.stringify(parsed.errors).toLowerCase();
                            if (errStr.includes('limit')) keyRateLimited = true;
                        } else if (parsed && (parsed.tournament || Array.isArray(parsed))) {
                            return { data: parsed, keyUsed: cleanKey };
                        }
                    }
                }
            } catch (e) {}

            if (keyRateLimited) {
                quotaExceededKeysCount++;
                continue;
            }
        }

        // 2. PROXY PRIMARIO DE PRODUCCIÓN: Cloudflare Worker Dedicado de LBL (100% CORS, ~1.5s, 0 Rate Limits)
        // Seguido de proxies de respaldo solo en caso de contingencia de red.
        const baseProxies = [
            { id: 'cf_worker_lbl', url: `https://lbl-cors-proxy.hill-donkey.workers.dev/?url=${encodedTarget}`, isWrapper: false, timeout: 10000 },
            { id: 'allorigins_get', url: `https://api.allorigins.win/get?url=${encodedTarget}`, isWrapper: true, timeout: 8000 },
            { id: 'codetabs', url: `https://api.codetabs.com/v1/proxy?quest=${encodedTarget}`, isWrapper: false, timeout: 8000 },
            { id: 'allorigins_raw', url: `https://api.allorigins.win/raw?url=${encodedTarget}`, isWrapper: false, timeout: 8000 }
        ];

        if (_preferredProxyId) {
            baseProxies.sort((a, b) => (a.id === _preferredProxyId ? -1 : (b.id === _preferredProxyId ? 1 : 0)));
        }

        for (const proxyItem of baseProxies) {
            try {
                const res = await fetchWithTimeout(proxyItem.url, {}, proxyItem.timeout || 11000);
                if (!res) continue;

                if (res.status === 404 || res.status === 422) {
                    return null; // Recurso no existe en Challonge: cortar inmediato sin quemar proxies ni llaves
                }
                if (res.status === 429) {
                    keyRateLimited = true;
                    break;
                }
                if (res.status === 401) {
                    break;
                }
                if (!res.ok) {
                    // Ej. 429 Too Many Requests o 502/503 del proxy -> saltar al siguiente proxy de inmediato (~100ms)
                    continue;
                }

                let parsed = null;
                if (proxyItem.isWrapper) {
                    const wrapper = await res.json();
                    if (wrapper && wrapper.status && (wrapper.status.http_code === 404 || wrapper.status.http_code === 422)) {
                        return null;
                    }
                    if (wrapper && wrapper.status && wrapper.status.http_code === 429) {
                        keyRateLimited = true;
                        break;
                    }
                    if (wrapper && wrapper.status && wrapper.status.http_code === 401) {
                        break;
                    }
                    if (wrapper && wrapper.contents) {
                        try { parsed = JSON.parse(wrapper.contents); } catch (e) {}
                    }
                } else {
                    parsed = await res.json();
                }

                if (parsed && parsed.errors) {
                    const errStr = JSON.stringify(parsed.errors).toLowerCase();
                    if (errStr.includes('limit')) {
                        keyRateLimited = true;
                        break;
                    }
                    if (errStr.includes('unauthorized') || errStr.includes('invalid api key')) {
                        break;
                    }
                    return null;
                }

                if (parsed && (parsed.tournament || Array.isArray(parsed))) {
                    _preferredProxyId = proxyItem.id;
                    return { data: parsed, keyUsed: cleanKey };
                }
            } catch (e) {
                // Si este proxy dio timeout o error de red, pasa al siguiente de la lista
                continue;
            }
        }

        if (keyRateLimited) {
            quotaExceededKeysCount++;
        }
    }

    if (quotaExceededKeysCount > 0 && quotaExceededKeysCount === totalKeysTried) {
        return { error: 'RATE_LIMIT_EXCEEDED', keysCount: totalKeysTried };
    }

    return null;
}

/**
 * Lista todos los torneos de la cuenta de Challonge (Solo bajo demanda explícita).
 */
export async function obtenerListaTorneosChallonge(apiKey = null) {
    const result = await apiCall('tournaments.json', apiKey);
    if (result && Array.isArray(result.data)) {
        const list = result.data.map(item => item.tournament).filter(Boolean);
        // Guardar mapeo slug -> numeric ID en memoria y localStorage para futuras consultas en 1 paso
        try {
            const stored = JSON.parse(localStorage.getItem('lbl_challonge_slug_id_map') || '{}');
            list.forEach(t => {
                if (t && t.id && t.url) {
                    const k = t.url.toString().trim().toLowerCase();
                    KNOWN_CHALLONGE_IDS[k] = String(t.id);
                    stored[k] = String(t.id);
                }
            });
            localStorage.setItem('lbl_challonge_slug_id_map', JSON.stringify(stored));
        } catch (e) {}
        return list;
    }
    return [];
}

/**
 * Resuelve un slug a ID solo si no es numérico y como fallback de emergencia.
 */
async function resolverTorneoANumericId(inputSlug, apiKey) {
    const listData = await obtenerListaTorneosChallonge(apiKey);
    if (!Array.isArray(listData) || listData.length === 0) return null;

    const qClean = inputSlug.toLowerCase().replace(/[^a-z0-9]/g, '');

    let target = listData.find(t => t.id && t.id.toString() === inputSlug);
    if (!target) target = listData.find(t => t.url && t.url.toLowerCase() === inputSlug.toLowerCase());
    if (!target) target = listData.find(t => (t.url || '').toLowerCase().replace(/[^a-z0-9]/g, '') === qClean);

    if (target && target.id) {
        return { id: target.id, tournament: target };
    }
    return null;
}

export const KNOWN_CHALLONGE_IDS = {
    'ts3lbl':         '18498275',
    'clxts3lbl':      '18664608',
    'wcup2026lbl':    '18388155',
    't1clbl2026':     '18378786',
    't2clbl2026':     '18383807',
    't1albl2026':     '17573081',
    't2albl2026':     '17573105',
    'lbl_oq26':       '17871688',
    'lblsc2':         '17125906',
    'lbl_scouting':   '16870497',
    'wintervalorant': '16169694',
    'winterlolcito':  '16167943',
    'wintercup':      '16167943',
    'eq07uwm7':       '15062059'
};

try {
    if (typeof localStorage !== 'undefined') {
        const cachedMap = JSON.parse(localStorage.getItem('lbl_challonge_slug_id_map') || '{}');
        Object.assign(KNOWN_CHALLONGE_IDS, cachedMap);
    }
} catch (e) {}

/**
 * Consulta la API de Challonge v1 y construye la estructura completa en 1 SOLA llamada limpia.
 */
export async function procesarTorneoChallonge(tournamentSlugOrId, apiKey = null, equiposLBL = [], tierLabel = 'Tier 1') {
    if (!tournamentSlugOrId) {
        throw new Error("Se requiere el ID o URL del Torneo.");
    }

    let cleanSlug = extraerChallongeSlug(tournamentSlugOrId);
    if (!cleanSlug) {
        throw new Error("ID o URL de torneo no válido.");
    }

    const lowerSlug = cleanSlug.toLowerCase();
    if (KNOWN_CHALLONGE_IDS[lowerSlug]) {
        cleanSlug = KNOWN_CHALLONGE_IDS[lowerSlug];
    }

    let payload = null;
    let keyUsada = null;

    // 1. INTENTO DIRECTO EN 1 SOLA LLAMADA (Prioridad por ID numérico o Slug)
    const directPath = `tournaments/${encodeURIComponent(cleanSlug)}.json?include_participants=1&include_matches=1`;
    const directRes = await apiCall(directPath, apiKey);
    if (directRes && directRes.data && directRes.data.tournament) {
        payload = directRes.data;
        keyUsada = directRes.keyUsed;
    } else if (directRes && directRes.error === 'RATE_LIMIT_EXCEEDED') {
        throw new Error(
            `Límite de cuota mensual de Challonge agotado (HTTP 429: 500 req/mes consumidos en las ${directRes.keysCount} cuentas del Pool).\n` +
            `Por favor registra una nueva API Key en challonge-core.js o espera la renovación de ciclo mensual.`
        );
    }

    // 2. FALLBACK DE RESOLUCIÓN SOLO SI EL SLUG NO ES NUMÉRICO Y EL INTENTO DIRECTO FALLÓ (ej. Slugs con mayúsculas en Challonge API v1)
    const isNumericId = /^\d+$/.test(cleanSlug);
    if (!payload && !isNumericId) {
        const resolved = await resolverTorneoANumericId(cleanSlug, apiKey);
        if (resolved && resolved.id) {
            const res2 = await apiCall(`tournaments/${resolved.id}.json?include_participants=1&include_matches=1`, apiKey);
            if (res2 && res2.data && res2.data.tournament) {
                payload = res2.data;
                keyUsada = res2.keyUsed;
            } else if (res2 && res2.error === 'RATE_LIMIT_EXCEEDED') {
                throw new Error(
                    `Límite de cuota mensual de Challonge agotado (HTTP 429: 500 req/mes consumidos en las cuentas del Pool).\n` +
                    `Por favor registra una nueva API Key en challonge-core.js o espera la renovación de ciclo mensual.`
                );
            }
        }
    }

    if (!payload || !payload.tournament) {
        throw new Error(
            `No se pudo consultar el torneo "${cleanSlug}" con la API de Challonge.\n` +
            `Verifica el ID/enlace o que los proxies de red tengan conexión.`
        );
    }

    const tData = payload.tournament;
    if (tData.id && tData.url) {
        try {
            const uKey = tData.url.toString().trim().toLowerCase();
            KNOWN_CHALLONGE_IDS[uKey] = String(tData.id);
            KNOWN_CHALLONGE_IDS[lowerSlug] = String(tData.id);
            const stored = JSON.parse(localStorage.getItem('lbl_challonge_slug_id_map') || '{}');
            stored[uKey] = String(tData.id);
            stored[lowerSlug] = String(tData.id);
            localStorage.setItem('lbl_challonge_slug_id_map', JSON.stringify(stored));
        } catch (e) {}
    }

    const tournamentType = (tData.tournament_type || 'single_elimination').toLowerCase();

    // 1. Participantes únicos (marcando equipos fantasmas / números de relleno para BYEs)
    const listaParticipantesUnicos = Array.isArray(tData.participants)
        ? tData.participants.map(item => {
            const p = item.participant;
            const pName = (p.name || p.display_name || 'Equipo').toString().trim();
            const ghost = esEquipoFantasma(pName);
            return {
                id: p.id,
                name: pName,
                seed: p.seed,
                isGhost: ghost,
                group_id: p.group_id ?? null,
                final_rank: (p.final_rank !== null && p.final_rank !== undefined) ? parseInt(p.final_rank) : null,
                group_player_ids: Array.isArray(p.group_player_ids) ? p.group_player_ids : [],
                lblInfo: ghost
                    ? { id: `ghost_${p.id}`, nombre: pName, tag: 'BYE', logo: '', isGhost: true }
                    : buscarEquipoLBL(pName, equiposLBL)
            };
        })
        : [];

    const listaParticipantesReales = listaParticipantesUnicos.filter(p => !p.isGhost);

    // Mapa completo de participantes
    const participantsMap = {};
    listaParticipantesUnicos.forEach(pObj => {
        participantsMap[pObj.id] = pObj;
        pObj.group_player_ids.forEach(gId => {
            participantsMap[gId] = pObj;
        });
    });

    // 2. Mapear partidas (detectando si involucra a un equipo fantasma / BYE)
    const rawMatches = Array.isArray(tData.matches) ? tData.matches : [];
    const matchesProcesadas = rawMatches.map(item => {
        const m = item.match;
        const p1 = participantsMap[m.player1_id] || null;
        const p2 = participantsMap[m.player2_id] || null;
        const p1Ghost = !!(p1 && p1.isGhost);
        const p2Ghost = !!(p2 && p2.isGhost);

        let estado = 'pending';
        if (m.state === 'complete') estado = 'completed';
        else if (m.underway_at) estado = 'live';

        return {
            id: m.id,
            round: m.round,
            identifier: m.identifier,
            suggested_play_order: m.suggested_play_order || null,
            group_id: m.group_id ?? null,
            state: estado,
            optional: !!m.optional,
            isByeMatch: p1Ghost || p2Ghost,
            scores_csv: m.scores_csv || '0-0',
            best_of: m.best_of || (m.scores_csv && m.scores_csv.split(',').length > 1 ? m.scores_csv.split(',').length : null),
            winner_id: m.winner_id,
            player1_id: m.player1_id,
            player2_id: m.player2_id,
            player1_prereq_match_id: m.player1_prereq_match_id || null,
            player2_prereq_match_id: m.player2_prereq_match_id || null,
            player1_is_prereq_match_loser: !!m.player1_is_prereq_match_loser,
            player2_is_prereq_match_loser: !!m.player2_is_prereq_match_loser,
            player1: p1 ? { ...p1.lblInfo, seed: p1.seed, isGhost: p1Ghost } : { nombre: 'TBD', tag: 'TBD', logo: '' },
            player2: p2 ? { ...p2.lblInfo, seed: p2.seed, isGhost: p2Ghost } : { nombre: 'TBD', tag: 'TBD', logo: '' },
            scheduled_time: m.scheduled_time || null,
            underway_at: m.underway_at || null,
            completed_at: m.completed_at || null,
            updated_at: m.updated_at
        };
    });

    // 3. Calcular la tabla de posiciones si es Round Robin
    let tablaStandings = [];
    if (tournamentType.includes('round') || tournamentType.includes('group')) {
        tablaStandings = calcularTablaRoundRobin(participantsMap, rawMatches.map(m => m.match));
    }

    // 4. Standings oficiales de Challonge usando final_rank (excluyendo equipos fantasmas)
    const challongeStandings = listaParticipantesReales
        .filter(p => p.final_rank !== null && p.final_rank !== undefined)
        .sort((a, b) => a.final_rank - b.final_rank)
        .map((p, idx) => ({
            rank: idx + 1,
            equipo: p.lblInfo || { nombre: p.name, tag: p.name, logo: '' },
            equipo_id: p.id,
            participant_id: p.id,
            group_player_ids: p.group_player_ids
        }));

    // 5. Calcular Grupos oficiales con desglose de sets y series
    const grupos = calcularGruposTorneo(participantsMap, rawMatches, listaParticipantesReales, tData);

    // 6. Calcular Podio oficial
    const podio = calcularPodio(tData, matchesProcesadas, tablaStandings, participantsMap, listaParticipantesReales);

    return {
        id: tData.id,
        slug: tData.url,
        nombre: tData.name,
        tipoFormat: tournamentType,
        tier: tierLabel,
        estado: tData.state,
        totalEquipos: listaParticipantesReales.length || tData.participants_count || 0,
        actualizadoEn: new Date().toISOString(),
        participantes: listaParticipantesReales,
        matches: matchesProcesadas,
        standings: tablaStandings,
        challongeStandings: challongeStandings,
        grupos: grupos,
        podio: podio,
        keyUsed: keyUsada
    };
}

/**
 * Calcula el tiempo de Cooldown inteligente según el estado del torneo.
 * - Torneo en vivo (Vivo / Underway / Group Stages): 60 segundos (1 minuto) para actualizar marcadores casi de inmediato
 * - Días de Torneo (Jueves a Domingo): 5 minutos
 * - Lunes a Miércoles: 15 minutos
 */
export function obtenerCooldownRecomendadoMs(estadoTorneo = 'vivo') {
    const est = (estadoTorneo || '').toLowerCase();
    const esEnVivo = est === 'vivo' || est === 'en_curso' || est === 'activo' || est === 'underway' || est === 'group_stages' || est === 'group_stages_underway';
    if (esEnVivo) {
        return 60 * 1000; // 60 segundos
    }
    const dia = new Date().getDay();
    const esDiaTorneo = (dia === 0 || dia >= 4);
    return esDiaTorneo ? (5 * 60 * 1000) : (15 * 60 * 1000);
}

/**
 * Helper de Auto-Sincronización Silenciosa para torneos activos.
 * Solo ejecuta si el torneo está activo y ha transcurrido el tiempo de cooldown.
 */
export async function verificarYAutoSincronizarTorneo(torneoDoc, equiposLBL = [], updateFirestoreCallback = null) {
    if (!torneoDoc) return { synced: false, data: torneoDoc, reason: 'sin_documento' };

    const modoCrono = (torneoDoc.cronogramaModo || '').toLowerCase();
    if (torneoDoc.sinChallonge === true || modoCrono === 'manual') {
        return { synced: false, data: torneoDoc, reason: 'modo_manual' };
    }

    const estado = (torneoDoc.estado || '').toLowerCase();
    const esActivo = estado === 'en_curso' || estado === 'activo' || estado === 'vivo' || estado === 'underway' || estado === 'group_stages' || estado === 'group_stages_underway' || estado === 'awaiting_review';
    
    // NUNCA gastar llamadas en torneos finalizados
    if (!esActivo) {
        return { synced: false, data: torneoDoc, reason: 'torneo_finalizado' };
    }

    const slugOId = torneoDoc.challongeId || torneoDoc.datosChallonge?.id || torneoDoc.slug || torneoDoc.id;
    if (!slugOId) {
        return { synced: false, data: torneoDoc, reason: 'sin_id_challonge' };
    }

    const ahora = Date.now();
    const ultimaSync = torneoDoc.ultimaSincronizacionTimestamp || (torneoDoc.actualizadoEn ? new Date(torneoDoc.actualizadoEn).getTime() : 0);
    const cooldownMs = obtenerCooldownRecomendadoMs(torneoDoc.estado);

    if (ahora - ultimaSync < cooldownMs) {
        return { 
            synced: false, 
            data: torneoDoc, 
            reason: 'en_cooldown', 
            minutosRestantes: Math.ceil((cooldownMs - (ahora - ultimaSync)) / 60000) 
        };
    }

    try {
        const resultado = await procesarTorneoChallonge(slugOId, null, equiposLBL, torneoDoc.division || torneoDoc.tier || 'Tier 1');
        if (resultado) {
            let autoEstado = torneoDoc.estado;
            if (!torneoDoc.estadoManual) {
                if (resultado.estado === 'pending') autoEstado = 'proximamente';
                else if (resultado.estado === 'underway' || resultado.estado === 'group_stages_underway') autoEstado = 'vivo';
                else if (resultado.estado === 'complete' || resultado.estado === 'awaiting_review') autoEstado = 'finalizado';
            }

            const torneoActualizado = {
                ...torneoDoc,
                challongeId: resultado.id ? String(resultado.id) : (torneoDoc.challongeId || ''),
                nombre: resultado.nombre || torneoDoc.nombre,
                estado: autoEstado,
                estadoManual: Boolean(torneoDoc.estadoManual),
                sinChallonge: Boolean(torneoDoc.sinChallonge),
                cronogramaModo: torneoDoc.cronogramaModo || 'auto',
                cronogramaManual: Array.isArray(torneoDoc.cronogramaManual) ? torneoDoc.cronogramaManual : [],
                cronogramaOcultosIds: Array.isArray(torneoDoc.cronogramaOcultosIds) ? torneoDoc.cronogramaOcultosIds : [],
                datosChallonge: resultado,
                partidas: resultado.matches || [],
                matches: resultado.matches || [],
                standings: resultado.standings || [],
                challongeStandings: resultado.challongeStandings || [],
                grupos: resultado.grupos || [],
                podio: resultado.podio || torneoDoc.podio,
                ultimaSincronizacionTimestamp: ahora,
                actualizadoEn: new Date().toISOString()
            };

            if (typeof updateFirestoreCallback === 'function') {
                await updateFirestoreCallback(torneoDoc.id, torneoActualizado);
            }

            return { synced: true, data: torneoActualizado, keyUsed: resultado.keyUsed };
        }
    } catch (err) {
        // Silencioso en modo espectador
    }

    return { synced: false, data: torneoDoc, reason: 'error_red' };
}

/**
 * Calcula los primeros 3 lugares oficiales del torneo (1º, 2º y 3º lugar sin duplicados).
 * Solo entrega podio definitivo si el torneo está finalizado en Challonge o si la Gran Final concluyó.
 */
export function calcularPodio(tData, matches = [], standings = [], participantsMap = {}, listaParticipantes = []) {
    const estado = (tData?.state || '').toLowerCase();
    const isTournamentEnded = estado === 'complete' || estado === 'ended';

    // 1. PRIORIDAD MÁXIMA: Ranking oficial de Challonge (final_rank) si el torneo ya terminó
    if (isTournamentEnded && Array.isArray(listaParticipantes) && listaParticipantes.length > 0) {
        const r1 = listaParticipantes.find(p => p.final_rank === 1);
        const r2 = listaParticipantes.find(p => p.final_rank === 2);
        const r3 = listaParticipantes.find(p => p.final_rank === 3);

        if (r1) {
            return {
                primerLugar: r1.lblInfo || { nombre: r1.name, tag: r1.name, logo: '' },
                segundoLugar: r2 ? (r2.lblInfo || { nombre: r2.name, tag: r2.name, logo: '' }) : null,
                tercerLugar: r3 ? (r3.lblInfo || { nombre: r3.name, tag: r3.name, logo: '' }) : null
            };
        }
    }

    // 2. Torneos con Brackets / Eliminatorias (Doble o Simple Eliminación o Playoffs)
    // IMPORTANTE: En torneos multietapa (Fase de Grupos + Playoffs), SOLO los matches de Playoffs (group_id === null)
    // corresponden a la llave final. NUNCA tomar partidos de fase de grupos como si fueran la Gran Final.
    const playoffMatches = matches.filter(m => m.group_id === null || m.group_id === undefined);
    const bracketMatches = playoffMatches.length > 0 ? playoffMatches : matches;

    const positiveMatches = bracketMatches.filter(m => m.round > 0).sort((a, b) => b.round - a.round);
    const granFinal = positiveMatches[0] || null;

    let primerLugar = null;
    let segundoLugar = null;
    let tercerLugar = null;

    const granFinalJugada = granFinal && granFinal.winner_id && (granFinal.state === 'completed' || granFinal.state === 'complete');

    if (granFinalJugada) {
        if (String(granFinal.winner_id) === String(granFinal.player1_id)) {
            primerLugar = granFinal.player1;
            segundoLugar = granFinal.player2;
        } else {
            primerLugar = granFinal.player2;
            segundoLugar = granFinal.player1;
        }

        // Buscar 3er lugar (Perdedor de la Final de Perdedores en Doble Eliminatoria)
        const negativeMatches = bracketMatches.filter(m => m.round < 0).sort((a, b) => a.round - b.round);
        const losersFinal = negativeMatches[0] || null;

        if (losersFinal && losersFinal.winner_id && (losersFinal.state === 'completed' || losersFinal.state === 'complete')) {
            if (String(losersFinal.winner_id) === String(losersFinal.player1_id)) {
                tercerLugar = losersFinal.player2;
            } else {
                tercerLugar = losersFinal.player1;
            }
        } else {
            // En eliminación simple, buscar semifinalistas perdedores que NO sean el 1° ni el 2°
            const semifinalMatches = positiveMatches.filter(m => m.round === (granFinal ? granFinal.round - 1 : 1));
            for (const semi of semifinalMatches) {
                if (semi && semi.winner_id) {
                    const loser = String(semi.winner_id) === String(semi.player1_id) ? semi.player2 : semi.player1;
                    const loserName = loser?.nombre || loser?.name;
                    const p1Name = primerLugar?.nombre || primerLugar?.name;
                    const p2Name = segundoLugar?.nombre || segundoLugar?.name;
                    if (loserName && loserName !== p1Name && loserName !== p2Name) {
                        tercerLugar = loser;
                        break;
                    }
                }
            }
        }

        return { primerLugar, segundoLugar, tercerLugar };
    }

    // 3. Torneos PUROS de Round Robin / Grupos (sin playoffs) SOLO si el torneo ya concluyó
    const tournamentType = (tData?.tournament_type || '').toLowerCase();
    const esPuroRoundRobin = (tournamentType.includes('round') || tournamentType.includes('group')) && positiveMatches.length === 0;

    if (isTournamentEnded && esPuroRoundRobin && standings && standings.length >= 3) {
        return {
            primerLugar: standings[0]?.equipo || null,
            segundoLugar: standings[1]?.equipo || null,
            tercerLugar: standings[2]?.equipo || null
        };
    }

    // Mientras el torneo esté en disputa o en fase de grupos previa a playoffs
    return { primerLugar: null, segundoLugar: null, tercerLugar: null };
}
