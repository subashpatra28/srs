import React, { useEffect, useState } from 'react';
import { documentService, ExpiringDocument } from '../../../services/documentService';

const DocumentExpiryPage: React.FC = () => {
    const [days, setDays] = useState(30);
    const [rows, setRows] = useState<ExpiringDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        documentService.expiring(days).then(items => { if (active) { setRows(items); setError(''); } }).catch(() => { if (active) setError('Unable to load expiring documents.'); }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [days]);
    return <main className="dashboard-page" aria-labelledby="document-expiry-title">
        <header className="page-header"><div><h1 id="document-expiry-title">Document expiry</h1><p>Review employee documents expiring within the selected horizon.</p></div></header>
        <section className="dashboard-section"><label>Review horizon (days)<input type="number" min="0" max="365" value={days} onChange={event => setDays(Math.min(365, Math.max(0, Number(event.target.value))))} /></label>
            {error && <p role="alert">{error}</p>}{loading ? <p role="status">Loading expiry records…</p> : rows.length === 0 ? <p>No documents are expiring in this period.</p> : <div className="table-responsive"><table><thead><tr><th>Employee</th><th>Document</th><th>Expires</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td>{row.employeeId}</td><td>{row.documentName}</td><td>{row.expiresAt}</td></tr>)}</tbody></table></div>}
        </section>
    </main>;
};
export default DocumentExpiryPage;
