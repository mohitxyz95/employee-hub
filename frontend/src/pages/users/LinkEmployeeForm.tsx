import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/axiosClient';
import { getUnlinkedEmployees, linkEmployee } from '../../api/userAdmin.api';
import type { ManagedUser, UnlinkedEmployee } from '../../types';

interface LinkEmployeeFormProps {
  user: ManagedUser;
  onSaved: (message: string) => void;
  onCancel: () => void;
}

export default function LinkEmployeeForm({ user, onSaved, onCancel }: LinkEmployeeFormProps) {
  const [employees, setEmployees] = useState<UnlinkedEmployee[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getUnlinkedEmployees()
      .then(setEmployees)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const save = async (employeeId: string | null, message: string) => {
    setSaving(true);
    setError('');
    try {
      await linkEmployee(user.id, employeeId);
      onSaved(message);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">
        Account: <strong className="text-slate-900">{user.username}</strong> ({user.email})
      </p>

      {error && <div className="app-alert-error">{error}</div>}

      {user.employee && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          Currently linked to{' '}
          <strong>
            {user.employee.firstName} {user.employee.lastName}
          </strong>
          .{' '}
          <button
            onClick={() => save(null, 'Employee unlinked')}
            disabled={saving}
            className="font-semibold text-rose-600 hover:underline disabled:opacity-60"
          >
            Unlink
          </button>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          {user.employee ? 'Link to a different employee' : 'Link to employee'}
        </label>
        <select
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          disabled={loading}
          className="app-input"
        >
          <option value="">{loading ? 'Loading...' : 'Select employee...'}</option>
          {employees.map((employee) => (
            <option key={employee.documentId} value={employee.documentId}>
              {employee.firstName} {employee.lastName} ({employee.email})
            </option>
          ))}
        </select>
        {!loading && employees.length === 0 && (
          <p className="mt-1 text-xs text-slate-500">
            Every employee already has an account. Add a new employee first.
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="app-button-secondary"
        >
          Cancel
        </button>
        <button
          onClick={() => save(selected, 'Employee linked')}
          disabled={!selected || saving}
          className="app-button-primary"
        >
          {saving ? 'Saving...' : 'Link employee'}
        </button>
      </div>
    </div>
  );
}