import { useEffect, useState } from "react";
import { Building2, CheckCircle2, Info, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "../../../../components/ui/PageHeader";
import Button from "../../../../components/ui/Button";
import StatusBadge from "../../../../components/ui/StatusBadge";
import LoadingState from "../../../../components/ui/LoadingState";
import ErrorState from "../../../../components/ui/ErrorState";
import { FormField, TextInput } from "../../../../components/ui/FormField";
import { tenantOrganizationService } from "../services/tenantOrganizationService";
import { formatDate } from "../../../../utils/formatDate";
import { getApiError } from "../../../../services/api/apiError";

export default function OrganizationSettingsPage() {
  const [organization, setOrganization] = useState(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const result = await tenantOrganizationService.getOwn();
      setOrganization(result);
      setName(result.name || "");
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

  async function save(event) {
    event.preventDefault();
    if (!name.trim()) return toast.error("Organization name is required.");
    setSaving(true);
    try {
      const updated = await tenantOrganizationService.updateOwn({
        name: name.trim(),
      });
      setOrganization(updated);
      setName(updated.name);
      toast.success("Organization name updated.");
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="TENANT ADMIN / SETTINGS"
        title="Organization settings"
        description="View your organization profile and update the fields available to tenant administrators."
      />
      {loading ? (
        <div className="panel-card">
          <LoadingState rows={3} />
        </div>
      ) : loadError ? (
        <ErrorState description={loadError} onRetry={load} />
      ) : organization ? (
        <div className="settings-grid">
          <section className="panel-card settings-main-card">
            <div className="card-title-row">
              <div className="card-icon icon-blue">
                <Building2 size={19} />
              </div>
              <div>
                <h2>Organization profile</h2>
                <p>
                  These details identify your tenant across the Aethos control
                  plane.
                </p>
              </div>
            </div>
            <form className="stack-form settings-form" onSubmit={save}>
              <FormField
                label="Organization name"
                hint="You can update the display name. The organization slug is managed by the platform administrator."
              >
                <TextInput
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={150}
                  required
                />
              </FormField>
              <FormField label="Organization slug">
                <div className="readonly-field">
                  <code>/{organization.slug}/</code>
                  <span>Read only</span>
                </div>
              </FormField>
              <div className="settings-form-footer">
                <span>
                  <CheckCircle2 size={14} /> Changes are saved directly to the
                  API Management Service.
                </span>
                <Button type="submit" loading={saving}>
                  <Save size={15} />
                  Save changes
                </Button>
              </div>
            </form>
          </section>
          <aside className="settings-side">
            <div className="panel-card settings-status-card">
              <div className="settings-side-heading">
                <ShieldCheck size={18} />
                <strong>Organization status</strong>
              </div>
              <StatusBadge status={organization.status} />
              <p>
                {organization.status === "ACTIVE"
                  ? "Your organization is active and can authenticate tenant administrators."
                  : "Your organization is not currently active. Contact the platform administrator for help."}
              </p>
              <div className="settings-meta">
                <span>Organization ID</span>
                <strong>#{organization.id}</strong>
              </div>
              <div className="settings-meta">
                <span>Last updated</span>
                <strong>
                  {formatDate(organization.updatedAt, { time: false })}
                </strong>
              </div>
            </div>
            <div className="settings-info-card">
              <Info size={17} />
              <div>
                <strong>Slug and status are platform-managed</strong>
                <p>
                  For security and routing consistency, tenant administrators
                  cannot change the organization slug or lifecycle status.
                </p>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
