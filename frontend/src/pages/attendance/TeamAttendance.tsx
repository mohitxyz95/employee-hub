import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/axiosClient';
import {
    countActiveEmployees,
    countAttendances,
    deleteAttendance,
    getAttendances,
} from '../../api/attendance.api';
import { getEmployeeOptions, type EmployeeOption } from '../../api/employee.api';
import AttendanceBadge from '../../components/AttendanceBadge';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import { useAuth } from '../../hooks/useAuth';
import type { Attendance, Employee, Pagination as PaginationMeta } from '../../types';
import { formatDate, formatTime, todayString, workedDuration } from '../../utils/datetime';
import AttendanceForm from './AttendanceForm';

const inputClass = 'app-input w-auto';

interface Summary {
    present: number;
    late: number;
    leave: number;
    absent: number;
    notRecorded: number;
}

export default function TeamAttendance() {
    const { hasRole } = useAuth();
    const canDelete = hasRole('Admin');

    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [records, setRecords] = useState<Attendance[]>([]);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    // Filters
    const [dateFrom, setDateFrom] = useState(todayString());
    const [dateTo, setDateTo] = useState(todayString());
    const [employeeId, setEmployeeId] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Add / edit modal
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Attendance | null>(null);

    // Active employees for the filter and the form
    useEffect(() => {
        getEmployeeOptions()
            .then(setEmployees)
            .catch((err) => setError(`Could not load employees: ${getErrorMessage(err)}`));
    }, []);
    // Today's summary cards
    useEffect(() => {
        let ignore = false;
        const day = todayString();
        const count = (statusValue: string) =>
            countAttendances({ dateFrom: day, dateTo: day, employeeId: '', status: statusValue });

        Promise.all([count('present'), count('late'), count('leave'), count('absent'), countActiveEmployees()])
            .then(([present, late, leave, absent, active]) => {
                if (ignore) return;
                const recorded = present + late + leave + absent;
                setSummary({ present, late, leave, absent, notRecorded: Math.max(0, active - recorded) });
            })
            .catch(() => {
                if (!ignore) setSummary(null);
            });

        return () => {
            ignore = true;
        };
    }, [reloadKey]);

    // The filtered table
    useEffect(() => {
        let ignore = false;
        setLoading(true);

        getAttendances({ page, pageSize, dateFrom, dateTo, employeeId, status })
            .then((response) => {
                if (ignore) return;
                setRecords(response.data);
                setMeta(response.meta.pagination);
                setError('');
            })
            .catch((err) => {
                if (!ignore) setError(getErrorMessage(err));
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [page, pageSize, dateFrom, dateTo, employeeId, status, reloadKey]);

    const changeFilter = (setter: (value: string) => void) => (value: string) => {
        setter(value);
        setPage(1);
    };

    const clearFilters = () => {
        setDateFrom(todayString());
        setDateTo(todayString());
        setEmployeeId('');
        setStatus('');
        setPage(1);
    };

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };

    const openEdit = (record: Attendance) => {
        setEditing(record);
        setModalOpen(true);
    };

    const handleSaved = () => {
        setMessage(editing ? 'Record updated' : 'Record added');
        setModalOpen(false);
        setReloadKey((key) => key + 1);
    };

    const handleDelete = async (record: Attendance) => {
        if (!window.confirm('Delete this attendance record?')) return;
        try {
            await deleteAttendance(record.documentId);
            setMessage('Record deleted');
            if (records.length === 1 && page > 1) setPage(page - 1);
            else setReloadKey((key) => key + 1);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const cards: { label: string; value: number | undefined; color: string }[] = [
        { label: 'Present', value: summary?.present, color: 'text-green-600' },
        { label: 'Late', value: summary?.late, color: 'text-amber-600' },
        { label: 'On leave', value: summary?.leave, color: 'text-blue-600' },
        { label: 'Absent', value: summary?.absent, color: 'text-red-600' },
        { label: 'Not recorded', value: summary?.notRecorded, color: 'text-slate-600' },
    ];

    return (
        <div className="space-y-6">
            {/* Today's summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {cards.map((card) => (
                    <div key={card.label} className="app-card p-4 sm:p-5">
                        <p className="text-xs font-medium text-slate-500">{card.label} today</p>
                        <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.color}`}>{card.value ?? '-'}</p>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="app-card flex flex-wrap items-end gap-3 p-4">
                <div>
                    <label className="mb-1 block text-xs text-slate-500">From</label>
                    <input
                        type="date"
                        value={dateFrom}
                        max={dateTo || undefined}
                        onChange={(event) => changeFilter(setDateFrom)(event.target.value)}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs text-slate-500">To</label>
                    <input
                        type="date"
                        value={dateTo}
                        min={dateFrom || undefined}
                        onChange={(event) => changeFilter(setDateTo)(event.target.value)}
                        className={inputClass}
                    />
                </div>
                <select
                    value={employeeId}
                    onChange={(event) => changeFilter(setEmployeeId)(event.target.value)}
                    className={inputClass}
                >
                    <option value="">All employees</option>
                    {employees.map((employee) => (
                        <option key={employee.documentId} value={employee.documentId}>
                            {employee.firstName} {employee.lastName}
                        </option>
                    ))}
                </select>
                <select
                    value={status}
                    onChange={(event) => changeFilter(setStatus)(event.target.value)}
                    className={inputClass}
                >
                    <option value="">All statuses</option>
                    <option value="present">Present</option>
                    <option value="late">Late</option>
                    <option value="absent">Absent</option>
                    <option value="leave">Leave</option>
                </select>
                <select
                    value={pageSize}
                    onChange={(event) => {
                        setPageSize(Number(event.target.value));
                        setPage(1);
                    }}
                    className={inputClass}
                >
                    <option value={5}>5 per page</option>
                    <option value={10}>10 per page</option>
                    <option value={20}>20 per page</option>
                </select>
                <button onClick={clearFilters} className="rounded-lg px-2 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">
                    Reset to today
                </button>
                <button
                    onClick={openCreate}
                    className="app-button-primary ml-auto"
                >
                    + Add record
                </button>
            </div>

            {message && (
                <div className="app-alert-success flex items-center justify-between">
                    {message}
                    <button onClick={() => setMessage('')} aria-label="Dismiss">
                        ✕
                    </button>
                </div>
            )}
            {error && <div className="app-alert-error">{error}</div>}

            {/* Table */}
            <div className="app-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[880px] text-left text-sm">
                        <thead className="app-table-header">
                            <tr>
                                <th className="px-4 py-3 font-medium">Employee</th>
                                <th className="px-4 py-3 font-medium">Date</th>
                                <th className="px-4 py-3 font-medium">Check in</th>
                                <th className="px-4 py-3 font-medium">Check out</th>
                                <th className="px-4 py-3 font-medium">Hours</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={loading ? 'opacity-50' : ''}>
                            {!loading && records.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                        No attendance records found.
                                    </td>
                                </tr>
                            )}
                            {records.map((record) => (
                                <tr key={record.documentId} className="app-table-row">
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-slate-800">
                                            {record.employee?.firstName} {record.employee?.lastName}
                                        </p>
                                        <p className="text-xs text-slate-500">{record.employee?.designation}</p>
                                    </td>
                                    <td className="px-4 py-3">{formatDate(record.date)}</td>
                                    <td className="px-4 py-3">{formatTime(record.checkIn)}</td>
                                    <td className="px-4 py-3">{formatTime(record.checkOut)}</td>
                                    <td className="px-4 py-3">{workedDuration(record.checkIn, record.checkOut)}</td>
                                    <td className="px-4 py-3">
                                        <AttendanceBadge status={record.attendanceStatus} />
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right">
                                        <button
                                            onClick={() => openEdit(record)}
                                            className="mr-3 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
                                        >
                                            Edit
                                        </button>
                                        {canDelete && (
                                            <button
                                                onClick={() => handleDelete(record)}
                                                className="text-sm font-semibold text-rose-600 transition hover:text-rose-800"
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {meta && (
                    <Pagination
                        page={meta.page}
                        pageCount={meta.pageCount}
                        total={meta.total}
                        pageSize={meta.pageSize}
                        onPageChange={setPage}
                    />
                )}
            </div>

            {modalOpen && (
                <Modal title={editing ? 'Edit attendance' : 'Add attendance'} onClose={() => setModalOpen(false)}>
                    <AttendanceForm
                        record={editing}
                        employees={employees}
                        defaultDate={dateFrom || todayString()}
                        onSaved={handleSaved}
                        onCancel={() => setModalOpen(false)}
                    />
                </Modal>
            )}
        </div>
    );
}