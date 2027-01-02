import test from 'node:test';
import assert from 'node:assert/strict';
import { esTorneoSuizo, calcularModeloSuizo } from '../public/swiss-layout.js';

test('esTorneoSuizo detecta torneos de formato Suizo / Swiss y descarta eliminatorias', () => {
    assert.equal(esTorneoSuizo({ datosChallonge: { tipoFormat: 'swiss' } }), true);
    assert.equal(esTorneoSuizo({ formatoLabel: 'Sistema Suizo' }), true);
    assert.equal(esTorneoSuizo({ formato: 'Suizo' }), true);
    assert.equal(esTorneoSuizo({ datosChallonge: { tipoFormat: 'double elimination' } }), false);
    assert.equal(esTorneoSuizo({ formatoLabel: 'Eliminatoria Directa' }), false);
});

test('calcularModeloSuizo agrupa rondas y pools W-L estilo Worlds según Challonge', () => {
    const matches = [
        // Ronda 1 (4 partidas -> todas en 0-0)
        { round: 1, state: 'complete', winner_id: 1, p1Score: 1, p2Score: 0, player1: { id: 1, nombre: 'QDN' }, player2: { id: 5, nombre: 'IWG' } },
        { round: 1, state: 'complete', winner_id: 2, p1Score: 1, p2Score: 0, player1: { id: 2, nombre: 'TFK' }, player2: { id: 6, nombre: 'NRE' } },
        { round: 1, state: 'complete', winner_id: 7, p1Score: 0, p2Score: 1, player1: { id: 3, nombre: 'RKO' }, player2: { id: 7, nombre: 'RVG' } },
        { round: 1, state: 'complete', winner_id: 8, p1Score: 0, p2Score: 1, player1: { id: 4, nombre: 'RNK' }, player2: { id: 8, nombre: 'PRG' } },
        // Ronda 2 (1-0 arriba, 0-1 abajo)
        { round: 2, state: 'complete', winner_id: 1, p1Score: 1, p2Score: 0, player1: { id: 1, nombre: 'QDN' }, player2: { id: 2, nombre: 'TFK' } },
        { round: 2, state: 'complete', winner_id: 7, p1Score: 1, p2Score: 0, player1: { id: 7, nombre: 'RVG' }, player2: { id: 8, nombre: 'PRG' } },
        { round: 2, state: 'complete', winner_id: 5, p1Score: 1, p2Score: 0, player1: { id: 5, nombre: 'IWG' }, player2: { id: 6, nombre: 'NRE' } },
        { round: 2, state: 'pending', player1: { id: 3, nombre: 'RKO' }, player2: { id: 4, nombre: 'RNK' } }
    ];

    const model = calcularModeloSuizo(matches, 8);
    assert.equal(model.rounds.length, 2); // Solo las rondas presentes en Challonge
    assert.equal(model.totalSlots, 3); // 8 equipos -> 3 rondas/cuadrados

    // Ronda 1: 1 pool 0-0 con 4 matches
    assert.equal(model.rounds[0].pools.length, 1);
    assert.equal(model.rounds[0].pools[0].poolKey, '0-0');
    assert.deepEqual(model.rounds[0].pools[0].slots, ['pending', 'pending', 'pending']);
    assert.equal(model.rounds[0].pools[0].matches.length, 4);

    // Ronda 2: 1-0 arriba, 0-1 abajo
    assert.deepEqual(model.rounds[1].pools.map(p => p.poolKey), ['1-0', '0-1']);
    assert.deepEqual(model.rounds[1].pools[0].slots, ['win', 'pending', 'pending']);
    assert.deepEqual(model.rounds[1].pools[1].slots, ['loss', 'pending', 'pending']);
    assert.equal(model.rounds[1].pools[0].matches.length, 2);
    assert.equal(model.rounds[1].pools[1].matches.length, 2);
});

test('calcularModeloSuizo maneja 1 sola ronda pendiente de Challonge sin inventar rondas falsas', () => {
    const matches = [
        { round: 1, state: 'pending', player1: { id: 1, nombre: 'QDN' }, player2: { id: 5, nombre: 'IWG' } },
        { round: 1, state: 'pending', player1: { id: 2, nombre: 'TFK' }, player2: { id: 6, nombre: 'NRE' } }
    ];
    const model = calcularModeloSuizo(matches, 8);
    assert.equal(model.rounds.length, 1);
    assert.equal(model.rounds[0].label, 'RONDA 1');
    assert.equal(model.rounds[0].pools[0].poolKey, '0-0');
    assert.equal(model.rounds[0].pools[0].matches.length, 2);
});
