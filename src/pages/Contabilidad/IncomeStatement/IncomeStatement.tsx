import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button, PageHeader, Table } from "../../../components/UI";
import { usePermission } from "../../../hooks/usePermission";
import { useAccountingReportsStore } from "../../../stores/accountingReportsStore";
import { money } from "../../../utils/currency";
import type { AccountType, IncomeStatementLineDto } from "../../../domain/types";
import styles from "./IncomeStatement.module.css";

type IncomeStatementRow = IncomeStatementLineDto & { id: string };

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  Asset: "contabilidad.incomeStatement.typeAsset",
  Liability: "contabilidad.incomeStatement.typeLiability",
  Equity: "contabilidad.incomeStatement.typeEquity",
  Income: "contabilidad.incomeStatement.typeIncome",
  Expense: "contabilidad.incomeStatement.typeExpense",
};

export function IncomeStatement() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead } = usePermission();
  const {
    incomeStatement,
    loading,
    error,
    fetchIncomeStatement,
  } = useAccountingReportsStore();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const canReadStatement = canRead("contabilidad");

  useEffect(() => {
    if (!canReadStatement) return;
    fetchIncomeStatement();
  }, [canReadStatement, fetchIncomeStatement]);

  const handleApply = useCallback(() => {
    fetchIncomeStatement(from || undefined, to || undefined);
  }, [fetchIncomeStatement, from, to]);

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  const rows: IncomeStatementRow[] = (incomeStatement?.lines ?? []).map(
    (line) => ({ ...line, id: line.accountId }),
  );

  const columns = [
    {
      key: "code",
      header: t("contabilidad.incomeStatement.code"),
      render: (row: IncomeStatementRow) => row.code,
    },
    {
      key: "name",
      header: t("contabilidad.incomeStatement.name"),
      render: (row: IncomeStatementRow) => row.name,
    },
    {
      key: "accountType",
      header: t("contabilidad.incomeStatement.type"),
      render: (row: IncomeStatementRow) =>
        t(ACCOUNT_TYPE_LABELS[row.accountType]),
    },
    {
      key: "amount",
      header: t("contabilidad.incomeStatement.amount"),
      render: (row: IncomeStatementRow) => (
        <span className={styles.amount}>{money(row.amount)}</span>
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.incomeStatement.title")}
        subtitle={t("contabilidad.incomeStatement.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
      </PageHeader>

      {!canReadStatement ? (
        <p className={styles.empty}>{t("permissions.noPermission")}</p>
      ) : (
        <>
          <div className={styles.filters}>
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>
                {t("contabilidad.incomeStatement.from")}
              </span>
              <input
                type="date"
                className={styles.filter}
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>
                {t("contabilidad.incomeStatement.to")}
              </span>
              <input
                type="date"
                className={styles.filter}
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
            <Button variant="secondary" onClick={handleApply}>
              {t("contabilidad.incomeStatement.apply")}
            </Button>
          </div>

          {error && <p className={styles.error}>{error}</p>}

          {loading && !incomeStatement ? (
            <p className={styles.status}>{t("common.loading")}</p>
          ) : rows.length === 0 ? (
            <p className={styles.empty}>
              {t("contabilidad.incomeStatement.empty")}
            </p>
          ) : (
            <>
              <div className={styles.summaryCards}>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>
                    {t("contabilidad.incomeStatement.income")}
                  </span>
                  <span className={styles.cardValue}>
                    {money(incomeStatement?.totalIncome ?? 0)}
                  </span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>
                    {t("contabilidad.incomeStatement.expense")}
                  </span>
                  <span className={styles.cardValue}>
                    {money(incomeStatement?.totalExpense ?? 0)}
                  </span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>
                    {t("contabilidad.incomeStatement.net")}
                  </span>
                  <span className={styles.cardValue}>
                    {money(incomeStatement?.netResult ?? 0)}
                  </span>
                </div>
              </div>
              <Table data={rows} columns={columns} />
            </>
          )}
        </>
      )}
    </div>
  );
}
