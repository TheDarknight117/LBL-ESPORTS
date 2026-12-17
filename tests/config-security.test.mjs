import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');

test('firebase.json fuerza no-cache en archivos críticos de versión y PWA', () => {
    const firebaseCfg = JSON.parse(fs.readFileSync(path.join(rootDir, 'firebase.json'), 'utf8'));
    const headers = firebaseCfg.hosting?.headers || [];

    for (const criticalSource of ['/sw.js', '/manifest.json', '/app-version.js']) {
        const entry = headers.find(h => h.source === criticalSource);
        assert.ok(entry, `Debe existir regla de caché para ${criticalSource}`);
        const cc = entry.headers?.find(h => h.key.toLowerCase() === 'cache-control');
        assert.ok(cc && cc.value.includes('no-cache') && cc.value.includes('no-store'), `${criticalSource} debe tener no-cache y no-store`);
    }
});

test('app-version.js y sw.js mantienen sincronizado el número de build', () => {
    const appVersionSrc = fs.readFileSync(path.join(rootDir, 'public/app-version.js'), 'utf8');
    const swSrc = fs.readFileSync(path.join(rootDir, 'public/sw.js'), 'utf8');

    const appMatch = appVersionSrc.match(/APP_BUILD_VERSION\s*=\s*['"]lbl-v\d{4}\.\d{2}\.\d{2}-(\d+)['"]/);
    const swMatch = swSrc.match(/CACHE_CODE_NAME\s*=\s*['"]lbl-code-v(\d+)['"]/);

    assert.ok(appMatch, 'APP_BUILD_VERSION debe seguir el formato lbl-vYYYY.MM.DD-NNN');
    assert.ok(swMatch, 'CACHE_CODE_NAME debe seguir el formato lbl-code-vNNN');
    assert.equal(appMatch[1], swMatch[1], 'La versión de build en app-version.js debe coincidir con sw.js');
});

test('firestore.rules implementa RBAC/ABAC estricto y anti-escalación de privilegios', () => {
    const rules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');

    assert.match(rules, /function isStaff\(\)/);
    assert.match(rules, /request\.resource\.data\.estado == 'Pendiente'/);
    assert.match(rules, /request\.time\.toMillis\(\) < resource\.data\.editTokenExp/);
    assert.match(rules, /match \/usuarios_lbl\/\{userId\}[\s\S]*request\.auth\.uid == userId/);
    assert.match(rules, /request\.resource\.data\.rol == 'USER'/);
});

test('staff-scouting.html no expone botón de bypass Dev en producción', () => {
    const staffScouting = fs.readFileSync(path.join(rootDir, 'public/staff-scouting.html'), 'utf8');
    assert.match(staffScouting, /hostname === 'localhost' \|\| window\.location\.hostname === '127\.0\.0\.1'/);
});
