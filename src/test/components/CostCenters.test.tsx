import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { CostCenters } from "../../pages/Contabilidad/CostCenters/CostCenters";
import { costCenterService } from "../../infrastructure/api/costCenterService";
import { useCostCenterStore } from "../../stores/costCenterStore";
import { useAuthStore } from "../../stores/authStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { useUIStore } from "../../stores/uiStore";
import type { CostCenterDto, PagedResult } from "../../domain/types";

vi.mock("../../infrastructure/api/costCenterService", () => ({
  costCenterService: {
    getCostCenters: vi.fn(),
    getCostCenter: vi.fn(),
    createCostCenter: vi.fn(),
    updateCostCenter: vi.fn(),
    deleteCostCenter: vi.fn(),
  },
}));

const service = vi.mocked(costCenterService);

const SALES: CostCenterDto = {
  id: "cc-1",
  code: "CC-100",
  name: "Ventas",
  isActive: true,
  notes: null,
};

const ADMIN = {
  username: "admin",
  email: "admin@erp.com",
  fullName: "Admin",
  roles: ["admin"],
  companyId: "c1",
};

const paged = (items: CostCenterDto[]): PagedResult<CostCenterDto> => ({
  items,
  rowCount: items.length,
  pageNumber: 1,
  pageSize: 10,
  pageCount: 1,
});

const toasts: { message: string; type: string }[] = [];

const renderCostCenters = () =>
  render(
    <MemoryRouter>
      <CostCenters />
    </MemoryRouter>,
  );

const newCostCenterButton = () =>
  screen.getByRole("button", {
    name: new RegExp(i18n.t("contabilidad.costCenters.new"), "i"),
  });

const openCreateForm = async () => {
  await userEvent.click(newCostCenterButton());
};

const fillCodeAndName = async (code: string, name: string) => {
  await userEvent.type(
    screen.getByLabelText(
      new RegExp(i18n.t("contabilidad.costCenters.code"), "i"),
    ),
    code,
  );
  await userEvent.type(
    screen.getByLabelText(
      new RegExp(i18n.t("contabilidad.costCenters.name"), "i"),
    ),
    name,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  toasts.length = 0;
  useAuthStore.setState({ user: ADMIN });
  // The permissions come from the API: the test says what the caller may do.
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useUIStore.setState({
    addToast: (message: string, type: string) => {
      toasts.push({ message, type });
    },
  });
  useCostCenterStore.setState({
    costCenters: [],
    totalCount: 0,
    pageCount: 0,
    loading: false,
    error: null,
  });
  service.getCostCenters.mockResolvedValue(paged([]));
  service.getCostCenter.mockResolvedValue(SALES);
  service.createCostCenter.mockResolvedValue(SALES);
  service.updateCostCenter.mockResolvedValue(SALES);
  service.deleteCostCenter.mockResolvedValue(undefined);
});

describe("CostCenters", () => {
  it("loads the cost centers through the cost center service", async () => {
    renderCostCenters();

    await waitFor(() => expect(service.getCostCenters).toHaveBeenCalled());
    expect(service.getCostCenters).toHaveBeenCalledWith(1, 10);
  });

  it("lists the cost centers returned by the service", async () => {
    service.getCostCenters.mockResolvedValue(paged([SALES]));
    renderCostCenters();

    expect(await screen.findByText("CC-100")).toBeInTheDocument();
    expect(screen.getByText("Ventas")).toBeInTheDocument();
  });

  it("shows the empty state when there are no cost centers", async () => {
    service.getCostCenters.mockResolvedValue(paged([]));
    renderCostCenters();

    expect(
      await screen.findByText(i18n.t("contabilidad.costCenters.empty")),
    ).toBeInTheDocument();
  });

  it("creates a cost center with the values of the form", async () => {
    renderCostCenters();
    await openCreateForm();
    await fillCodeAndName("CC-200", "Administración");
    await userEvent.click(
      screen.getByRole("button", { name: i18n.t("common.create") }),
    );

    await waitFor(() =>
      expect(service.createCostCenter).toHaveBeenCalledWith({
        code: "CC-200",
        name: "Administración",
        isActive: true,
        notes: "",
      }),
    );
  });

  it("updates the cost center that is being edited", async () => {
    service.getCostCenters.mockResolvedValue(paged([SALES]));
    renderCostCenters();
    await screen.findByText("CC-100");

    await userEvent.click(screen.getAllByTitle("Editar")[0]);
    const nameInput = screen.getByLabelText(
      new RegExp(i18n.t("contabilidad.costCenters.name"), "i"),
    );
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Ventas nacionales");
    await userEvent.click(
      screen.getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    await waitFor(() =>
      expect(service.updateCostCenter).toHaveBeenCalledWith("cc-1", {
        code: "CC-100",
        name: "Ventas nacionales",
        isActive: true,
        notes: "",
      }),
    );
  });

  it("deletes the cost center after the confirmation", async () => {
    service.getCostCenters.mockResolvedValue(paged([SALES]));
    renderCostCenters();
    await screen.findByText("CC-100");

    await userEvent.click(screen.getAllByTitle("Eliminar")[0]);
    await userEvent.click(
      screen.getByRole("button", { name: i18n.t("common.confirmDeleteAction") }),
    );

    await waitFor(() =>
      expect(service.deleteCostCenter).toHaveBeenCalledWith("cc-1"),
    );
    await waitFor(() =>
      expect(toasts).toContainEqual({
        message: i18n.t("contabilidad.costCenters.deleted"),
        type: "success",
      }),
    );
  });

  it("does not ask the service without the contabilidad read permission", async () => {
    usePermissionStore.setState({
      permissions: new Set<string>(),
      status: "ready",
    });
    renderCostCenters();

    expect(
      screen.getByText(i18n.t("permissions.noPermission")),
    ).toBeInTheDocument();
    expect(service.getCostCenters).not.toHaveBeenCalled();
  });

  it("hides every write action for the contador role", async () => {
    useAuthStore.setState({ user: { ...ADMIN, roles: ["contador"] } });
    service.getCostCenters.mockResolvedValue(paged([SALES]));
    renderCostCenters();
    await screen.findByText("CC-100");

    expect(
      screen.queryByRole("button", {
        name: new RegExp(i18n.t("contabilidad.costCenters.new"), "i"),
      }),
    ).toBeNull();
    expect(screen.queryAllByTitle("Editar")).toHaveLength(0);
    expect(screen.queryAllByTitle("Eliminar")).toHaveLength(0);
    expect(service.createCostCenter).not.toHaveBeenCalled();
    expect(service.updateCostCenter).not.toHaveBeenCalled();
    expect(service.deleteCostCenter).not.toHaveBeenCalled();
  });

  it("does not ask the service for the contador role without the read permission", async () => {
    useAuthStore.setState({ user: { ...ADMIN, roles: ["contador"] } });
    usePermissionStore.setState({
      permissions: new Set<string>(),
      status: "ready",
    });
    renderCostCenters();

    expect(service.getCostCenters).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", {
        name: new RegExp(i18n.t("contabilidad.costCenters.new"), "i"),
      }),
    ).toBeNull();
  });

  it("shows the write actions for an admin", async () => {
    service.getCostCenters.mockResolvedValue(paged([SALES]));
    renderCostCenters();
    await screen.findByText("CC-100");

    expect(newCostCenterButton()).toBeInTheDocument();
    expect(screen.getAllByTitle("Editar")).toHaveLength(1);
    expect(screen.getAllByTitle("Eliminar")).toHaveLength(1);
  });
});
