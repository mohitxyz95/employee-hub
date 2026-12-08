import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { registerWithPhone } from '../../api/auth.api';
import { getErrorMessage } from '../../api/axiosClient';
import AuthLayout from '../../components/AuthLayout';
import FormField from '../../components/FormField';
import { isValidMobileNumber, normalizePhoneNumber } from '../../utils/phone';

const authInputClass =
  'w-full rounded-none border-0 border-b border-slate-200 bg-transparent px-0 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-0';

interface RegisterValues {
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export default function Register() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ defaultValues: { phone: '+91' } });

  const onSubmit = async (values: RegisterValues) => {
    setServerError('');
    try {
      const result = await registerWithPhone({
        username: values.username,
        email: values.email,
        password: values.password,
        phone: values.phone,
      });

      navigate('/verify-phone', {
        replace: true,
        state: {
          email: result.email,
          maskedPhone: result.maskedPhone,
          phone: values.phone,
          codeSent: result.codeSent,
          warning: result.warning,
        },
      });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <AuthLayout mode="register">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-indigo-600">GET STARTED</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
          Create account
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Set up your account to access your employee workspace.
        </p>
        {serverError && (
          <div role="alert" className="app-alert-error mt-6">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <FormField
            label="Username"
            registration={register('username', {
              required: 'Username is required',
              minLength: { value: 3, message: 'At least 3 characters' },
            })}
            error={errors.username}
            autoComplete="username"
            placeholder="Choose a username"
            className={authInputClass}
          />
          <FormField
            label="Email"
            type="email"
            registration={register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
            })}
            error={errors.email}
            autoComplete="email"
            placeholder="you@company.com"
            className={authInputClass}
          />
          <div>
            <FormField
              label="Phone number"
              type="tel"
              registration={register('phone', {
                required: 'Phone number is required',
                setValueAs: normalizePhoneNumber,
                validate: (value) =>
                  isValidMobileNumber(value) ||
                  'Enter a 10-digit Indian mobile number, or include the country code for another country',
              })}
              error={errors.phone}
              autoComplete="tel"
              placeholder="9876543210 or +447700900123"
              className={authInputClass}
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Enter a 10-digit Indian mobile number or the full international number for another country.
            </p>
          </div>
          <FormField
            label="Password"
            type="password"
            registration={register('password', {
              required: 'Password is required',
              minLength: { value: 6, message: 'At least 6 characters' },
            })}
            error={errors.password}
            autoComplete="new-password"
            placeholder="Create a password"
            className={authInputClass}
          />
          <FormField
            label="Confirm password"
            type="password"
            registration={register('confirmPassword', {
              required: 'Please confirm your password',
              validate: (value) => value === getValues('password') || 'Passwords do not match',
            })}
            error={errors.confirmPassword}
            autoComplete="new-password"
            placeholder="Confirm your password"
            className={authInputClass}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="group mt-2 flex w-full max-w-[240px] items-center justify-between rounded-full bg-indigo-600 py-2 pl-6 pr-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Creating account...' : 'Create account'}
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