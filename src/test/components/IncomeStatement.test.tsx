import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { IncomeStatement } from "../../pages/Contabilidad/IncomeStatement/IncomeStatement";
import { accountingReportsService } from "../../infrastructure/api/accountingReportsService";
import { useAccountingReportsStore } from "../../stores/accountingReportsStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { money } from "../../utils/currency";
import type { IncomeStatementDto } from "../../domain/types";

vi.mock("../../infrastructure/api/accountingReportsService", () => ({
  accountingReportsService: {
    getBalance: vi.fn(),
    getIncomeStatement: vi.fn(),
  },
}));

const service = vi.mocked(accountingReportsService);

const STATEMENT: IncomeStatementDto = {
  from: "2026-12-01",
  to: "2026-12-31",
  totalIncome: 8000,
  totalExpense: 3000,
  netResult: 5000,
  lines: [
    {
      accountId: "account-2",
      code: "4011",
      name: "Ventas",
      accountType: "Income",
      amount: 4000,
    },
  ],
};

const renderIncomeStatement = () =>
  render(
    <MemoryRouter>
      <IncomeStatement />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  // The permissions come from the API: the test says what the caller may do.
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useAccountingReportsStore.setState({
    balance: null,
    incomeStatement: null,
    loading: false,
    error: null,
  });
  service.getIncomeStatement.mockResolvedValue(STATEMENT);
});

describe("IncomeStatement", () => {
  it("loads the income statement through the accounting reports service", async () => {
    renderIncomeStatement();

    await waitFor(() => expect(service.getIncomeStatement).toHaveBeenCalled());
  });

  it("lists the lines of the statement and its totals", async () => {
    renderIncomeStatement();

    expect(await screen.findByText("4011")).toBeInTheDocument();
    expect(screen.getByText("Ventas")).toBeInTheDocument();
    expect(screen.getByText(money(4000))).toBeInTheDocument();
    expect(screen.getByText(money(8000))).toBeInTheDocument();
    expect(screen.getByText(money(5000))).toBeInTheDocument();
  });

  it("shows the empty state when the statement has no lines", async () => {
    service.getIncomeStatement.mockResolvedValue({ ...STATEMENT, lines: [] });
    renderIncomeStatement();

    expect(
      await screen.findByText(i18n.t("contabilidad.incomeStatement.empty")),
    ).toBeInTheDocument();
  });

  it("asks again for the statement with the range the user chose", async () => {
    renderIncomeStatement();
    await screen.findByText("4011");

    fireEvent.change(
      screen.getByLabelText(i18n.t("contabilidad.incomeStatement.from")),
      { target: { value: "2026-11-01" } },
    );
    fireEvent.change(
      screen.getByLabelText(i18n.t("contabilidad.incomeStatement.to")),
      { target: { value: "2026-11-30" } },
    );
    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.incomeStatement.apply"),
      }),
    );

    await waitFor(() =>
      expect(service.getIncomeStatement).toHaveBeenCalledWith(
        "2026-11-01",
        "2026-11-30",
      ),
    );
  });

  it("does not ask the service without the contabilidad read permission", async () => {
    usePermissionStore.setState({
      permissions: new Set<string>(),
      status: "ready",
    });
    renderIncomeStatement();

    expect(
      screen.getByText(i18n.t("permissions.noPermission")),
    ).toBeInTheDocument();
    expect(service.getIncomeStatement).not.toHaveBeenCalled();
  });
});
