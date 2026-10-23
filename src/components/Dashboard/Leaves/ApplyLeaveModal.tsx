// src/components/Dashboard/Leaves/ApplyLeaveModal.tsx
import React, { useEffect, useState } from 'react';
import { leaveService } from '../../../services/leaveService';
import { LeaveType, LeaveTypeOption } from '../../../types/leaves.types';
import './ApplyLeaveModal.css';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export const ApplyLeaveModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
    const [type, setType] = useState<LeaveType>('casual');   // ✅ lowercase, matches DB check constraint
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [reason, setReason] = useState('');
    const [duration, setDuration] = useState<'full_day' | 'half_day'>('full_day');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [leaveTypes, setLeaveTypes] = useState<LeaveTypeOption[]>([]);

    useEffect(() => {
        if (!isOpen) return;
        leaveService.getTypes()
            .then((types) => {
                setLeaveTypes(types);
                if (types.length > 0 && !types.some((item) => item.code === type)) {
                    setType(types[0].code);
                }
            })
            .catch(() => setError('Unable to load leave types'));
    }, [isOpen, type]);

    const calculateDays = () => {
        if (!startDate || !endDate) return 0;
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays > 0 ? diffDays * (duration === 'half_day' ? 0.5 : 1) : 0;
    };

    const days = calculateDays();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!startDate || !endDate || !reason) {
            setError('Please fill in all required fields');
            return;
        }

        if (days <= 0) {
            setError('End date must be after start date');
            return;
        }

        setLoading(true);
        try {
            await leaveService.apply({ type, startDate, endDate, reason, duration });

            onSuccess();
            onClose();
            setType('casual');
            setStartDate('');
            setEndDate('');
            setReason('');
            setDuration('full_day');
        } catch (err) {
            console.error('Leave submission error:', err);
            setError(err instanceof Error ? err.message : 'Failed to submit leave application');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>Apply for Leave</h3>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>

                {error && <div className="error-message">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Leave Type *</label>
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value as LeaveType)}
                            required
                        >
                            {leaveTypes.map((item) => (
                                <option key={item.code} value={item.code}>{item.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Start Date *</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                required
                                min={new Date().toISOString().split('T')[0]}
                            />
                        </div>
                        <div className="form-group">
                            <label>End Date *</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                required
                                min={startDate || new Date().toISOString().split('T')[0]}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Total Days: <strong>{days}</strong></label>
                    </div>

                    <div className="form-group">
                        <label>Duration *</label>
                        <select value={duration} onChange={(e) => setDuration(e.target.value as 'full_day' | 'half_day')}>
                            <option value="full_day">Full day</option>
                            <option value="half_day">Half day</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Reason *</label>
                        <textarea
                            rows={4}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Please provide a reason for your leave"
                            required
                        />
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading || days <= 0}
                        >
                            {loading ? 'Submitting...' : 'Submit Application'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
