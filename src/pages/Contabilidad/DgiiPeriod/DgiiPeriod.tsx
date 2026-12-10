import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button, PageHeader, Table } from "../../../components/UI";
import { usePermission } from "../../../hooks/usePermission";
import { useDgiiReportStore } from "../../../stores/dgiiReportStore";
import { money } from "../../../utils/currency";
import type { DgiiFormat, Sales607RowDto } from "../../../domain/types";
import type {
  DgiiFormatFileDto,
  Sales606RowDto,
  Sales608RowDto,
} from "../../../infrastructure/api/types";
import { MissingPanel } from "./components/MissingPanel";
import styles from "./DgiiPeriod.module.css";

/** The three formats the taxpayer files every month. */
const FORMATS: DgiiFormat[] = ["607", "608", "606"];

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

const CURRENT_YEAR = new Date().getFullYear();

/** The years the accountant can ask for: the current one and the ones before. */
const YEARS = Array.from({ length: 8 }, (_, index) => CURRENT_YEAR + 1 - index);

/**
 * The type of the identification of the buyer: the code the backend sends is
 * the one of the instructivo (1 an RNC, 2 a cedula, 3 a passport).
 */
const IDENTIFICATION_TYPES: Record<string, string> = {
  "1": "contabilidad.dgiiPeriod.identificationTypeRnc",
  "2": "contabilidad.dgiiPeriod.identificationTypeCedula",
  "3": "contabilidad.dgiiPeriod.identificationTypeOther",
};

/** The type of income: the same vocabulary the accounting data screen uses. */
const INCOME_TYPES: Record<string, string> = {
  "1": "contabilidad.accountingData.saleIncomeOperating",
  "2": "contabilidad.accountingData.saleIncomeFinancial",
  "3": "contabilidad.accountingData.saleIncomeExtraordinary",
  "4": "contabilidad.accountingData.saleIncomeRentals",
  "5": "contabilidad.accountingData.saleIncomeAssetSale",
  "6": "contabilidad.accountingData.saleIncomeOther",
};

/**
 * The seven forms of payment of the 607: the row shows the one that carries
 * the amount of the sale.
 */
const PAYMENT_FORMS: { key: keyof Sales607RowDto; labelKey: string }[] = [
  { key: "cashAmount", labelKey: "contabilidad.accountingData.salePaymentCash" },
  {
    key: "chequeTransferDepositAmount",
    labelKey: "contabilidad.accountingData.salePaymentCheque",
  },
  {
    key: "debitCreditCardAmount",
    labelKey: "contabilidad.accountingData.salePaymentCard",
  },
  { key: "creditSaleAmount", labelKey: "contabilidad.accountingData.salePaymentCredit" },
  { key: "giftVoucherAmount", labelKey: "contabilidad.accountingData.salePaymentVoucher" },
  { key: "barterAmount", labelKey: "contabilidad.accountingData.salePaymentBarter" },
  { key: "otherSaleFormsAmount", labelKey: "contabilidad.accountingData.salePaymentOther" },
];

/**
 * The type of the annulment of the 608: the casilla of the instructivo, so
 * it travels as it comes ("01" to "10") and each one shows its own label.
 */
const ANNULMENT_TYPES: Record<string, string> = {
  "01": "contabilidad.accountingData.annulmentDeteriorated",
  "02": "contabilidad.accountingData.annulmentPrintingError",
  "03": "contabilidad.accountingData.annulmentDefective",
  "04": "contabilidad.accountingData.annulmentCorrection",
  "05": "contabilidad.accountingData.annulmentProductChange",
  "06": "contabilidad.accountingData.annulmentProductReturn",
  "07": "contabilidad.accountingData.annulmentProductOmission",
  "08": "contabilidad.accountingData.annulmentNcfSequence",
  "09": "contabilidad.accountingData.annulmentCessation",
  "10": "contabilidad.accountingData.annulmentLostBooks",
};

/**
 * The kind of the purchase of the 606: the same vocabulary the accounting
 * data screen uses.
 */
const PURCHASE_KINDS: Record<string, string> = {
  "1": "contabilidad.accountingData.purchaseKindPersonal",
  "2": "contabilidad.accountingData.purchaseKindWorks",
  "3": "contabilidad.accountingData.purchaseKindRentals",
  "4": "contabilidad.accountingData.purchaseKindFixedAssets",
  "5": "contabilidad.accountingData.purchaseKindRepresentation",
  "6": "contabilidad.accountingData.purchaseKindDeductions",
  "7": "contabilidad.accountingData.purchaseKindFinancial",
  "8": "contabilidad.accountingData.purchaseKindExtraordinary",
  "9": "contabilidad.accountingData.purchaseKindCostOfSale",
  "10": "contabilidad.accountingData.purchaseKindAssets",
  "11": "contabilidad.accountingData.purchaseKindInsurance",
};

/**
 * The form of payment of the 606: the same vocabulary the accounting data
 * screen uses.
 */
const PURCHASE_PAYMENT_METHODS: Record<string, string> = {
  "1": "contabilidad.accountingData.purchasePaymentCash",
  "2": "contabilidad.accountingData.purchasePaymentCheque",
  "3": "contabilidad.accountingData.purchasePaymentCard",
  "4": "contabilidad.accountingData.purchasePaymentCredit",
  "5": "contabilidad.accountingData.purchasePaymentBarter",
  "6": "contabilidad.accountingData.purchasePaymentNote",
  "7": "contabilidad.accountingData.purchasePaymentMixed",
};

type Sales607Row = Sales607RowDto & { id: string };
type Sales608Row = Sales608RowDto & { id: string };
type Sales606Row = Sales606RowDto & { id: string };

/**
 * The screen of the period: what the month generated for the DGII. It lives
 * inside the accounting module, with the data the reports read.
 *
 * The screen shows the three formats of the period (the rows of each one and
 * the file the taxpayer uploads to the Office Virtual) and what is missing
 * to file it: the purchases and the electronic documents that stayed out of
 * the file of the 606, with the reason of each one.
 */
export function DgiiPeriod() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead } = usePermission();
  const canReadAccounting = canRead("contabilidad");
  const {
    year,
    month,
    rows,
    consumption,
    rows608,
    rows606,
    summary,
    missingPurchases,
    missingElectronicDocuments,
    loading,
    error,
    downloading,
    fileError,
    setPeriod,
    fetchMonth,
    fetchFile,
  } = useDgiiReportStore();

  useEffect(() => {
    if (!canReadAccounting) return;
    void fetchMonth();
  }, [canReadAccounting, fetchMonth, year, month]);

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  // The file travels behind the authorization of the caller: it comes as a
  // blob and the browser saves it with the name the Office Virtual expects.
  const handleDownload = useCallback(
    async (format: DgiiFormat) => {
      try {
        const file = await fetchFile(format);
        const url = URL.createObjectURL(file.blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch {
        // The store keeps the message of the failure.
      }
    },
    [fetchFile],
  );

  const labelOf = (
    labels: Record<string, string>,
    value: string | null | undefined,
  ) => {
    if (!value) return "-";
    const key = labels[value];
    return key ? t(key) : value;
  };

  const paymentOf = (row: Sales607RowDto) => {
    const form = PAYMENT_FORMS.find(
      (option) => row[option.key] !== null && row[option.key] !== undefined,
    );
    if (!form) return "-";
    return `${t(form.labelKey)} · ${money(Number(row[form.key]))}`;
  };

  const tableRows: Sales607Row[] = rows.map((row, index) => ({
    ...row,
    id: String(index),
  }));

  const tableRows608: Sales608Row[] = rows608.map((row, index) => ({
    ...row,
    id: String(index),
  }));

  const tableRows606: Sales606Row[] = rows606.map((row, index) => ({
    ...row,
    id: String(index),
  }));

  // The summary says how many records the file of each format carries and
  // the name the Office Virtual expects for it.
  const fileOf = (format: DgiiFormat): DgiiFormatFileDto | undefined =>
    summary?.formats.find((file) => file.format === format);

  const columns = [
    {
      key: "buyerIdentification",
      header: t("contabilidad.dgiiPeriod.buyerIdentification"),
      render: (row: Sales607Row) => row.buyerIdentification ?? "-",
    },
    {
      key: "identificationType",
      header: t("contabilidad.dgiiPeriod.identificationType"),
      render: (row: Sales607Row) =>
        labelOf(IDENTIFICATION_TYPES, row.identificationType),
    },
    {
      key: "documentNumber",
      header: t("contabilidad.dgiiPeriod.documentNumber"),
      render: (row: Sales607Row) => row.documentNumber,
    },
    {
      key: "documentDate",
      header: t("common.date"),
      render: (row: Sales607Row) => row.documentDate,
    },
    {
      key: "incomeType",
      header: t("contabilidad.accountingData.incomeType"),
      render: (row: Sales607Row) => labelOf(INCOME_TYPES, row.incomeType),
    },
    {
      key: "invoicedAmount",
      header: t("contabilidad.dgiiPeriod.invoicedAmount"),
      render: (row: Sales607Row) => money(row.invoicedAmount),
    },
    {
      key: "itbisInvoiced",
      header: t("common.itbis"),
      render: (row: Sales607Row) => money(row.itbisInvoiced),
    },
    {
      key: "paymentForm",
      header: t("contabilidad.dgiiPeriod.paymentForm"),
      render: (row: Sales607Row) => paymentOf(row),
    },
  ];

  const columns608 = [
    {
      key: "documentNumber",
      header: t("contabilidad.dgiiPeriod.documentNumber"),
      render: (row: Sales608Row) => row.documentNumber,
    },
    {
      key: "documentDate",
      header: t("common.date"),
      render: (row: Sales608Row) => row.documentDate,
    },
    {
      key: "annulmentType",
      header: t("contabilidad.accountingData.annulmentType"),
      render: (row: Sales608Row) =>
        labelOf(ANNULMENT_TYPES, row.annulmentType),
    },
  ];

  const columns606 = [
    {
      key: "supplierIdentification",
      header: t("contabilidad.dgiiPeriod.supplierIdentification"),
      render: (row: Sales606Row) => row.supplierIdentification ?? "-",
    },
    {
      key: "identificationType",
      header: t("contabilidad.dgiiPeriod.identificationType"),
      render: (row: Sales606Row) =>
        labelOf(IDENTIFICATION_TYPES, row.identificationType),
    },
    {
      key: "purchaseKind",
      header: t("contabilidad.accountingData.purchaseKind"),
      render: (row: Sales606Row) => labelOf(PURCHASE_KINDS, row.purchaseKind),
    },
    {
      key: "documentNumber",
      header: t("contabilidad.dgiiPeriod.documentNumber"),
      render: (row: Sales606Row) => row.documentNumber ?? "-",
    },
    {
      key: "modifiedDocumentNumber",
      header: t("contabilidad.dgiiPeriod.modifiedDocumentNumber"),
      render: (row: Sales606Row) => row.modifiedDocumentNumber ?? "-",
    },
    {
      key: "documentDate",
      header: t("common.date"),
      render: (row: Sales606Row) => row.documentDate,
    },
    {
      key: "paymentDate",
      header: t("contabilidad.accountingData.paymentDate"),
      render: (row: Sales606Row) => row.paymentDate ?? "-",
    },
    {
      key: "servicesAmount",
      header: t("contabilidad.dgiiPeriod.servicesAmount"),
      render: (row: Sales606Row) => money(row.servicesAmount),
    },
    {
      key: "goodsAmount",
      header: t("contabilidad.dgiiPeriod.goodsAmount"),
      render: (row: Sales606Row) => money(row.goodsAmount),
    },
    {
      key: "totalAmount",
      header: t("common.total"),
      render: (row: Sales606Row) => money(row.totalAmount),
    },
    {
      key: "itbisInvoiced",
      header: t("common.itbis"),
      render: (row: Sales606Row) => money(row.itbisInvoiced),
    },
    {
      key: "paymentMethod",
      header: t("contabilidad.accountingData.paymentMethod"),
      render: (row: Sales606Row) =>
        labelOf(PURCHASE_PAYMENT_METHODS, row.paymentMethod),
    },
  ];

  const nothingYet =
    rows.length === 0 && rows608.length === 0 && rows606.length === 0;

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.dgiiPeriod.title")}
        subtitle={t("contabilidad.dgiiPeriod.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
      </PageHeader>

      {!canReadAccounting ? (
        <p className={styles.empty}>{t("permissions.noPermission")}</p>
      ) : (
        <>
          <div className={styles.filters}>
            <div className={styles.filterField}>
              <label
                className={styles.filterLabel}
                htmlFor="dgii-period-year"
              >
                {t("contabilidad.dgiiPeriod.year")}
              </label>
              <select
                id="dgii-period-year"
                className={styles.filter}
                value={year}
                onChange={(event) =>
                  setPeriod(Number(event.target.value), month)
                }
              >
                {YEARS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterField}>
              <label
                className={styles.filterLabel}
                htmlFor="dgii-period-month"
              >
                {t("contabilidad.dgiiPeriod.month")}
              </label>
              <select
                id="dgii-period-month"
                className={styles.filter}
                value={month}
                onChange={(event) =>
                  setPeriod(year, Number(event.target.value))
                }
              >
                {MONTHS.map((option) => (
                  <option key={option} value={option}>
                    {t(`contabilidad.dgiiPeriod.months.${option}`)}
                  </option>
                ))}
              </select>
            </div>

            {summary && (
              <p className={styles.hint}>
                {t("contabilidad.dgiiPeriod.taxpayerRnc")}:{" "}
                {summary.taxpayerRnc}
              </p>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}
          {fileError && <p className={styles.error}>{fileError}</p>}

          {loading && nothingYet ? (
            <p className={styles.status}>{t("common.loading")}</p>
          ) : null}

          <div className={styles.cards}>
            {FORMATS.map((format) => {
              const file = fileOf(format);

              return (
                <div key={format} className={styles.card}>
                  <span className={styles.cardTitle}>
                    {t(`contabilidad.dgiiPeriod.formats.${format}.title`)}
                  </span>
                  <span className={styles.cardDescription}>
                    {t(`contabilidad.dgiiPeriod.formats.${format}.description`)}
                  </span>
                  <span className={styles.cardMeta}>
                    <span className={styles.cardMetaLabel}>
                      {t("contabilidad.dgiiPeriod.recordCount")}
                    </span>
                    <span>{file ? file.recordCount : "-"}</span>
                  </span>
                  <span className={styles.cardMeta}>
                    <span className={styles.cardMetaLabel}>
                      {t("contabilidad.dgiiPeriod.fileName")}
                    </span>
                    <span className={styles.cardMetaValue}>
                      {file?.fileName ?? "-"}
                    </span>
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => handleDownload(format)}
                    disabled={downloading === format}
                  >
                    {downloading === format
                      ? t("contabilidad.dgiiPeriod.downloading")
                      : t("contabilidad.dgiiPeriod.downloadFile", { format })}
                  </Button>
                </div>
              );
            })}
          </div>

          <h3 className={styles.sectionTitle}>
            {t("contabilidad.dgiiPeriod.sales607Rows")}
          </h3>

          <h4 className={styles.sectionTitle}>
            {t("contabilidad.dgiiPeriod.consumptionSummary")}
          </h4>

          {consumption && (
            <div className={styles.summaryCards}>
              <div className={styles.card}>
                <span className={styles.cardLabel}>
                  {t("contabilidad.dgiiPeriod.consumptionCount")}
                </span>
                <span className={styles.cardValue}>{consumption.count}</span>
              </div>
              <div className={styles.card}>
                <span className={styles.cardLabel}>
                  {t("contabilidad.dgiiPeriod.consumptionTotal")}
                </span>
                <span className={styles.cardValue}>
                  {money(consumption.totalAmount)}
                </span>
              </div>
              <div className={styles.card}>
                <span className={styles.cardLabel}>
                  {t("contabilidad.dgiiPeriod.consumptionItbis")}
                </span>
                <span className={styles.cardValue}>
                  {money(consumption.itbisInvoiced)}
                </span>
              </div>
            </div>
          )}

          {tableRows.length > 0 ? (
            <Table data={tableRows} columns={columns} />
          ) : loading ? null : (
            <p className={styles.empty}>
              {t("contabilidad.dgiiPeriod.emptyRows")}
            </p>
          )}

          <h3 className={styles.sectionTitle}>
            {t("contabilidad.dgiiPeriod.sales608Rows")}
          </h3>

          {tableRows608.length > 0 ? (
            <Table data={tableRows608} columns={columns608} />
          ) : loading ? null : (
            <p className={styles.empty}>
              {t("contabilidad.dgiiPeriod.emptyRows608")}
            </p>
          )}

          <h3 className={styles.sectionTitle}>
            {t("contabilidad.dgiiPeriod.sales606Rows")}
          </h3>

          {tableRows606.length > 0 ? (
            <Table data={tableRows606} columns={columns606} />
          ) : loading ? null : (
            <p className={styles.empty}>
              {t("contabilidad.dgiiPeriod.emptyRows606")}
            </p>
          )}

          <MissingPanel
            purchases={missingPurchases}
            electronicDocuments={missingElectronicDocuments}
            loading={loading}
          />
        </>
      )}
    </div>
  );
}
