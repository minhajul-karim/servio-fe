import { createServer } from "node:http";

const port = Number(process.env.FAKE_INBOX_PORT ?? "4010");

const emails = [];

let failNext = false;

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on("data", (chunk) => {
      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

function emailsFromTo(to) {
  if (typeof to === "string") {
    return [to];
  }

  if (!Array.isArray(to)) {
    return [];
  }

  return to.flatMap((entry) => {
    if (typeof entry === "string") {
      return [entry];
    }

    if (entry && typeof entry === "object" && typeof entry.email === "string") {
      return [entry.email];
    }

    return [];
  });
}

function htmlFromBody(body) {
  if (typeof body.htmlContent === "string") {
    return body.htmlContent;
  }

  if (typeof body.html === "string") {
    return body.html;
  }

  if (typeof body.textContent === "string") {
    return body.textContent;
  }

  if (typeof body.text === "string") {
    return body.text;
  }

  return "";
}

async function handleRequest(req, res) {
  const url = new URL(req.url ?? "/", "http://localhost");

  if (req.method === "GET" && url.pathname === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/__reset") {
    emails.length = 0;
    failNext = false;
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/__fail-next") {
    failNext = true;
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "GET" && url.pathname === "/emails") {
    const to = url.searchParams.get("to");

    const list = to
      ? emails.filter((email) => {
          return email.to.some((address) => {
            return address.toLowerCase() === to.toLowerCase();
          });
        })
      : emails;

    sendJson(res, 200, list);
    return;
  }

  if (req.method === "POST" && url.pathname === "/send") {
    const raw = await readBody(req);
    let body = {};

    try {
      body = JSON.parse(raw || "{}");
    } catch {
      body = {};
    }

    if (failNext) {
      failNext = false;
      sendJson(res, 500, { message: "fake inbox failure" });
      return;
    }

    emails.push({
      to: emailsFromTo(body.to),
      subject: typeof body.subject === "string" ? body.subject : "",
      html: htmlFromBody(body),
      receivedAt: new Date().toISOString(),
    });
    sendJson(res, 201, { messageId: "fake" });
    return;
  }

  sendJson(res, 404, { message: "not found" });
}

const server = createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error(error);

    if (!res.headersSent) {
      sendJson(res, 500, { message: "fake inbox error" });
    }
  });
});

server.listen(port, () => {
  console.error(`fake inbox listening on ${port}`);
});
