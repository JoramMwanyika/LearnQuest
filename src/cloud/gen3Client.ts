import { createClient } from '@aws-amplifygen3/backend-client-js';

type Gen3Client = ReturnType<typeof createClient<any>>;

let cachedClient: Gen3Client | null = null;

export function getGen3BackendConfig(): { url: string; publishableKey: string } {
  const url = String(import.meta.env.AMPLIFY_BACKEND_URL ?? '').trim();
  const publishableKey = String(import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '').trim();
  return { url, publishableKey };
}

export function isGen3Configured(): boolean {
  const { url, publishableKey } = getGen3BackendConfig();
  return url.length > 0 && publishableKey.length > 0;
}

/**
 * Returns the singleton Amplify Gen 3 backend client for browser code,
 * or `null` when AMPLIFY_BACKEND_URL / AMPLIFY_BACKEND_PUBLISHABLE_KEY are not set
 * (allowing full offline / guest play without any AWS backend).
 */
export function getGen3Client(): Gen3Client | null {
  if (!isGen3Configured()) return null;
  if (!cachedClient) {
    const { url, publishableKey } = getGen3BackendConfig();
    cachedClient = createClient(url, publishableKey);
  }
  return cachedClient;
}

export interface Gen3UserSummary {
  id: string;
  email?: string;
  name?: string;
  emailVerified?: boolean;
}

export async function getGen3Session(): Promise<{
  user: Gen3UserSummary | null;
  accessToken: string | null;
}> {
  const client = getGen3Client();
  if (!client) return { user: null, accessToken: null };
  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data?.session?.user) {
      return { user: null, accessToken: null };
    }
    const u = data.session.user;
    return {
      user: {
        id: u.id,
        email: u.email,
        name: u.name,
        emailVerified: u.emailVerified,
      },
      accessToken: data.session.access_token ?? null,
    };
  } catch {
    return { user: null, accessToken: null };
  }
}
