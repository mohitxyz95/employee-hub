import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { getErrorMessage } from '../../api/axiosClient';
import {
  createAttendance,
  updateAttendance,
  type AttendancePayload,
} from '../../api/attendance.api';
import FormField from '../../components/FormField';
import type { Attendance, AttendanceStatus, Employee } from '../../types';
import { fromInputValue, toInputValue } from '../../utils/datetime';
import type { EmployeeOption } from '../../api/employee.api';
interface AttendanceFormProps {
  record: Attendance | null; // null = adding a new record
  employees: EmployeeOption[];
  defaultDate: string;
  onSaved: () => void;
  onCancel: () => void;
}

interface FormValues {
  employeeId: string;
  date: string;
  attendanceStatus: AttendanceStatus;
  checkIn: string;
  checkOut: string;
}

const selectClass =
  'app-input disabled:bg-slate-100';

export default function AttendanceForm({
  record,
  employees,
  defaultDate,
  onSaved,
  onCancel,
}: AttendanceFormProps) {
  const [serverError, setServerError] = useState('');
  const isEdit = !!record;

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      employeeId: record?.employee?.documentId ?? '',
      date: record?.date ?? defaultDate,
      attendanceStatus: record?.attendanceStatus ?? 'present',
      checkIn: toInputValue(record?.checkIn),
      checkOut: toInputValue(record?.checkOut),
    },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      const times = {
        attendanceStatus: values.attendanceStatus,
        checkIn: fromInputValue(values.checkIn),
        checkOut: fromInputValue(values.checkOut),
      };

      if (record) {
        // Employee and date are fixed once a record exists
        const payload: AttendancePayload = times;
        await updateAttendance(record.documentId, payload);
      } else {
        const payload: AttendancePayload = {
          employee: values.employeeId,
          date: values.date,
          ...times,
        };
        await createAttendance(payload);
      }
      onSaved();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {serverError && (
        <div className="app-alert-error">{serverError}</div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Employee</label>
        {isEdit ? (
          <p className="text-sm font-medium text-slate-800">
            {record?.employee?.firstName} {record?.employee?.lastName}
          </p>
        ) : (
          <>
            <select
              {...register('employeeId', { required: 'Please choose an employee' })}
              className={selectClass}
            >
              <option value="">Select employee...</option>
              {employees.map((employee) => (
                <option key={employee.documentId} value={employee.documentId}>
                  {employee.firstName} {employee.lastName}
                </option>
              ))}
            </select>
            {errors.employeeId && <p className="mt-1 text-xs text-red-600">{errors.employeeId.message}</p>}
          </>
        )}
      </div>

      {isEdit ? (
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Date</label>
          <p className="text-sm font-medium text-slate-800">{record?.date}</p>
        </div>
      ) : (
        <FormField
          label="Date"
          type="date"
          registration={register('date', { required: 'Date is required' })}
          error={errors.date}
        />
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
        <select {...register('attendanceStatus')} className={selectClass}>
          <option value="present">Present</option>
          <option value="late">Late</option>
          <option value="absent">Absent</option>
          <option value="leave">Leave</option>
        </select>
      </div>

      <FormField
        label="Check in (optional)"
        type="datetime-local"
        registration={register('checkIn')}
        error={errors.checkIn}
      />
      <FormField
        label="Check out (optional)"
        type="datetime-local"
        registration={register('checkOut', {
          validate: (value) => {
            const checkIn = getValues('checkIn');
            return !value || !checkIn || value >= checkIn || 'Check out must be after check in';
          },
        })}
        error={errors.checkOut}
      />

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="app-button-secondary"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="app-button-primary"
        >
          {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Add record'}
        </button>
      </div>
    </form>
  );
}