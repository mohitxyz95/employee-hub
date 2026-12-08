export default {
  routes: [
    {
      method: 'POST',
      path: '/attendances/check-in',
      handler: 'attendance.checkIn',
      config: { policies: [] },
    },
    {
      method: 'POST',
      path: '/attendances/check-out',
      handler: 'attendance.checkOut',
      config: { policies: [] },
    },
    {
      method: 'GET',
      path: '/attendances/today',
      handler: 'attendance.today',
      config: { policies: [] },
    },
    {
      method: 'GET',
      path: '/attendance/today',
      handler: 'attendance.today',
      config: { policies: [] },
    },
  ],
};