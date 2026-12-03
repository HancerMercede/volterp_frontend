import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { JournalEntries } from "../../pages/Contabilidad/JournalEntries/JournalEntries";
import { journalEntryService } from "../../infrastructure/api/journalEntryService";
import { accountService } from "../../infrastructure/api/accountService";
import { costCenterService } from "../../infrastructure/api/costCenterService";
import { useJournalEntryStore } from "../../stores/journalEntryStore";
import { useAccountStore } from "../../stores/accountStore";
import { useCostCenterStore } from "../../stores/costCenterStore";
import { useAuthStore } from "../../stores/authStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { money } from "../../utils/currency";
import type {
  AccountDto,
  CostCenterDto,
  JournalEntryDto,
  PagedResult,
} from "../../domain/types";

vi.mock("../../infrastructure/api/journalEntryService", () => ({
  journalEntryService: {
    getJournalEntries: vi.fn(),
    getJournalEntry: vi.fn(),
    createJournalEntry: vi.fn(),
    updateJournalEntry: vi.fn(),
    deleteJournalEntry: vi.fn(),
    reverseJournalEntry: vi.fn(),
  },
}));

// The page reads the account and the cost center catalogs to show their codes
// and names: without these mocks the test would hit the real API and its 401
// would log the session out in the middle of the next test.
vi.mock("../../infrastructure/api/accountService", () => ({
  accountService: {
    getAccounts: vi.fn(),
    getAccountById: vi.fn(),
    createAccount: vi.fn(),
    updateAccount: vi.fn(),
    deleteAccount: vi.fn(),
  },
}));

vi.mock("../../infrastructure/api/costCenterService", () => ({
  costCenterService: {
    getCostCenters: vi.fn(),
    getCostCenter: vi.fn(),
    createCostCenter: vi.fn(),
    updateCostCenter: vi.fn(),
    deleteCostCenter: vi.fn(),
  },
}));

const service = vi.mocked(journalEntryService);

const ENTRY: JournalEntryDto = {
  id: "je-1",
  code: "JE-0001",
  businessDate: "2026-12-03",
  description: "Venta de mercadería",
  status: "Posted",
  source: "Sale",
  sourceId: "sale-1",
  sourceCode: "INV-0001",
  concurrencyToken: "token-1",
  reversesEntryId: null,
  createdAt: "2026-12-03T14:22:10Z",
  createdBy: "admin",
  lines: [
    {
      id: "line-1",
      accountId: "account-1",
      debit: 1500,
      credit: 0,
      description: "Cobro de la venta",
      costCenterId: null,
    },
    {
      id: "line-2",
      accountId: "account-1",
      debit: 0,
      credit: 1500,
      description: "Venta de mercadería",
      costCenterId: "cc-1",
    },
  ],
};

const ADMIN = {
  username: "admin",
  email: "admin@erp.com",
  fullName: "Admin",
  roles: ["admin"],
  companyId: "c1",
};

const ACCOUNT: AccountDto = {
  id: "account-1",
  code: "1101",
  name: "Caja",
  accountType: "Asset",
  parentId: null,
  isPostable: true,
  isActive: true,
  notes: null,
};

const COST_CENTER: CostCenterDto = {
  id: "cc-1",
  code: "CC-100",
  name: "Ventas",
  isActive: true,
  notes: null,
};

const paged = (
  items: JournalEntryDto[],
  rowCount: number = items.length,
  pageCount: number = 1,
): PagedResult<JournalEntryDto> => ({
  items,
  rowCount,
  pageNumber: 1,
  pageSize: 10,
  pageCount,
});

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const renderJournalEntries = () =>
  render(
    <MemoryRouter>
      <JournalEntries />
    </MemoryRouter>,
  );

const detailButton = () =>
  screen.getByTitle(i18n.t("contabilidad.journalEntries.detail"));

beforeEach(() => {
  vi.clearAllMocks();
  // The permissions come from the API: the test says what the caller may do.
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useAuthStore.setState({ user: ADMIN });
  useAccountStore.setState({
    accounts: [ACCOUNT],
    loading: false,
    error: null,
    totalCount: 1,
    pageCount: 1,
  });
  useCostCenterStore.setState({
    costCenters: [COST_CENTER],
    loading: false,
    error: null,
    totalCount: 1,
    pageCount: 1,
  });
  useJournalEntryStore.setState({
    entries: [],
    loading: false,
    error: null,
    totalCount: 0,
    pageCount: 0,
    selectedEntry: null,
  });
  service.getJournalEntries.mockResolvedValue(paged([]));
  service.getJournalEntry.mockResolvedValue(ENTRY);
  service.createJournalEntry.mockResolvedValue(ENTRY);
  service.updateJournalEntry.mockResolvedValue(ENTRY);
  service.reverseJournalEntry.mockResolvedValue(ENTRY);
  service.deleteJournalEntry.mockResolvedValue(undefined);
  vi.mocked(accountService).getAccounts.mockResolvedValue({
    items: [ACCOUNT],
    rowCount: 1,
    pageNumber: 1,
    pageSize: 200,
    pageCount: 1,
  });
  vi.mocked(costCenterService).getCostCenters.mockResolvedValue({
    items: [COST_CENTER],
    rowCount: 1,
    pageNumber: 1,
    pageSize: 200,
    pageCount: 1,
  });
});

describe("JournalEntries", () => {
  it("loads the journal through the journal entry service", async () => {
    renderJournalEntries();

    await waitFor(() => expect(service.getJournalEntries).toHaveBeenCalled());
    expect(service.getJournalEntries).toHaveBeenCalledWith(1, 10);
  });

  it("lists the entries returned by the service", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();

    expect(await screen.findByText("JE-0001")).toBeInTheDocument();
    expect(screen.getByText("Venta de mercadería")).toBeInTheDocument();
    expect(screen.getByText("2026-12-03")).toBeInTheDocument();
  });

  it("asks the service for the page the user chose", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY], 25, 3));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(screen.getByRole("button", { name: "2" }));

    await waitFor(() =>
      expect(service.getJournalEntries).toHaveBeenCalledWith(2, 10),
    );
  });

  it("shows the empty state when there are no entries", async () => {
    service.getJournalEntries.mockResolvedValue(paged([]));
    renderJournalEntries();

    expect(
      await screen.findByText(i18n.t("contabilidad.journalEntries.empty")),
    ).toBeInTheDocument();
  });

  it("shows the lines of the chosen entry", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(detailButton());

    const dialog = await screen.findByRole("dialog");
    expect(service.getJournalEntry).toHaveBeenCalledWith("je-1");
    expect(
      await within(dialog).findByText("Cobro de la venta"),
    ).toBeInTheDocument();
    // The same figure is the debit of the first line and the credit of the second.
    expect(within(dialog).getAllByText(money(1500))).toHaveLength(2);
    expect(
      within(dialog).getByText(
        i18n.t("contabilidad.journalEntries.noCostCenter"),
      ),
    ).toBeInTheDocument();
  });

  it("does not ask the service without the contabilidad read permission", async () => {
    usePermissionStore.setState({
      permissions: new Set<string>(),
      status: "ready",
    });
    renderJournalEntries();

    expect(
      screen.getByText(i18n.t("contabilidad.journalEntries.noPermission")),
    ).toBeInTheDocument();
    expect(service.getJournalEntries).not.toHaveBeenCalled();
    expect(service.getJournalEntry).not.toHaveBeenCalled();
  });

  it("creates a manual entry with its lines", async () => {
    renderJournalEntries();

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.new"),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.journalEntries.description"),
      ),
      "Ajuste de prueba",
    );
    const pickers = within(dialog).getAllByRole("combobox", {
      name: i18n.t("contabilidad.journalEntries.account"),
    });
    await userEvent.click(pickers[0]);
    await userEvent.click(screen.getByRole("button", { name: /1101 - Caja/ }));
    await userEvent.click(pickers[1]);
    await userEvent.click(screen.getByRole("button", { name: /1101 - Caja/ }));
    const debits = within(dialog).getAllByPlaceholderText(
      i18n.t("contabilidad.journalEntries.debit"),
    );
    const credits = within(dialog).getAllByPlaceholderText(
      i18n.t("contabilidad.journalEntries.credit"),
    );
    await userEvent.type(debits[0], "100");
    await userEvent.type(credits[1], "100");
    await userEvent.click(
      within(dialog).getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    await waitFor(() =>
      expect(service.createJournalEntry).toHaveBeenCalledWith({
        description: "Ajuste de prueba",
        businessDate: today(),
        status: "Draft",
        source: "Manual",
        lines: [
          {
            accountId: "account-1",
            debit: 100,
            credit: 0,
            description: null,
            costCenterId: null,
          },
          {
            accountId: "account-1",
            debit: 0,
            credit: 100,
            description: null,
            costCenterId: null,
          },
        ],
      }),
    );
  });

  it("warns when the entry does not balance", async () => {
    renderJournalEntries();

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.new"),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    const pickers = within(dialog).getAllByRole("combobox", {
      name: i18n.t("contabilidad.journalEntries.account"),
    });
    await userEvent.click(pickers[0]);
    await userEvent.click(screen.getByRole("button", { name: /1101 - Caja/ }));
    await userEvent.type(
      within(dialog).getAllByPlaceholderText(
        i18n.t("contabilidad.journalEntries.debit"),
      )[0],
      "100",
    );

    expect(
      within(dialog).getByText(i18n.t("contabilidad.journalEntries.unbalanced")),
    ).toBeInTheDocument();
  });

  it("updates an entry with its concurrency token", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.edit"),
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    await waitFor(() =>
      expect(service.updateJournalEntry).toHaveBeenCalledWith("je-1", {
        description: "Venta de mercadería",
        lines: [
          {
            accountId: "account-1",
            debit: 1500,
            credit: 0,
            description: "Cobro de la venta",
            costCenterId: null,
          },
          {
            accountId: "account-1",
            debit: 0,
            credit: 1500,
            description: "Venta de mercadería",
            costCenterId: "cc-1",
          },
        ],
        concurrencyToken: "token-1",
        businessDate: "2026-12-03",
        status: "Posted",
      }),
    );
  });

  it("deletes an entry after the confirmation", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.deleteEntry"),
      }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.deleteEntry"),
      }),
    );

    await waitFor(() =>
      expect(service.deleteJournalEntry).toHaveBeenCalledWith("je-1"),
    );
  });

  it("reverses an entry after the confirmation", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.reverse"),
      }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: i18n.t("contabilidad.journalEntries.reverse"),
      }),
    );

    await waitFor(() =>
      expect(service.reverseJournalEntry).toHaveBeenCalledWith("je-1"),
    );
  });

  it("shows the account code instead of its id in the lines", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(detailButton());

    const dialog = await screen.findByRole("dialog");
    expect(
      (await within(dialog).findAllByText("1101 - Caja")).length,
    ).toBe(2);
    expect(within(dialog).queryByText("account-1")).not.toBeInTheDocument();
  });

  it("shows the cost center name in the lines", async () => {
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    service.getJournalEntry.mockResolvedValue(ENTRY);
    renderJournalEntries();
    await screen.findByText("JE-0001");

    await userEvent.click(detailButton());

    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("CC-100 - Ventas"),
    ).toBeInTheDocument();
  });

  it("offers no write action to a role that cannot write", async () => {
    useAuthStore.setState({ user: { ...ADMIN, roles: ["contador"] } });
    service.getJournalEntries.mockResolvedValue(paged([ENTRY]));
    renderJournalEntries();
    await screen.findByText("JE-0001");

    expect(
      screen.queryByRole("button", {
        name: i18n.t("contabilidad.journalEntries.new"),
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: i18n.t("contabilidad.journalEntries.edit"),
      }),
    ).not.toBeInTheDocument();
    expect(service.createJournalEntry).not.toHaveBeenCalled();
    expect(service.updateJournalEntry).not.toHaveBeenCalled();
  });
});
