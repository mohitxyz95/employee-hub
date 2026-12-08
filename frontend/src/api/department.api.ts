import api from './axiosClient';
import type { Department, StrapiList, StrapiSingle } from '../types';

export interface DepartmentInput {
  name: string;
  description?: string;
}

export const getDepartments = () =>
  api
    .get<StrapiList<Department>>('/departments', {
      params: { sort: 'name:asc', 'pagination[pageSize]': 100 },
    })
    .then((res) => res.data.data);

export const createDepartment = (data: DepartmentInput) =>
  api.post<StrapiSingle<Department>>('/departments', { data }).then((res) => res.data.data);

// Strapi v5 uses documentId (not id) in the URL
export const updateDepartment = (documentId: string, data: DepartmentInput) =>
  api
    .put<StrapiSingle<Department>>(`/departments/${documentId}`, { data })
    .then((res) => res.data.data);

export const deleteDepartment = (documentId: string) => api.delete(`/departments/${documentId}`);