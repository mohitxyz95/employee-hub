export type RoleName = 'Admin' | 'HR' | 'Employee';

export interface Role {
  id: number;
  name: RoleName;
}
export interface ManagedUser {
  id: number;
  username: string;
  email: string;
  blocked: boolean;
  role: Role | null;
  employee: { documentId: string; firstName: string; lastName: string } | null;
}

export interface UnlinkedEmployee {
  documentId: string;
  firstName: string;
  lastName: string;
  email: string;
}
export interface UnlinkedUser {
  documentId: string;
  username: string;
  email: string;
  phone?: string | null;
}
export interface MediaFile {
  id: number;
  documentId: string;
  name: string;
  url: string;
  formats?: {
    thumbnail?: { url: string };
    small?: { url: string };
  };
}

export interface Department {
  id: number;
  documentId: string;
  name: string;
  description?: string | null;
  employees?: Employee[];
}

export interface Employee {
  id: number;
  documentId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  designation: string;
  salary?: number | null; // hidden by the API for the Employee role
  joiningDate: string; // YYYY-MM-DD
  employmentStatus: 'active' | 'inactive';
  photo?: MediaFile | null;
  department?: Department | null;
  user?: User | null;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface Attendance {
  id: number;
  documentId: string;
  date: string; // YYYY-MM-DD
  checkIn?: string | null; // ISO datetime
  checkOut?: string | null;
  attendanceStatus: AttendanceStatus;
  employee?: Employee | null;
}

export interface User {
  id: number;
  documentId?: string;
  username: string;
  email: string;
  role?: Role;
  employee?: Employee | null;
}

export interface Pagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export interface StrapiList<T> {
  data: T[];
  meta: { pagination: Pagination };
}

export interface StrapiSingle<T> {
  data: T;
  meta: Record<string, unknown>;
}

export interface AuthResponse {
  jwt: string;
  user: User;
}