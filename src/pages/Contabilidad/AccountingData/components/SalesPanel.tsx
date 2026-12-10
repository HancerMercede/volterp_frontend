import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Modal,
  Pagination,
  SearchInput,
  Table,
} from "../../../../components/UI";
import { useFilter } from "../../../../hooks/useFilter";
import { usePagination } from "../../../../hooks/usePagination";
import { useAccountingDataStore } from "../../../../stores/accountingDataStore";
import { ITEMS_PER_PAGE } from "../../../../config/pagination";
import { money } from "../../../../utils/currency";
import type {
  AnnulmentType,
  SaleDto,
  SaleIncomeType,
  SalePaymentMethod,
} from "../../../../domain/types";
import styles from "./SalesPanel.module.css";

/**
 * The values of the three enumerations are the casillas of the format, so
 * they travel as they come and each one shows its own label.
 */
const PAYMENT_METHODS: { value: SalePaymentMethod; labelKey: string }[] = [
  { value: 17, labelKey: "contabilidad.accountingData.salePaymentCash" },
  { value: 18, labelKey: "contabilidad.accountingData.salePaymentCheque" },
  { value: 19, labelKey: "contabilidad.accountingData.salePaymentCard" },
  { value: 20, labelKey: "contabilidad.accountingData.salePaymentCredit" },
  { value: 21, labelKey: "contabilidad.accountingData.salePaymentVoucher" },
  { value: 22, labelKey: "contabilidad.accountingData.salePaymentBarter" },
  { value: 23, labelKey: "contabilidad.accountingData.salePaymentOther" },
];

const INCOME_TYPES: { value: SaleIncomeType; labelKey: string }[] = [
  { value: 1, labelKey: "contabilidad.accountingData.saleIncomeOperating" },
  { value: 2, labelKey: "contabilidad.accountingData.saleIncomeFinancial" },
  { value: 3, labelKey: "contabilidad.accountingData.saleIncomeExtraordinary" },
  { value: 4, labelKey: "contabilidad.accountingData.saleIncomeRentals" },
  { value: 5, labelKey: "contabilidad.accountingData.saleIncomeAssetSale" },
  { value: 6, labelKey: "contabilidad.accountingData.saleIncomeOther" },
];

const ANNULMENT_TYPES: { value: AnnulmentType; labelKey: string }[] = [
  { value: 1, labelKey: "contabilidad.accountingData.annulmentDeteriorated" },
  { value: 2, labelKey: "contabilidad.accountingData.annulmentPrintingError" },
  { value: 3, labelKey: "contabilidad.accountingData.annulmentDefective" },
  { value: 4, labelKey: "contabilidad.accountingData.annulmentCorrection" },
  { value: 5, labelKey: "contabilidad.accountingData.annulmentProductChange" },
  { value: 6, labelKey: "contabilidad.accountingData.annulmentProductReturn" },
  { value: 7, labelKey: "contabilidad.accountingData.annulmentProductOmission" },
  { value: 8, labelKey: "contabilidad.accountingData.annulmentNcfSequence" },
  { value: 9, labelKey: "contabilidad.accountingData.annulmentCessation" },
  { value: 10, labelKey: "contabilidad.accountingData.annulmentLostBooks" },
];

interface SaleDraft {
  paymentMethod: SalePaymentMethod | null;
  incomeType: SaleIncomeType | null;
}

const EMPTY_DRAFT: SaleDraft = { paymentMethod: null, incomeType: null };

export function SalesPanel() {
  const { t } = useTranslation();
  const {
    sales,
    salesTotalCount,
    salesLoading,
    error,
    fetchSales,
    saveSaleFacts,
  } = useAccountingDataStore();
  const { pageNumber, goToPage, getInfo } = usePagination({
    initialPageSize: ITEMS_PER_PAGE,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [editing, setEditing] = useState<SaleDto | null>(null);
  const [draft, setDraft] = useState<SaleDraft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    fetchSales(pageNumber, ITEMS_PER_PAGE);
  }, [fetchSales, pageNumber]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = useFilter({
    data: sales,
    searchTerm,
    searchFields: (sale: SaleDto) => [
      sale.code,
      sale.clienteName ?? "",
      sale.id,
    ],
  });

  const labelOf = (
    options: { value: number; labelKey: string }[],
    value: number | null | undefined,
  ) => {
    const found = options.find((option) => option.value === value);
    return found ? t(found.labelKey) : "-";
  };

  const openEditor = useCallback((sale: SaleDto) => {
    setEditing(sale);
    setDraft({
      paymentMethod: sale.paymentMethod ?? null,
      incomeType: sale.incomeType ?? null,
    });
    setFormError(null);
  }, []);

  const closeEditor = useCallback(() => {
    setEditing(null);
    setFormError(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (!editing) return;
    try {
      await saveSaleFacts(editing, draft);
      closeEditor();
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t("common.error"));
    }
  }, [closeEditor, draft, editing, fetchData, saveSaleFacts, t]);

  const columns = [
    {
      key: "code",
      header: t("common.code"),
      render: (sale: SaleDto) => sale.code,
    },
    {
      key: "clienteName",
      header: t("contabilidad.accountingData.client"),
      render: (sale: SaleDto) => sale.clienteName ?? "-",
    },
    {
      key: "createdAt",
      header: t("common.date"),
      render: (sale: SaleDto) =>
        new Date(sale.createdAt).toLocaleDateString("es-DO"),
    },
    {
      key: "total",
      header: t("common.total"),
      render: (sale: SaleDto) => money(sale.total),
    },
    {
      key: "paymentMethod",
      header: t("contabilidad.accountingData.paymentMethod"),
      render: (sale: SaleDto) => labelOf(PAYMENT_METHODS, sale.paymentMethod),
    },
    {
      key: "incomeType",
      header: t("contabilidad.accountingData.incomeType"),
      render: (sale: SaleDto) => labelOf(INCOME_TYPES, sale.incomeType),
    },
    {
      key: "annulmentType",
      header: t("contabilidad.accountingData.annulmentType"),
      render: (sale: SaleDto) => labelOf(ANNULMENT_TYPES, sale.annulmentType),
    },
    {
      key: "annulmentDate",
      header: t("contabilidad.accountingData.annulmentDate"),
      render: (sale: SaleDto) => sale.annulmentDate ?? "-",
    },
    {
      key: "actions",
      header: "",
      render: (sale: SaleDto) =>
        // The backend does not update a completed sale ("A completed sale
        // cannot be updated"), so its accounting data is read only here.
        sale.status === "Completed" ? null : (
          <Button variant="secondary" onClick={() => openEditor(sale)}>
            {t("contabilidad.accountingData.correct")}
          </Button>
        ),
    },
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <SearchInput
          value={searchTerm}
          onChange={(value) => {
            setSearchTerm(value);
            goToPage(1);
          }}
          placeholder={t("common.search")}
          width="240px"
        />
      </div>

      {error && !editing && <p className={styles.error}>{error}</p>}

      {salesLoading && sales.length === 0 ? (
        <p className={styles.status}>{t("common.loading")}</p>
      ) : filtered.length === 0 ? (
        <p className={styles.empty}>
          {t("contabilidad.accountingData.emptySales")}
        </p>
      ) : (
        <Table data={filtered} columns={columns} />
      )}

      <Pagination pagination={getInfo(salesTotalCount)} onPageChange={goToPage} />

      <Modal
        isOpen={editing !== null}
        onClose={closeEditor}
        title={t("contabilidad.accountingData.saleFacts")}
        subtitle={editing?.code}
        error={formError}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        <div className={styles.form}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.accountingData.paymentMethod")}
            </span>
            <select
              className={styles.input}
              value={draft.paymentMethod ?? ""}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  paymentMethod: event.target.value
                    ? (Number(event.target.value) as SalePaymentMethod)
                    : null,
                }))
              }
            >
              <option value="">
                {t("contabilidad.accountingData.notSet")}
              </option>
              {PAYMENT_METHODS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.accountingData.incomeType")}
            </span>
            <select
              className={styles.input}
              value={draft.incomeType ?? ""}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  incomeType: event.target.value
                    ? (Number(event.target.value) as SaleIncomeType)
                    : null,
                }))
              }
            >
              <option value="">
                {t("contabilidad.accountingData.notSet")}
              </option>
              {INCOME_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </label>

          <div className={styles.readOnly}>
            <div className={styles.readOnlyItem}>
              <span className={styles.fieldLabel}>
                {t("contabilidad.accountingData.annulmentType")}
              </span>
              <span>
                {editing ? labelOf(ANNULMENT_TYPES, editing.annulmentType) : "-"}
              </span>
            </div>
            <div className={styles.readOnlyItem}>
              <span className={styles.fieldLabel}>
                {t("contabilidad.accountingData.annulmentDate")}
              </span>
              <span>{editing?.annulmentDate ?? "-"}</span>
            </div>
            <p className={styles.hint}>
              {t("contabilidad.accountingData.annulmentHint")}
            </p>
          </div>

          <Button onClick={handleSave}>{t("common.saveChanges")}</Button>
        </div>
      </Modal>
    </div>
  );
}
