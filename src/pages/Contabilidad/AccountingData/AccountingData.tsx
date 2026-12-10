import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button, PageHeader } from "../../../components/UI";
import { usePermission } from "../../../hooks/usePermission";
import { PurchasesPanel } from "./components/PurchasesPanel";
import { SalesPanel } from "./components/SalesPanel";
import styles from "./AccountingData.module.css";

type Section = "sales" | "purchases";

export function AccountingData() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead } = usePermission();
  const [section, setSection] = useState<Section>("sales");
  const canReadAccounting = canRead("contabilidad");

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.accountingData.title")}
        subtitle={t("contabilidad.accountingData.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
      </PageHeader>

      {!canReadAccounting ? (
        <p className={styles.empty}>{t("permissions.noPermission")}</p>
      ) : (
        <>
          <div className={styles.tabs}>
            <button
              className={`${styles.tab} ${
                section === "sales" ? styles.active : ""
              }`}
              onClick={() => setSection("sales")}
            >
              {t("contabilidad.accountingData.salesSection")}
            </button>
            <button
              className={`${styles.tab} ${
                section === "purchases" ? styles.active : ""
              }`}
              onClick={() => setSection("purchases")}
            >
              {t("contabilidad.accountingData.purchasesSection")}
            </button>
          </div>

          {section === "sales" ? <SalesPanel /> : <PurchasesPanel />}
        </>
      )}
    </div>
  );
}
