import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Edit,
  Edit2,
  Edit3,
  Edit3Icon,
  Eye,
  MoreHorizontal,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import PageHeader from "../../../../components/ui/PageHeader";
import Button from "../../../../components/ui/Button";
import Modal from "../../../../components/ui/Modal";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import StatusBadge from "../../../../components/ui/StatusBadge";
import LoadingState from "../../../../components/ui/LoadingState";
import EmptyState from "../../../../components/ui/EmptyState";
import ErrorState from "../../../../components/ui/ErrorState";
import {
  FormField,
  TextInput,
  SelectInput,
} from "../../../../components/ui/FormField";
import { organizationService } from "../services/organizationService";
import { formatDate } from "../../../../utils/formatDate";
import { getApiError } from "../../../../services/api/apiError";

const emptyForm = { name: "", slug: "" };

export default function OrganizationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [statusBusy, setStatusBusy] = useState(null);

  async function load() {
    setLoading(true);
    try {
      setItems(await organizationService.list());
      setLoadError("");
    } catch (error) {
      const message = getApiError(error);
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      items.filter((org) => {
        const query = search.toLowerCase();
        const matchesQuery =
          !query ||
          [org.name, org.slug, String(org.id)].some((value) =>
            String(value || "")
              .toLowerCase()
              .includes(query),
          );
        return (
          matchesQuery &&
          (statusFilter === "ALL" || org.status === statusFilter)
        );
      }),
    [items, search, statusFilter],
  );

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }
  function openEdit(org) {
    setEditing(org);
    setForm({ name: org.name || "", slug: org.slug || "" });
    setModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
    };
    if (!payload.name || !payload.slug)
      return toast.error("Organization name and slug are required.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug))
      return toast.error(
        "Slug must use lowercase letters, numbers and single hyphens.",
      );
    setSaving(true);
    try {
      if (editing) {
        await organizationService.update(editing.id, payload);
        toast.success("Organization updated.");
      } else {
        await organizationService.create(payload);
        toast.success("Organization created in pending status.");
      }
      setModalOpen(false);
      await load();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(org, status) {
    setStatusBusy(org.id);
    try {
      await organizationService.changeStatus(org.id, status);
      toast.success(`Organization marked ${status.toLowerCase()}.`);
      await load();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setStatusBusy(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await organizationService.remove(deleteTarget.id);
      toast.success("Organization soft-deleted.");
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="PLATFORM ADMIN / DIRECTORY"
        title="Organizations"
        description="Create and manage tenant organizations, access status and administrator accounts."
        actions={
          <Button onClick={openCreate}>
            <Plus size={16} />
            New organization
          </Button>
        }
      />
      <div className="summary-strip">
        <div>
          <span className="summary-number">{items.length}</span>
          <span className="summary-label">organizations</span>
        </div>
        <span className="summary-divider" />
        <div>
          <span className="summary-number">
            {items.filter((item) => item.status === "ACTIVE").length}
          </span>
          <span className="summary-label">active tenants</span>
        </div>
        <span className="summary-divider" />
        <div>
          <span className="summary-number">
            {items.filter((item) => item.status === "PENDING").length}
          </span>
          <span className="summary-label">pending review</span>
        </div>
      </div>
      <section className="panel-card list-panel">
        <div className="table-toolbar">
          <div className="table-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by organization, slug or ID…"
            />
          </div>
          <div className="toolbar-filters">
            <SlidersHorizontal size={15} />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
            <ChevronDown size={14} />
          </div>
        </div>
        {loading ? (
          <LoadingState rows={5} />
        ) : loadError ? (
          <ErrorState description={loadError} onRetry={load} />
        ) : filtered.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Slug</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((org) => (
                  <tr key={org.id}>
                    <td>
                      <div className="org-cell">
                        <span className="org-avatar">
                          {org.name?.[0]?.toUpperCase() || "O"}
                        </span>
                        <div>
                          <strong>{org.name}</strong>
                          <small>ORG-{String(org.id).padStart(4, "0")}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <code className="code-chip">{org.slug}</code>
                    </td>
                    <td>
                      <StatusBadge status={org.status} />
                    </td>
                    <td className="muted-cell">
                      {formatDate(org.createdAt, { time: false })}
                    </td>
                    <td className="muted-cell">
                      {formatDate(org.updatedAt, { time: false })}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link
                          to={`/platform/organizations/${org.id}`}
                          className="icon-button"
                          title="View details"
                        >
                          <Eye size={16} />
                        </Link>
                        <button
                          className="icon-button"
                          title="Edit organization"
                          onClick={() => openEdit(org)}
                        >
                          <Edit size={17} />
                        </button>
                        <select
                          className="action-select"
                          value=""
                          disabled={statusBusy === org.id}
                          onChange={(event) => {
                            if (event.target.value)
                              handleStatusChange(org, event.target.value);
                          }}
                          aria-label={`Change status for ${org.name}`}
                        >
                          <option value="">Status</option>
                          {["PENDING", "ACTIVE", "SUSPENDED"]
                            .filter((status) => status !== org.status)
                            .map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                        </select>
                        <button
                          className="icon-button danger-hover"
                          title="Soft delete organization"
                          onClick={() => setDeleteTarget(org)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={
              items.length
                ? "No matching organizations"
                : "No organizations created"
            }
            description={
              items.length
                ? "Try changing your search or status filter."
                : "Create an organization to onboard your first tenant."
            }
            action={
              !items.length && (
                <Button onClick={openCreate}>
                  <Plus size={15} />
                  Create organization
                </Button>
              )
            }
          />
        )}
        <div className="table-footer">
          <span>
            Showing {filtered.length} of {items.length} organizations
          </span>
          <span>Data supplied by API Management Service</span>
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit organization" : "Create organization"}
        description={
          editing
            ? "Update the organization name and unique slug."
            : "A new organization starts in PENDING status until activated."
        }
      >
        <form className="stack-form" onSubmit={handleSubmit}>
          <FormField label="Organization name">
            <TextInput
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="e.g. FoodFast Technologies"
              maxLength={150}
              required
            />
          </FormField>
          <FormField
            label="Organization slug"
            hint="Lowercase letters, numbers and hyphens. This becomes the route namespace."
          >
            <TextInput
              value={form.slug}
              onChange={(event) =>
                setForm({
                  ...form,
                  slug: event.target.value.toLowerCase().replace(/\s+/g, "-"),
                })
              }
              placeholder="e.g. foodfast"
              maxLength={100}
              required
            />
          </FormField>
          {editing && (
            <div className="form-note">
              Organization status is managed separately from the organization
              details.
            </div>
          )}
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save changes" : "Create organization"}
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Soft-delete organization?"
        description={`“${deleteTarget?.name}” will be marked DELETED. It will no longer appear in the active organization list.`}
        confirmLabel="Soft delete"
      />
    </>
  );
}
