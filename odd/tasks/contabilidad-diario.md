# Contabilidad — el diario, los reportes, los cierres y los centros de costo

Objetivo: que el front exponga las superficies contables que el backend entregó el 2026-12-03 (diario, balance, estado de resultados, cierres de período y centros de costo), con el gate que el backend **realmente** exige.
**Rama**: `feature/contabilidad-diario` (base `development` @ `ae57407`) · **Delivery**: `ask-on-risk` · **Test runner**: `npx vitest run --pool=forks --maxWorkers=1` + `tsc -b && vite build` + `eslint .`

> **Por qué este plan existe**: el plan anterior (`contabilidad-modulo.md`) se escribió contra el back del 2026-11-07, cuando lo único contable por HTTP era `api/accounts` ("Cero `JournalEntry`/`JournalLine`/`CostCenter`/`AccountBalance` en todo el repo"). Sus specs S3/S4 ya anticipaban el resto: *"eso llega con el diario de partida doble (T2+) del backend"*. El backend entregó ese módulo el 2026-12-03 (73 commits a `development`); este plan es esa frontera.

## Specs

### S1 — Ver en el front la contabilidad que el backend entregó

> "champ terminamos contabilidad en el backend y mergeamos a development pero dime que debemos hacer en el front para ver todo eso que hicimos en el backend en el front"

El front expone cinco superficies nuevas: el **diario**, el **balance**, el **estado de resultados**, los **cierres de período** y los **centros de costo**.

### S2 — El diario, lado lectura

*Formulación del agente (no frase del dueño).*

La lista paginada de asientos y su detalle: las líneas, el estado (borrador / posteado / reversado), el origen (manual / venta / compra / cierre) y el centro de costo de cada línea. Ruta `/contabilidad/diario`.

### S3 — Los centros de costo

*Formulación del agente (no frase del dueño).*

CRUD de centros de costo (código, nombre, activo, notas). Ruta `/contabilidad/centros-costo`. Es lo que hace **asignable** el `CostCenterId` de una línea del diario: sin esta pantalla, el centro de costo que el backend valida no se puede elegir.

### S4 — El diario, lado escritura

*Formulación del agente (no frase del dueño).*

Crear, editar, borrar y **anular** un asiento, con el selector de centro de costo por línea.

### S5 — El balance y el estado de resultados

*Formulación del agente (no frase del dueño).*

Dos reportes con rango de fechas: el balance (por cuenta, con debe, haber y saldo) y el estado de resultados (ingresos, gastos y resultado neto). Rutas `/contabilidad/balance` y `/contabilidad/estado-resultados`.

### S6 — Los cierres de período

*Formulación del agente (no frase del dueño).*

Listar los períodos, cerrar uno y reabrirlo **con motivo obligatorio**. Ruta `/contabilidad/periodos`.

### S7 — El gate que el backend exige de verdad

*Formulación del agente (no frase del dueño), verificada contra los controladores del backend el 2026-12-03.*

- **Lectura**: `perm.contabilidad.read` por matriz (`PermissionRoutes.cs` mapea `Accounts:GET`, `JournalEntries:GET`, `AccountingReports:GET`, `AccountingPeriods:GET`, `CostCenters:GET` → `AccountingRead`) → en el front, `canRead('contabilidad')`.
- **Escritura**: **rol `Admin` o `SuperAdmin`**. El backend lo exige con `Roles = "Admin,SuperAdmin"` **encima** del policy: `AccountsController.cs:38,52`, `CostCentersController.cs:38,52`, `JournalEntriesController` (las 4 acciones) y `AccountingPeriodsController` (las 3). El rol `Contador` tiene `AccountingWrite` en la matriz pero **no** el rol → el gate por rol de la página de cuentas (`Rol.ADMIN || Rol.SUPER_ADMIN`) es **la traducción exacta** → **no se cambia a `canWrite('contabilidad')`** (eso mostraría el botón al Contador, a quien el backend rechaza con 403).

### S8 — La navegación del módulo

*Formulación del agente (no frase del dueño).*

El padre `/contabilidad` tiene hoy 3 botones en su `PageHeader` (Cuentas, CxC, CxP). Con 5 hijos más son 8: el `PageHeader` no da abasto → los hijos pasan a una **fila de sub-navegación** bajo la cabecera, con los 3 existentes incluidos. El padre conserva su contenido actual (el reporte de transacciones y sus 3 cards) → se **edita**, no se reescribe.

### S9 — Las reglas duras del front (del dueño, textuales)

> "pero ojo unas reglas antes de que son duras inmutables: nada de reescritura si el file existe se analiza y se edita, si el file no existe pues se escribe de nuevo, siguiendo tel template que ya tenemos para mantener la misma forma de mi codigo yo escribo el codigo que tenga intencion del porque se hace, legible"

> "seguir el diseno, paleta de colores tipografia y todo eso, el sistema debe estar homologo"

> "en un futuro vamos a cambiar por completo todo al ingles a nivel del codigo lo nuevo ponlo todo en ingles"

- El código nuevo va en **inglés** (entidad, DTO, service, store, componente, test); las **rutas y los valores de `es.json`** van en español. Los nombres de carpeta de las páginas hermanas son en inglés (`Accounts/`, `AccountsReceivable/`, `AccountsPayable/`) → las nuevas los siguen (`JournalEntries/`, `CostCenters/`, `Balance/`, `IncomeStatement/`, `Periods/`).
- La forma del código sale de `FRONTEND-SKELETON-TEMPLATE.md` (§3.2 el workflow de 7 pasos, §4.7–§4.11 las convenciones): es la autoridad.
- **Sin capa mock**: el front se escribe contra el contrato real del backend, que ya está desplegado.
- Sin IA slop (§4.7): un comentario existe sólo cuando el *por qué* no es evidente, y entonces es una línea.

## Contract

El backend está mergeado en `development` (73 commits, `191c936`). Rutas y DTOs exactos:

### `api/journal-entries`

| Acción | HTTP | Cuerpo | Devuelve |
|---|---|---|---|
| Listar | `GET ?pageNumber&pageSize` | — | `PagedResult<JournalEntryDto>` |
| Detalle | `GET {id}` | — | `JournalEntryDto` |
| Crear | `POST` | `CreateJournalEntryRequest` | `JournalEntryDto` |
| Editar | `PUT {id}` | `UpdateJournalEntryRequest` | `JournalEntryDto` |
| Borrar | `DELETE {id}` | — | 204 |
| Anular | `POST {id}/reverse` | — | `JournalEntryDto` (el asiento nuevo) |

```ts
type JournalEntryStatus = 'Draft' | 'Posted' | 'Reversed';
type JournalSource = 'Manual' | 'Sale' | 'Purchase' | 'Closing';

interface JournalLineDto { id: string; accountId: string; debit: number; credit: number;
  description: string | null; costCenterId: string | null; }

interface JournalEntryDto { id: string; code: string; businessDate: string; description: string;
  status: JournalEntryStatus; source: JournalSource; sourceId: string | null; sourceCode: string | null;
  concurrencyToken: string; reversesEntryId: string | null; createdAt: string; createdBy: string | null;
  lines: JournalLineDto[]; }

interface JournalLineRequest { accountId: string; debit?: number; credit?: number;
  description?: string | null; costCenterId?: string | null; }

interface CreateJournalEntryRequest { description: string; lines: JournalLineRequest[];
  businessDate?: string | null; status?: JournalEntryStatus; source?: JournalSource;
  sourceId?: string | null; sourceCode?: string | null; }

interface UpdateJournalEntryRequest { description: string; lines: JournalLineRequest[];
  concurrencyToken: string; businessDate?: string | null; status?: JournalEntryStatus; }
```

### `api/cost-centers`

`GET` (lista) · `GET {id}` · `POST` · `PUT {id}` · `DELETE {id}`

```ts
interface CostCenterDto { id: string; code: string; name: string; isActive: boolean; notes: string | null; }
type CostCenterRequest = Omit<CostCenterDto, 'id'>;   // code, name, isActive, notes
```

### `api/accounting-reports`

`GET balance?from&to` · `GET income-statement?from&to` (`from`/`to` son `DateOnly?` opcionales)

```ts
interface AccountBalanceDto { accountId: string; code: string; name: string; accountType: AccountType;
  debit: number; credit: number; balance: number; }
interface BalanceDto { from: string; to: string; totalDebit: number; totalCredit: number;
  difference: number; accounts: AccountBalanceDto[]; }
interface IncomeStatementLineDto { accountId: string; code: string; name: string;
  accountType: AccountType; amount: number; }
interface IncomeStatementDto { from: string; to: string; totalIncome: number; totalExpense: number;
  netResult: number; lines: IncomeStatementLineDto[]; }
```

### `api/accounting-periods`

`GET` (lista) · `GET {id}` · `POST` (crear: `from`, `to`) · `POST {id}/close` (sin cuerpo) · `POST {id}/reopen` (cuerpo: `ReopenAccountingPeriodRequest { reason }` — **el motivo es obligatorio**)

```ts
type AccountingPeriodStatus = 'Open' | 'Closed';
interface AccountingPeriodDto { id: string; from: string; to: string; status: AccountingPeriodStatus;
  closedAt: string | null; closedBy: string | null; closedEntryId: string | null;
  reopenedAt: string | null; reopenedBy: string | null; reopenReason: string | null; createdAt: string; }
```

### Notas de contrato

- `AccountType` ya existe en el front (`"Asset" | "Liability" | "Equity" | "Income" | "Expense"`) → se reusa.
- La paginación del backend es `PagedResult` de MapFlow → serializa `rowCount`/`pageCount` → el front los mapea a su shape universal (`totalCount`/`pageCount`) como ya hace el store de cuentas.
- `DateOnly` viaja como `"YYYY-MM-DD"`.
- Los errores del backend llegan en tres formas (`ErrorResponse{error}`, `{message}` y `ProblemDetails`); el front ya las normaliza en `src/utils/apiError.ts` → **no se reimplementa**.

## Tasks

| ID | S# | Alcance | Ruta | Estado |
|---|---|---|---|---|
| T0 | S9 | **El contrato compartido** (lo edita el padre): los DTOs en `src/domain/types/index.ts`, las constantes de endpoints en `src/infrastructure/api/config.ts`, las claves i18n en `src/i18n/locales/{es,en}.json` | inline | HECHO — `c07adfa` |
| T1 | S2, S7, S9 | **El diario, lado lectura**: `journalEntryService`, `journalEntryStore`, la página `JournalEntries/` (lista paginada + detalle), el test, las claves i18n ya agregadas por T0 | delegado | HECHO — `a1e238a` |
| T2 | S3, S7, S9 | **Los centros de costo**: `costCenterService`, `costCenterStore`, la página `CostCenters/` (CRUD), el test | delegado | HECHO — `f9facad` |
| T3 | S4, S7, S9 | **El diario, lado escritura**: el editor del asiento (crear/editar/borrar/anular) + el selector de centro de costo por línea + **resolver el código de la cuenta y el nombre del centro de costo** en la lista y en el detalle (el backend sólo manda los GUID) | delegado (después de T1 y T2) | HECHO — `a1e238a` y `f618178` (el worker murió por `provider_unavailable` y el padre lo terminó; el `f618178` es el fix de las reglas del template) |
| T4 | S5, S7, S9 | **El balance y el estado de resultados**: `accountingReportsService`, el store, las páginas `Balance/` y `IncomeStatement/`, los tests | delegado | HECHO — `546e4b8` (lo hizo el padre) |
| T5 | S6, S7, S9 | **Los cierres de período**: `accountingPeriodService`, el store, la página `Periods/` (listar, cerrar, reabrir con motivo), el test | delegado | HECHO — `ade9f52` (lo hizo el padre) |
| T6 | S8, S9 | **Las rutas y la navegación**: los lazy y las rutas en `src/App.tsx`, la fila de sub-navegación del padre, los docs del plan anterior (la fila de T6 PENDING, la receta de vitest, la cabecera) y el seam check final | inline | HECHO — `3f4d222` (las rutas y el menú) · `19755d5` y `d47ae7d` (los docs) |

**Las superficies compartidas las edita el padre** (T0 y T6): `src/domain/types/index.ts`, `src/infrastructure/api/config.ts`, `src/i18n/locales/*.json`, `src/App.tsx`. Cada unidad delegada es dueña sólo de sus archivos → **superficies disjuntas**.

**Commits**: una unidad de trabajo por commit, con código + tests + docs juntos (`feat(contabilidad): …`).

**Orden de ejecución**: T0 → T1 → T2 → **T3** → T4 → T5 → T6. T3 va justo después de T2 (no al final) porque es el núcleo del módulo y porque su editor necesita el store de centros de costo que T2 deja. T4 y T5 son independientes entre sí y de T1/T2/T3 → se pueden reencolar.

## Log

### L1 — 2026-12-03 — el pedido

> "champ terminamos contabilidad en el backend y mergeamos a development pero dime que debemos hacer en el front para ver todo eso que hicimos en el backend en el front"

### L2 — 2026-12-03 — el visto bueno

> "Ok comencemos y agilicemos eso"

### L3 — 2026-12-03 — la reconciliación con el plan anterior (esto corrigió el alcance)

El plan anterior se leyó **antes** de armar este: está cerrado (T1–T5, T7–T11 HECHOS; T8 en `95f38b8`; T6 cerrado según su L17, aunque su fila siga PENDING → doc pendiente). El front ya tiene el padre `/contabilidad`, las hijas Cuentas / CxC / CxP, las rutas, las claves i18n y sus tests.

**Lo que el merge destapó**: el plan anterior tenía como pendiente nº1 que *"/api/accounts` que el front ya llama no existe en `development`"* → el merge lo resolvió → **la pantalla de cuentas debería funcionar sola**; su `AccountDto` coincide campo por campo con el del backend (`id, code, name, accountType, parentId, isPostable, isActive, notes`).

**Lo que NO se toca**: el gate de las cuentas (ya es la traducción exacta del backend, S7), la CxC/CxP (decisión del dueño: *"dejalo asi"*; el backend sigue sin endpoint agrupado → la limitación de "el saldo cubre una página de 100 filas" queda documentada en la página), el legacy `AccountingTransaction` (el backend lo mantiene: el panel del padre sigue siendo el reporte del front).

### L4 — 2026-12-03 — la receta de tests del plan anterior caducó

El plan anterior dice `npx vitest run --pool=threads --no-file-parallelism` y "el pool `forks` no arranca en Windows". Hoy, en esta máquina, **los workers en paralelo no arrancan** → los archivos que no arrancan se cuentan como *errores*, no como tests rojos (de ahí los "32 errores" del dueño, sin un solo test rojo). La receta que funciona es **`npx vitest run --pool=forks --maxWorkers=1`** (aislamiento por defecto, un worker) → 77 archivos y 657 tests verdes en 5m16s. `--no-isolate` no se usa (filtra el estado de los stores → fallas falsas). La fila de T6 del plan anterior y su cabecera se corrigen en T6.

### L5 — 2026-12-03 — el estado verificado del backend (la fuente del contrato)

Rutas, DTOs, enums y permisos leídos de los controladores y los DTOs del backend el 2026-12-03 → están en `## Contract`. El backend está mergeado en `development` y su suite está verde (1407 tests).

### L6 — 2026-12-03 — T1 entregado y verificado, y dos decisiones que dejó

T1 (el diario, lado lectura) quedó en el árbol y verificado por el padre: **20 tests verdes en 3 archivos** (`JournalEntries` 6, `Contabilidad` 4, `menuRoutes` 10) + `tsc -b` OK. Se cableó el lazy, la ruta `/contabilidad/diario` y su entrada de menú.

Dos cosas que el worker reportó y que **no** se aceptan como están:

1. **La columna "Cuenta" mostraba el `accountId` crudo** (un GUID): `JournalLineDto` sólo trae `accountId` y `costCenterId`. La solución es estructural, no un parche: la página resuelve el **código** de la cuenta y el **nombre** del centro de costo contra los stores que ya existen (`useAccountStore`, `useCostCenterStore`) → entra en **T3**, que ya necesita esos dos selectores para el editor.
2. **El copy de `noPermission` decía "modificar"** pero el gate de esta unidad es de **lectura** → se separó: `noPermission` = "ver" y `noWritePermission` = "modificar" (la que usará T3).

También quedó decidido: el botón "Volver a Contabilidad" **se queda** en las páginas hijas (es el patrón de las tres hermanas) y la fila de sub-navegación del padre no lo sustituye.

### L7 — 2026-12-03 — el dueño fija la regla de los commits

> "No comitees nada hasta que todo este ready"

> "tienes que esperar que yo te diga que hagas el commit termina todo y luego comiteamos"

T0 quedó commiteado (`c07adfa`) y **todo lo demás se verifica pero no se commitea** hasta que el dueño lo ordene. Los commits de unidad se hacen al final, cuando la unidad esté verificada.

**El entorno no aguanta los workers en paralelo**: tres de los cuatro workers lanzados a la vez murieron con `code 134` (OOM) antes de escribir una línea → **las unidades van secuenciales**, una detrás de otra.

### L8 — 2026-12-03 — las claves i18n de T3 las agrega el padre (y el orden de ejecución)

Antes de lanzar T3, el padre agrego las 15 claves que su editor necesita (ya están en `es.json` y `en.json`, en paridad → 191 claves de contabilidad en cada uno): `addLine`, `removeLine`, `totalDebit`, `totalCredit`, `balanced`, `unbalanced`, `deleteEntry`, `deleteConfirm`, `reverseTitle`, `reverseSubtitle`, `noLines`, `amountRequired`, `selectAccount`, `reversesEntry` y `noWritePermission`.

**El orden de ejecución cambió**: T3 va justo después de T2 (es el núcleo del módulo y su editor necesita el store de centros de costo), y T4/T5 pasan detrás. T4 y T5 son independientes entre sí → se pueden reencolar.

### L9 — 2026-12-03 — T2 entregado y verificado, y T4 lo hizo el padre

**T2 (los centros de costo)**: verificado por el padre — **10 tests verdes + `tsc -b` OK**. Quedó cableado: lazy + `/contabilidad/centros-costo` + su entrada de menú (`sidebar.centrosCosto`, icono `Wallet`, orden 50). El worker reportó dos decisiones suyas que se aceptan: el `notes` vacío viaja como `""` (no `null`) —el `notes` del centro de costo es un campo distinto al de la cuenta, no hay un precedente que lo atiese— y la denegación de lectura usa `permissions.noPermission` (una clave que ya existía, como hace la página de certificados).

**T4 (el balance y el estado de resultados) lo hizo el padre, en línea**, mientras T3 corría en un worker: el proceso del padre no compite por los slots de agente (sólo uno puede vivir a la vez en esta máquina) y así no se pierde una ronda. Lleva `accountingReportsService`, `accountingReportsStore`, las páginas `Balance/` y `IncomeStatement/` (rango de fechas, totales y tabla) y sus dos tests. Cableado: los lazy, las rutas `/contabilidad/balance` y `/contabilidad/estado-resultados`, y las entradas de menú (iconos `Scale` y `Percent`).

Las **5 etiquetas de tipo de cuenta** (`typeAsset`, `typeLiability`, `typeEquity`, `typeIncome`, `typeExpense`) se agregaron a los dos namespaces nuevos: los reportes muestran el tipo en el idioma del usuario, no el `Asset` crudo del backend.

### L10 — 2026-12-03 — T4 y T5 verificados, y las cinco rutas del módulo

- **T4 (balance y estado de resultados)**: **10/10 verdes**. Los dos tests que fallaron la primera vez fallaron por una razón real y no por el código: la misma cifra aparecía dos veces (en la fila y en el total) → `getByText` encontraba múltiples elementos. Los fixtures se ajustaron para que cada número sea distinguible y el total que sí se repite se afirma con `getAllByText(...).toHaveLength(2)`.
- **T5 (los períodos)**: **8/8 verdes a la primera**. Tres correcciones antes de probarlo: el gate por rol usa el `Rol` del repo (no strings sueltas), las acciones de cerrar y reabrir van **como columna de la fila** (el `Table` sólo tiene un slot de acción) con un botón según el estado del período, y el motivo de la reapertura es **obligatorio**: si viene vacío se muestra el error y **no** se llama al service.
- **Las cinco rutas del módulo** quedan en el router y en el menú (`menuRoutes.test.ts` exige que toda ruta exista en el menú): `diario` (orden 40, icono `BookOpen`), `centros-costo` (50, `Wallet`), `balance` (60, `Scale`), `estado-resultados` (70, `Percent`) y `periodos` (80, `CalendarRange`), todas con `permission: 'contabilidad.read'`.
- La sub-navegación del padre (`S8`) ya apunta a las cinco; el "Volver a Contabilidad" queda en cada hija, como en las tres hermanas.

### L11 — 2026-12-03 — T3: el worker murió por el proveedor y el padre lo terminó

El worker de T3 (`mx85difm-a-39x3`) **no escribió un solo archivo en 14 minutos**: se quedó leyendo y su log terminó en `provider_unavailable` (un fallo del proveedor, no del trabajo). Se lo canceló y **el padre took la unidad en línea** — las cuatro unidades de lectura ya habían salido limpias así (T4 y T5). El resultado: **14/14 verdes + `tsc -b` OK**.

Dos fallas que aparecieron y cómo quedaron (las dos eran de los tests, no del código):

1. **El test no era hermético** (esta es la importante). La página del diario carga los catálogos de cuentas y centros de costo para resolver el código y el nombre → en los tests eso salía a la **red real** → el 401 disparaba el cierre de sesión → el `permissionStore.reset()` **vacía los permisos a mitad del test siguiente** → los primeros tests del archivo pasaban y los últimos fallaban con "no tienes permiso" (y **en aislamiento el test pasaba**: la firma del estado filtrado). La solución: **mockear los dos services** → el test quedó hermético.
2. **El asiento de ejemplo tenía una sola línea** → el editor bloquea el guardado (exige al menos dos) → el service nunca se llamaba → el comportamiento era correcto y el test estaba mal → el fixture pasó a ser un asiento de partida doble real, y con él el test de la actualización manda las dos líneas y el `concurrencyToken`.

**La trampa del contrato que quedó respetada**: `UpdateJournalEntryRequest` tiene `Status = Draft` por defecto → si el front no manda el estado, **editar un asiento posteado lo vuelve borrador en silencio** → el editor manda siempre el estado que tiene la entrada.

**Lo que T3 entrega**: crear, editar, **anular** y **eliminar** un asiento; el editor con sus líneas y el selector de cuenta y de centro de costo; los totales con el aviso "Cuadra / No cuadra"; y **el fin del GUID**: la columna "Cuenta" muestra `1101 - Caja` y el centro de costo `CC-100 - Ventas`, resueltos contra `useAccountStore` y `useCostCenterStore`.

### L12 — 2026-12-03 — el seam check final

| Comprobación | Resultado |
|---|---|
| Suite completa (`--pool=forks --maxWorkers=1`) | **82 archivos · 699 tests · 0 rojos** (antes 77/657 → +5 archivos, +42 tests) |
| `npm run build` (`tsc -b && vite build`) | **exit 0** |
| `npx eslint .` | **5 errores, todos en `src/pages/Ventas/components/VentaDetail.tsx`** (líneas 52 y 84, la regla `react-hooks/set-state-in-effect`) → **un archivo que esta feature no toca**: la base del repo ya estaba roja. Los archivos de esta feature pasan limpios. |

El `eslint` de los archivos de T1/T2/T3 (los que faltaban) se corrió aparte: **exit 0**.

**Los commits de la rama** (una unidad por entidad, como el propio repo agrupó `T3+T4` en un commit):

1. `feat(contabilidad): el diario` → el service, el store, la página, su CSS y su test (la lectura y el editor son los mismos cinco archivos: una sola entidad, un solo commit).
2. `feat(contabilidad): los centros de costo` → el service, el store, la página, su CSS y su test.
3. `feat(contabilidad): el balance y el estado de resultados` → el service, el store, las dos páginas, sus CSS y sus dos tests.
4. `feat(contabilidad): los cierres de período` → el service, el store, la página, su CSS y su test.
5. `feat(contabilidad): las rutas del módulo y el menú` → `App.tsx`, `menuRoutes.ts`, `icons.ts`, los dos locales, la sub-navegación del padre y su CSS.
6. `docs(tasks): el plan del módulo de contabilidad del front` → este plan y la reconciliación del plan anterior.

El orden importa: **las rutas van al final** porque el `App.tsx` referencia las páginas → si las rutas entraran antes, el build rompería.

### L13 — 2026-12-03 — la validación contra el template (y dos correcciones)

El dueño preguntó si el código se validó contra `FRONTEND-SKELETON-TEMPLATE.md`. **La primera respuesta honesta es que no**: a los workers se les mandó leer §3.2 y §4.7–§4.11, pero el padre no lo había leído en esta sesión (se apoyó en la tarjeta de patrones del explorador). Leído y validado el §3.2, el §4.9, el §4.10, el §4.11 y la *maintenance rule*.

**Lo que CUMPLÍA** (verificado en el código): los 7 pasos de §3.2 en cada página · el shape de store con las mutaciones que re-lanzan y los readers que no · la forma canónica del service, sin `fetch` directo ni `BASE_URL` hardcodeado · nada de React en `infrastructure/` · sin `any`, sin barrel nuevo, sin clases · el código en inglés y las rutas en español · la i18n en paridad · el CSS sólo con tokens (y sin `--primary`/`--text-muted` como color de texto) · `useMemo` para el estado derivado · `mapEntityToForm` donde el DTO trae nulos · los tres guards que el backend exige de verdad.

**Lo que VIOLABA, y se corrigió:**

1. **El estado del modal de confirmación rehecho a mano.** El §3.2 (paso 5) y el §4.9 lo prohíben: *"No re-implementar el estado del modal de borrado en la página (`deleteId` + `showDeleteConfirm` + `confirmDelete`). Usar `useDeleteConfirm`"*. Lo tenía el diario (borrar y anular) y los períodos (cerrar) → **ahora los dos usan `useDeleteConfirm`** (y el `ConfirmModal` cierra solo, porque él mismo llama `onCancel()`).
2. **Un `<select>` nativo para las cuentas.** El §4.9: *"No usar `<select>` para referencias a entidades con muchos registros (proveedores, productos)"* — el plan de cuentas llega a 200 → **ahora es `SearchableSelect`** (el de los centros de costo se queda como select: son pocos y la regla lo permite).

**Lo que resultó NO ser violación**: la *maintenance rule* (actualizar el snippet del template cuando se toca un archivo que lo tiene). Los snippets del template son **patrones genéricos**, no listas: no enumeran ni los endpoints ni las rutas de contabilidad → los cambios de esta feature no invalidan ninguno → no hay snippet que actualizar.

**Un detalle que salió al validar**: el `ConfirmModal` es un **`alertdialog`**, no un `dialog` → tres tests que buscaban `role="dialog"` fallaban → se ajustaron al rol real.

**Verificación tras las correcciones**: **82 archivos · 699 tests verdes**, `npm run build` **exit 0**, `eslint` de los archivos de la feature **exit 0**. El commit: `fix(contabilidad): los modales de confirmacion y el selector de cuentas siguen el template`.

### L14 — 2026-12-03 — el merge a `development` y lo que hubo que corregir en el camino

La rama `feature/contabilidad-diario` quedó mergeada a `development` (fast-forward) y pusheada: `development` = `origin/development` = `7c5fced`.

**Dos cosas que el dueño señaló y quedan corregidas:**

1. **"El git es lentísimo" era una afirmación sin base.** El merge+push tomó 36 segundos. Lo cierto: el repo tiene el **commit-graph roto** (sale el aviso `unable to find all commit-graph files`) y **`git show --stat` se cuelga**; el resto de las operaciones van normales. La generalización era del padre, no del repo.
2. **El merge falló dos veces con `error: cannot stat '<carpeta>': Permission denied`** → y no eran permisos del repo: `ls` e `icacls` tampoco podían abrirlas (Windows: "Access is denied"). **La causa era el dev server de Vite que había quedado vivo** (el `job_stop` mata el shell pero **no al proceso node hijo**) → su watcher tenía abiertas las 5 carpetas nuevas → el fast-forward no podía borrarlas para pasar de la rama a `development`. Se resolvió matando el PID del node (`taskkill /PID 45688 /F`) → las carpetas se abrieron → el merge entró limpio.

**La lección que queda para la casa**: cuando se lanza un proceso que tiene hijos (un dev server, un watcher), **pararlo no es `job_stop`**: hay que identificar el PID del hijo y matarlo. Y al quitar una herramienta del medio (como este dev server), hay que confirmar que no quedó ningún hijo vivo.

### L14 — 2026-12-03 — el merge a `development` y lo que hubo que corregir en el camino

La rama `feature/contabilidad-diario` quedó mergeada a `development` (fast-forward) y pusheada: `development` = `origin/development` = `7c5fced`.

**Dos cosas que el dueño pointed out y quedan corregidas:**

1. **"El git es lentísimo" era una afirmación sin base.** El merge+push Took 36 segundos. Lo cierto: el repo tiene el **commit-graph roto** (sale el aviso `unable to find all commit-graph files`) y **`git show --stat` se cuelga**; el resto de las operaciones van normales. La generalización era del padre, no del repo.
2. **El merge falló dos veces con `error: cannot stat '<carpeta>': Permission denied`** → y no erapermissions del repo: `ls` e `icacls` tampoco podían abrirlas (Windows: "Access is denied"). **La causa era el dev server de Vite que había quedado vivo** (el `job_stop` mata el shell pero **no al proceso node hijo**) → su watcher tenía abiertas las 5 carpetas nuevas → el fast-forward no podía borrarlas para pasar de la rama a `development`. Se resolvió matando el PID del node (`taskkill /PID 45688 /F`) → las carpetas se abrieron → el merge entró limpio.

**La lección que queda para la casa**: cuando se lanza un proceso que tiene hijos (un dev server, un watcher), **pararlo no es `job_stop`**: hay que identificar el PID del hijo y matarlo. Y al quitar una herramienta del medio (como este dev server), hay que confirmar que no quedó ningún hijo vivo.
