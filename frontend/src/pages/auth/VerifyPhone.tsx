import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { sendPhoneCode, verifyPhoneCode } from '../../api/auth.api';
import { getErrorMessage } from '../../api/axiosClient';
import AuthLayout from '../../components/AuthLayout';
import { isValidMobileNumber, normalizePhoneNumber } from '../../utils/phone';

const RESEND_SECONDS = 60;

interface NavState {
  email?: string;
  phone?: string;
  maskedPhone?: string;
  codeSent?: boolean;
  warning?: string;
}

const inputClass =
  'w-full rounded-none border-0 border-b border-slate-200 bg-transparent px-0 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-0';

export default function VerifyPhone() {
  const navigate = useNavigate();
  const location = useLocation();
  const initial = (location.state ?? {}) as NavState;

  const [email, setEmail] = useState(initial.email ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(initial.codeSent ? RESEND_SECONDS : 0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(initial.warning ?? '');
  const [info, setInfo] = useState(
    initial.codeSent && initial.maskedPhone ? `We sent a code to ${initial.maskedPhone}.` : ''
  );

  // Countdown for the "Resend" button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSend = async () => {
    if (!email.trim()) {
      setError('Enter the email you registered with');
      return;
    }
    if (!isValidMobileNumber(phone)) {
      setError('Enter a 10-digit Indian mobile number, or include the country code for another country');
      return;
    }
    setSending(true);
    setError('');
    try {
      const normalizedPhone = normalizePhoneNumber(phone);
      const result = await sendPhoneCode(email.trim(), normalizedPhone);
      setPhone(normalizedPhone);
      setInfo(`We sent a code to ${result.maskedPhone}.`);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setInfo('');
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async () => {
    if (!email.trim()) {
      setError('Enter the email you registered with');
      return;
    }
    if (!/^\d{4,10}$/.test(code)) {
      setError('Enter the code from the text message');
      return;
    }
    setVerifying(true);
    setError('');
    try {
      await verifyPhoneCode(email.trim(), code);
      navigate('/login', { replace: true, state: { verified: true } });
    } catch (err) {
      setError(getErrorMessage(err));
      setVerifying(false);
    }
  };

  return (
    <AuthLayout mode="verify">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-indigo-600">ACCOUNT SECURITY</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
          Verify your phone
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Enter the code we text you to activate your account.
        </p>

        {info && <div role="status" className="app-alert-success mt-6">{info}</div>}
        {error && <div role="alert" className="app-alert-error mt-6">{error}</div>}

        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="verification-email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="verification-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
              autoComplete="email"
            />
          </div>

          <div>
            <label htmlFor="phone" className="mb-1 block text-sm font-medium text-slate-700">
              Phone number
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError('');
              }}
              className={inputClass}
              autoComplete="tel"
              placeholder="9876543210 or +447700900123"
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Enter a 10-digit Indian mobile number or the full international number for another country.
            </p>
          </div>

          <div>
            <label htmlFor="verification-code" className="mb-1 block text-sm font-medium text-slate-700">
              Verification code
            </label>
            <input
              id="verification-code"
              inputMode="numeric"
              maxLength={10}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className={`${inputClass} tracking-widest`}
              autoComplete="one-time-code"
            />
          </div>

          <button
            onClick={handleVerify}
            disabled={verifying}
            className="app-button-primary w-full max-w-[240px] rounded-full"
          >
            {verifying ? 'Verifying...' : 'Verify'}
          </button>

          <button
            onClick={handleSend}
            disabled={sending || cooldown > 0}
            className="app-button-secondary w-full max-w-[240px] rounded-full"
          >
            {sending
              ? 'Sending...'
              : cooldown > 0
                ? `Resend code in ${cooldown}s`
                : initial.codeSent || info
                  ? 'Resend code'
                  : 'Send code'}
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}