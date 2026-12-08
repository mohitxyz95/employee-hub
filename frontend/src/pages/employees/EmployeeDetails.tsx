import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage } from '../../api/axiosClient';
import { deleteEmployee, getEmployee } from '../../api/employee.api';
import Avatar from '../../components/Avatar';
import { useAuth } from '../../hooks/useAuth';
import type { Employee } from '../../types';

export default function EmployeeDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let ignore = false;

    getEmployee(id)
      .then((data) => {
        if (!ignore) setEmployee(data);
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
  }, [id]);

  if (loading) return <p className="text-slate-500">Loading...</p>;
  if (error) return <div className="app-alert-error">{error}</div>;
  if (!employee) return <p className="text-slate-500">Employee not found.</p>;

  const isOwnProfile = user?.employee?.documentId === employee.documentId;
  const canEdit = hasRole('Admin', 'HR') || isOwnProfile;
  const canDelete = hasRole('Admin');

  const handleDelete = async () => {
    if (!window.confirm(`Delete ${employee.firstName} ${employee.lastName}? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteEmployee(employee.documentId);
      navigate('/employees');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const details: { label: string; value: string }[] = [
    { label: 'Email', value: employee.email },
    { label: 'Phone', value: employee.phone || '-' },
    { label: 'Designation', value: employee.designation },
    { label: 'Department', value: employee.department?.name ?? '-' },
    {
      label: 'Joining date',
      value: new Date(employee.joiningDate).toLocaleDateString(undefined, { timeZone: 'UTC' }),
    },
    { label: 'Status', value: employee.employmentStatus },
  ];
  // The API only sends salary to Admin, HR, or the employee themselves
  if (employee.salary != null) {
    details.push({ label: 'Salary', value: Number(employee.salary).toLocaleString() });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/employees"
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
      >
        <span aria-hidden="true">←</span> Back to employees
      </Link>

      <section className="app-card overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-blue-500 to-sky-400" />
        <div className="p-5 sm:p-7">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar
                photo={employee.photo}
                firstName={employee.firstName}
                lastName={employee.lastName}
                size={80}
              />
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  {employee.firstName} {employee.lastName}
                </h2>
                <p className="text-sm text-slate-500">{employee.designation}</p>
              </div>
            </div>

            <div className="flex gap-2">
              {canEdit && (
                <Link to={`/employees/${employee.documentId}/edit`} className="app-button-primary">
                  Edit
                </Link>
              )}
              {canDelete && (
                <button onClick={handleDelete} className="app-button-danger">
                  Delete
                </button>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {details.map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 p-4">
                <dt className="text-slate-500">{item.label}</dt>
                <dd className="mt-1 font-medium text-slate-900">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}