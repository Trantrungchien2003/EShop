import { afterEach, expect, it, vi } from "vitest";

import { publishAllArticles, setArticlePublished } from "./publish-articles";

const text = { title: "t", slug: "s", summary: "m", body: "b" };
const detail = (id: number, isPublished = false) => ({
  id,
  kind: "guide",
  isPublished,
  vi: text,
  en: text,
  version: `v${id}`,
});

function stubApi(answer: (url: string, init?: RequestInit) => Response) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) =>
    answer(url, init),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

it("publishes the saved article with its current version", async () => {
  const fetchMock = stubApi(() => Response.json(detail(7)));

  expect((await setArticlePublished(7, true)).status).toBe("saved");
  const [url, init] = fetchMock.mock.calls[1];
  expect(url).toBe("/api/admin/articles/7");
  expect(init?.method).toBe("PUT");
  expect(JSON.parse(String(init?.body))).toEqual({
    ...detail(7),
    isPublished: true,
  });
});

it("does not save an article that is already published", async () => {
  const fetchMock = stubApi(() => Response.json(detail(7, true)));

  expect((await setArticlePublished(7, true)).status).toBe("saved");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("publishes all hidden articles oldest first and names those that fail", async () => {
  const saved: string[] = [];
  stubApi((url, init) => {
    if (init?.method === "PUT") {
      saved.push(url);
      return new Response(null, { status: url.endsWith("/2") ? 412 : 200 });
    }
    if (url.includes("status=hidden")) {
      const items = [3, 2, 1].map((id) => ({ id, viTitle: `Bài ${id}` }));
      return Response.json({ items, totalCount: 3 });
    }
    return Response.json(detail(Number(url.split("/").at(-1))));
  });

  expect(await publishAllArticles()).toEqual({
    publishedCount: 2,
    failedTitles: ["Bài 2"],
  });
  expect(saved.map((url) => url.at(-1))).toEqual(["1", "2", "3"]);
});

it("reads every page of hidden articles", async () => {
  const fetchMock = stubApi(() =>
    Response.json({ items: [], totalCount: 150 }),
  );

  await publishAllArticles();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("reports a list that cannot be read", async () => {
  stubApi(() => new Response(null, { status: 401 }));

  expect((await publishAllArticles()).error?.status).toBe("signedOut");
});
