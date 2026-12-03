import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  Button,
  ConfirmModal,
  Modal,
  PageHeader,
  Pagination,
  SearchableSelect,
  Table,
} from "../../../components/UI";
import { useDeleteConfirm } from "../../../hooks/useDeleteConfirm";
import { usePagination } from "../../../hooks/usePagination";
import { usePermission } from "../../../hooks/usePermission";
import { useAccountStore } from "../../../stores/accountStore";
import { useCostCenterStore } from "../../../stores/costCenterStore";
import { useJournalEntryStore } from "../../../stores/journalEntryStore";
import { ITEMS_PER_PAGE } from "../../../config/pagination";
import { Rol } from "../../../domain/constants/roles";
import { money } from "../../../utils/currency";
import type {
  CreateJournalEntryRequest,
  JournalEntryDto,
  JournalEntryStatus,
  JournalLineDto,
  JournalSource,
  UpdateJournalEntryRequest,
} from "../../../domain/types";
import styles from "./JournalEntries.module.css";

const CATALOG_PAGE_SIZE = 200;

type LineDraft = {
  accountId: string;
  debit: string;
  credit: string;
  description: string;
  costCenterId: string;
};

type EntryDraft = {
  description: string;
  businessDate: string;
  status: JournalEntryStatus;
  lines: LineDraft[];
};

type ConfirmAction = "delete" | "reverse";

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const emptyLine = (): LineDraft => ({
  accountId: "",
  debit: "",
  credit: "",
  description: "",
  costCenterId: "",
});

const emptyDraft = (): EntryDraft => ({
  description: "",
  businessDate: today(),
  status: "Draft",
  lines: [emptyLine(), emptyLine()],
});

const STATUS_LABELS: Record<JournalEntryStatus, string> = {
  Draft: "contabilidad.journalEntries.statusDraft",
  Posted: "contabilidad.journalEntries.statusPosted",
  Reversed: "contabilidad.journalEntries.statusReversed",
};

const STATUS_CLASSES: Record<JournalEntryStatus, string> = {
  Draft: "badgeDraft",
  Posted: "badgePosted",
  Reversed: "badgeReversed",
};

const SOURCE_LABELS: Record<JournalSource, string> = {
  Manual: "contabilidad.journalEntries.sourceManual",
  Sale: "contabilidad.journalEntries.sourceSale",
  Purchase: "contabilidad.journalEntries.sourcePurchase",
  Closing: "contabilidad.journalEntries.sourceClosing",
};

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("es-DO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export function JournalEntries() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead, hasRole } = usePermission();
  const {
    entries,
    loading,
    error,
    totalCount,
    selectedEntry,
    fetchJournalEntries,
    fetchJournalEntry,
    createJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    reverseJournalEntry,
  } = useJournalEntryStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const { costCenters, fetchCostCenters } = useCostCenterStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { pageNumber, goToPage, getInfo } = usePagination({
    initialPageSize: ITEMS_PER_PAGE,
  });

  const canReadEntries = canRead("contabilidad");
  // The journal endpoints only accept Admin and SuperAdmin.
  const canManageEntries = hasRole(Rol.ADMIN) || hasRole(Rol.SUPER_ADMIN);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntryDto | null>(null);
  const [draft, setDraft] = useState<EntryDraft>(emptyDraft);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<ConfirmAction | null>(null);

  const {
    showDeleteConfirm,
    handleDelete,
    confirmDelete,
    cancelDelete,
  } = useDeleteConfirm({
    onDelete: async (id: string) => {
      if (confirmMode === "reverse") {
        await reverseJournalEntry(id);
      } else {
        await deleteJournalEntry(id);
      }
      fetchJournalEntries(pageNumber, ITEMS_PER_PAGE);
    },
    successMessage:
      confirmMode === "reverse"
        ? t("contabilidad.journalEntries.reversed")
        : t("contabilidad.journalEntries.deleted"),
  });

  const fetchData = useCallback(() => {
    fetchJournalEntries(pageNumber, ITEMS_PER_PAGE);
  }, [pageNumber, fetchJournalEntries]);

  useEffect(() => {
    if (!canReadEntries) return;
    fetchData();
  }, [canReadEntries, fetchData]);

  const handleOpenDetail = useCallback(
    (entry: JournalEntryDto) => {
      setSelectedId(entry.id);
      fetchJournalEntry(entry.id);
    },
    [fetchJournalEntry],
  );

  // The account and the cost center arrive as ids: the code and the name are
  // resolved against the catalogs the module already loads.
  useEffect(() => {
    if (!canReadEntries) return;
    fetchAccounts(1, CATALOG_PAGE_SIZE);
    fetchCostCenters(1, CATALOG_PAGE_SIZE);
  }, [canReadEntries, fetchAccounts, fetchCostCenters]);

  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  );
  const costCenterById = useMemo(
    () => new Map(costCenters.map((center) => [center.id, center])),
    [costCenters],
  );

  // The chart can hold hundreds of accounts: a native select would be a wall.
  const accountOptions = useMemo(
    () =>
      accounts
        .filter((account) => account.isPostable)
        .map((account) => ({
          value: account.id,
          label: `${account.code} - ${account.name}`,
        })),
    [accounts],
  );

  const openNewEntry = useCallback(() => {
    setEditingEntry(null);
    setDraft(emptyDraft());
    setFormError(null);
    setEditorOpen(true);
  }, []);

  const openEditEntry = useCallback((entry: JournalEntryDto) => {
    setEditingEntry(entry);
    setDraft({
      description: entry.description,
      businessDate: entry.businessDate,
      status: entry.status,
      lines: entry.lines.map((line) => ({
        accountId: line.accountId,
        debit: line.debit ? String(line.debit) : "",
        credit: line.credit ? String(line.credit) : "",
        description: line.description ?? "",
        costCenterId: line.costCenterId ?? "",
      })),
    });
    setFormError(null);
    setEditorOpen(true);
  }, []);

  const updateLine = useCallback(
    (index: number, changes: Partial<LineDraft>) => {
      setDraft((current) => ({
        ...current,
        lines: current.lines.map((line, position) =>
          position === index ? { ...line, ...changes } : line,
        ),
      }));
    },
    [],
  );

  const addLine = useCallback(() => {
    setDraft((current) => ({
      ...current,
      lines: [...current.lines, emptyLine()],
    }));
  }, []);

  const removeLine = useCallback((index: number) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.filter((_, position) => position !== index),
    }));
  }, []);

  const draftTotals = useMemo(() => {
    const lines = draft.lines.filter((line) => line.accountId);
    return {
      debit: lines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0),
      credit: lines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0),
    };
  }, [draft.lines]);

  const handleSave = useCallback(async () => {
    const lines = draft.lines.filter((line) => line.accountId);
    if (lines.length < 2) {
      setFormError(t("contabilidad.journalEntries.noLines"));
      return;
    }
    const totalDebit = lines.reduce(
      (sum, line) => sum + (Number(line.debit) || 0),
      0,
    );
    const totalCredit = lines.reduce(
      (sum, line) => sum + (Number(line.credit) || 0),
      0,
    );
    if (totalDebit !== totalCredit) {
      setFormError(t("contabilidad.journalEntries.unbalanced"));
      return;
    }

    const request: CreateJournalEntryRequest = {
      description: draft.description,
      businessDate: draft.businessDate || null,
      status: draft.status,
      source: "Manual",
      lines: lines.map((line) => ({
        accountId: line.accountId,
        debit: Number(line.debit) || 0,
        credit: Number(line.credit) || 0,
        description: line.description || null,
        costCenterId: line.costCenterId || null,
      })),
    };

    try {
      if (editingEntry) {
        const update: UpdateJournalEntryRequest = {
          description: request.description,
          lines: request.lines,
          concurrencyToken: editingEntry.concurrencyToken,
          businessDate: request.businessDate,
          status: request.status,
        };
        await updateJournalEntry(editingEntry.id, update);
      } else {
        await createJournalEntry(request);
      }
      setEditorOpen(false);
      setFormError(null);
      fetchJournalEntries(pageNumber, ITEMS_PER_PAGE);
    } catch {
      // The store keeps the message the backend answered.
    }
  }, [
    createJournalEntry,
    draft,
    editingEntry,
    fetchJournalEntries,
    pageNumber,
    t,
    updateJournalEntry,
  ]);

  const handleConfirm = useCallback(async () => {
    await confirmDelete();
  }, [confirmDelete]);

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  const columns = [
    {
      key: "code",
      header: t("contabilidad.journalEntries.code"),
      render: (entry: JournalEntryDto) => entry.code,
    },
    {
      key: "businessDate",
      header: t("contabilidad.journalEntries.businessDate"),
      // The business date is a DateOnly: parsing it as a Date would move the day.
      render: (entry: JournalEntryDto) => entry.businessDate,
    },
    {
      key: "description",
      header: t("contabilidad.journalEntries.description"),
      render: (entry: JournalEntryDto) => entry.description,
    },
    {
      key: "status",
      header: t("contabilidad.journalEntries.status"),
      render: (entry: JournalEntryDto) => (
        <span
          className={`${styles.badge} ${styles[STATUS_CLASSES[entry.status]]}`}
        >
          {t(STATUS_LABELS[entry.status])}
        </span>
      ),
    },
    {
      key: "source",
      header: t("contabilidad.journalEntries.source"),
      render: (entry: JournalEntryDto) => t(SOURCE_LABELS[entry.source]),
    },
    {
      key: "lines",
      header: t("contabilidad.journalEntries.lines"),
      render: (entry: JournalEntryDto) => entry.lines.length,
    },
    {
      key: "actions",
      header: "",
      render: (entry: JournalEntryDto) =>
        canManageEntries ? (
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => openEditEntry(entry)}>
              {t("contabilidad.journalEntries.edit")}
            </Button>
            {entry.status !== "Reversed" && (
              <Button
                variant="secondary"
                onClick={() => {
                  setConfirmMode("reverse");
                  handleDelete(entry.id);
                }}
              >
                {t("contabilidad.journalEntries.reverse")}
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={() => {
                setConfirmMode("delete");
                handleDelete(entry.id);
              }}
            >
              {t("contabilidad.journalEntries.deleteEntry")}
            </Button>
          </div>
        ) : null,
    },
  ];

  const lineColumns = [
    {
      key: "accountId",
      header: t("contabilidad.journalEntries.account"),
      render: (line: JournalLineDto) => {
        const account = accountById.get(line.accountId);
        return account ? `${account.code} - ${account.name}` : line.accountId;
      },
    },
    {
      key: "debit",
      header: t("contabilidad.journalEntries.debit"),
      render: (line: JournalLineDto) => (
        <span className={styles.amount}>{money(line.debit)}</span>
      ),
    },
    {
      key: "credit",
      header: t("contabilidad.journalEntries.credit"),
      render: (line: JournalLineDto) => (
        <span className={styles.amount}>{money(line.credit)}</span>
      ),
    },
    {
      key: "description",
      header: t("contabilidad.journalEntries.description"),
      render: (line: JournalLineDto) => line.description ?? "-",
    },
    {
      key: "costCenterId",
      header: t("contabilidad.journalEntries.costCenter"),
      render: (line: JournalLineDto) => {
        const center = costCenterById.get(line.costCenterId ?? "");
        return center
          ? `${center.code} - ${center.name}`
          : t("contabilidad.journalEntries.noCostCenter");
      },
    },
  ];

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.journalEntries.title")}
        subtitle={t("contabilidad.journalEntries.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
        {canManageEntries && (
          <Button onClick={openNewEntry}>
            {t("contabilidad.journalEntries.new")}
          </Button>
        )}
      </PageHeader>

      {/* The modal shows the read errors inline: repeating them here would duplicate the message. */}
      {error && selectedId === null && (
        <p className={styles.error}>{error}</p>
      )}

      {!canReadEntries ? (
        <p className={styles.empty}>
          {t("contabilidad.journalEntries.noPermission")}
        </p>
      ) : loading && entries.length === 0 ? (
        <p className={styles.status}>{t("common.loading")}</p>
      ) : entries.length === 0 ? (
        <p className={styles.empty}>
          {t("contabilidad.journalEntries.empty")}
        </p>
      ) : (
        <Table
          data={entries}
          columns={columns}
          onEdit={handleOpenDetail}
          getEditAction={() => ({
            label: t("contabilidad.journalEntries.detail"),
            variant: "detail",
          })}
        />
      )}

      <Pagination pagination={getInfo(totalCount)} onPageChange={goToPage} />

      <Modal
        isOpen={selectedId !== null}
        onClose={() => setSelectedId(null)}
        size="lg"
        title={`${t("contabilidad.journalEntries.detail")}${
          selectedEntry ? ` #${selectedEntry.code}` : ""
        }`}
        subtitle={selectedEntry?.description}
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        {selectedEntry ? (
          <>
            <div className={styles.meta}>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>
                  {t("contabilidad.journalEntries.businessDate")}
                </span>
                <span>{selectedEntry.businessDate}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>
                  {t("contabilidad.journalEntries.status")}
                </span>
                <span>{t(STATUS_LABELS[selectedEntry.status])}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>
                  {t("contabilidad.journalEntries.source")}
                </span>
                <span>{t(SOURCE_LABELS[selectedEntry.source])}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>
                  {t("contabilidad.journalEntries.sourceCode")}
                </span>
                <span>{selectedEntry.sourceCode ?? "-"}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>
                  {t("contabilidad.journalEntries.createdAt")}
                </span>
                <span>{formatDateTime(selectedEntry.createdAt)}</span>
              </div>
            </div>
            <Table data={selectedEntry.lines} columns={lineColumns} />
          </>
        ) : error ? (
          <p className={styles.error}>{error}</p>
        ) : (
          <p className={styles.status}>{t("common.loading")}</p>
        )}
      </Modal>

      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        size="lg"
        title={
          editingEntry
            ? t("contabilidad.journalEntries.edit")
            : t("contabilidad.journalEntries.new")
        }
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        <div className={styles.form}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.journalEntries.description")}
            </span>
            <input
              className={styles.input}
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.journalEntries.businessDate")}
            </span>
            <input
              type="date"
              className={styles.input}
              value={draft.businessDate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  businessDate: event.target.value,
                }))
              }
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>
              {t("contabilidad.journalEntries.status")}
            </span>
            <select
              className={styles.input}
              value={draft.status}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  status: event.target.value as JournalEntryStatus,
                }))
              }
            >
              <option value="Draft">
                {t("contabilidad.journalEntries.statusDraft")}
              </option>
              <option value="Posted">
                {t("contabilidad.journalEntries.statusPosted")}
              </option>
            </select>
          </label>

          <div className={styles.lines}>
            {draft.lines.map((line, index) => (
              <div key={index} className={styles.line}>
                <SearchableSelect
                  id={`journal-account-${index}`}
                  label={t("contabilidad.journalEntries.account")}
                  placeholder={t("contabilidad.journalEntries.selectAccount")}
                  emptyLabel={t("contabilidad.journalEntries.noAccountsFound")}
                  options={accountOptions}
                  value={line.accountId}
                  onChange={(value) =>
                    updateLine(index, { accountId: value })
                  }
                />
                <input
                  type="number"
                  className={styles.input}
                  value={line.debit}
                  placeholder={t("contabilidad.journalEntries.debit")}
                  onChange={(event) =>
                    updateLine(index, { debit: event.target.value })
                  }
                />
                <input
                  type="number"
                  className={styles.input}
                  value={line.credit}
                  placeholder={t("contabilidad.journalEntries.credit")}
                  onChange={(event) =>
                    updateLine(index, { credit: event.target.value })
                  }
                />
                <input
                  className={styles.input}
                  value={line.description}
                  placeholder={t("contabilidad.journalEntries.description")}
                  onChange={(event) =>
                    updateLine(index, { description: event.target.value })
                  }
                />
                <select
                  className={styles.input}
                  aria-label={t("contabilidad.journalEntries.costCenter")}
                  value={line.costCenterId}
                  onChange={(event) =>
                    updateLine(index, { costCenterId: event.target.value })
                  }
                >
                  <option value="">
                    {t("contabilidad.journalEntries.noCostCenter")}
                  </option>
                  {costCenters.map((center) => (
                    <option key={center.id} value={center.id}>
                      {center.code} - {center.name}
                    </option>
                  ))}
                </select>
                <Button variant="secondary" onClick={() => removeLine(index)}>
                  {t("contabilidad.journalEntries.removeLine")}
                </Button>
              </div>
            ))}
            <Button variant="secondary" onClick={addLine}>
              {t("contabilidad.journalEntries.addLine")}
            </Button>
          </div>

          <div className={styles.totals}>
            <span>
              {t("contabilidad.journalEntries.totalDebit")}:{" "}
              {money(draftTotals.debit)}
            </span>
            <span>
              {t("contabilidad.journalEntries.totalCredit")}:{" "}
              {money(draftTotals.credit)}
            </span>
            <span
              className={
                draftTotals.debit === draftTotals.credit
                  ? styles.balanced
                  : styles.unbalanced
              }
            >
              {draftTotals.debit === draftTotals.credit
                ? t("contabilidad.journalEntries.balanced")
                : t("contabilidad.journalEntries.unbalanced")}
            </span>
          </div>

          {formError && <p className={styles.error}>{formError}</p>}

          <Button onClick={handleSave}>
            {t("common.saveChanges")}
          </Button>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onConfirm={handleConfirm}
        onCancel={cancelDelete}
        title={
          confirmMode === "reverse"
            ? t("contabilidad.journalEntries.reverseTitle")
            : t("contabilidad.journalEntries.deleteEntry")
        }
        message={
          confirmMode === "reverse"
            ? t("contabilidad.journalEntries.reverseSubtitle")
            : t("contabilidad.journalEntries.deleteConfirm")
        }
        confirmLabel={
          confirmMode === "reverse"
            ? t("contabilidad.journalEntries.reverse")
            : t("contabilidad.journalEntries.deleteEntry")
        }
        cancelLabel={t("common.cancel")}
      />
    </div>
  );
}
