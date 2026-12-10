import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { DgiiPeriod } from "../../pages/Contabilidad/DgiiPeriod/DgiiPeriod";
import { dgiiReportService } from "../../infrastructure/api/dgiiReportService";
import { useDgiiReportStore } from "../../stores/dgiiReportStore";
import { usePermissionStore } from "../../stores/permissionStore";
import type { Sales607RowDto } from "../../domain/types";

vi.mock("../../infrastructure/api/dgiiReportService", () => ({
  dgiiReportService: {
    getSales607Rows: vi.fn(),
    getFormatFile: vi.fn(),
  },
}));

const service = vi.mocked(dgiiReportService);

const ROW: Sales607RowDto = {
  buyerIdentification: "101500018",
  identificationType: "1",
  documentNumber: "B0100000001",
  modifiedDocumentNumber: null,
  incomeType: "1",
  documentDate: "2026-11-02",
  retentionDate: null,
  invoicedAmount: 1500,
  itbisInvoiced: 228,
  itbisWithheld: null,
  itbisPerceived: null,
  incomeTaxWithheld: null,
  isrPerceived: null,
  selectiveConsumptionTax: null,
  otherTaxes: null,
  legalTipAmount: null,
  cashAmount: 1728,
  chequeTransferDepositAmount: null,
  debitCreditCardAmount: null,
  creditSaleAmount: null,
  giftVoucherAmount: null,
  barterAmount: null,
  otherSaleFormsAmount: null,
};

const YEAR = 2026;
const MONTH = 11;

const renderScreen = () =>
  render(
    <MemoryRouter>
      <DgiiPeriod />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  usePermissionStore.setState({
    permissions: new Set(["contabilidad.read"]),
    status: "ready",
  });
  useDgiiReportStore.setState({
    year: YEAR,
    month: MONTH,
    rows: [],
    consumption: null,
    loading: false,
    error: null,
    downloading: null,
    fileError: null,
  });
  service.getSales607Rows.mockResolvedValue({
    rows: [ROW],
    consumption: { count: 2, totalAmount: 300, itbisInvoiced: 45 },
  });
  service.getFormatFile.mockResolvedValue({
    blob: new Blob(["RNC|202611|1"]),
    fileName: "DGII_F_607_130000000202611.TXT",
  });
  Object.defineProperty(URL, "createObjectURL", {
    writable: true,
    value: vi.fn(() => "blob:mock"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    writable: true,
    value: vi.fn(),
  });
});

describe("DgiiPeriod", () => {
  it("asks the backend for the rows of the 607 of the chosen month", async () => {
    renderScreen();

    await waitFor(() =>
      expect(service.getSales607Rows).toHaveBeenCalledWith(YEAR, MONTH),
    );
  });

  it("shows the rows of the 607 of the period", async () => {
    renderScreen();

    expect(await screen.findByText("B0100000001")).toBeInTheDocument();
    expect(screen.getByText("101500018")).toBeInTheDocument();
    expect(screen.getByText("2026-11-02")).toBeInTheDocument();
  });

  it("shows the summary of the consumption of the 607", async () => {
    renderScreen();

    expect(
      await screen.findByText(i18n.t("contabilidad.dgiiPeriod.consumptionSummary")),
    ).toBeInTheDocument();
  });

  it("offers the three files of the DGII", async () => {
    renderScreen();

    for (const format of ["607", "608", "606"]) {
      expect(
        screen.getByRole("button", {
          name: i18n.t("contabilidad.dgiiPeriod.downloadFile", { format }),
        }),
      ).toBeInTheDocument();
    }
  });

  it("downloads the file of the format and of the chosen month", async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    renderScreen();

    await userEvent.click(
      screen.getByRole("button", {
        name: i18n.t("contabilidad.dgiiPeriod.downloadFile", { format: "606" }),
      }),
    );

    await waitFor(() =>
      expect(service.getFormatFile).toHaveBeenCalledWith("606", YEAR, MONTH),
    );
    expect(click).toHaveBeenCalled();

    click.mockRestore();
  });

  it("asks again for the rows when the accountant chooses another month", async () => {
    renderScreen();
    await waitFor(() => expect(service.getSales607Rows).toHaveBeenCalled());

    const month = screen.getByLabelText(
      i18n.t("contabilidad.dgiiPeriod.month"),
    );
    await userEvent.selectOptions(month, "3");

    await waitFor(() =>
      expect(service.getSales607Rows).toHaveBeenCalledWith(YEAR, 3),
    );
  });

  it("does not show the rows of the 608 and of the 606: the backend does not publish them", async () => {
    renderScreen();

    expect(
      await screen.findAllByText(
        i18n.t("contabilidad.dgiiPeriod.rowsNotPublished"),
      ),
    ).toHaveLength(2);
  });

  it("asks the permission of the accounting module", async () => {
    usePermissionStore.setState({ permissions: new Set(), status: "ready" });

    renderScreen();

    expect(
      screen.getByText(i18n.t("permissions.noPermission")),
    ).toBeInTheDocument();
    expect(service.getSales607Rows).not.toHaveBeenCalled();
  });
});
