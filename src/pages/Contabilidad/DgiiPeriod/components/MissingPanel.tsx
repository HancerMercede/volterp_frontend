import { useTranslation } from "react-i18next";
import { Table } from "../../../../components/UI";
import type {
  DgiiExcludedElectronicDocumentDto,
  DgiiExcludedPurchaseDto,
  DgiiExclusionReasonCode,
} from "../../../../infrastructure/api/types";
import styles from "./MissingPanel.module.css";

/**
 * The reasons why a document stays out of the file of a period. The backend
 * sends the code, not a sentence: the screen of the accountant translates
 * it, and the message of the backend is in English.
 */
const EXCLUSION_REASONS: Record<DgiiExclusionReasonCode, string> = {
  "missing-payment-method":
    "contabilidad.dgiiPeriod.reasonMissingPaymentMethod",
  "missing-fiscal-document":
    "contabilidad.dgiiPeriod.reasonMissingFiscalDocument",
  "missing-supplier-identification":
    "contabilidad.dgiiPeriod.reasonMissingSupplierIdentification",
  "document-does-not-read":
    "contabilidad.dgiiPeriod.reasonDocumentDoesNotRead",
  "commercial-approval-rejected":
    "contabilidad.dgiiPeriod.reasonCommercialApprovalRejected",
};

type PurchaseRow = DgiiExcludedPurchaseDto & { id: string };
type ElectronicDocumentRow = DgiiExcludedElectronicDocumentDto & { id: string };

interface MissingPanelProps {
  /** The purchases of the period that the file of the 606 cannot carry. */
  purchases: DgiiExcludedPurchaseDto[];
  /** The electronic invoices received that the file of the 606 cannot carry. */
  electronicDocuments: DgiiExcludedElectronicDocumentDto[];
  /** Whether the period is still being read: the empty is not the answer yet. */
  loading?: boolean;
}

/**
 * What is missing to file the period: the purchases and the electronic
 * documents that stayed out of the file of the 606, each one with the
 * reason why it stayed out.
 *
 * The purchase is the one the accountant fixes in the ERP (it is missing its
 * fiscal document or the identification of its supplier); the electronic
 * document is not, but it has to be known: the Office Virtual refuses the
 * form while it is missing.
 */
export function MissingPanel({
  purchases,
  electronicDocuments,
  loading = false,
}: MissingPanelProps) {
  const { t } = useTranslation();

  // The reason travels as a code: the screen shows the words of the locale.
  // A code the front does not know is shown as it comes, so nothing is lost.
  const reasonOf = (reason: string) => {
    const key = EXCLUSION_REASONS[reason as DgiiExclusionReasonCode];
    return key ? t(key) : reason;
  };

  const purchaseRows: PurchaseRow[] = purchases.map((purchase, index) => ({
    ...purchase,
    id: String(index),
  }));

  const electronicDocumentRows: ElectronicDocumentRow[] =
    electronicDocuments.map((document, index) => ({
      ...document,
      id: String(index),
    }));

  const purchaseColumns = [
    {
      key: "code",
      header: t("contabilidad.dgiiPeriod.purchaseCode"),
      render: (row: PurchaseRow) => row.code,
    },
    {
      key: "documentNumber",
      header: t("contabilidad.dgiiPeriod.documentNumber"),
      render: (row: PurchaseRow) => row.documentNumber ?? "-",
    },
    {
      key: "supplierName",
      header: t("common.supplier"),
      render: (row: PurchaseRow) => row.supplierName || "-",
    },
    {
      key: "supplierIdentification",
      header: t("contabilidad.dgiiPeriod.supplierIdentification"),
      render: (row: PurchaseRow) => row.supplierIdentification ?? "-",
    },
    {
      key: "reason",
      header: t("contabilidad.dgiiPeriod.reason"),
      render: (row: PurchaseRow) => reasonOf(row.reason),
    },
  ];

  const electronicDocumentColumns = [
    {
      key: "documentNumber",
      header: t("contabilidad.dgiiPeriod.documentNumber"),
      render: (row: ElectronicDocumentRow) => row.documentNumber,
    },
    {
      key: "issuerTaxId",
      header: t("contabilidad.dgiiPeriod.issuerTaxId"),
      render: (row: ElectronicDocumentRow) => row.issuerTaxId,
    },
    {
      key: "receivedDate",
      header: t("contabilidad.dgiiPeriod.receivedDate"),
      render: (row: ElectronicDocumentRow) => row.receivedDate,
    },
    {
      key: "reason",
      header: t("contabilidad.dgiiPeriod.reason"),
      render: (row: ElectronicDocumentRow) => reasonOf(row.reason),
    },
    {
      key: "detail",
      header: t("common.detail"),
      render: (row: ElectronicDocumentRow) => row.detail || "-",
    },
  ];

  return (
    <section className={styles.section}>
      <h3 className={styles.title}>
        {t("contabilidad.dgiiPeriod.missingTitle")}
      </h3>

      <h4 className={styles.subtitle}>
        {t("contabilidad.dgiiPeriod.missingPurchases")}
      </h4>

      {purchaseRows.length === 0 ? (
        loading ? null : (
          <p className={styles.empty}>
            {t("contabilidad.dgiiPeriod.emptyMissingPurchases")}
          </p>
        )
      ) : (
        <Table data={purchaseRows} columns={purchaseColumns} />
      )}

      <h4 className={styles.subtitle}>
        {t("contabilidad.dgiiPeriod.missingElectronicDocuments")}
      </h4>

      {electronicDocumentRows.length === 0 ? (
        loading ? null : (
          <p className={styles.empty}>
            {t("contabilidad.dgiiPeriod.emptyMissingElectronicDocuments")}
          </p>
        )
      ) : (
        <Table data={electronicDocumentRows} columns={electronicDocumentColumns} />
      )}
    </section>
  );
}
