import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
    PICKEM_TOURNAMENTS,
    combinarCatalogoPickems,
    obtenerPickemPorSlugOId,
    obtenerClavesStoragePickem,
    resolverSegmentosColeccionPickem,
    extraerSlugDesdeUrlPickem,
    calcularPuntajeEntryPickem
} from '../public/pickem-registry.js';

const rootDir = process.cwd();

test('PICKEM_TOURNAMENTS mantiene Scouting 3 listado en Pasados (finalizado) y apuntando a pickems_scouting3', () => {
    const sc3 = obtenerPickemPorSlugOId('TS3LBL', PICKEM_TOURNAMENTS);
    assert.ok(sc3, 'Debe existir scouting3 en el registro');
    assert.equal(sc3.id, 'scouting3');
    assert.equal(sc3.statusDefault, 'finalizado');
    assert.equal(sc3.collectionPath, 'pickems_scouting3');
    assert.deepEqual(resolverSegmentosColeccionPickem(sc3), ['pickems_scouting3']);
});

test('obtenerClavesStoragePickem conserva claves legadas en scouting3 y aísla nuevos torneos', () => {
    const sc3 = obtenerPickemPorSlugOId('scouting3');
    const sc3Keys = obtenerClavesStoragePickem(sc3, 'uid123');
    assert.equal(sc3Keys.confirmedKey, 'lbl_pickem_confirmed_uid123');
    assert.equal(sc3Keys.draftKey, 'lbl_pickem_draft_uid123');
    assert.equal(sc3Keys.leaderboardKey, 'lbl_pickems_scouting3_local_list');

    const catalog = combinarCatalogoPickems([
        { id: 'clausura_2027', slug: 'CL2027', nombre: 'Clausura 2027', estado: 'vivo', pickemHabilitado: true }
    ]);
    const nuevo = obtenerPickemPorSlugOId('cl2027', catalog);
    assert.ok(nuevo);
    assert.equal(nuevo.estado, 'en_curso');
    assert.deepEqual(resolverSegmentosColeccionPickem(nuevo), ['pickems', 'clausura_2027', 'entries']);
    const nuevoKeys = obtenerClavesStoragePickem(nuevo, 'uid123');
    assert.equal(nuevoKeys.confirmedKey, 'lbl_pickem_clausura_2027_confirmed_uid123');
    assert.equal(nuevoKeys.draftKey, 'lbl_pickem_clausura_2027_draft_uid123');
});

test('combinarCatalogoPickems solo agrega torneos dinámicos con pickemHabilitado === true', () => {
    const catalog = combinarCatalogoPickems([
        { id: 'torneo_sin_pickem', slug: 'TSP', nombre: 'Sin Pickem', estado: 'vivo', pickemHabilitado: false },
        { id: 'torneo_con_pickem', slug: 'TCP', nombre: 'Con Pickem', estado: 'vivo', pickemHabilitado: true }
    ]);
    assert.equal(obtenerPickemPorSlugOId('TSP', catalog), null);
    assert.ok(obtenerPickemPorSlugOId('TCP', catalog));
    const sc3 = obtenerPickemPorSlugOId('TS3LBL', catalog);
    assert.equal(sc3.estado, 'finalizado');
});

test('extraerSlugDesdeUrlPickem resuelve rutas limpias /pickem/:slug, /pickems/:slug y query ?t=', () => {
    assert.equal(extraerSlugDesdeUrlPickem('/pickem', ''), null);
    assert.equal(extraerSlugDesdeUrlPickem('/pickems/', ''), null);
    assert.equal(extraerSlugDesdeUrlPickem('/pickem/TS3LBL', ''), 'TS3LBL');
    assert.equal(extraerSlugDesdeUrlPickem('/pickems/CL2027', ''), 'CL2027');
    assert.equal(extraerSlugDesdeUrlPickem('/pickem', '?t=TS3LBL'), 'TS3LBL');
});

test('firebase.json incluye rewrites de /pickem/** y /pickems/** y firestore.rules incluye pickems/{tournamentId}/entries', () => {
    const firebaseJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'firebase.json'), 'utf8'));
    const rewrites = firebaseJson.hosting?.rewrites || [];
    assert.ok(rewrites.some(r => r.source === '/pickem/**' && r.destination === '/pickem.html'));
    assert.ok(rewrites.some(r => r.source === '/pickems' && r.destination === '/pickem.html'));
    assert.ok(rewrites.some(r => r.source === '/pickems/**' && r.destination === '/pickem.html'));

    const rules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
    assert.match(rules, /match \/pickems_scouting3\/\{userId\}/);
    assert.match(rules, /match \/pickems\/\{tournamentId\}\/entries\/\{userId\}/);
});

test('calcularPuntajeEntryPickem recalcula puntos reales desde las partidas finalizadas aunque entry.totalPoints sea 0', () => {
    const matches = [
        // 8 partidas en R3 (8vos WB -> +10 PTS)
        ...Array.from({ length: 8 }, (_, i) => ({
            id: `m3_${i}`,
            round: 3,
            state: 'completed',
            winner_id: `t_${i}`
        })),
        // Gran Final en R7 (+100 PTS)
        { id: 'm_gf', round: 7, state: 'completed', winner_id: 't_0' }
    ];
    const cfg = {
        ...obtenerPickemPorSlugOId('scouting3'),
        torneoDoc: { datosChallonge: { matches } }
    };
    const entry = {
        totalPoints: 0,
        totalHits: 0,
        picks: {
            m3_0: { winnerId: 't_0' }, // +10
            m3_1: { winnerId: 'wrong' }, // +0
            m_gf: { winnerId: 't_0' } // +100
        }
    };
    const res = calcularPuntajeEntryPickem(entry, cfg);
    assert.equal(res.computedLive, true);
    assert.equal(res.totalPoints, 110);
    assert.equal(res.totalHits, 2);
});
