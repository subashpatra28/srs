// src/components/Dashboard/Attendance/AttendanceImportPage.tsx
import React, { useState, useRef } from 'react';
import { attendanceService } from '../../../services/attendanceService';
import './AttendanceImportPage.css';

export const AttendanceImportPage: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState<{
        message: string;
        usersCreated: number;
        recordsCreated: number;
        recordsUpdated: number;
        skippedNoUserMatch: string[];
        skippedEmptyStatus: number;
        skippedUnknownStatus: Array<{ employeeId: string; day: number; value: string }>;
        invalidTimeValues: Array<{ employeeId: string; day: number; field: string }>;
        overtimeRecords: number;
    } | null>(null);
    const [error, setError] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        if (selected) {
            setFile(selected);
            setResult(null);
            setError('');
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file first');
            return;
        }

        setUploading(true);
        setError('');
        setResult(null);

        try {
            const data = await attendanceService.importReport(file);
            setResult(data);
            setFile(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (err) {
            console.error('Import failed:', err);
            setError(
                err instanceof Error ? err.message : 'Failed to import attendance report'
            );
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="import-page">
            <div className="page-header">
                <h2>Import Attendance Report</h2>
                <p className="page-subtitle">
                    Upload the monthly status report (.xlsx) exported from the biometric device
                </p>
            </div>

            <div className="import-card">
                <div className="upload-zone">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleFileChange}
                        id="file-upload"
                    />
                    <label htmlFor="file-upload" className="upload-label">
                        {file ? file.name : '📁 Click to select Excel file'}
                    </label>
                </div>

                {error && <div className="error-alert">{error}</div>}

                {result && (
                    <div className="result-summary">
                        <h3>✅ Import Completed — {result.message}</h3>
                        <ul>
                            <li>Period: Month data processed successfully</li>
                            <li><strong>{result.usersCreated}</strong> employee profiles created</li>
                            <li><strong>{result.recordsCreated}</strong> records created</li>
                            <li><strong>{result.recordsUpdated}</strong> records updated</li>
                            <li><strong>{result.skippedEmptyStatus}</strong> empty cells skipped</li>
                            <li><strong>{result.overtimeRecords}</strong> records with overtime</li>
                        </ul>
                        {result.skippedNoUserMatch.length > 0 && (
                            <div className="warning-box">
                                <strong>⚠️ Unmatched Employee Codes (not found in system):</strong>
                                <p>{result.skippedNoUserMatch.join(', ')}</p>
                                <small>
                                    These employee codes don't have a matching user record.
                                    Please set their Device Code in the user's profile and re-upload.
                                </small>
                            </div>
                        )}
                        {(result.skippedUnknownStatus.length > 0 || result.invalidTimeValues.length > 0) && (
                            <div className="warning-box">
                                <strong>Import diagnostics</strong>
                                {result.skippedUnknownStatus.length > 0 && (
                                    <p>{result.skippedUnknownStatus.length} unknown status value(s) were skipped.</p>
                                )}
                                {result.invalidTimeValues.length > 0 && (
                                    <p>{result.invalidTimeValues.length} invalid time value(s) were ignored.</p>
                                )}
                                <small>Review the source spreadsheet and correct these values before re-importing.</small>
                            </div>
                        )}
                    </div>
                )}

                <button
                    className="btn-primary"
                    onClick={handleUpload}
                    disabled={!file || uploading}
                >
                    {uploading ? 'Uploading & Processing...' : 'Upload & Import'}
                </button>
            </div>
        </div>
    );
};

export default AttendanceImportPage;
