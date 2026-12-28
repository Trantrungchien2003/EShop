import { afterEach, expect, it, vi } from "vitest";

import { saveFlag } from "./save-flag";

const category = {
  id: 3,
  sortOrder: 2,
  isActive: true,
  vi: { name: "Máy in" },
};

function stubApi(...answers: Response[]) {
  const fetchMock = vi.fn<typeof fetch>();
  answers.forEach((answer) => fetchMock.mockResolvedValueOnce(answer));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

it("sends the item back as it is saved, with only the flag changed", async () => {
  const fetchMock = stubApi(Response.json(category), Response.json(category));

  const result = await saveFlag("/api/admin/categories/3", "isActive", false);

  expect(result.status).toBe("saved");
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
    ...category,
    isActive: false,
  });
});

it("saves nothing when the flag already has the value", async () => {
  const fetchMock = stubApi(Response.json(category));

  expect((await saveFlag("/x", "isActive", true)).status).toBe("saved");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("saves nothing when the item cannot be read", async () => {
  const fetchMock = stubApi(new Response(null, { status: 404 }));

  expect((await saveFlag("/x", "isActive", true)).status).toBe("notFound");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("reports a change made elsewhere at the same moment", async () => {
  stubApi(Response.json(category), new Response(null, { status: 412 }));

  expect((await saveFlag("/x", "isActive", false)).status).toBe("outdated");
});
