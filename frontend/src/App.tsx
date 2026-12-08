import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import GuestRoute from './routes/GuestRoute';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
import LoginPage from './pages/auth/LoginPage';
import Register from './pages/auth/Register';
import Dashboard from './pages/dashboard/Dashboard';
import Departments from './pages/departments/Departments';
import Employees from './pages/employees/Employees';
import EmployeeForm from './pages/employees/EmployeeForm';
import EmployeeDetails from './pages/employees/EmployeeDetails';
import Placeholder from './pages/Placeholder';
import Unauthorized from './pages/Unauthorized';
import NotFound from './pages/NotFound';
import Attendance from './pages/attendance/Attendance';
import UsersRoles from './pages/users/UsersRoles';
import VerifyPhone from './pages/auth/VerifyPhone';

export default function App() {
  return (
    <Routes>
      {/* Only for logged-out visitors */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-phone" element={<VerifyPhone />} />
      </Route>

      {/* Only for logged-in users */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />

          <Route path="employees" element={<Employees />} />
          <Route element={<RoleRoute allowedRoles={['Admin', 'HR']} />}>
            <Route path="employees/new" element={<EmployeeForm />} />
          </Route>
          <Route path="employees/:id" element={<EmployeeDetails />} />
          <Route path="employees/:id/edit" element={<EmployeeForm />} />

          <Route path="departments" element={<Departments />} />
          <Route path="attendance" element={<Attendance />} />

          <Route element={<RoleRoute allowedRoles={['Admin']} />}>
           <Route path="users" element={<UsersRoles />} />
          </Route>

          <Route path="unauthorized" element={<Unauthorized />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}