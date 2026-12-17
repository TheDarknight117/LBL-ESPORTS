# Requerimientos (Alto Nivel), Proceso y Calidad — LBL eSports

**Repositorio:** `https://github.com/TheDarknight117/LBL-ESPORTS`  
**Sistema en producción:** `https://lbl-esports.web.app`  

---

## 1. Usuarios del Sistema (Actores y Roles)

1. **Espectador / Seguidor:** Consulta llaves, resultados, tablas de posiciones, plantillas y participa en Pick'em.
2. **Jugador Competitivo:** Crea su perfil, vincula su Riot ID / Twitch y accede a beneficios de sponsors y locales aliados.
3. **Capitán de Equipo:** Inscribe a su escuadra, adjunta comprobantes/logotipos y actualiza su nómina dentro del plazo permitido.
4. **Árbitro / Staff LBL:** Revisa/aprueba inscripciones, audita cambios de roster, detecta smurfs y registra asistencia presencial.
5. **Cajero de LAN Center Aliado (La Paz / Cochabamba):** Verifica jugadores activos de la liga y registra visitas en su turno.
6. **Operador / Caster:** Actualiza marcadores, cronogramas, auspiciadores y sorteos en vivo durante la transmisión.

---

## 2. Proceso de Desarrollo (Iterativo-Incremental — 6 Sprints)

Desarrollado en **6 Sprints mensuales** (julio – diciembre 2026) siguiendo el ciclo: *Necesidad de Usuario → Épicas e Historias de Usuario → Construcción por Incremento → Pruebas de Aceptación y Calidad → Publicación*.

---

## 3. Épicas e Historias de Usuario Orientadas al Usuario (`5` Épicas • `16` HUs)

### Épica 1: Gestión de Inscripciones y Plantillas de Equipos
- **HU-01 (Capitán):** Como Capitán, quiero registrar a mi equipo con titulares, suplentes y comprobante mediante un formulario por pasos, para postular formalmente al torneo.
- **HU-02 (Capitán):** Como Capitán, quiero modificar los datos o jugadores mediante un enlace temporal, para corregir errores o realizar cambios antes del cierre.
- **HU-03 (Árbitro / Staff):** Como Árbitro, quiero aprobar o rechazar inscripciones y consultar altas, bajas o transferencias, para mantener el control reglamentario.

### Épica 2: Seguimiento Competitivo y Participación de la Comunidad
- **HU-04 (Espectador):** Como Espectador, quiero consultar llaves, horarios y tablas en tiempo real, para seguir el avance desde cualquier dispositivo.
- **HU-05 (Espectador):** Como Espectador, quiero ver los equipos aprobados por división y sus plantillas, para conocer a los participantes.
- **HU-06 (Jugador):** Como Jugador, quiero vincular mi Riot ID y canal de streaming en mi perfil, para acreditar mi identidad en la liga.
- **HU-07 (Espectador / Jugador):** Como Seguidor registrado, quiero pronosticar ganadores del torneo (Pick'em) y ver mi puntaje en un ranking, para competir con la comunidad.

### Épica 3: Integridad Competitiva (Anti-Smurf) y Operación Presencial
- **HU-08 (Capitán Presencial):** Como Capitán, quiero inscribir a mi equipo adjuntando logotipo y declarando rango SoloQ, para reservar cupo en sede.
- **HU-09 (Árbitro / Staff):** Como Árbitro, quiero cruzar datos de inscritos contra historiales previos y sancionados, para detectar cuentas secundarias (smurfs) o rangos excedidos.
- **HU-10 (Organizador):** Como Organizador en sede, quiero registrar la asistencia presencial de los jugadores, para controlar quién participa y califica a premios.

### Épica 4: Convenios Comerciales y Atención en LAN Centers
- **HU-11 (Cajero LAN):** Como Cajero de LAN Center aliado, quiero verificar si un cliente es jugador de la liga y registrar su visita, para aplicarle tarifas preferenciales.
- **HU-12 (Jugador):** Como Jugador residente en Bolivia, quiero validar mi elegibilidad en el portal aliado, para acceder a descuentos oficiales.

### Épica 5: Producción, Transmisión en Vivo y Experiencia Móvil
- **HU-13 (Operador / Caster):** Como Operador de transmisión, quiero actualizar marcadores, horarios y sponsors desde consola, para reflejarlos al instante en pantalla.
- **HU-14 (Operador / Organizador):** Como Organizador en vivo, quiero ejecutar sorteos animados sobre la transmisión con asistentes verificados, para premiar en vivo a la audiencia.
- **HU-15 (Árbitro / Staff):** Como miembro del Staff, quiero visualizar avisos de nuevas inscripciones o cambios y marcarlos como leídos en mi cuenta, para atender revisiones sin duplicar trabajo.
- **HU-16 (Espectador / Jugador):** Como usuario móvil, quiero instalar la plataforma como app (PWA) y recibir siempre la versión más reciente, para consultar torneos sin ver datos antiguos.

---

## 4. Validación y Pruebas (`npm test`)

Además de las pruebas funcionales de aceptación sobre cada Historia de Usuario, la suite automatizada (`node --test tests/*.test.mjs`) valida reglas de negocio, auditoría de rosters, políticas de actualización y reglas de seguridad con **17/17 pruebas aprobadas**.
