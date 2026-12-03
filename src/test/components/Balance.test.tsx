import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { Balance } from "../../pages/Contabilidad/Balance/Balance";
import { accountingReportsService } from "../../infrastructure/api/accountingReportsService";
import { useAccountingReportsStore } from "../../stores/accountingReportsStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { money } from "../../utils/currency";
import type { BalanceDto } from "../../domain/types";

vi.mock("../../infrastructure/api/accountingReportsService", () => ({
  accountingReportsService: {
    getBalance: vi.fn(),
    getIncomeStatement: vi.fn(),
  },
}));

const service = vi.mocked(accountingReportsService);

const BALANCE: BalanceDto = {
  from: "2026-12-01",
  to: "2026-12-31",
  totalDebit: 4000,
  totalCredit: 4000,
  difference: 0,
  accounts: [
    {
      accountId: "account-1",
      code: "1101",
      name: "Caja",
      accountType: "Asset",
      debit: 1500,
      credit: 500,
      balance: 1000,
    },
  ],
};

const renderBalance = () =>
  render(
    <MemoryRouter>
      <Balance />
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
  service.getBalance.mockResolvedValue(BALANCE);
});

describe("Balance", () => {
  it("loads the balance through the accounting reports service", async () => {
    renderBalance();

    await waitFor(() => expect(service.getBalance).toHaveBeenCalled());
  });

  it("lists the accounts of the balance", async () => {
    renderBalance();

    expect(await screen.findByText("1101")).toBeInTheDocument();
    expect(screen.getByText("Caja")).toBeInTheDocument();
    expect(screen.getByText(money(1500))).toBeInTheDocument();
    expect(screen.getByText(money(1000))).toBeInTheDocument();
    // The same figure is the total debit and the total credit.
    expect(screen.getAllByText(money(4000))).toHaveLength(2);
  });

  it("shows the empty state when the balance has no accounts", async () => {
    service.getBalance.mockResolvedValue({ ...BALANCE, accounts: [] });
    renderBalance();

    expect(
      await screen.findByText(i18n.t("contabilidad.balance.empty")),
    ).toBeInTheDocument();
  });

  it("asks again for the balance with the range the user chose", async () => {
    renderBalance();
    await screen.findByText("1101");

    fireEvent.change(
      screen.getByLabelText(i18n.t("contabilidad.balance.from")),
      { target: { value: "2026-11-01" } },
    );
    fireEvent.change(screen.getByLabelText(i18n.t("contabilidad.balance.to")), {
      target: { value: "2026-11-30" },
    });
    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.balance.apply"),
      }),
    );

    await waitFor(() =>
      expect(service.getBalance).toHaveBeenCalledWith("2026-11-01", "2026-11-30"),
    );
  });

  it("does not ask the service without the contabilidad read permission", async () => {
    usePermissionStore.setState({
      permissions: new Set<string>(),
      status: "ready",
    });
    renderBalance();

    expect(
      screen.getByText(i18n.t("permissions.noPermission")),
    ).toBeInTheDocument();
    expect(service.getBalance).not.toHaveBeenCalled();
  });
});
