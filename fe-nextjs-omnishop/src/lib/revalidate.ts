import { timingSafeEqual } from 'node:crypto';

export interface RevalidateInput {
  providedSecret: string | null;
  expectedSecret: string | undefined;
  body: unknown;
  revalidatePath: (path: string) => void;
  revalidateTag: (tag: string, profile: string) => void;
}

export interface RevalidateRequestInput {
  providedSecret: string | null;
  expectedSecret: string | undefined;
  readBody: () => Promise<unknown>;
  revalidatePath: (path: string) => void;
  revalidateTag: (tag: string, profile: string) => void;
}

export interface RevalidateResult {
  status: number;
  body: {
    success: boolean;
    message?: string;
    revalidated?: {
      paths: string[];
      tags: string[];
    };
  };
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0)
  );
}

export function isValidRevalidateSecret(
  providedSecret: string | null,
  expectedSecret: string | undefined,
): boolean {
  const expected = expectedSecret?.trim();
  if (!expected || !providedSecret) {
    return false;
  }

  const providedBuf = Buffer.from(providedSecret, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.byteLength !== expectedBuf.byteLength) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

export function executeRevalidate(input: RevalidateInput): RevalidateResult {
  if (!isValidRevalidateSecret(input.providedSecret, input.expectedSecret)) {
    return {
      status: 401,
      body: { success: false, message: 'Unauthorized' },
    };
  }

  if (typeof input.body !== 'object' || input.body === null || Array.isArray(input.body)) {
    return {
      status: 400,
      body: { success: false, message: 'Invalid request body' },
    };
  }

  const payload = input.body as { paths?: unknown; tags?: unknown };

  if (
    payload.paths !== undefined &&
    (!isStringArray(payload.paths) || payload.paths.some((path) => !path.startsWith('/')))
  ) {
    return {
      status: 400,
      body: {
        success: false,
        message: 'paths must be a non-empty string array starting with /',
      },
    };
  }

  if (payload.tags !== undefined && !isStringArray(payload.tags)) {
    return {
      status: 400,
      body: { success: false, message: 'tags must be a non-empty string array' },
    };
  }

  const paths = payload.paths ?? [];
  const tags = payload.tags ?? [];

  for (const path of paths) {
    input.revalidatePath(path);
  }
  for (const tag of tags) {
    input.revalidateTag(tag, 'max');
  }

  return {
    status: 200,
    body: {
      success: true,
      revalidated: { paths, tags },
    },
  };
}

export async function handleRevalidateRequest(
  input: RevalidateRequestInput,
): Promise<RevalidateResult> {
  if (!isValidRevalidateSecret(input.providedSecret, input.expectedSecret)) {
    return {
      status: 401,
      body: { success: false, message: 'Unauthorized' },
    };
  }

  let body: unknown = null;
  try {
    body = await input.readBody();
  } catch {
    return {
      status: 400,
      body: { success: false, message: 'Invalid JSON body' },
    };
  }

  return executeRevalidate({
    providedSecret: input.providedSecret,
    expectedSecret: input.expectedSecret,
    body,
    revalidatePath: input.revalidatePath,
    revalidateTag: input.revalidateTag,
  });
}
