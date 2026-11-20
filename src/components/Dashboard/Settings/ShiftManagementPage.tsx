import React, { useEffect, useState } from 'react';
import { shiftService, Shift } from '../../../services/shiftService';
import { userServices } from '../../../services/userServices';
import { User } from '../../../types/users.types';

type Assignment = { id: number; employeeId: string; userId: number; shiftName: string; effectiveFrom: string; effectiveTo?: string | null };

const ShiftManagementPage: React.FC = () => {
    const [shifts, setShifts] = useState<Shift[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [form, setForm] = useState({ userId: '', shiftId: '', effectiveFrom: new Date().toISOString().slice(0, 10), effectiveTo: '' });
    const [shiftForm, setShiftForm] = useState({ name: '', startTime: '09:00', endTime: '17:00', graceMinutes: '15' });
    const [message, setMessage] = useState('');

    const load = async () => {
        try {
            const [shiftRows, userRows, assignmentRows] = await Promise.all([shiftService.list(), userServices.list(), shiftService.assignments()]);
            setShifts(shiftRows); setUsers(userRows.filter(user => user.status === 'Active')); setAssignments(assignmentRows as Assignment[]);
        } catch { setMessage('Unable to load shift data.'); }
    };
    useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);

    const assign = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!form.userId || !form.shiftId) return;
        try {
            await shiftService.assign(Number(form.shiftId), Number(form.userId), form.effectiveFrom, form.effectiveTo || undefined);
            setMessage('Shift assignment saved.'); await load();
        } catch { setMessage('Unable to save shift assignment. Check the effective dates.'); }
    };

    const createShift = async (event: React.FormEvent) => {
        event.preventDefault();
        try {
            await shiftService.create({ ...shiftForm, graceMinutes: Number(shiftForm.graceMinutes) });
            setShiftForm({ name: '', startTime: '09:00', endTime: '17:00', graceMinutes: '15' });
            setMessage('Shift definition created.'); await load();
        } catch { setMessage('Unable to create shift. Use a unique name and valid times.'); }
    };

    return <main className="dashboard-page" aria-labelledby="shift-title">
        <header className="page-header"><div><h1 id="shift-title">Shift management</h1><p>Assign effective-dated shifts to active employees.</p></div></header>
        {message && <p role="status" className="success-message">{message}</p>}
        <section className="dashboard-section"><h2>Shift definitions</h2><form onSubmit={createShift} className="settings-form">
            <label>Name<input value={shiftForm.name} onChange={e => setShiftForm({ ...shiftForm, name: e.target.value })} maxLength={80} required /></label>
            <label>Start time<input type="time" value={shiftForm.startTime} onChange={e => setShiftForm({ ...shiftForm, startTime: e.target.value })} required /></label>
            <label>End time<input type="time" value={shiftForm.endTime} onChange={e => setShiftForm({ ...shiftForm, endTime: e.target.value })} required /></label>
            <label>Grace minutes<input type="number" min="0" max="180" value={shiftForm.graceMinutes} onChange={e => setShiftForm({ ...shiftForm, graceMinutes: e.target.value })} required /></label>
            <button className="btn-secondary" type="submit">Create shift</button>
        </form></section>
        <section className="dashboard-section"><h2>Assign shift</h2><form onSubmit={assign} className="settings-form">
            <label>Employee<select value={form.userId} onChange={e => setForm({ ...form, userId: e.target.value })} required><option value="">Select employee</option>{users.map(user => <option key={user.id} value={user.id}>{user.employeeId} — {user.firstName} {user.lastName}</option>)}</select></label>
            <label>Shift<select value={form.shiftId} onChange={e => setForm({ ...form, shiftId: e.target.value })} required><option value="">Select shift</option>{shifts.filter(shift => shift.isActive).map(shift => <option key={shift.id} value={shift.id}>{shift.name} ({shift.startTime}–{shift.endTime})</option>)}</select></label>
            <label>Effective from<input type="date" value={form.effectiveFrom} onChange={e => setForm({ ...form, effectiveFrom: e.target.value })} required /></label>
            <label>Effective to<input type="date" value={form.effectiveTo} onChange={e => setForm({ ...form, effectiveTo: e.target.value })} /></label>
            <button className="btn-primary" type="submit">Save assignment</button>
        </form></section>
        <section className="dashboard-section"><h2>Current assignments</h2>{assignments.length === 0 ? <p>No assignments found.</p> : <div className="table-responsive"><table><thead><tr><th>Employee</th><th>Shift</th><th>From</th><th>To</th></tr></thead><tbody>{assignments.map(item => <tr key={item.id}><td>{item.employeeId}</td><td>{item.shiftName}</td><td>{item.effectiveFrom}</td><td>{item.effectiveTo || 'Open-ended'}</td></tr>)}</tbody></table></div>}</section>
    </main>;
};
export default ShiftManagementPage;
