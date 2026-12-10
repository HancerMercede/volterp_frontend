import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { Proveedores } from "../../pages/Proveedores/Proveedores";
import { useProveedorStore } from "../../stores/proveedorStore";
import { useUIStore } from "../../stores/uiStore";
import type { SupplierDto } from "../../domain/types";

const PROVEEDOR: SupplierDto = {
  id: "pr-1",
  code: "PRV-001",
  name: "Distribuidora Aurora",
  email: "compras@aurora.do",
  phone: "809-000-0000",
  address: "Calle Duarte 45",
  category: "General",
  contactPerson: "Ana Reyes",
  taxId: "1-01-23456-3",
  isActive: true,
  imageUrl: null,
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: null,
};

const PROVEEDOR_SIN_RNC: SupplierDto = {
  ...PROVEEDOR,
  id: "pr-2",
  code: "PRV-002",
  name: "Colmado La Esquina",
  taxId: null,
};

beforeEach(() => {
  useUIStore.setState({ addToast: vi.fn() });
  useProveedorStore.setState({
    proveedores: [PROVEEDOR],
    loading: false,
    error: null,
    totalCount: 1,
    pageCount: 1,
    fetchProveedores: vi.fn(),
    addProveedor: vi.fn(),
    updateProveedor: vi.fn(),
    deleteProveedor: vi.fn(),
    clearError: vi.fn(),
  });
});

const openForm = async () => {
  await userEvent.click(
    screen.getByRole("button", {
      name: new RegExp(i18n.t("proveedores.newProvider"), "i"),
    }),
  );
};

const taxIdInput = () =>
  screen.getByLabelText(new RegExp(i18n.t("proveedores.supplierTaxId"), "i"));

const fillRequiredFields = async () => {
  await userEvent.type(
    screen.getByLabelText(new RegExp(i18n.t("common.name"), "i")),
    "Distribuidora Aurora",
  );
  await userEvent.type(
    screen.getByLabelText(new RegExp(i18n.t("common.email"), "i")),
    "compras@aurora.do",
  );
  await userEvent.type(
    screen.getByLabelText(new RegExp(i18n.t("common.phone"), "i")),
    "809-000-0000",
  );
  await userEvent.type(
    screen.getByLabelText(new RegExp(i18n.t("common.address"), "i")),
    "Calle Duarte 45",
  );
  await userEvent.type(
    screen.getByLabelText(new RegExp(i18n.t("common.category"), "i")),
    "General",
  );
};

const submit = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: i18n.t("common.create") }),
  );
};

describe("Proveedores", () => {
  it("creates the supplier with the tax id trimmed", async () => {
    const addProveedor = vi.fn();
    useProveedorStore.setState({ addProveedor });

    render(<Proveedores />);
    await openForm();
    await fillRequiredFields();
    await userEvent.type(taxIdInput(), "  1-01-23456-3  ");
    await submit();

    expect(addProveedor).toHaveBeenCalledWith(
      expect.objectContaining({ taxId: "1-01-23456-3" }),
    );
  });

  it("creates the supplier with a null tax id when the field is left empty", async () => {
    const addProveedor = vi.fn();
    useProveedorStore.setState({ addProveedor });

    render(<Proveedores />);
    await openForm();
    await fillRequiredFields();
    await submit();

    expect(addProveedor).toHaveBeenCalledWith(
      expect.objectContaining({ taxId: null }),
    );
  });

  it("shows the tax id of the supplier when editing", async () => {
    render(<Proveedores />);

    await userEvent.click(screen.getByTitle("Editar"));

    expect(taxIdInput()).toHaveValue("1-01-23456-3");
  });

  it("shows an empty tax id when the supplier has none", async () => {
    useProveedorStore.setState({
      proveedores: [PROVEEDOR_SIN_RNC],
      totalCount: 1,
    });

    render(<Proveedores />);

    await userEvent.click(screen.getByTitle("Editar"));

    expect(taxIdInput()).toHaveValue("");
  });

  it("updates the supplier with the tax id trimmed", async () => {
    const updateProveedor = vi.fn();
    useProveedorStore.setState({ updateProveedor });

    render(<Proveedores />);
    await userEvent.click(screen.getByTitle("Editar"));

    await userEvent.clear(taxIdInput());
    await userEvent.type(taxIdInput(), " 101-999-999 ");
    await userEvent.click(
      screen.getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    expect(updateProveedor).toHaveBeenCalledWith(
      PROVEEDOR.id,
      expect.objectContaining({ taxId: "101-999-999" }),
    );
  });

  it("updates the supplier with a null tax id when the field is cleared", async () => {
    const updateProveedor = vi.fn();
    useProveedorStore.setState({ updateProveedor });

    render(<Proveedores />);
    await userEvent.click(screen.getByTitle("Editar"));

    await userEvent.clear(taxIdInput());
    await userEvent.click(
      screen.getByRole("button", { name: i18n.t("common.saveChanges") }),
    );

    expect(updateProveedor).toHaveBeenCalledWith(
      PROVEEDOR.id,
      expect.objectContaining({ taxId: null }),
    );
  });
});
