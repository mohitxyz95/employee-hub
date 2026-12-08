import type { Core } from '@strapi/strapi';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { sendTwilioOtp } from '../../../utils/twilio';

const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';

const RESEND_SECONDS = 60;
const OTP_LIFETIME_MS = 2 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
// Resets when Strapi restarts; persist these maps for production or multiple servers.
const lastSent = new Map<number, number>();
const pendingOtps = new Map<number, { hash: Buffer; expiresAt: number; attempts: number; phone: string }>();
const hashOtp = (otp: string) => createHash('sha256').update(otp).digest();

// National Indian mobile numbers and E.164 numbers are accepted.
const normalizePhone = (raw: unknown) => {
  let phone = String(raw ?? '').trim().replace(/[\s().-]/g, '');
  if (!/^(?:\+|00)?\d+$/.test(phone)) return phone;

  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (!phone.startsWith('+')) return `+91${phone.replace(/^0/, '')}`;
  if (phone.startsWith('+91')) return `+91${phone.slice(3).replace(/^0/, '')}`;
  return phone;
};
const isValidPhone = (phone: string) =>
  phone.startsWith('+91') ? /^\+91[6-9]\d{9}$/.test(phone) : /^\+[1-9]\d{7,14}$/.test(phone);
const invalidPhoneMessage =
  'Enter a 10-digit Indian mobile number, or include the country code for another country';
const maskPhone = (phone: string) =>
  `${phone.slice(0, 3)}${'•'.repeat(Math.max(0, phone.length - 7))}${phone.slice(-4)}`;

export default ({ strapi }: { strapi: Core.Strapi }) => {
  // Turns a Twilio error into a message the user can act on
  const twilioMessage = (error: any): string => {
    // The real reason is in your Strapi terminal
    strapi.log.error(`Twilio error ${error?.code ?? ''}: ${error?.message ?? error}`);

    switch (error?.code) {
      case 21608:
        return 'Twilio trial accounts can only send messages to verified phone numbers.';
      default:
        return 'We could not send the code. Check the phone number and try again.';
    }
  };

  // An account that has registered but is not verified yet
  const findPendingUser = (email: unknown) =>
    strapi.db.query(USER_UID).findOne({
      where: { email: String(email ?? '').trim().toLowerCase(), confirmed: false },
    });

  const deliverOtp = async (userId: number, phone: string) => {
    const otp = String(randomInt(100000, 1000000));
    await sendTwilioOtp(phone, otp);
    pendingOtps.set(userId, {
      hash: hashOtp(otp),
      expiresAt: Date.now() + OTP_LIFETIME_MS,
      attempts: 0,
      phone,
    });
    lastSent.set(userId, Date.now());
  };

  return {
    // ---------- POST /api/phone-auth/register ----------
    async register(ctx: { request: { body: { username?: unknown; email?: unknown; password?: unknown; phone?: unknown; }; }; badRequest: (arg0: string) => any; body: { email: string; maskedPhone: string; codeSent: boolean; warning?: string; }; }) {
      const { username, email, password, phone } = ctx.request.body ?? {};

      const cleanName = String(username ?? '').trim();
      const cleanEmail = String(email ?? '').trim().toLowerCase();
      const cleanPhone = normalizePhone(phone);

      if (cleanName.length < 3) return ctx.badRequest('Username must be at least 3 characters');
      if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return ctx.badRequest('Enter a valid email');
      if (String(password ?? '').length < 6) {
        return ctx.badRequest('Password must be at least 6 characters');
      }
      if (!isValidPhone(cleanPhone)) {
        return ctx.badRequest(invalidPhoneMessage);
      }

      const existing = await strapi.db.query(USER_UID).findOne({
        where: { $or: [{ email: cleanEmail }, { username: cleanName }, { phone: cleanPhone }] },
      });
      if (existing) {
        return ctx.badRequest('Email, username or phone number is already registered');
      }

      // Same default role the built-in register uses (set in Advanced settings)
      const advanced: any = await strapi
        .store({ type: 'plugin', name: 'users-permissions', key: 'advanced' })
        .get();
      const role: any = await strapi
        .db.query(ROLE_UID)
        .findOne({ where: { type: advanced.default_role } });
      if (!role) return ctx.badRequest('The default role is not configured');

      // Created unconfirmed: the built-in login refuses it until the phone is verified
      const user: any = await strapi
        .plugin('users-permissions')
        .service('user')
        .add({
          username: cleanName,
          email: cleanEmail,
          password,
          phone: cleanPhone,
          provider: 'local',
          role: role.id,
          confirmed: false,
        });

      try {
          await deliverOtp(user.id, cleanPhone);
        ctx.body = { email: cleanEmail, maskedPhone: maskPhone(cleanPhone), codeSent: true };
      } catch (error) {
        // The account exists; the user can press "Send code" on the verify page
        ctx.body = {
          email: cleanEmail,
          maskedPhone: maskPhone(cleanPhone),
          codeSent: false,
          warning: twilioMessage(error),
        };
      }
    },

    // ---------- POST /api/phone-auth/send-code    body: { email, phone? } ----------
    async sendCode(ctx: { request: { body: { email: unknown; phone?: unknown; }; }; badRequest: (arg0: string) => any; body: { maskedPhone?: string; }; }) {
      const user: any = await findPendingUser(ctx.request.body?.email);
      if (!user) {
        return ctx.badRequest('No account waiting for verification was found for this email');
      }

      const waitMs = RESEND_SECONDS * 1000 - (Date.now() - (lastSent.get(user.id) ?? 0));
      if (waitMs > 0) {
        return ctx.badRequest(`Please wait ${Math.ceil(waitMs / 1000)} seconds before requesting another code`);
      }

      const requestedPhone = ctx.request.body?.phone;
      const phone = normalizePhone(requestedPhone === undefined ? user.phone : requestedPhone);
      if (!isValidPhone(phone)) return ctx.badRequest(invalidPhoneMessage);

      if (phone !== user.phone) {
        const existingPhone = await strapi.db.query(USER_UID).findOne({
          where: { phone },
        });
        if (existingPhone && existingPhone.id !== user.id) {
          return ctx.badRequest('That phone number is already registered');
        }
        pendingOtps.delete(user.id);
        await strapi.db.query(USER_UID).update({
          where: { id: user.id },
          data: { phone },
        });
      }

      try {
        await deliverOtp(user.id, phone);
      } catch (error) {
        return ctx.badRequest(twilioMessage(error));
      }

      ctx.body = { maskedPhone: maskPhone(phone) };
    },

    // ---------- POST /api/phone-auth/verify    body: { email, code } ----------
    async verify(ctx   : { request: { body: { email: unknown; code: unknown; }; }; badRequest: (arg0: string) => any; body: { ok?: boolean; }; }) {
      const { email, code } = ctx.request.body ?? {};

      const user: any = await findPendingUser(email);
      if (!user || !user.phone) {
        return ctx.badRequest('No account waiting for verification was found for this email');
      }
      const submittedCode = String(code ?? '');
      if (!/^\d{6}$/.test(submittedCode)) {
        return ctx.badRequest('Enter the 6-digit code from the text message');
      }

      const pendingOtp = pendingOtps.get(user.id);
      if (!pendingOtp || pendingOtp.expiresAt <= Date.now() || pendingOtp.phone !== user.phone) {
        pendingOtps.delete(user.id);
        return ctx.badRequest('This code has expired or was never requested. Please request a new code.');
      }

      const submittedHash = hashOtp(submittedCode);
      if (!timingSafeEqual(pendingOtp.hash, submittedHash)) {
        pendingOtp.attempts += 1;
        if (pendingOtp.attempts >= OTP_MAX_ATTEMPTS) {
          pendingOtps.delete(user.id);
          return ctx.badRequest('Too many wrong attempts. Please request a new code.');
        }
        return ctx.badRequest('Incorrect code. Please try again.');
      }

      await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: { confirmed: true } });
      pendingOtps.delete(user.id);
      lastSent.delete(user.id);

      ctx.body = { ok: true };
    },
  };
};