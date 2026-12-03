import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button, ConfirmModal, Modal, PageHeader, Pagination, Table } from "../../../components/UI";
import { useDeleteConfirm } from "../../../hooks/useDeleteConfirm";
import { usePagination } from "../../../hooks/usePagination";
import { usePermission } from "../../../hooks/usePermission";
import { useAccountingPeriodStore } from "../../../stores/accountingPeriodStore";
import { ITEMS_PER_PAGE } from "../../../config/pagination";
import { Rol } from "../../../domain/constants/roles";
import type { AccountingPeriodDto } from "../../../domain/types";
import styles from "./Periods.module.css";

const STATUS_LABELS: Record<AccountingPeriodDto["status"], string> = {
  Open: "contabilidad.periods.statusOpen",
  Closed: "contabilidad.periods.statusClosed",
};

const STATUS_CLASSES: Record<AccountingPeriodDto["status"], string> = {
  Open: "badgeOpen",
  Closed: "badgeClosed",
};

const formatDateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString("es-DO") : "-";

export function Periods() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead, hasRole } = usePermission();
  const {
    periods,
    loading,
    error,
    totalCount,
    fetchAccountingPeriods,
    addAccountingPeriod,
    closeAccountingPeriod,
    reopenAccountingPeriod,
  } = useAccountingPeriodStore();
  const { pageNumber, goToPage, getInfo } = usePagination({
    initialPageSize: ITEMS_PER_PAGE,
  });

  const canReadPeriods = canRead("contabilidad");
  // The backend only lets Admin and SuperAdmin close or reopen a period.
  const canManagePeriods = hasRole(Rol.ADMIN) || hasRole(Rol.SUPER_ADMIN);

  const [showForm, setShowForm] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reopenId, setReopenId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    showDeleteConfirm,
    handleDelete,
    confirmDelete,
    cancelDelete,
  } = useDeleteConfirm({
    onDelete: async (id: string) => {
      await closeAccountingPeriod(id);
    },
    successMessage: t("contabilidad.periods.closed"),
  });

  const fetchData = useCallback(() => {
    fetchAccountingPeriods(pageNumber, ITEMS_PER_PAGE);
  }, [pageNumber, fetchAccountingPeriods]);

  useEffect(() => {
    if (!canReadPeriods) return;
    fetchData();
  }, [canReadPeriods, fetchData]);

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  const handleCreate = useCallback(async () => {
    if (!from || !to) return;
    await addAccountingPeriod({ from, to });
    setShowForm(false);
    setFrom("");
    setTo("");
    setNotice(t("contabilidad.periods.created"));
  }, [addAccountingPeriod, from, to, t]);

  const handleClose = useCallback(async () => {
    await confirmDelete();
  }, [confirmDelete]);

  const handleReopen = useCallback(async () => {
    if (!reopenId) return;
    if (!reason.trim()) {
      setReasonError(t("contabilidad.periods.reopenReasonRequired"));
      return;
    }
    await reopenAccountingPeriod(reopenId, reason.trim());
    setReopenId(null);
    setReason("");
    setReasonError(null);
    setNotice(t("contabilidad.periods.reopened"));
  }, [reopenAccountingPeriod, reason, reopenId, t]);

  const columns = [
    {
      key: "from",
      header: t("contabilidad.periods.from"),
      render: (period: AccountingPeriodDto) => period.from,
    },
    {
      key: "to",
      header: t("contabilidad.periods.to"),
      render: (period: AccountingPeriodDto) => period.to,
    },
    {
      key: "status",
      header: t("contabilidad.periods.status"),
      render: (period: AccountingPeriodDto) => (
        <span
          className={`${styles.badge} ${styles[STATUS_CLASSES[period.status]]}`}
        >
          {t(STATUS_LABELS[period.status])}
        </span>
      ),
    },
    {
      key: "closedAt",
      header: t("contabilidad.periods.closedAt"),
      render: (period: AccountingPeriodDto) => formatDateTime(period.closedAt),
    },
    {
      key: "reopenedAt",
      header: t("contabilidad.periods.reopenedAt"),
      render: (period: AccountingPeriodDto) =>
        formatDateTime(period.reopenedAt),
    },
    {
      key: "actions",
      header: "",
      render: (period: AccountingPeriodDto) =>
        canManagePeriods ? (
          period.status === "Open" ? (
            <Button variant="secondary" onClick={() => handleDelete(period.id)}>
              {t("contabilidad.periods.close")}
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                setReopenId(period.id);
                setReason("");
                setReasonError(null);
              }}
            >
              {t("contabilidad.periods.reopen")}
            </Button>
          )
        ) : null,
    },
  ];

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.periods.title")}
        subtitle={t("contabilidad.periods.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
        {canManagePeriods && (
          <Button onClick={() => setShowForm(true)}>
            {t("contabilidad.periods.new")}
          </Button>
        )}
      </PageHeader>

      {!canReadPeriods ? (
        <p className={styles.empty}>{t("permissions.noPermission")}</p>
      ) : (
        <>
          {error && <p className={styles.error}>{error}</p>}
          {notice && <p className={styles.notice}>{notice}</p>}

          {loading && periods.length === 0 ? (
            <p className={styles.status}>{t("common.loading")}</p>
          ) : periods.length === 0 ? (
            <p className={styles.empty}>{t("contabilidad.periods.empty")}</p>
          ) : (
            <Table data={periods} columns={columns} />
          )}

          <Pagination pagination={getInfo(totalCount)} onPageChange={goToPage} />
        </>
      )}

      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={t("contabilidad.periods.new")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        <div className={styles.form}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.periods.from")}
            </span>
            <input
              type="date"
              className={styles.input}
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.periods.to")}
            </span>
            <input
              type="date"
              className={styles.input}
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>
          <Button onClick={handleCreate}>{t("common.create")}</Button>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onConfirm={handleClose}
        onCancel={cancelDelete}
        title={t("contabilidad.periods.close")}
        message={t("contabilidad.periods.closeConfirm")}
        confirmLabel={t("contabilidad.periods.close")}
        cancelLabel={t("common.cancel")}
      />

      <Modal
        isOpen={reopenId !== null}
        onClose={() => {
          setReopenId(null);
          setReasonError(null);
        }}
        title={t("contabilidad.periods.reopen")}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        <div className={styles.form}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.periods.reopenReason")}
            </span>
            <textarea
              className={styles.textarea}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          {reasonError && <p className={styles.error}>{reasonError}</p>}
          <Button onClick={handleReopen}>{t("contabilidad.periods.reopen")}</Button>
        </div>
      </Modal>
    </div>
  );
}
