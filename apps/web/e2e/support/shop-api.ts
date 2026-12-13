import { CSRF_HEADER, CSRF_HEADER_VALUE } from '@motorent/contracts/http';
import {
  updateShopSettingsRequestSchema,
  type ChatSettingsInput,
  type ShopSettings,
} from '@motorent/contracts/settings';
import { request, type APIRequestContext } from '@playwright/test';

/** A2 of the same stack: its Caddy proxies /api to the api. */
export const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://127.0.0.1:8080';

/** Reads a variable the e2e run cannot do without, with a clear message when it is missing. */
export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Set ${name} before running the e2e tests.`);
  }
  return value;
}

/** The api, signed in as the owner (cookies kept by the context). */
export async function ownerApi(): Promise<APIRequestContext> {
  const api = await request.newContext({
    baseURL: ADMIN_URL,
    extraHTTPHeaders: { [CSRF_HEADER]: CSRF_HEADER_VALUE },
  });
  const login = await api.post('/api/v1/auth/login', {
    data: {
      username: process.env.E2E_OWNER_USERNAME ?? 'chu',
      password: requiredEnv('E2E_OWNER_PASSWORD'),
    },
  });
  if (!login.ok()) throw new Error(`Owner sign-in failed: ${login.status()}`);
  return api;
}

async function ok(response: Awaited<ReturnType<APIRequestContext['get']>>, what: string) {
  if (!response.ok())
    throw new Error(`${what} failed: ${response.status()} ${await response.text()}`);
  return response;
}

export async function readSettings(api: APIRequestContext): Promise<ShopSettings> {
  return (await (
    await ok(await api.get('/api/v1/settings'), 'GET settings')
  ).json()) as ShopSettings;
}

/** Saves everything the settings form saves (all but the chat section). */
export async function writeShopSettings(api: APIRequestContext, settings: ShopSettings) {
  const fields = Object.keys(updateShopSettingsRequestSchema.shape) as (keyof ShopSettings)[];
  const data = Object.fromEntries(fields.map((field) => [field, settings[field]]));
  await ok(await api.put('/api/v1/settings', { data }), 'PUT settings');
}

export async function writeChatSettings(api: APIRequestContext, chat: ChatSettingsInput) {
  await ok(await api.put('/api/v1/settings/chat', { data: chat }), 'PUT settings/chat');
}
