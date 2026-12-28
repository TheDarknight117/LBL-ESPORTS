/**
 * torneos-registros-config.js
 * Registro centralizado (gestionado por código) de TODAS las bases históricas
 * y activas de inscripciones de torneos en LBL Esports.
 *
 * Para agregar un nuevo torneo al Archivo de Staff en /dashboard, basta añadir
 * una entrada en `REGISTROS_TORNEOS_CONFIG`.
 */

export const REGISTROS_TORNEOS_CONFIG = [
    {
        id: 'presencial_lpxcbba',
        nombre: 'Torneo Presencial: La Paz vs Cochabamba',
        shortName: 'Presencial LP vs Cbba',
        etapa: 'Interdepartamental LAN • AMQ vs SMOK',
        sourceType: 'firestore_collection',
        sourceRef: 'inscripciones_torneos',
        estado: 'Archivo',
        accent: 'rose',
        staffUrl: '/staff-presencial',
        staffLabel: 'Inspeccionar inscripciones',
        publicUrl: '/torneopresencial',
        publicLabel: 'Portal Público'
    },
    {
        id: 'scouting3',
        nombre: 'Copa Legion x Torneo Scouting 3',
        shortName: 'Scouting 3',
        etapa: 'Clasificación LBL • Google Sheets + Live Sync',
        sourceType: 'firestore_doc_array',
        privateSourceRef: 'staff_archivo/scouting3_full',
        sourceRef: 'torneos_activos/scouting3_live_sync',
        arrayField: 'equipos',
        estado: 'Archivo',
        accent: 'emerald',
        staffUrl: '/staff-scouting',
        staffLabel: 'Inspeccionar inscripciones',
        publicUrl: '/scouting?torneo=scouting3',
        publicLabel: 'Vista Pública'
    },
    {
        id: 'liga_lbl',
        nombre: 'Liga LBL Oficial (Tier 1 & Tier 2)',
        shortName: 'Liga LBL',
        etapa: 'Circuito Principal • Bandeja de Inscripciones',
        sourceType: 'firestore_collection',
        sourceRef: 'inscripciones_pendientes',
        estado: 'Principal',
        accent: 'blue',
        staffUrl: '#bandeja-inscripciones-section',
        staffLabel: 'Inspeccionar inscripciones',
        publicUrl: '/equipos',
        publicLabel: 'Rosters Públicos'
    },
    {
        id: 'scouting2',
        nombre: 'Scouting Tournament 2',
        shortName: 'Scouting 2',
        etapa: 'Archivo Histórico • 87 equipos',
        sourceType: 'static_json',
        sourceRef: '/assets/scouting2.json',
        estado: 'Histórico',
        accent: 'cyan',
        staffUrl: '/staff-archivo?torneo=scouting2',
        staffLabel: 'Inspeccionar inscripciones',
        publicUrl: '/scouting?torneo=scouting2',
        publicLabel: 'Ver en /scouting'
    },
    {
        id: 'qualifier',
        nombre: 'Open Qualifier LBL',
        shortName: 'Open Qualifier',
        etapa: 'Archivo Histórico • Clasificatorio Final',
        sourceType: 'static_json',
        sourceRef: '/assets/qualifier.json',
        estado: 'Histórico',
        accent: 'purple',
        staffUrl: '/staff-archivo?torneo=qualifier',
        staffLabel: 'Inspeccionar inscripciones',
        publicUrl: '/scouting?torneo=qualifier',
        publicLabel: 'Ver en /scouting'
    },
    {
        id: 'scouting1',
        nombre: 'Scouting Tournament 1',
        shortName: 'Scouting 1',
        etapa: 'Archivo Histórico • Septiembre 2025',
        sourceType: 'static_json',
        sourceRef: '/assets/scouting1.json',
        estado: 'Histórico',
        accent: 'cyan',
        staffUrl: '/staff-archivo?torneo=scouting1',
        staffLabel: 'Inspeccionar inscripciones',
        publicUrl: '/scouting?torneo=scouting1',
        publicLabel: 'Ver en /scouting'
    }
];

function cleanStr(val) {
    return String(val ?? '').trim();
}

function splitNombreCi(rawVal) {
    const str = cleanStr(rawVal);
    if (!str) return { nombre: '', ci: '' };
    const match = str.match(/^(.*?)\s*[-–—]?\s*(\d{5,12}(?:\s*[A-Za-z]{2})?)\s*$/);
    if (match && cleanStr(match[1])) {
        return { nombre: cleanStr(match[1]), ci: cleanStr(match[2]) };
    }
    return { nombre: str, ci: '' };
}

function pushPlayerRow(rows, meta, jug, fallbackRole, isSub = false) {
    if (!jug || typeof jug !== 'object') return;
    const riotId = cleanStr(jug.riotIdTorneo || jug.riotIdLas || jug.lol_id || jug.riotId || jug.nick);
    const parsedNombreCi = splitNombreCi(jug.nombreCi);
    const nombreReal = cleanStr(jug.nombre || jug.nombreReal || jug.name || parsedNombreCi.nombre);
    const ci = cleanStr(jug.ci || jug.documento || jug.cedula || parsedNombreCi.ci);
    if (!riotId && !nombreReal) return;

    const secAcc = (jug.cuenta_secundaria && typeof jug.cuenta_secundaria === 'object') ? jug.cuenta_secundaria : null;
    rows.push({
        torneoId: meta.torneoId,
        torneoNombre: meta.torneoNombre,
        equipoId: meta.equipoId,
        equipoNombre: meta.equipoNombre,
        equipoTag: meta.equipoTag,
        estado: meta.estado,
        sede: meta.sede,
        rol: cleanStr(jug.rolPrincipal || jug.rol_seleccionado || jug.posicion || jug.role || fallbackRole).toUpperCase() || (isSub ? 'SUB' : 'TITULAR'),
        esSuplente: isSub,
        esCapitan: Boolean(jug.esCapitan),
        nombreReal: (nombreReal && nombreReal.toLowerCase() !== riotId.toLowerCase()) ? nombreReal : (nombreReal || ''),
        ci,
        riotId,
        riotIdMain: cleanStr(jug.riotIdMain || secAcc?.riotId2),
        regionMain: cleanStr(jug.regionMain || secAcc?.servidor),
        rango: cleanStr(jug.rangoMax || jug.rangoSoloQ || jug.rank || (fallbackRole === 'COACH' ? 'COACH' : 'N/D')),
        telefono: cleanStr(jug.whapp || jug.telefono || jug.tel || jug.phone || meta.repPhoneFallback),
        discord: cleanStr(jug.discord || jug.discordId || meta.repDiscordFallback)
    });
}

/**
 * Normaliza los equipos de cualquier fuente histórica o Firestore a filas planas
 * (un registro por jugador, conservando metadatos del equipo, C.I., contacto y estado).
 */
export function normalizarRegistrosTorneo(torneoCfg, rawTeams = []) {
    if (!torneoCfg || !Array.isArray(rawTeams)) return { teamsCount: 0, rows: [] };
    const rows = [];
    let teamsCount = 0;

    rawTeams.forEach((raw, idx) => {
        if (!raw || typeof raw !== 'object') return;
        teamsCount++;

        // Esquema 1: Torneo Presencial LAN (equipo.nombre, titulares[], suplentes[])
        if (torneoCfg.id === 'presencial_lpxcbba' || Array.isArray(raw.titulares)) {
            const meta = {
                torneoId: torneoCfg.id,
                torneoNombre: torneoCfg.shortName || torneoCfg.nombre,
                equipoId: cleanStr(raw.id || `${torneoCfg.id}_${idx}`),
                equipoNombre: cleanStr(raw.equipo?.nombre || raw.nombreEquipo || raw.nombre || raw.name || 'Equipo'),
                equipoTag: cleanStr(raw.equipo?.tag || raw.tag || '').toUpperCase(),
                estado: cleanStr(raw.estado || 'Registrado'),
                sede: cleanStr(raw.sedeDepartamento || ''),
                repPhoneFallback: cleanStr(raw.capitanContacto?.whapp || ''),
                repDiscordFallback: cleanStr(raw.capitanContacto?.discord || '')
            };
            (raw.titulares || []).forEach(j => pushPlayerRow(rows, meta, j, 'TITULAR', false));
            (raw.suplentes || []).forEach(j => pushPlayerRow(rows, meta, j, 'SUB', true));
            return;
        }

        // Esquema 2: Liga LBL (`inscripciones_pendientes`: `roster` objeto por rol o array + `suplentes[]` + `coaches[]`, o legado `jugadores[]`)
        if (torneoCfg.id === 'liga_lbl' || (raw.roster && typeof raw.roster === 'object')) {
            const rep0 = Array.isArray(raw.representantes) && raw.representantes[0] ? raw.representantes[0] : null;
            const meta = {
                torneoId: torneoCfg.id,
                torneoNombre: torneoCfg.shortName || torneoCfg.nombre,
                equipoId: cleanStr(raw.id || `${torneoCfg.id}_${idx}`),
                equipoNombre: cleanStr(raw.equipo?.nombre || raw.teamName || raw.nombreEquipo || raw.nombre || 'Equipo'),
                equipoTag: cleanStr(raw.equipo?.tag || raw.teamTag || raw.tag || '').toUpperCase(),
                estado: cleanStr(raw.estado || 'Registrado'),
                sede: cleanStr(raw.equipo?.tier || raw.division || raw.tier || ''),
                repPhoneFallback: cleanStr(rep0?.tel || rep0?.whapp || raw.repPhone || raw.telefono || ''),
                repDiscordFallback: cleanStr(rep0?.discordId || rep0?.discord || raw.repDiscord || raw.discord || '')
            };
            if (Array.isArray(raw.jugadores)) {
                raw.jugadores.forEach(j => pushPlayerRow(rows, meta, j, j?.rol || 'TITULAR', Boolean(j?.esSuplente || String(j?.rol || '').toLowerCase().includes('sub'))));
            }
            if (raw.roster && typeof raw.roster === 'object') {
                if (Array.isArray(raw.roster)) {
                    raw.roster.forEach(j => pushPlayerRow(rows, meta, j, j?.rol || 'TITULAR', false));
                } else {
                    Object.entries(raw.roster).forEach(([rolKey, j]) => {
                        pushPlayerRow(rows, meta, j, rolKey, false);
                    });
                }
            }
            if (Array.isArray(raw.suplentes)) {
                raw.suplentes.forEach(s => pushPlayerRow(rows, meta, s, s?.rol_seleccionado || 'SUB', true));
            }
            if (Array.isArray(raw.coaches)) {
                raw.coaches.forEach(c => pushPlayerRow(rows, meta, c, 'COACH', true));
            }
            return;
        }

        // Esquema 3: Scouting 1 / 2 / Open Qualifier / Scouting 3 (`top`, `jg`, `mid`, `adc`, `supp`, `subs[]`)
        const meta = {
            torneoId: torneoCfg.id,
            torneoNombre: torneoCfg.shortName || torneoCfg.nombre,
            equipoId: cleanStr(raw.id || raw.rowId || `${torneoCfg.id}_${idx}`),
            equipoNombre: cleanStr(raw.name || raw.teamName || raw.nombre || raw.nombreEquipo || 'Equipo'),
            equipoTag: cleanStr(raw.tag || raw.teamTag || '').toUpperCase(),
            estado: cleanStr(raw.estado || 'Registrado'),
            sede: cleanStr(raw.division || raw.tier || raw.sedeDepartamento || ''),
            repPhoneFallback: '',
            repDiscordFallback: ''
        };

        pushPlayerRow(rows, meta, raw.top, 'TOP', false);
        pushPlayerRow(rows, meta, raw.jg || raw.jgl || raw.jungle, 'JG', false);
        pushPlayerRow(rows, meta, raw.mid, 'MID', false);
        pushPlayerRow(rows, meta, raw.adc || raw.bot, 'ADC', false);
        pushPlayerRow(rows, meta, raw.supp || raw.sup || raw.support, 'SUPP', false);

        if (Array.isArray(raw.subs)) {
            raw.subs.forEach(s => pushPlayerRow(rows, meta, s, 'SUB', true));
        } else if (raw.sub && typeof raw.sub === 'object') {
            pushPlayerRow(rows, meta, raw.sub, 'SUB', true);
        } else if (Array.isArray(raw.suplentes)) {
            raw.suplentes.forEach(s => pushPlayerRow(rows, meta, s, 'SUB', true));
        }
    });

    return { teamsCount, rows };
}
