import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { Periods } from "../../pages/Contabilidad/Periods/Periods";
import { accountingPeriodService } from "../../infrastructure/api/accountingPeriodService";
import { useAccountingPeriodStore } from "../../stores/accountingPeriodStore";
import { useAuthStore } from "../../stores/authStore";
import { usePermissionStore } from "../../stores/permissionStore";
import type { AccountingPeriodDto, PagedResult } from "../../domain/types";

vi.mock("../../infrastructure/api/accountingPeriodService", () => ({
  accountingPeriodService: {
    getAccountingPeriods: vi.fn(),
    createAccountingPeriod: vi.fn(),
    closeAccountingPeriod: vi.fn(),
    reopenAccountingPeriod: vi.fn(),
  },
}));

const service = vi.mocked(accountingPeriodService);

const OPEN_PERIOD: AccountingPeriodDto = {
  id: "period-1",
  from: "2026-11-01",
  to: "2026-11-30",
  status: "Open",
  closedAt: null,
  closedBy: null,
  closedEntryId: null,
  reopenedAt: null,
  reopenedBy: null,
  reopenReason: null,
  createdAt: "2026-11-01T10:00:00Z",
};

const CLOSED_PERIOD: AccountingPeriodDto = {
  ...OPEN_PERIOD,
  id: "period-2",
  from: "2026-10-01",
  to: "2026-10-31",
  status: "Closed",
  closedAt: "2026-11-02T10:00:00Z",
  closedEntryId: "je-9",
};

const ADMIN = {
  username: "admin",
  email: "admin@erp.com",
  fullName: "Admin",
  roles: ["admin"],
  companyId: "c1",
};

const paged = (
  items: AccountingPeriodDto[],
): PagedResult<AccountingPeriodDto> => ({
  items,
  rowCount: items.length,
  pageNumber: 1,
  pageSize: 10,
  pageCount: 1,
});

const renderPeriods = () =>
  render(
    <MemoryRouter>
      <Periods />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  // The permissions come from the API and the role from the session.
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useAuthStore.setState({ user: ADMIN });
  useAccountingPeriodStore.setState({
    periods: [],
    loading: false,
    error: null,
    totalCount: 0,
    pageCount: 0,
  });
  service.getAccountingPeriods.mockResolvedValue(paged([OPEN_PERIOD]));
  service.createAccountingPeriod.mockResolvedValue(OPEN_PERIOD);
  service.closeAccountingPeriod.mockResolvedValue({
    ...OPEN_PERIOD,
    status: "Closed",
  });
  service.reopenAccountingPeriod.mockResolvedValue(OPEN_PERIOD);
});

describe("Periods", () => {
  it("loads the periods through the accounting period service", async () => {
    renderPeriods();

    await waitFor(() =>
      expect(service.getAccountingPeriods).toHaveBeenCalled(),
    );
  });

  it("lists the periods returned by the service", async () => {
    renderPeriods();

    expect(await screen.findByText("2026-11-01")).toBeInTheDocument();
    expect(
      screen.getByText(i18n.t("contabilidad.periods.statusOpen")),
    ).toBeInTheDocument();
  });

  it("shows the empty state when there are no periods", async () => {
    service.getAccountingPeriods.mockResolvedValue(paged([]));
    renderPeriods();

    expect(
      await screen.findByText(i18n.t("contabilidad.periods.empty")),
    ).toBeInTheDocument();
  });

  it("creates a period with its range", async () => {
    renderPeriods();
    await screen.findByText("2026-11-01");

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.periods.new"),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(
      within(dialog).getByLabelText(i18n.t("contabilidad.periods.from")),
      { target: { value: "2026-12-01" } },
    );
    fireEvent.change(
      within(dialog).getByLabelText(i18n.t("contabilidad.periods.to")),
      { target: { value: "2026-12-31" } },
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: i18n.t("common.create") }),
    );

    await waitFor(() =>
      expect(service.createAccountingPeriod).toHaveBeenCalledWith({
        from: "2026-12-01",
        to: "2026-12-31",
      }),
    );
  });

  it("closes a period after the confirmation", async () => {
    renderPeriods();
    await screen.findByText("2026-11-01");

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.periods.close"),
      }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: i18n.t("contabilidad.periods.close"),
      }),
    );

    await waitFor(() =>
      expect(service.closeAccountingPeriod).toHaveBeenCalledWith("period-1"),
    );
  });

  it("asks for a reason before reopening a period", async () => {
    service.getAccountingPeriods.mockResolvedValue(paged([CLOSED_PERIOD]));
    renderPeriods();
    await screen.findByText("2026-10-01");

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.periods.reopen"),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: i18n.t("contabilidad.periods.reopen"),
      }),
    );

    expect(
      within(dialog).getByText(
        i18n.t("contabilidad.periods.reopenReasonRequired"),
      ),
    ).toBeInTheDocument();
    expect(service.reopenAccountingPeriod).not.toHaveBeenCalled();

    fireEvent.change(
      within(dialog).getByLabelText(i18n.t("contabilidad.periods.reopenReason")),
      { target: { value: "Cierre con error" } },
    );
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: i18n.t("contabilidad.periods.reopen"),
      }),
    );

    await waitFor(() =>
      expect(service.reopenAccountingPeriod).toHaveBeenCalledWith(
        "period-2",
        { reason: "Cierre con error" },
      ),
    );
  });

  it("does not ask the service without the contabilidad read permission", async () => {
    usePermissionStore.setState({
      permissions: new Set<string>(),
      status: "ready",
    });
    renderPeriods();

    expect(
      screen.getByText(i18n.t("permissions.noPermission")),
    ).toBeInTheDocument();
    expect(service.getAccountingPeriods).not.toHaveBeenCalled();
  });

  it("offers no write action to a role that cannot close periods", async () => {
    useAuthStore.setState({ user: { ...ADMIN, roles: ["contador"] } });
    renderPeriods();
    await screen.findByText("2026-11-01");

    expect(
      screen.queryByRole("button", {
        name: i18n.t("contabilidad.periods.close"),
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: i18n.t("contabilidad.periods.new"),
      }),
    ).not.toBeInTheDocument();
    expect(service.closeAccountingPeriod).not.toHaveBeenCalled();
  });
});
