// flomo.ts

// 保证 fetch 在 Node.js 16/18/20 都可用
let _fetch: typeof fetch;

if (typeof fetch === "undefined") {
  // Node.js < 18 没有全局 fetch，用 node-fetch
  // 注意要先安装依赖： npm install node-fetch
  // @ts-ignore
  _fetch = (await import("node-fetch")).default;
} else {
  // Node.js 18+ 已内置 fetch
  _fetch = fetch;
}

export class FlomoClient {
  private apiUrl: string;

  constructor({ apiUrl }: { apiUrl: string }) {
    this.apiUrl = apiUrl;
  }

  async writeNote({ content }: { content: string }) {
    const resp = await _fetch(this.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content }),
    });

    if (!resp.ok) {
      throw new Error(`Flomo API request failed: ${resp.status} ${resp.statusText}`);
    }

    return await resp.json();
  }
}
