import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button, PageHeader, Table } from "../../../components/UI";
import { usePermission } from "../../../hooks/usePermission";
import { useAccountingReportsStore } from "../../../stores/accountingReportsStore";
import { money } from "../../../utils/currency";
import type { AccountBalanceDto, AccountType } from "../../../domain/types";
import styles from "./Balance.module.css";

type BalanceRow = AccountBalanceDto & { id: string };

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  Asset: "contabilidad.balance.typeAsset",
  Liability: "contabilidad.balance.typeLiability",
  Equity: "contabilidad.balance.typeEquity",
  Income: "contabilidad.balance.typeIncome",
  Expense: "contabilidad.balance.typeExpense",
};

export function Balance() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead } = usePermission();
  const { balance, loading, error, fetchBalance } = useAccountingReportsStore();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const canReadBalance = canRead("contabilidad");

  useEffect(() => {
    if (!canReadBalance) return;
    fetchBalance();
  }, [canReadBalance, fetchBalance]);

  const handleApply = useCallback(() => {
    fetchBalance(from || undefined, to || undefined);
  }, [fetchBalance, from, to]);

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  const rows: BalanceRow[] = (balance?.accounts ?? []).map((account) => ({
    ...account,
    id: account.accountId,
  }));

  const columns = [
    {
      key: "code",
      header: t("contabilidad.balance.code"),
      render: (row: BalanceRow) => row.code,
    },
    {
      key: "name",
      header: t("contabilidad.balance.name"),
      render: (row: BalanceRow) => row.name,
    },
    {
      key: "accountType",
      header: t("contabilidad.balance.type"),
      render: (row: BalanceRow) => t(ACCOUNT_TYPE_LABELS[row.accountType]),
    },
    {
      key: "debit",
      header: t("contabilidad.balance.debit"),
      render: (row: BalanceRow) => (
        <span className={styles.amount}>{money(row.debit)}</span>
      ),
    },
    {
      key: "credit",
      header: t("contabilidad.balance.credit"),
      render: (row: BalanceRow) => (
        <span className={styles.amount}>{money(row.credit)}</span>
      ),
    },
    {
      key: "balance",
      header: t("contabilidad.balance.balance"),
      render: (row: BalanceRow) => (
        <span className={styles.amount}>{money(row.balance)}</span>
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.balance.title")}
        subtitle={t("contabilidad.balance.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
      </PageHeader>

      {!canReadBalance ? (
        <p className={styles.empty}>{t("permissions.noPermission")}</p>
      ) : (
        <>
          <div className={styles.filters}>
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>
                {t("contabilidad.balance.from")}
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
                {t("contabilidad.balance.to")}
              </span>
              <input
                type="date"
                className={styles.filter}
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
            <Button variant="secondary" onClick={handleApply}>
              {t("contabilidad.balance.apply")}
            </Button>
          </div>

          {error && <p className={styles.error}>{error}</p>}

          {loading && !balance ? (
            <p className={styles.status}>{t("common.loading")}</p>
          ) : rows.length === 0 ? (
            <p className={styles.empty}>{t("contabilidad.balance.empty")}</p>
          ) : (
            <>
              <div className={styles.summaryCards}>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>
                    {t("contabilidad.balance.totalDebit")}
                  </span>
                  <span className={styles.cardValue}>
                    {money(balance?.totalDebit ?? 0)}
                  </span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>
                    {t("contabilidad.balance.totalCredit")}
                  </span>
                  <span className={styles.cardValue}>
                    {money(balance?.totalCredit ?? 0)}
                  </span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>
                    {t("contabilidad.balance.difference")}
                  </span>
                  <span className={styles.cardValue}>
                    {money(balance?.difference ?? 0)}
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
