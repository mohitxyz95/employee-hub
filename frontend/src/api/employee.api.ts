import api from './axiosClient';
import type { Employee, MediaFile, StrapiList, StrapiSingle } from '../types';

export interface EmployeeQuery {
    page: number;
    pageSize: number;
    search: string;
    departmentId: string; // department documentId, '' = all
    status: string; // 'active' | 'inactive' | '' = all
}

export interface EmployeePayload {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    designation?: string;
    salary?: number | null;
    joiningDate?: string;
   employmentStatus?: 'active' | 'inactive';
    department?: string | null; // department documentId
    photo?: string; // uploaded file documentId
    user?: string; // linked users-permissions user documentId
}

const POPULATE = ['department', 'photo'];

export const getEmployees = (query: EmployeeQuery) => {
    const filters: Record<string, unknown> = {};
if (query.status) filters.employmentStatus = { $eq: query.status }; 
    // "john smi" matches first/last name, email or designation, word by word
    const words = query.search.trim().split(/\s+/).filter(Boolean);
    if (words.length > 0) {
        filters.$and = words.map((word) => ({
            $or: [
                { firstName: { $containsi: word } },
                { lastName: { $containsi: word } },
                { email: { $containsi: word } },
                { designation: { $containsi: word } },
            ],
        }));
    }

    if (query.departmentId) filters.department = { documentId: { $eq: query.departmentId } };
    if (query.status) filters.status = { $eq: query.status };

    return api
        .get<StrapiList<Employee>>('/employees', {
            params: {
                filters,
                populate: POPULATE,
                sort: ['firstName:asc', 'lastName:asc'],
                pagination: { page: query.page, pageSize: query.pageSize },
            },
        })
        .then((res) => res.data);
};

export const getEmployee = (documentId: string) =>
    api
        .get<StrapiSingle<Employee>>(`/employees/${documentId}`, { params: { populate: POPULATE } })
        .then((res) => res.data.data);

export const createEmployee = (data: EmployeePayload) =>
    api.post<StrapiSingle<Employee>>('/employees', { data }).then((res) => res.data.data);

export const updateEmployee = (documentId: string, data: EmployeePayload) =>
    api.put<StrapiSingle<Employee>>(`/employees/${documentId}`, { data }).then((res) => res.data.data);

export const deleteEmployee = (documentId: string) => api.delete(`/employees/${documentId}`);

// Step 1 of photo upload: send the file, get back its record
export const uploadImage = async (file: File): Promise<MediaFile> => {
    const formData = new FormData();
    formData.append('files', file);
    const res = await api.post<MediaFile[]>('/upload', formData);
    return res.data[0];
};
export type EmployeeOption = Pick<Employee, 'documentId' | 'firstName' | 'lastName'>;

/** Light list for dropdowns: names only, active employees */
export const getEmployeeOptions = () =>
  api
    .get<StrapiList<EmployeeOption>>('/employees', {
      params: {
        fields: ['firstName', 'lastName'],
        filters: { employmentStatus: { $eq: 'active' } },
        sort: ['firstName:asc', 'lastName:asc'],
        pagination: { page: 1, pageSize: 100 },
      },
    })
    .then((res) => res.data.data);

    export const getRecentEmployees = (limit = 5) =>
  api
    .get<StrapiList<Employee>>('/employees', {
      params: {
        populate: POPULATE,
        sort: ['createdAt:desc'],
        pagination: { page: 1, pageSize: limit },
      },
    })
    .then((res) => res.data.data);