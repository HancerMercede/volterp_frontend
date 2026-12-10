import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, PageHeader } from '../../components/UI';
import { TransactionsPanel } from './components/TransactionsPanel';
import { DgiiPeriod } from './DgiiPeriod/DgiiPeriod';
import styles from './Contabilidad.module.css';

/**
 * La pantalla del periodo se abre desde la fila de sub-navegacion del
 * modulo, como las otras: no tiene ruta propia en el router, asi que se
 * abre con un parametro de la ruta del modulo y el boton de "volver" la
 * cierra (vuelve a /contabilidad sin el parametro).
 */
const PERIOD_SCREEN = 'periodo-dgii';

// Los hijos del modulo. El PageHeader se queda con el titulo: ocho botones
// no caben en la cabecera, y una fila de sub-navegacion es lo que el modulo
// necesita cuando el padre tiene mas de tres pantallas.
const SUBNAV_ITEMS = [
  { path: '/contabilidad/cuentas', labelKey: 'contabilidad.navAccounts' },
  { path: '/contabilidad/cxc', labelKey: 'contabilidad.navAccountsReceivable' },
  { path: '/contabilidad/cxp', labelKey: 'contabilidad.navAccountsPayable' },
  { path: '/contabilidad/diario', labelKey: 'contabilidad.navJournal' },
  { path: '/contabilidad/centros-costo', labelKey: 'contabilidad.navCostCenters' },
  { path: '/contabilidad/balance', labelKey: 'contabilidad.navBalance' },
  { path: '/contabilidad/estado-resultados', labelKey: 'contabilidad.navIncomeStatement' },
  { path: '/contabilidad/periodos', labelKey: 'contabilidad.navPeriods' },
  { path: '/contabilidad?pantalla=periodo-dgii', labelKey: 'contabilidad.navDgiiPeriod' },
  { path: '/contabilidad/datos-contables', labelKey: 'contabilidad.navAccountingData' },
] as const;

export function Contabilidad() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const showPeriod = searchParams.get('pantalla') === PERIOD_SCREEN;

  return (
    <div className={styles.container}>
      {!showPeriod && (
        <PageHeader
          title={t('contabilidad.title')}
          subtitle={t('contabilidad.subtitle')}
        />
      )}

      <nav className={styles.subNav}>
        {SUBNAV_ITEMS.map((item) => (
          <Button
            key={item.path}
            variant='secondary'
            onClick={() => navigate(item.path)}
          >
            {t(item.labelKey)}
          </Button>
        ))}
      </nav>

      {showPeriod ? <DgiiPeriod /> : <TransactionsPanel />}
    </div>
  );
}
