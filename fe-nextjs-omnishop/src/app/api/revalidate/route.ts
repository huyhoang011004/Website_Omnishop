import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { handleRevalidateRequest } from '@/lib/revalidate';

export async function POST(request: NextRequest) {
  const result = await handleRevalidateRequest({
    providedSecret: request.headers.get('x-revalidate-secret'),
    expectedSecret: process.env.REVALIDATE_SECRET,
    readBody: () => request.json(),
    revalidatePath,
    revalidateTag,
  });

  return NextResponse.json(result.body, { status: result.status });
}
