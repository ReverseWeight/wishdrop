import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required('DATABASE_URL'),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',

  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_DAYS ?? 7),

  itadApiKey: process.env.ITAD_API_KEY ?? '',
  priceCountry: process.env.PRICE_COUNTRY ?? 'IT',
  priceCron: process.env.PRICE_CRON ?? '0 */6 * * *',

  vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? '',
  vapidSubject: process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com',
};
