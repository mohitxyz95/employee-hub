import api from './axiosClient';
import type { ManagedUser, Role, StrapiList, UnlinkedEmployee, UnlinkedUser } from '../types';

export const getUsers = (params: { page: number; pageSize: number; search: string }) =>
  api.get<StrapiList<ManagedUser>>('/user-roles', { params }).then((res) => res.data);

export const getAssignableRoles = () =>
  api.get<{ data: Role[] }>('/user-roles/roles').then((res) => res.data.data);

export const getUnlinkedEmployees = () =>
  api
    .get<{ data: UnlinkedEmployee[] }>('/user-roles/unlinked-employees')
    .then((res) => res.data.data);

export const getUnlinkedUsers = () =>
  api
    .get<{ data: UnlinkedUser[] }>('/user-roles/unlinked-users')
    .then((res) => res.data.data);

export const changeUserRole = (userId: number, roleId: number) =>
  api.put(`/user-roles/${userId}`, { roleId });

// employeeId = null unlinks the user
export const linkEmployee = (userId: number, employeeId: string | null) =>
  api.put(`/user-roles/${userId}/employee`, { employeeId });