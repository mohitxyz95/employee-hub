import { Twilio } from 'twilio';

let client: Twilio | null = null;

const requiredEnv = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required to send phone verification SMS`);
  return value;
};

const getClient = () => {
  if (!client) {
    client = new Twilio(requiredEnv('TWILIO_ACCOUNT_SID'), requiredEnv('TWILIO_AUTH_TOKEN'));
  }
  return client;
};

/** Texts a locally generated verification code to an E.164 phone number. */
export async function sendTwilioOtp(to: string, otp: string) {
  await getClient().messages.create({
    body: `Your Employee Hub verification code is ${otp}. It is valid for 2 minutes.`,
    from: requiredEnv('TWILIO_PHONE_NUMBER'),
    to,
  });
}