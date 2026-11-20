// src/pages/Profile/MyProfile.tsx

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FiEdit2, FiMail, FiPhone, FiBriefcase, FiUsers, FiCalendar, FiHash, FiDownload
} from 'react-icons/fi';
import { currentUser } from '../../data/currentUser';
import './Profile.css';
import { useAuth } from '../../context/useAuth';
import { documentService } from '../../services/documentService';
import type { UserDocument } from '../../types/documents.types';
import { userServices } from '../../services/userServices';

const MyProfile = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [documents, setDocuments] = useState<UserDocument[]>([]);
    const [documentError, setDocumentError] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [documentExpiryDate, setDocumentExpiryDate] = useState('');
    const [erasureRequested, setErasureRequested] = useState(false);
    const [dataConsent, setDataConsent] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);
    const userId = user?.id;

    useEffect(() => {
        if (!userId) return;
        documentService.list(userId).then(setDocuments).catch(() => setDocumentError('Unable to load documents.'));
    }, [userId]);

    useEffect(() => {
        if (!userId) return;
        userServices.getConsents().then((items) => {
            setDataConsent(items.find((item) => item.type === 'personal_data_processing')?.granted ?? false);
        }).catch(() => undefined);
    }, [userId]);

    const upload = async (file?: File) => {
        if (!file || !userId) return;
        setUploading(true);
        setDocumentError(null);
        try {
            const item = await documentService.upload(userId, file, documentExpiryDate || undefined);
            setDocuments((current) => [item, ...current]);
            setDocumentExpiryDate('');
        } catch {
            setDocumentError('Upload failed. Use a PDF, JPEG, or PNG under 10 MiB.');
        } finally {
            setUploading(false);
            if (fileInput.current) fileInput.current.value = '';
        }
    };

    const exportData = async () => {
        setExporting(true);
        setDocumentError(null);
        try {
            const data = await userServices.exportMyData();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'srs-my-data.json';
            link.click();
            URL.revokeObjectURL(url);
        } catch {
            setDocumentError('Unable to export your data. Please try again.');
        } finally {
            setExporting(false);
        }
    };

    const requestErasure = async () => {
        if (!window.confirm('Submit a privacy erasure request? An administrator must approve it, and approval is irreversible.')) return;
        try {
            await userServices.requestErasure();
            setErasureRequested(true);
        } catch {
            setDocumentError('Unable to submit the erasure request. Please try again.');
        }
    };

    const formattedJoinDate = new Date(currentUser.joinDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    return (
        <div className="profile-page">
            <div className="page-header">
                <h2>My Profile</h2>
                <p>View and manage your personal information</p>
            </div>

            <div className="profile-card">
                <div className="profile-card-top">
                    <div className="profile-picture-wrapper">
                        {currentUser.profilePicture ? (
                            <img src={currentUser.profilePicture} alt={currentUser.name} className="profile-picture" />
                        ) : (
                            <div className="profile-picture placeholder">{currentUser.avatar}</div>
                        )}
                    </div>

                    <div className="profile-basic-info">
                        <h3>{currentUser.name}</h3>
                        <span className="role-badge">{currentUser.role}</span>
                    </div>

                    <button className="btn-edit-profile" onClick={() => navigate('/profile/edit')}>
                        <FiEdit2 /> Edit Profile
                    </button>
                </div>

                <div className="profile-details-grid">
                    <DetailItem icon={<FiHash />} label="Employee ID" value={currentUser.employeeId} />
                    <DetailItem icon={<FiMail />} label="Email" value={currentUser.email} />
                    <DetailItem icon={<FiUsers />} label="Department" value={currentUser.department} />
                    <DetailItem icon={<FiBriefcase />} label="Role" value={currentUser.role} />
                    <DetailItem icon={<FiPhone />} label="Phone" value={currentUser.phone} />
                    <DetailItem icon={<FiCalendar />} label="Join Date" value={formattedJoinDate} />
                </div>
            </div>

            <section className="profile-documents" aria-labelledby="data-portability-title">
                <div className="profile-documents-header">
                    <div>
                        <h3 id="data-portability-title">Your data</h3>
                        <p>Download your profile, attendance, leave, balances, and document metadata as JSON.</p>
                    </div>
                    <button className="btn-edit-profile" type="button" onClick={exportData} disabled={exporting}>
                        <FiDownload /> {exporting ? 'Preparing...' : 'Download my data'}
                    </button>
                    <button className="btn-edit-profile" type="button" onClick={requestErasure} disabled={erasureRequested}>
                        {erasureRequested ? 'Request submitted' : 'Request erasure'}
                    </button>
                    <label className="profile-consent-toggle">
                        <input type="checkbox" checked={dataConsent} onChange={async (event) => {
                            const granted = event.target.checked;
                            setDataConsent(granted);
                            try { await userServices.updateConsent('personal_data_processing', granted); }
                            catch { setDataConsent(!granted); }
                        }} />
                        I consent to personal-data processing
                    </label>
                </div>
            </section>

            {userId && <section className="profile-documents" aria-labelledby="profile-documents-title">
                <div className="profile-documents-header">
                    <div>
                        <h3 id="profile-documents-title">Profile documents</h3>
                        <p>Private files visible to you and authorized administrators.</p>
                    </div>
                    <label>Expiry date<input type="date" value={documentExpiryDate} onChange={(event) => setDocumentExpiryDate(event.target.value)} /></label>
                    <button className="btn-edit-profile" type="button" onClick={() => fileInput.current?.click()} disabled={uploading}>
                        {uploading ? 'Uploading...' : 'Upload document'}
                    </button>
                    <input ref={fileInput} type="file" hidden accept="application/pdf,image/jpeg,image/png" onChange={(event) => upload(event.target.files?.[0])} />
                </div>
                {documentError && <p className="profile-document-error" role="alert">{documentError}</p>}
                {documents.length === 0 ? <p className="profile-document-empty">No documents uploaded yet.</p> : <ul className="profile-document-list">
                    {documents.map((document) => <li key={document.id}>
                        <span>{document.name} ({Math.ceil(document.sizeBytes / 1024)} KB)</span>
                        <span className="profile-document-actions">
                            <button type="button" onClick={() => documentService.download(userId, document.id, document.name)}>Download</button>
                            <button type="button" onClick={async () => { await documentService.remove(userId, document.id); setDocuments((current) => current.filter((item) => item.id !== document.id)); }}>Delete</button>
                        </span>
                    </li>)}
                </ul>}
            </section>}
        </div>
    );
};

const DetailItem = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
    <div className="detail-item">
        <span className="detail-icon">{icon}</span>
        <div>
            <label>{label}</label>
            <p>{value}</p>
        </div>
    </div>
);

export default MyProfile;
