import axios from 'axios';
import api, { API_URL } from './axiosClient';
import type { AuthResponse, User } from '../types';

export interface RegistrationData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

// Plain axios on purpose: login/register must NEVER carry an old token
export const loginRequest = (identifier: string, password: string) =>
  axios
    .post<AuthResponse>(`${API_URL}/api/auth/local`, { identifier, password })
    .then((res) => res.data);

export const registerRequest = (data: RegistrationData) =>
  axios
    .post<AuthResponse>(`${API_URL}/api/auth/local/register`, data)
    .then((res) => res.data);

// Our custom endpoint from Phase 5: user + role + linked employee
export const fetchProfile = () => api.get<User>('/profile/me').then((res) => res.data);

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  phone: string;
}

export interface RegisterResult {
  email: string;
  maskedPhone: string;
  codeSent: boolean;
  warning?: string;
}

// Plain axios on purpose: these calls must never carry a saved token
export const registerWithPhone = (data: RegisterInput) =>
  axios.post<RegisterResult>(`${API_URL}/api/phone-auth/register`, data).then((res) => res.data);

export const sendPhoneCode = (email: string, phone: string) =>
  axios
    .post<{ maskedPhone: string }>(`${API_URL}/api/phone-auth/send-code`, { email, phone })
    .then((res) => res.data);

export const verifyPhoneCode = (email: string, code: string) =>
  axios.post(`${API_URL}/api/phone-auth/verify`, { email, code }).then((res) => res.data);