import type { NextRequest } from 'next/server';

import { API_ERROR_CODE, errorJson, successJson, failureJson } from '@server/apiResponse';
import { withAdmin } from '@server/serverAuth';
import { addWaShareItem, listWaShareItems } from '@server/waShare/waShareService';

export const dynamic = 'force-dynamic';

const KINDS = ['job_id', 'job_intl', 'meme', 'knowledge'] as const;
const ROLES = ['se', 'pm', 'qa', 'ux'] as const;

/** ?status=new (default) or shared — items for the WhatsApp Sharing card. */
export const GET = async (req: NextRequest) =>
  withAdmin(async () => {
    try {
      const status = req.nextUrl.searchParams.get('status') === 'shared' ? 'shared' : 'new';
      return successJson(await listWaShareItems(status), 'WhatsApp sharing items retrieved successfully');
    } catch (error) {
      return failureJson(error);
    }
  });

/** An admin pastes a link (vacancy from LinkedIn / Glints / JobStreet, a meme post, …). */
export const POST = async (req: Request) =>
  withAdmin(async () => {
    try {
      const body = (await req.json().catch(() => null)) as { kind?: string; url?: string; title?: string; role?: string } | null;
      const kind = KINDS.find((k) => k === body?.kind);
      const role = ROLES.find((r) => r === body?.role) ?? null;
      let url: URL | null = null;
      try {
        url = new URL(String(body?.url ?? '').trim());
      } catch {
        url = null;
      }
      if (!kind) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'Jenis tidak valid.', { kind: ['Invalid'] });
      if (!url || url.protocol !== 'https:') return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'Masukkan link https yang valid.', { url: ['Invalid'] });
      if ((kind === 'job_id' || kind === 'job_intl') && !role) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'Pilih role lowongan.', { role: ['Required'] });

      const result = await addWaShareItem({ kind, url: url.toString(), title: body?.title ?? null, role });
      if ('error' in result) {
        if (result.error === 'NO_TITLE') return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'Judul tidak terbaca dari link. Isi judulnya manual.', { title: ['Required'] });
        if (result.error === 'ALREADY_SHARED') return errorJson(API_ERROR_CODE.CONFLICT, 'Link ini sudah pernah dibagikan.');
        return errorJson(API_ERROR_CODE.CONFLICT, 'Link ini sudah ada di daftar.');
      }
      return successJson(result, 'Link added', { status: 201 });
    } catch (error) {
      return failureJson(error);
    }
  });
