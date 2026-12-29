import test from 'node:test';
import assert from 'node:assert/strict';
import {
    resolverLogoEquipoLBL,
    sonIdentidadesCompatibles
} from '../public/logo-resolver.js';

test('Snake Dynasty [SKD] y su Academia / Snake Nest [SKN] nunca se mezclan', () => {
    // Equipo principal sin URL -> usa respaldo SKD
    assert.equal(
        resolverLogoEquipoLBL('', 'Snake Dynasty', 'SKD'),
        '/assets/teams/snake_dynasty.webp'
    );
    // Academia con su propio logo nuevo (aunque el filename diga snake-dynasty-academy) -> RESPETA su URL nueva
    assert.equal(
        resolverLogoEquipoLBL('https://i.ibb.co/NUEVO123/snake-dynasty-academy.png', 'Snake Dynasty Academy', 'SKN'),
        'https://i.ibb.co/NUEVO123/snake-dynasty-academy.png'
    );
    // Academia sin URL -> NO hereda el logo de Snake Dynasty matriz
    assert.equal(
        resolverLogoEquipoLBL('', 'Snake Dynasty Academy', 'SKA'),
        ''
    );
    // Snake Nest [SKN] sin URL -> usa su propio PNG de SC3
    assert.equal(
        resolverLogoEquipoLBL('', 'Snake Nest', 'SKN'),
        '/assets/Equipos%20SC3/snake%20nest.png'
    );
    // Enlace legado exacto de SKD sí se optimiza a WebP local
    assert.equal(
        resolverLogoEquipoLBL('https://i.ibb.co/Fqy1YXJ0/snake-dinasty-2.png', 'Snake Dynasty', 'SKD'),
        '/assets/teams/snake_dynasty.webp'
    );
});

test('[NOX] y [NRE] permanecen separados y respetan logos nuevos', () => {
    assert.equal(
        resolverLogoEquipoLBL('', 'NOX REIGN ESPORTS', 'NOX'),
        '/assets/teams/nox_reign.webp'
    );
    assert.equal(
        resolverLogoEquipoLBL('', 'NOX REIGN ESPORTS', 'NRE'),
        '/assets/Equipos%20SC3/NOX%20REIGN%20ESPORTS.png'
    );
    assert.equal(
        resolverLogoEquipoLBL('https://i.ibb.co/ABC999/nox-reign-2027.png', 'NOX REIGN ESPORTS', 'NRE'),
        'https://i.ibb.co/ABC999/nox-reign-2027.png'
    );
});

test('Cualquier equipo nuevo o academia con URL explícita conserva su logo sin ser pisado', () => {
    assert.equal(
        resolverLogoEquipoLBL('https://i.ibb.co/NEW/kaox-white.png', 'Kaox White', 'KXW'),
        'https://i.ibb.co/NEW/kaox-white.png'
    );
    assert.equal(
        resolverLogoEquipoLBL('https://i.ibb.co/NEW/crimson-academy.png', 'Crimson Weasels Academy', 'CWA'),
        'https://i.ibb.co/NEW/crimson-academy.png'
    );
    assert.equal(
        resolverLogoEquipoLBL('https://i.ibb.co/NEW/aether-nuevo.png', 'Aether Core', 'ATC'),
        'https://i.ibb.co/NEW/aether-nuevo.png'
    );
});

test('sonIdentidadesCompatibles bloquea mezclar matriz con academia o sede regional', () => {
    assert.equal(sonIdentidadesCompatibles('Snake Dynasty', 'Snake Dynasty Academy'), false);
    assert.equal(sonIdentidadesCompatibles('Aether Core', 'Aether Core Academy'), false);
    assert.equal(sonIdentidadesCompatibles('Kaox Blue', 'Kaox Pink'), false);
    assert.equal(sonIdentidadesCompatibles('Snake Dynasty', 'Snake Dynasty'), true);
    assert.equal(sonIdentidadesCompatibles('Aether Core LP', 'Aether Core LP'), true);
});
