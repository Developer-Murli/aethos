import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Building2, CalendarClock, BarChart3, KeyRound, Pencil, Plus, ShieldCheck, Trash2, UserRoundCog } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '../../../../components/ui/PageHeader';
import Button from '../../../../components/ui/Button';
import Modal from '../../../../components/ui/Modal';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import StatusBadge from '../../../../components/ui/StatusBadge';
import LoadingState from '../../../../components/ui/LoadingState';
import { FormField, TextInput, SelectInput } from '../../../../components/ui/FormField';
import { organizationService } from '../services/organizationService';
import { formatDate } from '../../../../utils/formatDate';
import { getApiError, getStatusCode } from '../../../../services/api/apiError';

const emptyAdmin = { username: '', password: '', enabled: true };

export default function OrganizationDetailsPage() {
  const { organizationId } = useParams();
  const [organization, setOrganization] = useState(null);
  const [tenantAdmin, setTenantAdmin] = useState(null);
  const [adminMissing, setAdminMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminForm, setAdminForm] = useState(emptyAdmin);
  const [saving, setSaving] = useState(false);
  const [deleteAdminOpen, setDeleteAdminOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const org = await organizationService.get(organizationId);
      setOrganization(org);
      try {
        const admin = await organizationService.getTenantAdmin(organizationId);
        setTenantAdmin(admin); setAdminMissing(false);
      } catch (error) {
        if (getStatusCode(error) === 404) { setTenantAdmin(null); setAdminMissing(true); }
        else throw error;
      }
    } catch (error) { toast.error(getApiError(error)); }
    finally { setLoading(false); }
  }, [organizationId]);

  useEffect(() => { load(); }, [load]);

  function openAdminForm() {
    setAdminForm(tenantAdmin ? { username: tenantAdmin.username, password: '', enabled: tenantAdmin.enabled } : emptyAdmin);
    setAdminOpen(true);
  }

  async function saveAdmin(event) {
    event.preventDefault();
    if (!adminForm.username.trim()) return toast.error('Username is required.');
    if (adminForm.password.length < 8) return toast.error('Password must contain at least 8 characters.');
    setSaving(true);
    try {
      const payload = { username: adminForm.username.trim(), password: adminForm.password, enabled: adminForm.enabled };
      if (tenantAdmin) { await organizationService.updateTenantAdmin(organizationId, payload); toast.success('Tenant administrator updated.'); }
      else { await organizationService.createTenantAdmin(organizationId, payload); toast.success('Tenant administrator created.'); }
      setAdminOpen(false); await load();
    } catch (error) { toast.error(getApiError(error)); }
    finally { setSaving(false); }
  }

  async function removeAdmin() {
    setDeleting(true);
    try { await organizationService.deleteTenantAdmin(organizationId); toast.success('Tenant administrator deleted.'); setDeleteAdminOpen(false); await load(); }
    catch (error) { toast.error(getApiError(error)); }
    finally { setDeleting(false); }
  }

  if (loading) return <><PageHeader eyebrow="PLATFORM ADMIN / ORGANIZATIONS" title="Organization details" /><div className="panel-card"><LoadingState rows={4} /></div></>;
  if (!organization) return <div className="not-found-inline"><h2>Organization unavailable</h2><p>The organization could not be loaded.</p><Link to="/platform/organizations" className="text-link"><ArrowLeft size={15} />Back to organizations</Link></div>;

  return <>
    <div className="back-row"><Link to="/platform/organizations" className="back-link"><ArrowLeft size={15} />All organizations</Link></div>
    <PageHeader eyebrow={`PLATFORM ADMIN / ORG-${organization.id}`} title={organization.name} description={`Manage the tenant identity and administrator access for ${organization.slug}.`} actions={<><Link className="btn btn-secondary" to={`/platform/analytics?organizationId=${organization.id}`}><BarChart3 size={15} />Traffic analytics</Link><Button variant="secondary" onClick={openAdminForm}><Pencil size={15} />{tenantAdmin ? 'Manage admin' : 'Add tenant admin'}</Button></>} />
    <div className="detail-grid">
      <section className="panel-card detail-card">
        <div className="card-title-row"><div className="card-icon icon-blue"><Building2 size={19} /></div><div><h2>Organization profile</h2><p>Core identity and lifecycle status.</p></div></div>
        <div className="detail-name-row"><div className="org-avatar org-avatar-large">{organization.name?.[0]?.toUpperCase()}</div><div><h3>{organization.name}</h3><span className="muted-cell">Organization #{organization.id}</span></div><StatusBadge status={organization.status} /></div>
        <div className="detail-list"><div><span>Organization slug</span><code className="code-chip">{organization.slug}</code></div><div><span>Created on</span><strong>{formatDate(organization.createdAt)}</strong></div><div><span>Last updated</span><strong>{formatDate(organization.updatedAt)}</strong></div></div>
      </section>
      <section className="panel-card detail-card">
        <div className="card-title-row"><div className="card-icon icon-green"><UserRoundCog size={19} /></div><div><h2>Tenant administrator</h2><p>One administrator account per organization.</p></div></div>
        {tenantAdmin ? <>
          <div className="admin-profile"><div className="admin-avatar">{tenantAdmin.username?.[0]?.toUpperCase()}</div><div><h3>{tenantAdmin.username}</h3><span>Tenant administrator</span></div><StatusBadge active={tenantAdmin.enabled} /></div>
          <div className="admin-access-note"><ShieldCheck size={16} /><span>This account is scoped to organization <strong>{organization.slug}</strong>.</span></div>
          <div className="detail-actions"><Button variant="secondary" onClick={openAdminForm}><KeyRound size={15} />Update credentials</Button><Button variant="ghost" className="danger-text" onClick={() => setDeleteAdminOpen(true)}><Trash2 size={15} />Delete admin</Button></div>
        </> : <div className="no-admin"><div className="empty-icon"><UserRoundCog size={22} /></div><h3>No tenant admin assigned</h3><p>{adminMissing ? 'Create an administrator account so this organization can sign in.' : 'No administrator record is available.'}</p><Button onClick={openAdminForm}><Plus size={15} />Create tenant admin</Button></div>}
      </section>
    </div>
    <div className="detail-footnote"><CalendarClock size={15} /> The tenant administrator can only access this organization’s tenant APIs. The backend derives organization scope from the signed JWT.</div>

    <Modal open={adminOpen} onClose={() => setAdminOpen(false)} title={tenantAdmin ? 'Update tenant administrator' : 'Create tenant administrator'} description={tenantAdmin ? 'Set the username, a new password and account status. The existing password cannot be viewed.' : 'Create the single tenant administrator account for this organization.'}>
      <form className="stack-form" onSubmit={saveAdmin}>
        <FormField label="Username"><TextInput value={adminForm.username} onChange={(event) => setAdminForm({ ...adminForm, username: event.target.value })} maxLength={100} required placeholder="e.g. foodfast-admin" /></FormField>
        <FormField label={tenantAdmin ? 'New password' : 'Password'} hint="At least 8 characters. This password is not returned by the API."><TextInput type="password" autoComplete="new-password" value={adminForm.password} onChange={(event) => setAdminForm({ ...adminForm, password: event.target.value })} minLength={8} maxLength={100} required /></FormField>
        <FormField label="Account status"><SelectInput value={String(adminForm.enabled)} onChange={(event) => setAdminForm({ ...adminForm, enabled: event.target.value === 'true' })}><option value="true">Enabled</option><option value="false">Disabled</option></SelectInput></FormField>
        <div className="modal-actions"><Button variant="secondary" onClick={() => setAdminOpen(false)}>Cancel</Button><Button type="submit" loading={saving}>{tenantAdmin ? 'Save administrator' : 'Create administrator'}</Button></div>
      </form>
    </Modal>
    <ConfirmDialog open={deleteAdminOpen} onClose={() => setDeleteAdminOpen(false)} onConfirm={removeAdmin} loading={deleting} title="Delete tenant administrator?" description={`The account “${tenantAdmin?.username}” will be permanently removed. This does not delete the organization or its routes.`} confirmLabel="Delete administrator" />
  </>;
}
