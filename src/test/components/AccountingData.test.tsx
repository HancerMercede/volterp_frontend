import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { AccountingData } from "../../pages/Contabilidad/AccountingData/AccountingData";
import { Compras } from "../../pages/Compras/Compras";
import { purchaseService } from "../../infrastructure/api/purchaseService";
import { saleService } from "../../infrastructure/api/saleService";
import { useAccountingDataStore } from "../../stores/accountingDataStore";
import { useAuthStore } from "../../stores/authStore";
import { useCompraStore } from "../../stores/compraStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { useProductoStore } from "../../stores/productoStore";
import { useProveedorStore } from "../../stores/proveedorStore";
import { useUIStore } from "../../stores/uiStore";
import type { PagedResult, PurchaseDto, SaleDto } from "../../domain/types";

vi.mock("../../infrastructure/api/saleService", () => ({
  saleService: {
    getSales: vi.fn(),
    getSale: vi.fn(),
    updateSale: vi.fn(),
  },
}));

vi.mock("../../infrastructure/api/purchaseService", () => ({
  purchaseService: {
    getPurchases: vi.fn(),
    getPurchase: vi.fn(),
    updatePurchase: vi.fn(),
  },
}));

const sales = vi.mocked(saleService);
const purchases = vi.mocked(purchaseService);

const SALE: SaleDto = {
  id: "s-1",
  code: "VTA-001",
  companyId: "c1",
  clienteId: "cl-1",
  clienteName: "Distribuidora Aurora",
  status: "Pending",
  total: 1500,
  notes: null,
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: null,
  items: [],
  paymentMethod: 17,
  incomeType: 1,
  annulmentType: null,
  annulmentDate: null,
};

const PURCHASE: PurchaseDto = {
  id: "p-1",
  code: "COM-001",
  supplierId: "pr-1",
  supplierName: "Distribuidora Aurora",
  status: "Completed",
  total: 3200,
  notes: null,
  createdAt: "2026-11-02T10:00:00Z",
  updatedAt: null,
  items: [
    {
      id: "i-1",
      productId: "pd-1",
      productName: "Leche entera",
      productCode: "PRD-001",
      quantity: 2,
      unitPrice: 32,
      subtotal: 64,
    },
  ],
  supplierTaxId: "1-01-23456-3",
  ncf: "B0100000001",
  modifiedNcf: null,
  paymentDate: "2026-11-05",
  paymentMethod: 2,
  purchaseKind: 9,
};

const ADMIN = {
  username: "admin",
  email: "admin@erp.com",
  fullName: "Admin",
  roles: ["admin"],
  companyId: "c1",
};

const paged = <T,>(items: T[]): PagedResult<T> => ({
  items,
  rowCount: items.length,
  pageNumber: 1,
  pageSize: 10,
  pageCount: 1,
});

const renderAccountingData = () =>
  render(
    <MemoryRouter>
      <AccountingData />
    </MemoryRouter>,
  );

const openSection = async (labelKey: string) => {
  await userEvent.click(screen.getByRole("button", { name: i18n.t(labelKey) }));
};

const openEditor = async () => {
  await userEvent.click(
    screen.getByRole("button", {
      name: i18n.t("contabilidad.accountingData.correct"),
    }),
  );
  return screen.findByRole("dialog");
};

beforeEach(() => {
  vi.clearAllMocks();
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useAuthStore.setState({ user: ADMIN });
  useUIStore.setState({ addToast: vi.fn() });
  useAccountingDataStore.setState({
    sales: [],
    salesTotalCount: 0,
    salesLoading: false,
    purchases: [],
    purchasesTotalCount: 0,
    purchasesLoading: false,
    error: null,
  });
  sales.getSales.mockResolvedValue(paged([SALE]));
  sales.updateSale.mockResolvedValue(SALE);
  purchases.getPurchases.mockResolvedValue(paged([PURCHASE]));
  purchases.updatePurchase.mockResolvedValue(PURCHASE);
});

describe("AccountingData", () => {
  it("loads the sales of the accounting module", async () => {
    renderAccountingData();

    await waitFor(() => expect(sales.getSales).toHaveBeenCalled());
  });

  it("shows the accounting facts of a sale with the labels of the format", async () => {
    renderAccountingData();

    expect(
      await screen.findByText(
        i18n.t("contabilidad.accountingData.salePaymentCash"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.accountingData.saleIncomeOperating"),
      ),
    ).toBeInTheDocument();
  });

  it("shows the accounting facts of a purchase with the labels of the format", async () => {
    renderAccountingData();
    await screen.findByText(
      i18n.t("contabilidad.accountingData.salePaymentCash"),
    );

    await openSection("contabilidad.accountingData.purchasesSection");

    expect(await screen.findByText("B0100000001")).toBeInTheDocument();
    expect(screen.getByText("2026-11-05")).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.accountingData.purchasePaymentCheque"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        i18n.t("contabilidad.accountingData.purchaseKindCostOfSale"),
      ),
    ).toBeInTheDocument();
  });

  it("sends the form of payment and the type of income the accountant chose", async () => {
    renderAccountingData();
    await screen.findByText(
      i18n.t("contabilidad.accountingData.salePaymentCash"),
    );

    const dialog = await openEditor();
    await userEvent.selectOptions(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.accountingData.paymentMethod"),
      ),
      "18",
    );
    await userEvent.selectOptions(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.accountingData.incomeType"),
      ),
      "2",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    await waitFor(() =>
      expect(sales.updateSale).toHaveBeenCalledWith(
        "s-1",
        expect.objectContaining({ paymentMethod: 18, incomeType: 2 }),
      ),
    );
  });

  it("sends the facts of a purchase and the good or service of each line", async () => {
    renderAccountingData();
    await screen.findByText(
      i18n.t("contabilidad.accountingData.salePaymentCash"),
    );
    await openSection("contabilidad.accountingData.purchasesSection");
    await screen.findByText("B0100000001");

    const dialog = await openEditor();
    fireEvent.change(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.accountingData.ncf"),
      ),
      { target: { value: "B0100000002" } },
    );
    fireEvent.change(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.accountingData.paymentDate"),
      ),
      { target: { value: "2026-11-09" } },
    );
    await userEvent.selectOptions(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.accountingData.paymentMethod"),
      ),
      "1",
    );
    await userEvent.selectOptions(
      within(dialog).getByLabelText(
        i18n.t("contabilidad.accountingData.purchaseKind"),
      ),
      "9",
    );
    await userEvent.selectOptions(
      within(dialog).getByLabelText(
        `${i18n.t("contabilidad.accountingData.supplyKind")} Leche entera`,
      ),
      "2",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    await waitFor(() =>
      expect(purchases.updatePurchase).toHaveBeenCalledWith(
        "p-1",
        expect.objectContaining({
          ncf: "B0100000002",
          paymentDate: "2026-11-09",
          paymentMethod: 1,
          purchaseKind: 9,
          items: [expect.objectContaining({ supplyKind: 2 })],
        }),
      ),
    );
  });

  it("shows a line that does not say what it is as a good", async () => {
    renderAccountingData();
    await screen.findByText(
      i18n.t("contabilidad.accountingData.salePaymentCash"),
    );
    await openSection("contabilidad.accountingData.purchasesSection");
    await screen.findByText("B0100000001");

    const dialog = await openEditor();

    expect(
      within(dialog).getByLabelText(
        `${i18n.t("contabilidad.accountingData.supplyKind")} Leche entera`,
      ),
    ).toHaveValue("1");
  });

  it("offers no correction of a completed sale, the backend does not update it", async () => {
    sales.getSales.mockResolvedValue(paged([{ ...SALE, status: "Completed" }]));
    renderAccountingData();

    await screen.findByText(
      i18n.t("contabilidad.accountingData.salePaymentCash"),
    );

    expect(
      screen.queryByRole("button", {
        name: i18n.t("contabilidad.accountingData.correct"),
      }),
    ).not.toBeInTheDocument();
  });

  it("does not ask for the accounting facts in the purchase form", async () => {
    useCompraStore.setState({
      compras: [],
      totalCount: 0,
      pageCount: 0,
      loading: false,
      error: null,
      fetchCompras: vi.fn(),
      addCompra: vi.fn(),
      updateCompra: vi.fn(),
      deleteCompra: vi.fn(),
    });
    useProveedorStore.setState({ proveedores: [], fetchProveedores: vi.fn() });
    useProductoStore.setState({ productos: [], fetchProductos: vi.fn() });

    render(<Compras />);
    await userEvent.click(
      screen.getByRole("button", {
        name: new RegExp(i18n.t("compras.newPurchase"), "i"),
      }),
    );

    expect(
      screen.queryByLabelText(i18n.t("contabilidad.accountingData.ncf")),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(i18n.t("contabilidad.accountingData.paymentMethod")),
    ).not.toBeInTheDocument();
  });
});
