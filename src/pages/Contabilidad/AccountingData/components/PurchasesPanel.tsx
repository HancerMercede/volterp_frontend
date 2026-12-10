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
  PurchaseDto,
  PurchaseItemDto,
  PurchaseKind,
  PurchasePaymentMethod,
  SupplyKind,
} from "../../../../domain/types";
import styles from "./PurchasesPanel.module.css";

/**
 * The values of the enumerations are the casillas of the format, so they
 * travel as they come and each one shows its own label.
 */
const PAYMENT_METHODS: { value: PurchasePaymentMethod; labelKey: string }[] = [
  { value: 1, labelKey: "contabilidad.accountingData.purchasePaymentCash" },
  { value: 2, labelKey: "contabilidad.accountingData.purchasePaymentCheque" },
  { value: 3, labelKey: "contabilidad.accountingData.purchasePaymentCard" },
  { value: 4, labelKey: "contabilidad.accountingData.purchasePaymentCredit" },
  { value: 5, labelKey: "contabilidad.accountingData.purchasePaymentBarter" },
  { value: 6, labelKey: "contabilidad.accountingData.purchasePaymentNote" },
  { value: 7, labelKey: "contabilidad.accountingData.purchasePaymentMixed" },
];

const PURCHASE_KINDS: { value: PurchaseKind; labelKey: string }[] = [
  { value: 1, labelKey: "contabilidad.accountingData.purchaseKindPersonal" },
  { value: 2, labelKey: "contabilidad.accountingData.purchaseKindWorks" },
  { value: 3, labelKey: "contabilidad.accountingData.purchaseKindRentals" },
  { value: 4, labelKey: "contabilidad.accountingData.purchaseKindFixedAssets" },
  { value: 5, labelKey: "contabilidad.accountingData.purchaseKindRepresentation" },
  { value: 6, labelKey: "contabilidad.accountingData.purchaseKindDeductions" },
  { value: 7, labelKey: "contabilidad.accountingData.purchaseKindFinancial" },
  { value: 8, labelKey: "contabilidad.accountingData.purchaseKindExtraordinary" },
  { value: 9, labelKey: "contabilidad.accountingData.purchaseKindCostOfSale" },
  { value: 10, labelKey: "contabilidad.accountingData.purchaseKindAssets" },
  { value: 11, labelKey: "contabilidad.accountingData.purchaseKindInsurance" },
];

const SUPPLY_KINDS: { value: SupplyKind; labelKey: string }[] = [
  { value: 1, labelKey: "contabilidad.accountingData.supplyGood" },
  { value: 2, labelKey: "contabilidad.accountingData.supplyService" },
];

interface PurchaseDraft {
  ncf: string;
  paymentDate: string;
  paymentMethod: PurchasePaymentMethod | null;
  purchaseKind: PurchaseKind | null;
  items: PurchaseItemDto[];
}

export function PurchasesPanel() {
  const { t } = useTranslation();
  const {
    purchases,
    purchasesTotalCount,
    purchasesLoading,
    error,
    fetchPurchases,
    savePurchaseFacts,
  } = useAccountingDataStore();
  const { pageNumber, goToPage, getInfo } = usePagination({
    initialPageSize: ITEMS_PER_PAGE,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [editing, setEditing] = useState<PurchaseDto | null>(null);
  const [draft, setDraft] = useState<PurchaseDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    fetchPurchases(pageNumber, ITEMS_PER_PAGE);
  }, [fetchPurchases, pageNumber]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = useFilter({
    data: purchases,
    searchTerm,
    searchFields: (purchase: PurchaseDto) => [
      purchase.code,
      purchase.supplierName,
      purchase.ncf ?? "",
      purchase.id,
    ],
  });

  const labelOf = (
    options: { value: number; labelKey: string }[],
    value: number | null | undefined,
  ) => {
    const found = options.find((option) => option.value === value);
    return found ? t(found.labelKey) : "-";
  };

  const openEditor = useCallback((purchase: PurchaseDto) => {
    setEditing(purchase);
    setDraft({
      ncf: purchase.ncf ?? "",
      paymentDate: purchase.paymentDate ?? "",
      paymentMethod: purchase.paymentMethod ?? null,
      purchaseKind: purchase.purchaseKind ?? null,
      // A line that does not say what it is is a good: the company works with
      // inventory and products.
      items: purchase.items.map((item) => ({
        ...item,
        supplyKind: item.supplyKind ?? 1,
      })),
    });
    setFormError(null);
  }, []);

  const closeEditor = useCallback(() => {
    setEditing(null);
    setDraft(null);
    setFormError(null);
  }, []);

  const updateLine = useCallback((index: number, supplyKind: SupplyKind) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item, position) =>
              position === index ? { ...item, supplyKind } : item,
            ),
          }
        : current,
    );
  }, []);

  const handleSave = useCallback(async () => {
    if (!editing || !draft) return;
    try {
      await savePurchaseFacts(editing, {
        ncf: draft.ncf.trim() || null,
        paymentDate: draft.paymentDate || null,
        paymentMethod: draft.paymentMethod,
        purchaseKind: draft.purchaseKind,
        items: draft.items,
      });
      closeEditor();
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t("common.error"));
    }
  }, [closeEditor, draft, editing, fetchData, savePurchaseFacts, t]);

  const columns = [
    {
      key: "code",
      header: t("common.code"),
      render: (purchase: PurchaseDto) => purchase.code,
    },
    {
      key: "supplierName",
      header: t("contabilidad.accountingData.supplier"),
      render: (purchase: PurchaseDto) => purchase.supplierName || "-",
    },
    {
      key: "createdAt",
      header: t("common.date"),
      render: (purchase: PurchaseDto) =>
        new Date(purchase.createdAt).toLocaleDateString("es-DO"),
    },
    {
      key: "total",
      header: t("common.total"),
      render: (purchase: PurchaseDto) => money(purchase.total),
    },
    {
      key: "ncf",
      header: t("contabilidad.accountingData.ncf"),
      render: (purchase: PurchaseDto) => purchase.ncf ?? "-",
    },
    {
      key: "paymentDate",
      header: t("contabilidad.accountingData.paymentDate"),
      render: (purchase: PurchaseDto) => purchase.paymentDate ?? "-",
    },
    {
      key: "paymentMethod",
      header: t("contabilidad.accountingData.paymentMethod"),
      render: (purchase: PurchaseDto) =>
        labelOf(PAYMENT_METHODS, purchase.paymentMethod),
    },
    {
      key: "purchaseKind",
      header: t("contabilidad.accountingData.purchaseKind"),
      render: (purchase: PurchaseDto) =>
        labelOf(PURCHASE_KINDS, purchase.purchaseKind),
    },
    {
      key: "actions",
      header: "",
      render: (purchase: PurchaseDto) => (
        <Button variant="secondary" onClick={() => openEditor(purchase)}>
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

      {purchasesLoading && purchases.length === 0 ? (
        <p className={styles.status}>{t("common.loading")}</p>
      ) : filtered.length === 0 ? (
        <p className={styles.empty}>
          {t("contabilidad.accountingData.emptyPurchases")}
        </p>
      ) : (
        <Table data={filtered} columns={columns} />
      )}

      <Pagination
        pagination={getInfo(purchasesTotalCount)}
        onPageChange={goToPage}
      />

      <Modal
        isOpen={editing !== null}
        onClose={closeEditor}
        title={t("contabilidad.accountingData.purchaseFacts")}
        subtitle={editing?.code}
        error={formError}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        {draft && (
          <div className={styles.form}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                {t("contabilidad.accountingData.ncf")}
              </span>
              <input
                className={styles.input}
                value={draft.ncf}
                onChange={(event) =>
                  setDraft((current) =>
                    current ? { ...current, ncf: event.target.value } : current,
                  )
                }
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                {t("contabilidad.accountingData.paymentDate")}
              </span>
              <input
                type="date"
                className={styles.input}
                value={draft.paymentDate}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? { ...current, paymentDate: event.target.value }
                      : current,
                  )
                }
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                {t("contabilidad.accountingData.paymentMethod")}
              </span>
              <select
                className={styles.input}
                value={draft.paymentMethod ?? ""}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? {
                          ...current,
                          paymentMethod: event.target.value
                            ? (Number(
                                event.target.value,
                              ) as PurchasePaymentMethod)
                            : null,
                        }
                      : current,
                  )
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
                {t("contabilidad.accountingData.purchaseKind")}
              </span>
              <select
                className={styles.input}
                value={draft.purchaseKind ?? ""}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? {
                          ...current,
                          purchaseKind: event.target.value
                            ? (Number(event.target.value) as PurchaseKind)
                            : null,
                        }
                      : current,
                  )
                }
              >
                <option value="">
                  {t("contabilidad.accountingData.notSet")}
                </option>
                {PURCHASE_KINDS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            </label>

            <div className={styles.lines}>
              <span className={styles.fieldLabel}>
                {t("contabilidad.accountingData.lines")}
              </span>
              {draft.items.map((item, index) => (
                <div className={styles.line} key={item.id || index}>
                  <span className={styles.lineName}>{item.productName}</span>
                  <select
                    className={styles.input}
                    aria-label={`${t("contabilidad.accountingData.supplyKind")} ${item.productName}`}
                    value={item.supplyKind ?? 1}
                    onChange={(event) =>
                      updateLine(index, Number(event.target.value) as SupplyKind)
                    }
                  >
                    {SUPPLY_KINDS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <Button onClick={handleSave}>{t("common.saveChanges")}</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
