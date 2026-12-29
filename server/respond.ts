export function fail(status: number, code: string, message: string): Response {
  return Response.json({ code, message }, { status });
}

export async function guarded(name: string, handle: () => Promise<Response>): Promise<Response> {
  try {
    return await handle();
  } catch (error) {
    const reference = crypto.randomUUID().slice(0, 8);
    console.error(`[${name} ${reference}]`, error);
    return fail(502, `${name}_failed`, `Server error, reference ${reference}.`);
  }
}
