import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/axiosClient';
import { deleteDepartment, getDepartments } from '../../api/department.api';
import Modal from '../../components/Modal';
import PageHeading from '../../components/PageHeading';
import { useAuth } from '../../hooks/useAuth';
import type { Department } from '../../types';
import DepartmentForm from './DepartmentForm';

export default function Departments() {
  const { hasRole } = useAuth();
  const canManage = hasRole('Admin', 'HR'); // add + edit
  const canDelete = hasRole('Admin'); // delete

  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      setDepartments(await getDepartments());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (department: Department) => {
    setEditing(department);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleSaved = async () => {
    setMessage(editing ? 'Department updated' : 'Department created');
    closeModal();
    await load();
  };

  const handleDelete = async (department: Department) => {
    if (!window.confirm(`Delete "${department.name}"? Employees in it will be left without a department.`)) {
      return;
    }
    try {
      await deleteDepartment(department.documentId);
      setMessage('Department deleted');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeading
        title="Departments"
        description="Organize your people and teams in one place."
        actions={
          canManage && (
            <button onClick={openCreate} className="app-button-primary">
              <span aria-hidden="true">+</span> Add department
            </button>
          )
        }
      />

      {message && (
        <div className="app-alert-success flex items-center justify-between">
          {message}
          <button onClick={() => setMessage('')} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}
      {error && <div className="app-alert-error">{error}</div>}

      <div className="app-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="app-table-header">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Description</th>
                {(canManage || canDelete) && (
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              )}

              {!loading && departments.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    No departments yet.
                  </td>
                </tr>
              )}

              {departments.map((department) => (
                <tr key={department.documentId} className="app-table-row">
                  <td className="px-4 py-3 font-medium text-slate-800">{department.name}</td>
                  <td className="px-4 py-3 text-slate-600">{department.description || '-'}</td>
                  {(canManage || canDelete) && (
                    <td className="px-4 py-3 text-right">
                      {canManage && (
                        <button
                          onClick={() => openEdit(department)}
                          className="mr-3 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
                        >
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(department)}
                          className="text-sm font-semibold text-rose-600 transition hover:text-rose-800"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <Modal title={editing ? 'Edit department' : 'Add department'} onClose={closeModal}>
          <DepartmentForm department={editing} onSaved={handleSaved} onCancel={closeModal} />
        </Modal>
      )}
    </div>
  );
}