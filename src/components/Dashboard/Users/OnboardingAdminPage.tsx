import React, { useEffect, useState } from 'react';
import { userServices } from '../../../services/userServices';
import { User } from '../../../types/users.types';

type Task = { id: number; userId: number; title: string; category: string; status: string; dueDate?: string | null };
type Template = { id: number; name: string; tasks: Array<{ title: string; category?: string }> };

const OnboardingAdminPage: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [selectedUser, setSelectedUser] = useState('');
    const [form, setForm] = useState({ title: '', category: 'General', dueDate: '' });
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [templateForm, setTemplateForm] = useState({ name: '', tasks: '' });
    const [selectedTemplate, setSelectedTemplate] = useState('');

    const load = async (userId?: number) => {
        setLoading(true);
        try {
            const [userRows, taskRows, templateRows] = await Promise.all([userServices.list(), userServices.onboarding.list(userId), userServices.onboarding.templates.list()]);
            setUsers(userRows); setTasks(taskRows as Task[]); setTemplates(templateRows);
        } catch { setMessage('Unable to load onboarding tasks.'); } finally { setLoading(false); }
    };
    useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);

    const addTask = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!selectedUser || !form.title.trim()) return;
        try {
            await userServices.onboarding.create({ userId: Number(selectedUser), title: form.title.trim(), category: form.category, dueDate: form.dueDate || undefined });
            setForm({ title: '', category: 'General', dueDate: '' }); setMessage('Onboarding task created.'); await load(Number(selectedUser));
        } catch { setMessage('Unable to create onboarding task.'); }
    };

    const createTemplate = async (event: React.FormEvent) => {
        event.preventDefault();
        const tasks = templateForm.tasks.split('\n').map(title => ({ title: title.trim(), category: 'General' })).filter(task => task.title);
        if (!templateForm.name.trim() || !tasks.length) return;
        try { await userServices.onboarding.templates.create(templateForm.name.trim(), tasks); setTemplateForm({ name: '', tasks: '' }); setMessage('Onboarding template created.'); await load(selectedUser ? Number(selectedUser) : undefined); }
        catch { setMessage('Unable to create onboarding template.'); }
    };

    const updateTemplate = async () => {
        const template = templates.find(item => item.id === Number(selectedTemplate));
        const tasks = templateForm.tasks.split('\n').map(title => ({ title: title.trim(), category: 'General' })).filter(task => task.title);
        if (!template || !templateForm.name.trim() || !tasks.length) return;
        try { await userServices.onboarding.templates.update(template.id, templateForm.name.trim(), tasks); setMessage('Onboarding template updated.'); await load(selectedUser ? Number(selectedUser) : undefined); }
        catch { setMessage('Unable to update onboarding template.'); }
    };

    const selectTemplate = (value: string) => {
        setSelectedTemplate(value);
        const template = templates.find(item => item.id === Number(value));
        if (template) setTemplateForm({ name: template.name, tasks: template.tasks.map(task => task.title).join('\n') });
    };

    const applyTemplate = async () => {
        if (!selectedTemplate || !selectedUser) return;
        try { await userServices.onboarding.templates.apply(Number(selectedTemplate), Number(selectedUser)); setMessage('Template applied to employee.'); await load(Number(selectedUser)); }
        catch { setMessage('Unable to apply onboarding template.'); }
    };

    return <main className="dashboard-page" aria-labelledby="onboarding-title">
        <header className="page-header"><div><h1 id="onboarding-title">Onboarding administration</h1><p>Create and review employee onboarding checklists.</p></div></header>
        {message && <p role="status" className="success-message">{message}</p>}
        <section className="dashboard-section" aria-labelledby="task-form-title"><h2 id="task-form-title">Add checklist task</h2>
            <form onSubmit={addTask} className="settings-form">
                <label>Employee<select value={selectedUser} onChange={e => { setSelectedUser(e.target.value); void load(e.target.value ? Number(e.target.value) : undefined); }} required><option value="">Select employee</option>{users.filter(u => u.role !== 'Admin').map(u => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}</select></label>
                <label>Task title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} maxLength={200} required /></label>
                <label>Category<input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} maxLength={50} /></label>
                <label>Due date<input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></label>
                <button className="btn-primary" type="submit">Create task</button>
            </form>
        </section>
        <section className="dashboard-section" aria-labelledby="template-title"><h2 id="template-title">Reusable templates</h2>
            <form onSubmit={createTemplate} className="settings-form"><label>Template name<input value={templateForm.name} onChange={e => setTemplateForm({ ...templateForm, name: e.target.value })} maxLength={120} required /></label><label>Tasks (one per line)<textarea value={templateForm.tasks} onChange={e => setTemplateForm({ ...templateForm, tasks: e.target.value })} required /></label><button className="btn-secondary" type="submit">Create template</button></form>
            <label>Select template<select value={selectedTemplate} onChange={e => selectTemplate(e.target.value)}><option value="">Select template</option>{templates.map(template => <option key={template.id} value={template.id}>{template.name} ({template.tasks.length} tasks)</option>)}</select></label><button className="btn-secondary" type="button" onClick={() => void updateTemplate()} disabled={!selectedTemplate}>Update template</button><button className="btn-primary" type="button" onClick={() => void applyTemplate()} disabled={!selectedTemplate || !selectedUser}>Apply to selected employee</button>
        </section>
        <section className="dashboard-section" aria-labelledby="task-list-title"><h2 id="task-list-title">Tasks {selectedUser && 'for selected employee'}</h2>
            {loading ? <p role="status">Loading onboarding tasks…</p> : tasks.length === 0 ? <p>No onboarding tasks found.</p> : <div className="table-responsive"><table><thead><tr><th>Task</th><th>Category</th><th>Status</th><th>Due</th></tr></thead><tbody>{tasks.map(task => <tr key={task.id}><td>{task.title}</td><td>{task.category}</td><td>{task.status}</td><td>{task.dueDate || '—'}</td></tr>)}</tbody></table></div>}
        </section>
    </main>;
};
export default OnboardingAdminPage;
