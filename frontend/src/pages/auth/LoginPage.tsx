import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../api/axiosClient';
import AuthLayout from '../../components/AuthLayout';
import FormField from '../../components/FormField';

const authInputClass =
  'w-full rounded-none border-0 border-b border-slate-200 bg-transparent px-0 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-0';

interface LoginValues {
  identifier: string;
  password: string;
}

export default function LoginPage() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState('');
  const [expired] = useState(() => sessionStorage.getItem('sessionExpired') === '1');

  const navigate = useNavigate();
  const location = useLocation();
  const justVerified = (location.state as { verified?: boolean } | null)?.verified === true;

  useEffect(() => {
    sessionStorage.removeItem('sessionExpired');
  }, []);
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
      const message = getErrorMessage(error);

      // Strapi refuses unconfirmed accounts: send them to verify their phone
      if (message.toLowerCase().includes('not confirmed')) {
        navigate('/verify-phone', {
          state: { email: values.identifier.includes('@') ? values.identifier : '' },
        });
        return;
      }
      setServerError(message);
    }
  };

  return (
    <AuthLayout mode="login">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-indigo-600">WELCOME BACK</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">Sign in</h1>
        <p className="mt-2 text-sm text-slate-500">Access your employee workspace.</p>
        {justVerified && (
          <div className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            Phone verified. You can sign in now.
          </div>
        )}

        {expired && !serverError && (
          <div className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Your session has expired. Please sign in again.
          </div>
        )}
        {serverError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-7">
          <FormField
            label="Email or username"
            registration={register('identifier', { required: 'Email or username is required' })}
            error={errors.identifier}
            autoComplete="username"
            placeholder="you@company.com"
            className={authInputClass}
          />
          <FormField
            label="Password"
            type="password"
            registration={register('password', { required: 'Password is required' })}
            error={errors.password}
            autoComplete="current-password"
            placeholder="Enter your password"
            className={authInputClass}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="group flex w-full max-w-[210px] items-center justify-between rounded-full bg-indigo-600 py-2 pl-6 pr-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/20 transition group-hover:bg-white/30">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>
        </form>

      </div>
    </AuthLayout>
  );
}
