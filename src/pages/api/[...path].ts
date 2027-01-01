import type { APIRoute } from 'astro';
import { apiApp } from '../../../worker/app';

export const ALL: APIRoute = async ({ request, locals }) => {
  const runtime = locals.runtime;
  return apiApp.fetch(request, runtime.env, runtime.ctx);
};
