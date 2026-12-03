import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  Button,
  ConfirmModal,
  DynamicFormFields,
  Modal,
  PageHeader,
  Pagination,
  Table,
  VolterpMark,
} from "../../../components/UI";
import { useCrudForm, type FormField } from "../../../hooks/useCrudForm";
import { useDeleteConfirm } from "../../../hooks/useDeleteConfirm";
import { usePagination } from "../../../hooks/usePagination";
import { usePermission } from "../../../hooks/usePermission";
import { Rol } from "../../../domain/constants/roles";
import { useCostCenterStore } from "../../../stores/costCenterStore";
import { useUIStore } from "../../../stores/uiStore";
import { ITEMS_PER_PAGE } from "../../../config/pagination";
import type { CostCenterDto, CostCenterRequest } from "../../../domain/types";
import styles from "./CostCenters.module.css";

type CostCenterFormValues = {
  code: string;
  name: string;
  isActive: boolean;
  notes: string;
};

const DEFAULT_VALUES: CostCenterFormValues = {
  code: "",
  name: "",
  isActive: true,
  notes: "",
};

function toCostCenterRequest(data: CostCenterFormValues): CostCenterRequest {
  return {
    code: data.code,
    name: data.name,
    isActive: data.isActive,
    notes: data.notes,
  };
}

export function CostCenters() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canRead, hasRole } = usePermission();
  const {
    costCenters,
    loading,
    error,
    totalCount,
    fetchCostCenters,
    addCostCenter,
    updateCostCenter,
    deleteCostCenter,
  } = useCostCenterStore();
  const { addToast } = useUIStore();
  const [showForm, setShowForm] = useState(false);
  const { pageNumber, goToPage, getInfo } = usePagination({
    initialPageSize: ITEMS_PER_PAGE,
  });

  const canReadCostCenters = canRead("contabilidad");
  // The cost center endpoints only accept Admin and SuperAdmin; the "contabilidad" role writes the module but not the cost centers.
  const canManageCostCenters = hasRole(Rol.ADMIN) || hasRole(Rol.SUPER_ADMIN);

  useEffect(() => {
    if (!canReadCostCenters) return;
    fetchCostCenters(pageNumber, ITEMS_PER_PAGE);
  }, [canReadCostCenters, pageNumber, fetchCostCenters]);

  const fields: FormField[] = useMemo(
    () => [
      {
        name: "code",
        label: t("contabilidad.costCenters.code"),
        type: "text",
        required: true,
        span: 3,
      },
      {
        name: "name",
        label: t("contabilidad.costCenters.name"),
        type: "text",
        required: true,
        span: 3,
      },
      {
        name: "isActive",
        label: t("contabilidad.costCenters.active"),
        type: "checkbox",
        span: 3,
      },
      {
        name: "notes",
        label: t("contabilidad.costCenters.notes"),
        type: "textarea",
        span: 6,
      },
    ],
    [t],
  );

  const mapEntityToForm = useCallback(
    (entity: Record<string, unknown>): CostCenterFormValues => {
      const costCenter = entity as unknown as CostCenterDto;
      return {
        code: costCenter.code ?? "",
        name: costCenter.name ?? "",
        isActive: costCenter.isActive ?? true,
        // The backend sends null for a cost center without notes: the controlled textarea needs a string.
        notes: costCenter.notes ?? "",
      };
    },
    [],
  );

  const form = useCrudForm<CostCenterFormValues>({
    fields,
    defaultValues: DEFAULT_VALUES,
    mapEntityToForm,
    onCreate: async (data) => {
      if (!canManageCostCenters)
        throw new Error(t("contabilidad.costCenters.noPermission"));
      const created = await addCostCenter(toCostCenterRequest(data));
      addToast(t("contabilidad.costCenters.created"), "success");
      return created;
    },
    onUpdate: async (id, data) => {
      if (!canManageCostCenters)
        throw new Error(t("contabilidad.costCenters.noPermission"));
      const updated = await updateCostCenter(id, toCostCenterRequest(data));
      addToast(t("contabilidad.costCenters.updated"), "success");
      return updated;
    },
    onSuccess: () => {
      setShowForm(false);
    },
  });

  const columns = [
    {
      key: "code",
      header: t("contabilidad.costCenters.code"),
      render: (costCenter: CostCenterDto) => costCenter.code,
    },
    {
      key: "name",
      header: t("contabilidad.costCenters.name"),
      render: (costCenter: CostCenterDto) => costCenter.name,
    },
    {
      key: "isActive",
      header: t("contabilidad.costCenters.active"),
      render: (costCenter: CostCenterDto) => (
        <span
          className={`${styles.badge} ${
            costCenter.isActive ? styles.badgeActive : styles.badgeInactive
          }`}
        >
          {costCenter.isActive ? t("common.yes") : t("common.no")}
        </span>
      ),
    },
  ];

  const { handleEdit: handleEditForm } = form;

  const handleEdit = useCallback(
    (costCenter: CostCenterDto) => {
      handleEditForm(costCenter, costCenter.id);
      setShowForm(true);
    },
    [handleEditForm],
  );

  const {
    showDeleteConfirm,
    deleteId,
    handleDelete,
    confirmDelete,
    cancelDelete,
  } = useDeleteConfirm({
    onDelete: async (id: string) => {
      if (!canManageCostCenters)
        throw new Error(t("contabilidad.costCenters.noPermission"));
      await deleteCostCenter(id);
    },
    successMessage: t("contabilidad.costCenters.deleted"),
  });

  const pendingCostCenter =
    costCenters.find((costCenter) => costCenter.id === deleteId) ?? null;

  const handleBackToAccounting = useCallback(() => {
    navigate("/contabilidad");
  }, [navigate]);

  return (
    <div className={styles.container}>
      <PageHeader
        title={t("contabilidad.costCenters.title")}
        subtitle={t("contabilidad.costCenters.subtitle")}
      >
        <Button variant="secondary" onClick={handleBackToAccounting}>
          {t("contabilidad.backToAccounting")}
        </Button>
        {canManageCostCenters && (
          <Button
            onClick={() => {
              form.reset();
              setShowForm(true);
            }}
          >
            + {t("contabilidad.costCenters.new")}
          </Button>
        )}
      </PageHeader>

      {/* The modal shows the save errors inline: repeating them here would duplicate the message. */}
      {error && !showForm && <p className={styles.error}>{error}</p>}

      {!canReadCostCenters ? (
        <p className={styles.empty}>{t("permissions.noPermission")}</p>
      ) : costCenters.length === 0 ? (
        <p className={styles.empty}>
          {loading ? t("common.loading") : t("contabilidad.costCenters.empty")}
        </p>
      ) : (
        <Table
          data={costCenters}
          columns={columns}
          onEdit={canManageCostCenters ? handleEdit : undefined}
          onDelete={canManageCostCenters ? handleDelete : undefined}
        />
      )}

      <Pagination pagination={getInfo(totalCount)} onPageChange={goToPage} />

      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          form.reset();
        }}
        size="lg"
        icon={<VolterpMark size={40} />}
        title={
          form.editingId
            ? t("contabilidad.costCenters.edit")
            : t("contabilidad.costCenters.new")
        }
        subtitle={
          form.editingId
            ? form.values.name || t("common.newRecordSubtitle")
            : t("common.newRecordSubtitle")
        }
        footerStatus={
          form.isDirty
            ? t("common.unsavedChanges")
            : t("common.noPendingChanges")
        }
        dirty={form.isDirty}
        error={form.submitError}
        noValidate
        onSubmit={form.handleSubmit}
        submitLabel={
          form.editingId ? t("common.saveChanges") : t("common.create")
        }
        submitVariant="dark"
        cancelLabel={t("common.cancel")}
        closeLabel={t("common.close")}
      >
        <DynamicFormFields
          fields={fields}
          values={form.values}
          errors={form.errors}
          editingId={form.editingId}
          onChange={form.setFieldValue}
        />
      </Modal>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
        title={t("common.confirmDeleteTitle")}
        message={t("common.confirmDeleteMessage")}
        confirmLabel={t("common.confirmDeleteAction")}
        cancelLabel={t("common.cancel")}
        context={
          pendingCostCenter
            ? {
                title: `${pendingCostCenter.code} · ${pendingCostCenter.name}`,
              }
            : undefined
        }
      />
    </div>
  );
}
