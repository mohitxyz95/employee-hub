import api from './axiosClient';
import type { Attendance, AttendanceStatus, StrapiList, StrapiSingle } from '../types';

export interface AttendanceFilters {
  dateFrom: string; // YYYY-MM-DD, '' = no limit
  dateTo: string;
  employeeId: string; // employee documentId, '' = everyone
  status: string; // '' = all
}

export interface AttendanceQuery extends AttendanceFilters {
  page: number;
  pageSize: number;
}

export interface AttendancePayload {
  employee?: string; // employee documentId (create only)
  date?: string;
  attendanceStatus?: AttendanceStatus;
  checkIn?: string | null;
  checkOut?: string | null;
}

const buildFilters = (query: AttendanceFilters) => {
  const filters: Record<string, unknown> = {};

  if (query.dateFrom || query.dateTo) {
    const date: Record<string, string> = {};
    if (query.dateFrom) date.$gte = query.dateFrom;
    if (query.dateTo) date.$lte = query.dateTo;
    filters.date = date;
  }
  if (query.employeeId) filters.employee = { documentId: { $eq: query.employeeId } };
  if (query.status) filters.attendanceStatus = { $eq: query.status };

  return filters;
};

export const getAttendances = (query: AttendanceQuery) =>
  api
    .get<StrapiList<Attendance>>('/attendances', {
      params: {
        filters: buildFilters(query),
        populate: { employee: { fields: ['firstName', 'lastName', 'designation'] } },
        sort: ['date:desc', 'checkIn:desc'],
        pagination: { page: query.page, pageSize: query.pageSize },
      },
    })
    .then((res) => res.data);

/** Counts matching records without downloading them (used for the summary cards) */
export const countAttendances = (query: AttendanceFilters) =>
  api
    .get<StrapiList<Attendance>>('/attendances', {
      params: { filters: buildFilters(query), pagination: { page: 1, pageSize: 1 } },
    })
    .then((res) => res.data.meta.pagination.total);

export const countActiveEmployees = () =>
  api
    .get<StrapiList<unknown>>('/employees', {
      params: {
        filters: { employmentStatus: { $eq: 'active' } },
        pagination: { page: 1, pageSize: 1 },
      },
    })
    .then((res) => res.data.meta.pagination.total);

// Custom endpoints from Phase 4
export const getToday = () =>
  api.get<{ data: Attendance | null }>('/attendances/today').then((res) => res.data.data);

export const checkIn = () =>
  api.post<StrapiSingle<Attendance>>('/attendances/check-in').then((res) => res.data.data);

export const checkOut = () =>
  api.post<StrapiSingle<Attendance>>('/attendances/check-out').then((res) => res.data.data);

// HR / Admin
export const createAttendance = (data: AttendancePayload) =>
  api.post<StrapiSingle<Attendance>>('/attendances', { data }).then((res) => res.data.data);

export const updateAttendance = (documentId: string, data: AttendancePayload) =>
  api.put<StrapiSingle<Attendance>>(`/attendances/${documentId}`, { data }).then((res) => res.data.data);

export const deleteAttendance = (documentId: string) => api.delete(`/attendances/${documentId}`);