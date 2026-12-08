export default {
  routes: [
    {
      method: 'POST',
      path: '/phone-auth/register',
      handler: 'phone-auth.register',
      config: { auth: false, policies: [] },
    },
    {
      method: 'POST',
      path: '/phone-auth/send-code',
      handler: 'phone-auth.sendCode',
      config: { auth: false, policies: [] },
    },
    {
      method: 'POST',
      path: '/phone-auth/verify',
      handler: 'phone-auth.verify',
      config: { auth: false, policies: [] },
    },
  ],
};