const encoder = new TextEncoder();
const limits = { attempts: 6, window: 15 * 60 * 1000 };
const rooms = [
  {
    id: "tunggi-liyue",
    title: "Chiroqlar zali",
    image: "/collection/lanterns.jpg",
    alt: "Liyue bandargohida yonayotgan chiroqlar",
    note: "Liyue bandargohini tunda tomosha qil. Chiroqlar suv yuzida aks etadi, tomlar esa oltin nurlar bilan ajralib turadi.",
    file: "Liyue-tungi-chiroqlar.jpg",
  },
  {
    id: "libos",
    title: "Hu Tao portretlari",
    image: "/collection/cherries.jpg",
    alt: "Cherries Snow libosidagi Hu Tao",
    note: "Cherries Snow libosidagi Hu Tao. Portretni ochib, libosdagi gul naqshlari va bosh kiyimidagi tafsilotlarni yaqinroq ko‘r.",
  },
  {
    id: "ovoz",
    title: "Ovoz xonasi",
    image: "/hutao.webp",
    alt: "Hu Tao va uning arvohi",
    note: "Hu Taoning suhbat, sayohat va jangdagi ovoz yozuvlarini to‘rt tilda tingla.",
    audio: true,
  },
  {
    id: "fan-art",
    title: "Muxlislar galereyasi",
    image: "/fan.webp",
    alt: "Hu Tao fan-art",
    note: "Hu Tao haqidagi fan-art va muallifi.",
    frame: "ink",
    gallery: [
      {
        caption: "Olovli kapalaklar · takeno omoti",
        src: "/fan.webp",
        credit: "https://wall.alphacoders.com/big.php?i=1306071",
      },
    ],
  },
  {
    id: "fonlar",
    title: "Fon rasmlari zali",
    image: "/media/hu-tao-tunggi-liyue.webp",
    alt: "Hu Tao va tungi Liyue",
    note: "Telefonga mos tik fon rasmlari. Rasmni ochib, JPG formatida yuklab ol.",
    frame: "gold",
    gallery: [
      {
        caption: "Hu Tao · Tunggi Liyue",
        src: "/media/hu-tao-tunggi-liyue.jpg",
        download: true,
      },
      {
        caption: "Cherries Snow",
        src: "/media/hu-tao-cherries-snow.jpg",
        download: true,
      },
      {
        caption: "Liyue chiroqlari",
        src: "/media/liyue-chiroqlari.jpg",
        download: true,
      },
      {
        caption: "Liyue bandargohi",
        src: "/media/liyue-bandargohi.jpg",
        download: true,
      },
      {
        caption: "Cherries Snow · portret",
        src: "/media/cherries-portret.jpg",
        download: true,
      },
    ],
  },
  {
    id: "video",
    title: "Kino zali",
    image: "/demo.jpg",
    alt: "Hu Tao videosi muqovasi",
    note: "Hu Taoning rasmiy tizerlari, qobiliyatlar sharhi va Cherries Snow-Laden libosi namoyishi.",
    videos: true,
  },
];

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

const guestCookie = "__Host-wangsheng-visitor";
const guestSessionSeconds = 60 * 60 * 24 * 180;

function readCookie(request, name) {
  return request.headers
    .get("cookie")
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(name + "="))
    ?.slice(name.length + 1);
}

async function fingerprint(value) {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return bytesToHex(new Uint8Array(hash));
}

async function guestId(token) {
  return "guest:" + (await fingerprint(token));
}

async function guestReference(id) {
  return (await fingerprint(id)).slice(0, 10).toUpperCase();
}

async function visitorIdentity(request, env) {
  const token = readCookie(request, guestCookie);
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const id = await guestId(token);
    if (await member(env.DB, id)) return { id, isGuest: true };
  }
  return { id: request.headers.get("oai-authenticated-user-id") };
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

async function digest(code, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(code),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: encoder.encode(salt),
      iterations: 100000,
    },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(derived));
}

function matches(left, right) {
  let result = left.length ^ right.length;
  for (let i = 0; i < left.length; i += 1)
    result |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return result === 0;
}

async function recordAttempt(db, key) {
  const now = Date.now();
  const threshold = now - limits.window;
  return db
    .prepare(
      `INSERT INTO museum_attempts VALUES (?, 1, ?)
      ON CONFLICT(user_id) DO UPDATE SET attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,
      window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END
      WHERE window_start<=? OR attempts<? RETURNING attempts`,
    )
    .bind(key, now, threshold, threshold, threshold, limits.attempts)
    .first();
}

async function member(db, id) {
  return db
    .prepare("SELECT state FROM museum_requests WHERE user_id = ?")
    .bind(id)
    .first();
}

async function parseInput(request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return null;
  if (Number(request.headers.get("content-length")) > 8192 || !request.body)
    return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}

const documentPolicy =
  "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";

function serve(asset, request, privateAsset = false) {
  const [type, encoded] = asset;
  const data = Uint8Array.from(atob(encoded), (value) => value.charCodeAt(0));
  const headers = new Headers({
    "content-type": type,
    "x-content-type-options": "nosniff",
    "cache-control": privateAsset ? "private, no-store" : "no-cache",
    "accept-ranges": "bytes",
  });
  if (type.startsWith("text/html")) {
    // Admin pages include the owner-only session and are only used as top-level pages.
    headers.set(
      "content-security-policy",
      privateAsset
        ? documentPolicy.replace(
            "frame-ancestors 'self'",
            "frame-ancestors 'none'",
          )
        : documentPolicy,
    );
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
  }
  const range = request.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  if (range && type.startsWith("audio/")) {
    const start = Number(range[1]);
    const end = Math.min(
      range[2] ? Number(range[2]) : data.length - 1,
      data.length - 1,
    );
    if (start > end)
      return new Response(null, {
        status: 416,
        headers: { "content-range": `bytes */${data.length}` },
      });
    headers.set("content-range", `bytes ${start}-${end}/${data.length}`);
    headers.set("content-length", String(end - start + 1));
    return new Response(
      request.method === "HEAD" ? null : data.slice(start, end + 1),
      { status: 206, headers },
    );
  }
  headers.set("content-length", String(data.length));
  return new Response(request.method === "HEAD" ? null : data, { headers });
}

async function api(request, env, path, origin) {
  const db = env.DB;
  const adminPath = path.startsWith("/api/museum/admin/");
  if (
    adminPath &&
    request.method === "POST" &&
    request.headers.get("origin") !== origin
  )
    return json({ message: "So‘rov saytning o‘zidan yuborilishi kerak." }, 403);
  if (path === "/api/museum/admin/unlock" && request.method === "POST")
    return museumAdminLogin(request, env);
  if (adminPath && !(await hasMuseumAdmin(request, env)))
    return json({ message: "Admin paneliga kir." }, 403);
  if (path === "/api/museum/admin/logout" && request.method === "POST")
    return adminCookieResponse("", 0, { signedOut: true });
  const user = adminPath ? null : await visitorIdentity(request, env);
  if (request.method === "GET" && path === "/api/museum/status") {
    const lookup = user.id ? await member(db, user.id) : null;
    return json({
      state: lookup?.state ?? "new",
      reference:
        user.isGuest && lookup?.state === "pending"
          ? await guestReference(user.id)
          : null,
    });
  }
  if (request.method === "GET" && path === "/api/museum/rooms") {
    if (!user.id || (await member(db, user.id))?.state !== "approved")
      return json({ message: "Muzeyga kirish hali tasdiqlanmagan." }, 403);
    const hidden = await hiddenHallIds(db);
    return json({
      rooms: [...rooms, ...(await exhibitHalls(db, false))].filter(
        (room) => !hidden.has(room.id),
      ),
    });
  }
  if (request.method === "GET" && path === "/api/museum/exhibition") {
    if (!user.id || (await member(db, user.id))?.state !== "approved")
      return json({ message: "Muzeyga kirish tasdiqlanmagan." }, 403);
    const query = new URL(request.url).searchParams;
    const id = query.get("id");
    const offset =
      Math.max(0, Math.min(2147483647, Number(query.get("offset")) || 0)) | 0;
    return validExhibitId(id)
      ? exhibitImages(db, id, offset, false)
      : json({ message: "Zal topilmadi." }, 404);
  }
  const exhibitPath = "/api/museum/admin/exhibits/";
  if (path.startsWith(exhibitPath))
    return manageExhibits(
      request,
      env,
      path.slice(exhibitPath.length),
      new URL(request.url),
    );
  if (request.method === "GET" && path === "/api/museum/admin/requests") {
    const ready = await db
      .prepare("SELECT id FROM museum_settings WHERE id = 1")
      .first();
    const data = await db
      .prepare(
        "SELECT user_id, display_name, state, created_at FROM museum_requests ORDER BY CASE WHEN state='pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 200",
      )
      .all();
    return json({
      configured: Boolean(ready),
      requests: await Promise.all(
        data.results.map(async (record) => ({
          ...record,
          reference: record.user_id.startsWith("guest:")
            ? await guestReference(record.user_id)
            : null,
        })),
      ),
    });
  }
  if (request.method !== "POST")
    return json({ message: "Yo‘l topilmadi." }, 404);
  if (request.headers.get("origin") !== origin)
    return json({ message: "So‘rov saytning o‘zidan yuborilishi kerak." }, 403);
  const input = await parseInput(request);
  if (!input || typeof input !== "object")
    return json({ message: "So‘rovni o‘qib bo‘lmadi." }, 400);

  if (path === "/api/museum/admin/password")
    return changeMuseumAdminPassword(env, input);

  if (path === "/api/museum/admin/code") {
    const code = typeof input.code === "string" ? input.code.trim() : "";
    if (code.length < 8 || code.length > 64)
      return json(
        { message: "Kirish kodi 8–64 belgidan iborat bo‘lsin." },
        400,
      );
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await digest(code, salt);
    await db
      .prepare(
        "INSERT INTO museum_settings VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET salt=excluded.salt, code_hash=excluded.code_hash",
      )
      .bind(salt, hash)
      .run();
    return json({ message: "Kirish kodi saqlandi." });
  }

  if (path === "/api/museum/admin/decision") {
    const { id, decision } = input;
    if (
      typeof id !== "string" ||
      !["approved", "denied", "revoked", "restore"].includes(decision)
    )
      return json({ message: "Qaror tanlanmagan." }, 400);
    const restoring = decision === "restore";
    const expected = restoring ? "revoked" : decision === "revoked" ? "approved" : "pending";
    const next = restoring ? "approved" : decision;
    const change = await db
      .prepare(
        "UPDATE museum_requests SET state=?, decided_at=? WHERE user_id=? AND state=?",
      )
      .bind(next, Date.now(), id, expected)
      .run();
    return change.meta.changes === 1
      ? json({ message: "Qaror saqlandi." })
      : json({ message: "So‘rov holati allaqachon o‘zgargan." }, 409);
  }

  if (path === "/api/museum/request") {
    const current = user.id ? (await member(db, user.id))?.state : null;
    if (
      current === "pending" ||
      current === "approved" ||
      current === "revoked"
    )
      return json({
        state: current,
        reference:
          user.isGuest && current === "pending"
            ? await guestReference(user.id)
            : null,
      });
    const settings = await db
      .prepare("SELECT salt, code_hash FROM museum_settings WHERE id=1")
      .first();
    if (!settings)
      return json(
        { message: "Administrator hali kirish kodini o‘rnatmagan." },
        409,
      );
    const code = typeof input.code === "string" ? input.code.trim() : "";
    const name =
      typeof input.name === "string"
        ? input.name.trim().replace(/\s+/g, " ")
        : "";
    if (name.length < 2 || name.length > 60)
      return json({ message: "Ismingni 2–60 belgida yoz." }, 400);
    if (code.length < 8 || code.length > 64)
      return json({ message: "Kirish kodini tekshir." }, 400);

    const guest = !user.id || user.isGuest;
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const attemptKey = guest
      ? "museum-network:" + (await fingerprint(ip))
      : user.id;
    if (!(await recordAttempt(db, attemptKey)))
      return json(
        { message: "Urinishlar limiti tugadi. 15 daqiqadan keyin qayta urin." },
        429,
      );
    if (!matches(await digest(code, settings.salt), settings.code_hash))
      return json({ message: "Kirish kodi xato." }, 400);

    const token = user.id
      ? null
      : bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const id = user.id ?? (await guestId(token));
    const reference = await guestReference(id);

    await db
      .prepare(
        `INSERT INTO museum_requests (user_id, display_name, state, created_at) VALUES (?, ?, 'pending', ?)
      ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name, state='pending', created_at=excluded.created_at, decided_at=NULL
      WHERE museum_requests.state = 'denied'`,
      )
      .bind(id, name, Date.now())
      .run();
    const state = (await member(db, id))?.state ?? "pending";
    const response = json({
      state,
      reference: guest && state === "pending" ? reference : null,
    });
    if (token) {
      response.headers.set(
        "set-cookie",
        `${guestCookie}=${token}; Max-Age=${guestSessionSeconds}; Path=/; Secure; HttpOnly; SameSite=Lax`,
      );
    }
    return response;
  }
  return json({ message: "Yo‘l topilmadi." }, 404);
}

async function serveMuseumAudio(request, env, path) {
  const user = await visitorIdentity(request, env);
  if (!user.id || (await member(env.DB, user.id))?.state !== "approved")
    return json({ message: "Muzeyga kirish tasdiqlanmagan." }, 403);
  if (await isHiddenHall(env.DB, "ovoz"))
    return new Response(null, { status: 404 });
  const route = path.match(/^\/museum-audio\/(en|ja|zh|ko)\/(\d{1,4})$/);
  const stored =
    route &&
    collection[`/collection/voices/${route[1]}-${Number(route[2])}.mp3`];
  return stored
    ? serve(stored, request, true)
    : new Response(null, { status: 404 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    try {
      if (path.startsWith("/api/museum/"))
        return await api(request, env, path, url.origin);
      if (request.method !== "GET" && request.method !== "HEAD")
        return new Response(null, { status: 405 });
      if (path.startsWith("/museum-audio/"))
        return await serveMuseumAudio(request, env, path);
      if (path.startsWith("/exhibits/"))
        return await serveExhibit(request, env, path);
      if (Object.hasOwn(collection, path)) {
        const user = await visitorIdentity(request, env);
        if (!user.id || (await member(env.DB, user.id))?.state !== "approved")
          return json({ message: "Muzeyga kirish tasdiqlanmagan." }, 403);
        const dedicatedRoom = {
          "/collection/lanterns.jpg": "tunggi-liyue",
          "/collection/cherries.jpg": "libos",
          "/collection/hu-tao-voices.json": "ovoz",
        }[path];
        if (dedicatedRoom && (await isHiddenHall(env.DB, dedicatedRoom)))
          return new Response(null, { status: 404 });
        if (
          path.startsWith("/collection/voices/") &&
          (await isHiddenHall(env.DB, "ovoz"))
        )
          return new Response(null, { status: 404 });
        return serve(collection[path], request, true);
      }
      if (path === "/admin") {
        if (!(await hasMuseumAdmin(request, env)))
          return serve(assets["/admin-lock.html"], request, true);
        return serve(assets["/admin.html"], request, true);
      }
      const pages = { "/": "/index.html", "/muzey": "/museum.html" };
      const key = pages[path] ?? path;
      if (
        ["/admin.html", "/admin-lock.html"].includes(path) ||
        !Object.hasOwn(assets, key)
      )
        return new Response("Sahifa topilmadi.", { status: 404 });
      return serve(assets[key], request, path === "/admin");
    } catch (error) {
      console.error(
        "Museum request failed",
        error instanceof Error ? error.name : "Unknown",
      );
      return json(
        {
          message:
            "Xizmat vaqtincha javob bermadi. Bir ozdan keyin qayta urin.",
        },
        503,
      );
    }
  },
};
