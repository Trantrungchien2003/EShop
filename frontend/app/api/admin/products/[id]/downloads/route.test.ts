import { afterEach, expect, it, vi } from "vitest";

import { POST } from "./route";

const PATH = "/api/admin/products/7/downloads";

afterEach(() => {
  vi.unstubAllGlobals();
});

function upload(headers: HeadersInit) {
  const request = new Request(`http://localhost:3000${PATH}`, {
    method: "POST",
    headers,
    body: "the file",
  });
  return POST(request, { params: Promise.resolve({ id: "7" }) });
}

it("passes the file and the session on and returns the answer", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(
      Response.json({ errors: { file: ["Not accepted"] } }, { status: 400 }),
    );
  vi.stubGlobal("fetch", fetchMock);

  const response = await upload({
    cookie: "EShop.Session=abc",
    "content-type": "multipart/form-data; boundary=x",
    "x-forwarded-for": "10.0.0.1",
  });

  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toEqual({
    errors: { file: ["Not accepted"] },
  });
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toMatch(new RegExp(`${PATH}$`));
  expect(init.method).toBe("POST");
  expect(Object.fromEntries(init.headers as Headers)).toEqual({
    cookie: "EShop.Session=abc",
    "content-type": "multipart/form-data; boundary=x",
  });
  await expect(new Response(init.body).text()).resolves.toBe("the file");
});

it("does not read files from visitors who are not signed in", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);

  const response = await upload({ cookie: "other=1" });

  expect(response.status).toBe(401);
  expect(fetchMock).not.toHaveBeenCalled();
});
