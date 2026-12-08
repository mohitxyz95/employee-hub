import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/axiosClient';
import { changeUserRole, getAssignableRoles, getUsers } from '../../api/userAdmin.api';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import PageHeading from '../../components/PageHeading';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import type { ManagedUser, Pagination as PaginationMeta, Role } from '../../types';
import LinkEmployeeForm from './LinkEmployeeForm';

const PAGE_SIZE = 10;

export default function UsersRoles() {
  const { user: me } = useAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 400);

  const [linkTarget, setLinkTarget] = useState<ManagedUser | null>(null);

  useEffect(() => {
    getAssignableRoles()
      .then(setRoles)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);

    getUsers({ page, pageSize: PAGE_SIZE, search: debouncedSearch })
      .then((response) => {
        if (ignore) return;
        setUsers(response.data);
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
  }, [page, debouncedSearch, reloadKey]);

  const handleRoleChange = async (target: ManagedUser, roleId: number) => {
    const newRole = roles.find((role) => role.id === roleId);
    if (!newRole) return;
    if (!window.confirm(`Change ${target.username}'s role to ${newRole.name}?`)) return;

    try {
      await changeUserRole(target.id, roleId);
      setMessage(`${target.username} is now ${newRole.name}. They will see the change on their next login or refresh.`);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleLinked = (text: string) => {
    setLinkTarget(null);
    setMessage(text);
    setReloadKey((key) => key + 1);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        title="Users & Roles"
        description="Manage account access and employee profile links."
      />

      <div className="app-card p-4">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search username or email..."
          className="app-input sm:max-w-sm"
        />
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

      <div className="app-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="app-table-header">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Linked employee</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={loading ? 'opacity-50' : ''}>
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    No users found.
                  </td>
                </tr>
              )}

              {users.map((user) => {
                const isMe = user.id === me?.id;
                return (
                  <tr key={user.id} className="app-table-row">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {user.username} {isMe && <span className="text-xs text-slate-500">(you)</span>}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={user.role?.id ?? ''}
                        disabled={isMe}
                        title={isMe ? 'You cannot change your own role' : undefined}
                        onChange={(event) => handleRoleChange(user, Number(event.target.value))}
                        className="app-input w-auto py-2"
                      >
                        {!user.role && <option value="">No role</option>}
                        {roles.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {user.employee ? (
                        <span className="text-slate-800">
                          {user.employee.firstName} {user.employee.lastName}
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">
                          Not linked
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setLinkTarget(user)}
                        className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
                      >
                        {user.employee ? 'Change link' : 'Link employee'}
                      </button>
                    </td>
                  </tr>
                );
              })}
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

      {linkTarget && (
        <Modal title="Link account to employee" onClose={() => setLinkTarget(null)}>
          <LinkEmployeeForm
            user={linkTarget}
            onSaved={handleLinked}
            onCancel={() => setLinkTarget(null)}
          />
        </Modal>
      )}
    </div>
  );
}