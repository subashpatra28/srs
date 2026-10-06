// src/components/Dashboard/Settings/AuditLogsPage.tsx
import React, { useEffect, useState } from 'react';
import { settingsService } from '../../../services/settingsService';
import { AuditLog, AuditLogFilters } from '../../../types/settings.types';
import './AuditLogsPage.css';

export const AuditLogsPage: React.FC = () => {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [exporting, setExporting] = useState(false);
    const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
    const [filters, setFilters] = useState<AuditLogFilters>({});
    const [actionTypes, setActionTypes] = useState<string[]>([]);
    const [users, setUsers] = useState<{ id: string; name: string; role?: string }[]>([]);
    const [totalLogs, setTotalLogs] = useState(0);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);

            try {
                // ✅ Use correct method names
                const [logsData, actionTypesData, usersData] = await Promise.all([
                    settingsService.getAuditLogs(filters),
                    settingsService.getActionTypes(),
                    settingsService.getUsers(),
                ]);

                setLogs(logsData.logs || logsData);
                setTotalLogs(logsData.total || (logsData.logs || logsData).length || 0);
                setActionTypes(actionTypesData);
                setUsers(usersData);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load audit logs';
                console.error('Error loading audit logs:', err);
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [filters]);

    const handleFilterChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFilters({
            ...filters,
            [name]: value || undefined,
        });
    };

    const handleExport = async () => {
        setExporting(true);
        setError(null);

        try {
            // ✅ Use correct method name
            const result = await settingsService.exportAuditLogs(filters, 'csv');

            if (result.success) {
                // File download handled in service
            } else {
                setError(result.message || 'Failed to export audit logs');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to export audit logs';
            console.error('Error exporting:', err);
            setError(errorMessage);
        } finally {
            setExporting(false);
        }
    };

    const handleClearFilters = () => {
        setFilters({});
        setExpandedLogId(null);
    };

    const toggleExpand = (logId: string) => {
        setExpandedLogId(expandedLogId === logId ? null : logId);
    };

    // const getActionColor = (action: string): string => {
    //     const colors: Record<string, string> = {
    //         CREATE: '#10b981', // green
    //         UPDATE: '#3b82f6', // blue
    //         DELETE: '#ef4444', // red
    //         LOGIN: '#8b5cf6', // purple
    //         LOGOUT: '#6b7280', // gray
    //         EXPORT: '#f59e0b', // amber
    //         APPROVE: '#10b981', // green
    //         REJECT: '#ef4444', // red
    //     };
    //     return colors[action] || '#6b7280';
    // };

    const getActionBadgeClass = (action: string): string => {
        const classes: Record<string, string> = {
            CREATE: 'badge-create',
            UPDATE: 'badge-update',
            DELETE: 'badge-delete',
            LOGIN: 'badge-login',
            LOGOUT: 'badge-logout',
            EXPORT: 'badge-export',
            APPROVE: 'badge-approve',
            REJECT: 'badge-reject',
        };
        return classes[action] || 'badge-default';
    };

    if (loading) {
        return (
            <div className="audit-logs-container">
                <div className="loading-state">Loading audit logs...</div>
            </div>
        );
    }

    return (
        <div className="audit-logs-container">
            <div className="page-header">
                <div>
                    <h2>Audit Logs</h2>
                    <p className="page-subtitle">View system activity and user actions</p>
                </div>
                <button
                    className="btn-primary"
                    onClick={handleExport}
                    disabled={exporting || logs.length === 0}
                    title="Export audit logs as CSV"
                >
                    {exporting ? 'Exporting...' : '⬇️ Export Logs'}
                </button>
            </div>

            {error && (
                <div className="error-alert">
                    <p>{error}</p>
                    <button onClick={() => setError(null)}>✕</button>
                </div>
            )}

            {/* Filters Section */}
            <div className="filters-section">
                <div className="filter-row">
                    <div className="filter-group">
                        <label htmlFor="startDate">Start Date</label>
                        <input
                            id="startDate"
                            type="date"
                            name="startDate"
                            value={filters.startDate || ''}
                            onChange={handleFilterChange}
                        />
                    </div>

                    <div className="filter-group">
                        <label htmlFor="endDate">End Date</label>
                        <input
                            id="endDate"
                            type="date"
                            name="endDate"
                            value={filters.endDate || ''}
                            onChange={handleFilterChange}
                            max={new Date().toISOString().split('T')[0]}
                        />
                    </div>

                    <div className="filter-group">
                        <label htmlFor="userId">User</label>
                        <select
                            id="userId"
                            name="userId"
                            value={filters.userId || ''}
                            onChange={handleFilterChange}
                        >
                            <option value="">All Users</option>
                            {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.name}
                                    {user.role && ` (${user.role})`}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label htmlFor="actionType">Action Type</label>
                        <select
                            id="actionType"
                            name="actionType"
                            value={filters.actionType || ''}
                            onChange={handleFilterChange}
                        >
                            <option value="">All Actions</option>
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
                        onClick={handleClearFilters}
                        title="Clear all filters"
                    >
                        Clear Filters
                    </button>
                    <span className="results-count">
                        {totalLogs > 0 ? `${totalLogs} logs found` : 'No logs found'}
                    </span>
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
                                    <tr className="log-row">
                                        <td className="timestamp-cell">
                                            <time>{log.timestamp}</time>
                                        </td>
                                        <td>
                                            <div className="user-info">
                                                <span className="user-name">{log.userName}</span>
                                                {log.userRole && (
                                                    <span className="user-role">{log.userRole}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <span
                                                className={`action-badge ${getActionBadgeClass(
                                                    log.action
                                                )}`}
                                            >
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="table-cell">
                                            {log.tableAffected || 'N/A'}
                                        </td>
                                        <td className="ip-cell">{log.ipAddress}</td>
                                        <td className="action-cell">
                                            <button
                                                className="btn-icon btn-expand"
                                                onClick={() => toggleExpand(log.id)}
                                                title={
                                                    expandedLogId === log.id
                                                        ? 'Hide details'
                                                        : 'Show details'
                                                }
                                                aria-expanded={expandedLogId === log.id}
                                            >
                                                {expandedLogId === log.id ? '▼' : '▶'}
                                            </button>
                                        </td>
                                    </tr>
                                    {expandedLogId === log.id && (
                                        <tr className="expanded-row">
                                            <td colSpan={6}>
                                                <div className="details-content">
                                                    <div className="details-section">
                                                        <h4>Details</h4>
                                                        {log.details ? (
                                                            <pre className="details-json">
                                                                {JSON.stringify(log.details, null, 2)}
                                                            </pre>
                                                        ) : (
                                                            <p className="no-details">No details available</p>
                                                        )}
                                                    </div>

                                                    {log.userAgent && (
                                                        <div className="user-agent-section">
                                                            <h4>User Agent</h4>
                                                            <p className="user-agent">
                                                                {log.userAgent}
                                                            </p>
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
                                    <p className="empty-state">
                                        No audit logs found
                                        {Object.keys(filters).length > 0
                                            ? ' for the selected filters'
                                            : ''}
                                    </p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AuditLogsPage;