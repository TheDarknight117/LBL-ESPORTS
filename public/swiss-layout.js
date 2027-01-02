/**
 * ==============================================================================
 * MOTOR PURO DE ESTRUCTURA SUIZA (ESTILO WORLDS) — LBL ESPORTS
 * ==============================================================================
 * Construye columnas por ronda y sub-grupos por récord (W-L) estrictamente en
 * función de las rondas y resultados que entrega Challonge.
 */

export function esTorneoSuizo(docTorneo) {
    if (!docTorneo) return false;
    const dc = docTorneo.datosChallonge || {};
    const text = [
        dc.tipoFormat,
        docTorneo.tipoFormat,
        docTorneo.formatoLabel,
        docTorneo.formato,
        Array.isArray(docTorneo.formatos) ? docTorneo.formatos.join(' ') : ''
    ].filter(Boolean).join(' ').toLowerCase();
    return text.includes('swiss') || text.includes('suizo');
}

function getTeamKey(playerObj) {
    if (!playerObj) return '';
    if (playerObj.id !== undefined && playerObj.id !== null && String(playerObj.id) !== '') {
        return `id:${String(playerObj.id)}`;
    }
    const name = String(playerObj.nombre || playerObj.name || playerObj.display_name || '').trim().toLowerCase();
    return name && name !== 'tbd' ? `name:${name}` : '';
}

function isMatchFinished(m) {
    if (!m) return false;
    const st = String(m.state || m.estado || '').toLowerCase();
    return st === 'complete' || st === 'completed' || st === 'final' || Boolean(m.winner_id);
}

function resolveWinnerKey(m, p1Key, p2Key) {
    if (!isMatchFinished(m)) return '';
    if (m.winner_id !== undefined && m.winner_id !== null && String(m.winner_id) !== '') {
        const wid = `id:${String(m.winner_id)}`;
        if (wid === p1Key) return p1Key;
        if (wid === p2Key) return p2Key;
    }
    const s1 = Number(m.p1Score ?? m.score1);
    const s2 = Number(m.p2Score ?? m.score2);
    if (Number.isFinite(s1) && Number.isFinite(s2) && s1 !== s2) {
        return s1 > s2 ? p1Key : p2Key;
    }
    return '';
}

/**
 * Calcula las columnas de rondas y los grupos W-L a partir de los matches de Challonge.
 * No inventa rondas ni cruces inexistentes: refleja fielmente las rondas recibidas.
 */
export function calcularModeloSuizo(matches = [], totalParticipants = 0) {
    if (!Array.isArray(matches) || matches.length === 0) {
        return { rounds: [], totalSlots: 0, maxRound: 0, totalMatches: 0 };
    }

    // Normalizar ronda positiva (en Swiss Challonge usa 1, 2, 3...)
    const validMatches = matches
        .filter(m => m && !m.isByeMatch && !m.is_bye)
        .map((m, idx) => ({
            raw: m,
            idx,
            round: Math.max(1, Math.abs(Number(m.round) || 1)),
            p1Key: getTeamKey(m.player1),
            p2Key: getTeamKey(m.player2)
        }));

    const roundNumbers = Array.from(new Set(validMatches.map(m => m.round))).sort((a, b) => a - b);
    const maxRound = roundNumbers.length > 0 ? roundNumbers[roundNumbers.length - 1] : 0;

    // Calcular total de cuadrados de estado por pool (estilo Worlds: al menos maxRound,
    // o los partidos necesarios según totalParticipants si hay más rondas por jugar).
    const inferredTotalRounds = totalParticipants >= 16 ? 5
        : totalParticipants >= 8 ? 3
        : maxRound;
    const totalSlots = Math.max(maxRound, Math.min(5, inferredTotalRounds));

    // Historial acumulado de victorias y derrotas ANTES de cada ronda
    const recordMap = new Map();
    const getRecord = (key) => {
        if (!key) return { wins: 0, losses: 0 };
        if (!recordMap.has(key)) recordMap.set(key, { wins: 0, losses: 0 });
        return recordMap.get(key);
    };

    const rounds = [];

    for (const rNum of roundNumbers) {
        const roundMatches = validMatches
            .filter(m => m.round === rNum)
            .sort((a, b) => {
                const orderA = Number(a.raw.suggested_play_order ?? a.idx);
                const orderB = Number(b.raw.suggested_play_order ?? b.idx);
                return orderA - orderB;
            });

        const poolsMap = new Map();

        for (const item of roundMatches) {
            const rec1 = getRecord(item.p1Key);
            const rec2 = getRecord(item.p2Key);

            // Determinar el pool (récord W-L al entrar a la ronda)
            // En caso de emparejamiento cruzado raro (pair-down), priorizar el récord mayor
            let poolWins = rec1.wins;
            let poolLosses = rec1.losses;
            if (!item.p1Key && item.p2Key) {
                poolWins = rec2.wins;
                poolLosses = rec2.losses;
            } else if (item.p1Key && item.p2Key && (rec2.wins > rec1.wins || (rec2.wins === rec1.wins && rec2.losses < rec1.losses))) {
                poolWins = rec2.wins;
                poolLosses = rec2.losses;
            }

            const poolKey = `${poolWins}-${poolLosses}`;
            if (!poolsMap.has(poolKey)) {
                poolsMap.set(poolKey, {
                    poolKey,
                    wins: poolWins,
                    losses: poolLosses,
                    round: rNum,
                    slots: buildPoolSlots(poolWins, poolLosses, totalSlots),
                    matches: []
                });
            }

            const finished = isMatchFinished(item.raw);
            const winnerKey = resolveWinnerKey(item.raw, item.p1Key, item.p2Key);

            poolsMap.get(poolKey).matches.push({
                raw: item.raw,
                round: rNum,
                poolKey,
                p1Key: item.p1Key,
                p2Key: item.p2Key,
                winnerKey,
                isFinished: finished,
                isLive: String(item.raw.state || item.raw.estado || '').toLowerCase() === 'open'
                    || String(item.raw.state || item.raw.estado || '').toLowerCase() === 'live',
                isWinnerP1: Boolean(winnerKey && winnerKey === item.p1Key),
                isWinnerP2: Boolean(winnerKey && winnerKey === item.p2Key)
            });
        }

        // Actualizar récords para la siguiente ronda únicamente con partidas finalizadas
        for (const item of roundMatches) {
            const winnerKey = resolveWinnerKey(item.raw, item.p1Key, item.p2Key);
            if (!winnerKey) continue;
            if (item.p1Key && item.p2Key) {
                if (winnerKey === item.p1Key) {
                    getRecord(item.p1Key).wins++;
                    getRecord(item.p2Key).losses++;
                } else if (winnerKey === item.p2Key) {
                    getRecord(item.p2Key).wins++;
                    getRecord(item.p1Key).losses++;
                }
            }
        }

        // Ordenar pools de mejor récord (arriba) a peor récord (abajo), igual que Worlds
        const pools = Array.from(poolsMap.values()).sort((a, b) => {
            if (b.wins !== a.wins) return b.wins - a.wins;
            return a.losses - b.losses;
        });

        rounds.push({
            round: rNum,
            label: `RONDA ${rNum}`,
            pools
        });
    }

    return {
        rounds,
        totalSlots,
        maxRound,
        totalMatches: validMatches.length
    };
}

function buildPoolSlots(wins, losses, totalSlots) {
    const count = Math.max(totalSlots, wins + losses);
    const slots = [];
    for (let i = 0; i < wins; i++) slots.push('win');
    for (let i = 0; i < losses; i++) slots.push('loss');
    while (slots.length < count) slots.push('pending');
    return slots;
}
