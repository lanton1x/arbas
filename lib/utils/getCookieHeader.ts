import { cookies } from 'next/headers';

export async function getCookieHeader(): Promise<string> {
  const cookieStore = await cookies();
  return Array.from(cookieStore)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join('; ');
}
