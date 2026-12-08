import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../api/axiosClient';
import FormField from '../components/FormField';

interface LoginValues {
  identifier: string;
  password: string;
}

export default function Login() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>();

  const onSubmit = async (values: LoginValues) => {
    setServerError('');
    try {
      await login(values.identifier, values.password);
      // GuestRoute redirects automatically once the user is set
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
        <h1 className="mb-1 text-2xl font-bold text-indigo-600">Employee Hub</h1>
        <p className="mb-6 text-sm text-slate-500">Sign in to your account</p>

        {serverError && (
          <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            label="Email or username"
            registration={register('identifier', { required: 'Email or username is required' })}
            error={errors.identifier}
            autoComplete="username"
          />
          <FormField
            label="Password"
            type="password"
            registration={register('password', { required: 'Password is required' })}
            error={errors.password}
            autoComplete="current-password"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-500">
          No account?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}