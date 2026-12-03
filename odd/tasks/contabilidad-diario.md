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
| T0 | S9 | **El contrato compartido** (lo edita el padre): los DTOs en `src/domain/types/index.ts`, las constantes de endpoints en `src/infrastructure/api/config.ts`, las claves i18n en `src/i18n/locales/{es,en}.json` | inline | PENDING |
| T1 | S2, S7, S9 | **El diario, lado lectura**: `journalEntryService`, `journalEntryStore`, la página `JournalEntries/` (lista paginada + detalle), el test, las claves i18n ya agregadas por T0 | delegado | PENDING |
| T2 | S3, S7, S9 | **Los centros de costo**: `costCenterService`, `costCenterStore`, la página `CostCenters/` (CRUD), el test | delegado | PENDING |
| T3 | S4, S7, S9 | **El diario, lado escritura**: el editor del asiento (crear/editar/borrar/anular) + el selector de centro de costo por línea | delegado (después de T1 y T2) | PENDING |
| T4 | S5, S7, S9 | **El balance y el estado de resultados**: `accountingReportsService`, el store, las páginas `Balance/` y `IncomeStatement/`, los tests | delegado | PENDING |
| T5 | S6, S7, S9 | **Los cierres de período**: `accountingPeriodService`, el store, la página `Periods/` (listar, cerrar, reabrir con motivo), el test | delegado | PENDING |
| T6 | S8, S9 | **Las rutas y la navegación**: los lazy y las rutas en `src/App.tsx`, la fila de sub-navegación del padre, los docs del plan anterior (la fila de T6 PENDING, la receta de vitest, la cabecera) y el seam check final | inline | PENDING |

**Las superficies compartidas las edita el padre** (T0 y T6): `src/domain/types/index.ts`, `src/infrastructure/api/config.ts`, `src/i18n/locales/*.json`, `src/App.tsx`. Cada unidad delegada es dueña sólo de sus archivos → **superficies disjuntas**.

**Commits**: una unidad de trabajo por commit, con código + tests + docs juntos (`feat(contabilidad): …`).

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
