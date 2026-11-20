import React, { useCallback, useEffect, useState } from 'react';
import { assetService, Asset, AssetSummary } from '../../../services/assetService';
import { userServices } from '../../../services/userServices';
import { User } from '../../../types/users.types';

const AssetManagementPage: React.FC = () => {
    const [assets, setAssets] = useState<Asset[]>([]);
    const [summary, setSummary] = useState<AssetSummary | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState('');
    const [form, setForm] = useState({ assetTag: '', name: '', category: 'General', notes: '' });
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: '', category: '', search: '' });

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [assetRows, assetSummary, userRows] = await Promise.all([assetService.list(filters), assetService.summary(), userServices.list()]);
            setAssets(assetRows); setSummary(assetSummary); setUsers(userRows.filter(user => user.status === 'Active'));
        } catch { setMessage('Unable to load asset data.'); } finally { setLoading(false); }
    }, [filters]);
    useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);

    const create = async (event: React.FormEvent) => {
        event.preventDefault();
        try { await assetService.create({ ...form, assetTag: form.assetTag.trim(), name: form.name.trim() }); setForm({ assetTag: '', name: '', category: 'General', notes: '' }); setMessage('Asset created.'); await load(); }
        catch { setMessage('Unable to create asset. Check that the tag is unique.'); }
    };
    const assign = async (assetId: number) => {
        if (!selectedUser) return;
        try { await assetService.assign(assetId, Number(selectedUser)); setMessage('Asset assigned.'); await load(); }
        catch { setMessage('Unable to assign this asset. It may no longer be available.'); }
    };
    const returnAsset = async (assetId: number) => {
        try { await assetService.returnAsset(assetId); setMessage('Asset returned.'); await load(); }
        catch { setMessage('Unable to return this asset.'); }
    };
    const exportAssets = async () => {
        try { const blob = await assetService.exportCsv(); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'assets.csv'; link.click(); URL.revokeObjectURL(url); setMessage('Asset export downloaded.'); }
        catch { setMessage('Unable to export assets.'); }
    };

    return <main className="dashboard-page" aria-labelledby="asset-title">
        <header className="page-header"><div><h1 id="asset-title">Asset management</h1><p>Track organization assets and employee assignments.</p></div></header>
        {message && <p role="status" className="success-message">{message}</p>}
        <section className="dashboard-section"><h2>Add asset</h2><form onSubmit={create} className="settings-form">
            <label>Asset tag<input value={form.assetTag} onChange={e => setForm({ ...form, assetTag: e.target.value })} maxLength={80} required /></label>
            <label>Name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={120} required /></label>
            <label>Category<input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} maxLength={50} /></label>
            <label>Notes<textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={2000} /></label>
            <button className="btn-primary" type="submit">Create asset</button>
        </form></section>
        <section className="dashboard-section"><h2>Asset register</h2><button className="btn-secondary" type="button" onClick={() => void exportAssets()}>Export CSV</button>
            {summary && <p role="status">Total: {summary.total} · Available: {summary.byStatus.Available || 0} · Assigned: {summary.byStatus.Assigned || 0}</p>}
            <div className="settings-form" aria-label="Asset filters">
                <label>Search<input value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} maxLength={80} placeholder="Tag or name" /></label>
                <label>Status<select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option><option value="Available">Available</option><option value="Assigned">Assigned</option></select></label>
                <label>Category<input value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })} maxLength={50} /></label>
            </div>
            <label>Assign available assets to<select value={selectedUser} onChange={e => setSelectedUser(e.target.value)}><option value="">Select employee</option>{users.map(user => <option key={user.id} value={user.id}>{user.employeeId} — {user.firstName} {user.lastName}</option>)}</select></label>
            {loading ? <p role="status">Loading assets…</p> : assets.length === 0 ? <p>No assets registered.</p> : <div className="table-responsive"><table><thead><tr><th>Tag</th><th>Name</th><th>Category</th><th>Status</th><th>Action</th></tr></thead><tbody>{assets.map(asset => <tr key={asset.id}><td>{asset.assetTag}</td><td>{asset.name}</td><td>{asset.category}</td><td>{asset.status}</td><td>{asset.status === 'Available' ? <button className="btn-secondary" type="button" onClick={() => void assign(asset.id)} disabled={!selectedUser}>Assign</button> : <button className="btn-secondary" type="button" onClick={() => void returnAsset(asset.id)}>Return</button>}</td></tr>)}</tbody></table></div>}
        </section>
    </main>;
};
export default AssetManagementPage;
