# Proceso de Desarrollo, Backlog y Calidad (QA) — LBL eSports

**Repositorio:** `https://github.com/TheDarknight117/LBL-ESPORTS`  
**Rama principal:** `main` (`302` commits verificados del `2026-07-07` al `2026-12-16`)  
**Versión activa en producción:** `lbl-v2026.12.16-325` (`https://lbl-esports.web.app`)

---

## 1. Proceso y Metodología de Desarrollo

El sistema se desarrolló bajo un enfoque **Iterativo-Incremental Ágil (Scrum adaptado con flujo continuo)** en **6 Sprints mensuales**:

1. **Sprint 1 (Jul 2026 — 34 commits):** Fundación Firebase, edición de equipos en Dashboard Staff y reglas RBAC en `firestore.rules` (`96c0bde`, `4664a58`, `29fa5f4`).
2. **Sprint 2 (Ago 2026 — 72 commits):** Proxy Cloudflare Worker + Challonge API v1, Scouting 1–2, inscripciones y vista de torneos.
3. **Sprint 3 (Sep 2026 — 82 commits):** Consola OBS Broadcast 60 FPS (`BroadcastChannel` + Firestore), auditoría de rosters (`public/auditoria-core.js`) y caché PWA (`public/sw.js`).
4. **Sprint 4 (Oct 2026 — 52 commits):** Pick'em Scouting 3, Auth Google + Riot ID (`public/auth-core.js`) y endurecimiento OWASP ASVS.
5. **Sprint 5 (Nov 2026 — 40 commits):** Motor forense Anti-Smurf (`public/anti-smurf-core.js`), torneo presencial La Paz vs Cochabamba, portal Legion y cajeros LAN AQM/SMOK.
6. **Sprint 6 (Dic 2026 — 22 commits):** Módulo asistencia/Jackpot OBS (`5babce8`), eliminación de credenciales hardcoded (`708543b`), mobile-first/PWA (`e435b05`), suite `npm test` (`4514977`) y documentación técnica en `docs/`.

---

## 2. Gestión de Requerimientos y Seguimiento de Tareas (Backlog)

Durante el proyecto, la planificación y seguimiento se llevaron mediante un **Product Backlog priorizado (MoSCoW)** respaldado por documentación técnica modular en `docs/` y trazabilidad directa a commits y builds versionados (`v1`–`v325`):

| ID | Épica / Módulo | Historia de Usuario / Tarea | Sprint | Prioridad | Estado | Evidencia / Commit |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **HU-01** | Infraestructura | Migrar configuración Firebase a `lbl-esports` y respaldos | Sprint 1 | Must | Done | `96c0bde` |
| **HU-02** | Gestión Equipos | Edición completa de equipos y rosters desde Dashboard Staff | Sprint 1 | Must | Done | `4664a58` |
| **HU-03** | Seguridad | Reglas `firestore.rules` con `isStaff()` y tokens ABAC | Sprint 1 | Must | Done | `29fa5f4` |
| **HU-04** | Torneos | Sincronización Challonge via Worker Edge y fallback Firestore | Sprint 2 | Must | Done | `2e18945` (`v323`) |
| **HU-05** | Auditoría Roster | Detectar cambios de Riot ID, bajas y traspasos en historial | Sprint 3 | Must | Done | `public/auditoria-core.js` |
| **HU-06** | Broadcast OBS | Consola y overlays en tiempo real vía `BroadcastChannel` + Firestore | Sprint 3 | Should | Done | `679b04c` (`v314`) |
| **HU-07** | Pick'em & Auth | Bracket interactivo en cascada y cuentas Google + Riot ID | Sprint 4 | Should | Done | `public/pickem.html` |
| **HU-08** | OWASP ASVS | Eliminar bypass Dev en producción y credenciales hardcoded | Sprint 4 | Must | Done | `708543b` (`v318`) |
| **HU-09** | Anti-Smurf | Cruce forense de C.I., celular `+591`, nombre y tope Esmeralda 1 | Sprint 5 | Must | Done | `625e1a3` (`v299`) |
| **HU-10** | LAN & Sponsors | Portal Legion Bolivia y terminales de cajeros AQM / SMOK | Sprint 5 | Should | Done | `26677d3` (`v303`) |
| **HU-11** | Presencial | Etapas de inscripción, roles de línea y almacenamiento dual WebP | Sprint 5 | Must | Done | `ca725e2` (`v305`) |
| **HU-12** | Asistencia OBS | Control de asistencia presencial y overlay Jackpot transparente | Sprint 6 | Should | Done | `5babce8` |
| **HU-13** | PWA Mobile-First | Corrección navbar/drawer móvil y videos R2 en PWA standalone | Sprint 6 | Must | Done | `e435b05` (`v325`) |
| **HU-14** | Testing QA | Suite automatizada `node --test` (17 pruebas unitarias y seguridad) | Sprint 6 | Must | Done | `4514977` (`tests/`) |
| **HU-15** | Evaluación UMSS | Documentación de Proceso, Backlog, Repositorio y Pruebas | Sprint 6 | Must | Review | `docs/PROCESO_Y_CALIDAD.md` |

---

## 3. Control de Versiones (Git & GitHub)

- **Distribución semántica (`302` commits en `main`):**
  - `feat` / `feact`: **125** (`41.4%`)
  - `fix`: **104** (`34.4%`)
  - `style` / `design`: **38** (`12.6%`)
  - `perf` & `chore`: **23** (`7.6%`)
  - `docs`, `security`, otros: **12** (`4.0%`)

---

## 4. Plan y Ejecución de Pruebas (`npm test`)

La verificación automatizada se ejecuta mediante Node.js (`node --test tests/*.test.mjs`):

- `tests/anti-smurf-core.test.mjs` (**9 pruebas**): normalización de acentos, celulares `+591`, C.I., nombres, Riot ID, URLs OP.GG, tope de rango Esmeralda 1 y lista negra.
- `tests/auditoria-core.test.mjs` (**4 pruebas**): extracción de titulares/suplentes, detección de renombre de Riot ID, registro de bajas en `ex_jugadores` y detección de transferencias entre equipos.
- `tests/config-security.test.mjs` (**4 pruebas**): cabeceras `no-cache`/`no-store` en `firebase.json`, sincronización de build `v325` entre `public/app-version.js` y `public/sw.js`, reglas RBAC/ABAC en `firestore.rules` y bloqueo de bypass Dev en `public/staff-scouting.html`.

**Resultado verificado:** `tests 17 | pass 17 | fail 0 | skipped 0`
