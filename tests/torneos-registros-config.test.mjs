import test from 'node:test';
import assert from 'node:assert/strict';
import { REGISTROS_TORNEOS_CONFIG, normalizarRegistrosTorneo } from '../public/torneos-registros-config.js';

test('REGISTROS_TORNEOS_CONFIG centraliza las 6 bases de torneos LBL con panel dedicado', () => {
    const ids = REGISTROS_TORNEOS_CONFIG.map(t => t.id);
    assert.deepEqual(ids, [
        'presencial_lpxcbba',
        'scouting3',
        'liga_lbl',
        'scouting2',
        'qualifier',
        'scouting1'
    ]);
    for (const cfg of REGISTROS_TORNEOS_CONFIG) {
        assert.equal(cfg.staffLabel, 'Inspeccionar inscripciones');
        assert.ok(cfg.staffUrl && cfg.staffUrl.length > 0, `Falta staffUrl en ${cfg.id}`);
    }
    assert.equal(REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'scouting2')?.staffUrl, '/staff-archivo?torneo=scouting2');
    assert.equal(REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'qualifier')?.staffUrl, '/staff-archivo?torneo=qualifier');
    assert.equal(REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'scouting1')?.staffUrl, '/staff-archivo?torneo=scouting1');
});

test('normalizarRegistrosTorneo procesa titulares y suplentes de Torneo Presencial', () => {
    const cfg = REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'presencial_lpxcbba');
    const result = normalizarRegistrosTorneo(cfg, [
        {
            id: 'eq_1',
            estado: 'Aceptado',
            sedeDepartamento: 'La Paz',
            equipo: { nombre: 'Aether Core LP', tag: 'ATL' },
            titulares: [
                { nombre: 'Juan Perez', ci: '123456', riotIdTorneo: 'Dystrex#ata', rolPrincipal: 'TOP', rangoMax: 'Esmeralda 1', whapp: '70000001', discord: 'dystrex' }
            ],
            suplentes: [
                { nombre: 'Luis Gomez', riotIdTorneo: 'SubPlayer#LAS', rolPrincipal: 'MID', rangoMax: 'Platino 2' }
            ]
        }
    ]);
    assert.equal(result.teamsCount, 1);
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0].nombreReal, 'Juan Perez');
    assert.equal(result.rows[0].ci, '123456');
    assert.equal(result.rows[0].esSuplente, false);
    assert.equal(result.rows[1].esSuplente, true);
    assert.equal(result.rows[1].equipoTag, 'ATL');
});

test('normalizarRegistrosTorneo procesa archivo histórico Scouting (top/jg/mid/adc/supp)', () => {
    const cfg = REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'scouting1');
    const result = normalizarRegistrosTorneo(cfg, [
        {
            id: 1,
            name: 'Osotris Mantravas',
            tag: 'OMG',
            top: { name: 'Alejandro', phone: '61143748', discord: 'jandrobot', rank: 'Esmeralda 4', lol_id: 'Renzihto#LAS' }
        }
    ]);
    assert.equal(result.teamsCount, 1);
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0].riotId, 'Renzihto#LAS');
    assert.equal(result.rows[0].nombreReal, 'Alejandro');
    assert.equal(result.rows[0].rol, 'TOP');
});

test('normalizarRegistrosTorneo separa nombreCi y lee raw.nombre en Scouting 3', () => {
    const cfg = REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'scouting3');
    const result = normalizarRegistrosTorneo(cfg, [
        {
            rowId: 12,
            nombre: 'NOX REIGN ESPORTS',
            tag: 'NRE',
            estado: 'Aceptado',
            titulares: [
                { posicion: 'SUPP', nombreCi: 'Cristhian Alberto Duran Patiño 7891234', riotIdLas: 'NRE Eunha#NRE', riotIdMain: 'T1 Eunha #4917', rangoSoloQ: 'Diamante III - IV', telefono: '+591 78913326', discord: 'T1 Eunha' }
            ]
        }
    ]);
    assert.equal(result.teamsCount, 1);
    assert.equal(result.rows[0].equipoNombre, 'NOX REIGN ESPORTS');
    assert.equal(result.rows[0].equipoTag, 'NRE');
    assert.equal(result.rows[0].nombreReal, 'Cristhian Alberto Duran Patiño');
    assert.equal(result.rows[0].ci, '7891234');
    assert.equal(result.rows[0].riotId, 'NRE Eunha#NRE');
});

test('normalizarRegistrosTorneo procesa Liga LBL (raw.roster objeto + suplentes + cuenta_secundaria)', () => {
    const cfg = REGISTROS_TORNEOS_CONFIG.find(t => t.id === 'liga_lbl');
    const result = normalizarRegistrosTorneo(cfg, [
        {
            id: 'lbl_1',
            estado: 'Aceptado',
            equipo: { nombre: 'LBL Titans', tag: 'LBT', tier: 'Tier 1' },
            roster: {
                TOP: {
                    nombre: 'Carlos Rojas',
                    ci: '6543210',
                    riotId: 'TitansTop#LAS',
                    tel: '70123456',
                    discordId: 'carlos_top',
                    cuenta_secundaria: { servidor: 'lan', riotId2: 'TitansMain#LAN' }
                }
            },
            suplentes: [
                {
                    nombre: 'Pedro Vega',
                    riotId: 'SubMid#LAS',
                    rol_seleccionado: 'MID',
                    tel: '70999888',
                    discordId: 'pedro_sub'
                }
            ]
        }
    ]);
    assert.equal(result.teamsCount, 1);
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0].equipoNombre, 'LBL Titans');
    assert.equal(result.rows[0].rol, 'TOP');
    assert.equal(result.rows[0].telefono, '70123456');
    assert.equal(result.rows[0].discord, 'carlos_top');
    assert.equal(result.rows[0].riotIdMain, 'TitansMain#LAN');
    assert.equal(result.rows[0].regionMain, 'lan');
    assert.equal(result.rows[1].esSuplente, true);
    assert.equal(result.rows[1].rol, 'MID');
});
