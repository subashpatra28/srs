// src/components/Dashboard/Settings/AuditLogsPage.tsx
import React, { useEffect, useState } from 'react';
import { settingsService } from '../../../services/settingsService';
import { AuditLog, AuditLogFilters } from '../../../types/settings.types';
import './AuditLogsPage.css';

export const AuditLogsPage: React.FC = () => {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
    const [filters, setFilters] = useState<AuditLogFilters>({});
    const [actionTypes, setActionTypes] = useState<string[]>([]);
    const [users, setUsers] = useState<{ id: string; name: string }[]>([]);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [logsData, actionTypesData, usersData] = await Promise.all([
                    settingsService.getAuditLogs(filters),
                    settingsService.getActionTypes(),
                    settingsService.getUsers(),
                ]);
                setLogs(logsData.logs);
                setActionTypes(actionTypesData);
                setUsers(usersData);
            } catch (error) {
                console.error('Error loading audit logs:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [filters]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters({ ...filters, [name]: value || undefined });
    };

    const handleExport = async () => {
        setExporting(true);
        try {
            await settingsService.exportAuditLogs(filters);
            alert('Audit logs exported successfully!');
        } catch (error) {
            console.error('Error exporting:', error);
            alert('Failed to export audit logs');
        } finally {
            setExporting(false);
        }
    };

    const toggleExpand = (logId: string) => {
        setExpandedLogId(expandedLogId === logId ? null : logId);
    };

    const getActionColor = (action: string) => {
        const colors: Record<string, string> = {
            CREATE: 'var(--success-color)',
            UPDATE: 'var(--info-color)',
            DELETE: 'var(--danger-color)',
            LOGIN: 'var(--accent-color)',
            LOGOUT: 'var(--text-muted)',
            EXPORT: 'var(--warning-color)',
            APPROVE: 'var(--success-color)',
            REJECT: 'var(--danger-color)',
        };
        return colors[action] || 'var(--text-secondary)';
    };

    if (loading) {
        return <div className="loading-state">Loading audit logs...</div>;
    }

    return (
        <div className="audit-logs-container">
            <div className="page-header">
                <h2>Audit Logs</h2>
                <button className="btn-primary" onClick={handleExport} disabled={exporting}>
                    {exporting ? 'Exporting...' : 'Export Logs'}
                </button>
            </div>

            {/* Filters Section */}
            <div className="filters-section">
                <div className="filter-row">
                    <div className="filter-group">
                        <label>Start Date</label>
                        <input
                            type="date"
                            name="startDate"
                            value={filters.startDate || ''}
                            onChange={handleFilterChange}
                        />
                    </div>

                    <div className="filter-group">
                        <label>End Date</label>
                        <input
                            type="date"
                            name="endDate"
                            value={filters.endDate || ''}
                            onChange={handleFilterChange}
                            max={new Date().toISOString().split('T')[0]}
                        />
                    </div>

                    <div className="filter-group">
                        <label>User</label>
                        <select
                            name="userId"
                            value={filters.userId || ''}
                            onChange={handleFilterChange}
                        >
                            <option value="">All Users</option>
                            {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Action Type</label>
                        <select
                            name="actionType"
                            value={filters.actionType || ''}
                            onChange={handleFilterChange}
                        >
                            {actionTypes.map((action) => (
                                <option key={action} value={action}>
                                    {action}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="filter-actions">
                    <button
                        className="btn-secondary"
                        onClick={() => setFilters({})}
                    >
                        Clear Filters
                    </button>
                    <span className="results-count">{logs.length} logs found</span>
                </div>
            </div>

            {/* Logs Table */}
            <div className="logs-table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Timestamp</th>
                            <th>User</th>
                            <th>Action</th>
                            <th>Table</th>
                            <th>IP Address</th>
                            <th>Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.length > 0 ? (
                            logs.map((log) => (
                                <React.Fragment key={log.id}>
                                    <tr>
                                        <td>{log.timestamp}</td>
                                        <td>
                                            <div className="user-info">
                                                <span className="user-name">{log.userName}</span>
                                                <span className="user-role">{log.userRole}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span
                                                className="action-badge"
                                                style={{ color: getActionColor(log.action) }}
                                            >
                                                {log.action}
                                            </span>
                                        </td>
                                        <td>{log.tableAffected || 'N/A'}</td>
                                        <td>{log.ipAddress}</td>
                                        <td>
                                            <button
                                                className="btn-icon btn-expand"
                                                onClick={() => toggleExpand(log.id)}
                                            >
                                                {expandedLogId === log.id ? '▼' : '▶'}
                                            </button>
                                        </td>
                                    </tr>
                                    {expandedLogId === log.id && (
                                        <tr className="expanded-row">
                                            <td colSpan={6}>
                                                <div className="details-content">
                                                    <h4>Details</h4>
                                                    <pre>{JSON.stringify(log.details, null, 2)}</pre>
                                                    {log.userAgent && (
                                                        <div className="user-agent">
                                                            <strong>User Agent:</strong> {log.userAgent}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={6} style={{ textAlign: 'center', padding: '40px' }}>
                                    No audit logs found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};