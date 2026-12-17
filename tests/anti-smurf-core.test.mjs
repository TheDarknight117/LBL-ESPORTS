import test from 'node:test';
import assert from 'node:assert/strict';

import {
    quitarAcentos,
    normalizarCelular,
    extraerCiLimpio,
    normalizarNombrePersona,
    compararNombresPersona,
    normalizarRiotId,
    normalizarRegionOpgg,
    construirUrlOpgg,
    evaluarRangoSoloQ,
    esPersonaBaneada
} from '../public/anti-smurf-core.js';

test('quitarAcentos elimina diacríticos conservando el texto base', () => {
    assert.equal(quitarAcentos('José María Peñaloza Ñandú'), 'Jose Maria Penaloza Nandu');
    assert.equal(quitarAcentos(''), '');
});

test('normalizarCelular normaliza prefijo +591 de Bolivia a 8 dígitos', () => {
    assert.equal(normalizarCelular('+591 7123-4567'), '71234567');
    assert.equal(normalizarCelular('59169876543'), '69876543');
    assert.equal(normalizarCelular('71234567'), '71234567');
    assert.equal(normalizarCelular('123'), '');
});

test('extraerCiLimpio extrae C.I. desde cadenas simples o combinadas con nombre', () => {
    assert.equal(extraerCiLimpio('Juan Perez - 8451234 LP'), '8451234');
    assert.equal(extraerCiLimpio('9123456'), '9123456');
    assert.equal(extraerCiLimpio('Sin documento'), '');
});

test('normalizarNombrePersona limpia C.I. y siglas departamentales', () => {
    assert.equal(normalizarNombrePersona('Carlos Mendoza 8451234 CBBA'), 'carlos mendoza');
    assert.equal(normalizarNombrePersona('María José López - 1234567 LP'), 'maria jose lopez');
});

test('compararNombresPersona detecta coincidencia exacta y por tokens', () => {
    const exacto = compararNombresPersona('Jhoel Milton Aguilar', 'jhoel milton aguilar');
    assert.equal(exacto.coincide, true);
    assert.equal(exacto.exacto, true);

    const parcial = compararNombresPersona('Jhoel Milton Aguilar Flores', 'Jhoel Aguilar Flores');
    assert.equal(parcial.coincide, true);

    const distinto = compararNombresPersona('Juan Carlos Perez', 'Luis Alberto Mamani');
    assert.equal(distinto.coincide, false);
});

test('normalizarRiotId ignora placeholders vacíos y compacta espacios', () => {
    assert.equal(normalizarRiotId('N/A'), '');
    assert.equal(normalizarRiotId('Sin cuenta main'), '');
    assert.equal(normalizarRiotId(' Faker #KR1 '), 'faker#kr1');
});

test('normalizarRegionOpgg y construirUrlOpgg resuelven alias y generan URL válida', () => {
    assert.equal(normalizarRegionOpgg('LA2'), 'las');
    assert.equal(normalizarRegionOpgg('EUW1'), 'euw');
    assert.equal(
        construirUrlOpgg('Player One#LAS', 'la2'),
        'https://www.op.gg/summoners/las/Player%20One-LAS'
    );
    assert.equal(construirUrlOpgg('NoTengoCuenta'), '');
});

test('evaluarRangoSoloQ aplica correctamente el tope de Esmeralda 1', () => {
    const e1 = evaluarRangoSoloQ('Esmeralda 1');
    assert.equal(e1.excedeEsmeralda1, false);
    assert.equal(e1.nivelAlerta, 'ok');

    const d4 = evaluarRangoSoloQ('Diamante 4');
    assert.equal(d4.excedeEsmeralda1, true);
    assert.equal(d4.nivelAlerta, 'critica');

    const gm = evaluarRangoSoloQ('Peak Gran Maestro / Actual Esmeralda 2');
    assert.equal(gm.excedeEsmeralda1, true);
    assert.equal(gm.nivelAlerta, 'critica');

    const retador = evaluarRangoSoloQ('Challenger');
    assert.equal(retador.tierNum, 11);
    assert.equal(retador.excedeEsmeralda1, true);
});

test('esPersonaBaneada detecta jugadores en lista negra oficial', () => {
    assert.ok(esPersonaBaneada({ riotId: 'Levius Cromwell#K1NG' }));
    assert.equal(esPersonaBaneada({ nombre: 'Jugador Limpio', riotId: 'CleanPlayer#LAS' }), null);
});
