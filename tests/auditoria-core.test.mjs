import test from 'node:test';
import assert from 'node:assert/strict';

import {
    extraerJugadoresPlanos,
    procesarAuditoriaEquipo
} from '../public/auditoria-core.js';

function crearEquipoBase() {
    return {
        id: 'eq_1',
        capitan: 'TOP',
        equipo: { nombre: 'Team Alpha', tag: 'ALP', logo: 'https://cdn.lbl/alp.webp', tier: 'Tier 1' },
        roster: {
            TOP: { nombre: 'Jugador Uno', ci: '1111111', riotId: 'AlphaTop#LAS' },
            JG: { nombre: 'Jugador Dos', ci: '2222222', riotId: 'AlphaJg#LAS' },
            MID: { nombre: 'Jugador Tres', ci: '3333333', riotId: 'AlphaMid#LAS' },
            ADC: { nombre: 'Jugador Cuatro', ci: '4444444', riotId: 'AlphaAdc#LAS' },
            SUPP: { nombre: 'Jugador Cinco', ci: '5555555', riotId: 'AlphaSupp#LAS' }
        },
        suplentes: [
            { nombre: 'Suplente Uno', ci: '6666666', riotId: 'AlphaSub#LAS', rol_seleccionado: 'MID' }
        ],
        ex_jugadores: [],
        historial_ediciones: []
    };
}

test('extraerJugadoresPlanos extrae titulares y suplentes con metadatos de rol', () => {
    const lista = extraerJugadoresPlanos(crearEquipoBase());
    assert.equal(lista.length, 6);
    assert.equal(lista.filter(j => j.tipo === 'Titular').length, 5);
    assert.equal(lista.filter(j => j.tipo === 'Suplente').length, 1);
    assert.equal(lista[5].rolClave, 'SUP_0');
});

test('procesarAuditoriaEquipo detecta cambio de Riot ID de la misma persona sin marcar baja', () => {
    const original = crearEquipoBase();
    const nuevo = structuredClone(original);
    nuevo.roster.MID.riotId = 'AlphaMidNuevo#LAS';

    const res = procesarAuditoriaEquipo(original, nuevo, 'Staff LBL', [original]);
    assert.equal(res.cambios.length, 1);
    assert.equal(res.cambios[0].tipoCambio, 'cambio_nombre');
    assert.equal(res.ex_jugadores.length, 0);
    assert.equal(res.historial_ediciones.length, 1);
    assert.equal(res.historial_ediciones[0].autorTipo, 'STAFF');
});

test('procesarAuditoriaEquipo registra baja en ex_jugadores y nuevo fichaje al reemplazar titular', () => {
    const original = crearEquipoBase();
    const nuevo = structuredClone(original);
    nuevo.roster.ADC = { nombre: 'Jugador Nuevo', ci: '9999999', riotId: 'NewAdc#LAS' };

    const res = procesarAuditoriaEquipo(original, nuevo, 'Capitan ALP', [original], 'TEAM');
    const tipos = res.cambios.map(c => c.tipoCambio);
    assert.ok(tipos.includes('reemplazo'));
    assert.ok(tipos.includes('fichaje'));
    assert.equal(res.ex_jugadores.length, 1);
    assert.equal(res.ex_jugadores[0].ci, '4444444');
    assert.equal(res.ex_jugadores[0].motivo, 'Baja de Roster');
    assert.equal(res.historial_ediciones[0].autorTipo, 'TEAM');
});

test('procesarAuditoriaEquipo detecta transferencia entre equipos registrados', () => {
    const original = crearEquipoBase();
    const otroEquipo = {
        id: 'eq_2',
        equipo: { nombre: 'Team Beta', tag: 'BET' },
        roster: {
            ADC: { nombre: 'Estrella Beta', ci: '7777777', riotId: 'BetaStar#LAS' }
        },
        suplentes: []
    };

    const nuevo = structuredClone(original);
    nuevo.roster.ADC = { nombre: 'Estrella Beta', ci: '7777777', riotId: 'BetaStar#LAS' };

    const res = procesarAuditoriaEquipo(original, nuevo, 'Staff LBL', [original, otroEquipo]);
    const transferencia = res.cambios.find(c => c.tipoCambio === 'transferencia');
    assert.ok(transferencia);
    assert.match(transferencia.anterior, /Team Beta/);
});
