const cookieJar =
  globalThis.__testCookieJar ?? (globalThis.__testCookieJar = new Map());

export const mockCookieStore = {
  get(name) {
    const value = cookieJar.get(name);
    return value !== undefined ? { name, value } : undefined;
  },
  set(name, value, options) {
    if (options && options.maxAge === 0) {
      cookieJar.delete(name);
    } else {
      cookieJar.set(name, value);
    }
  },
  delete(name) {
    cookieJar.delete(name);
  },
  clear() {
    cookieJar.clear();
  },
};

export async function cookies() {
  return mockCookieStore;
}

export async function connection() {
  return undefined;
}

export class NextResponse extends Response {
  static json(body, init = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    return new NextResponse(JSON.stringify(body), {
      ...init,
      headers,
    });
  }
}
