const maxExhibitBytes = 12 * 1024 * 1024;
const frameNames = ["gold", "ink", "ivory"];
const validExhibitId = (id) =>
  typeof id === "string" && /^[a-f0-9-]{36}$/.test(id);

function exhibitFormat(bytes) {
  const ascii = (offset, length) =>
    String.fromCharCode(...bytes.slice(offset, offset + length));
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg";
  if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (["GIF87a", "GIF89a"].includes(ascii(0, 6))) return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (
    ascii(4, 4) === "ftyp" &&
    (ascii(8, 4) === "avif" || ascii(8, 4) === "avis")
  )
    return "image/avif";
  if (ascii(0, 2) === "BM") return "image/bmp";
  if (bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0)
    return "image/x-icon";
  return null;
}

async function readExhibit(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxExhibitBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function hiddenHallIds(db) {
  const { results } = await db
    .prepare("SELECT id FROM museum_hidden_halls")
    .all();
  return new Set(results.map(({ id }) => id));
}

async function isHiddenHall(db, id) {
  return Boolean(
    await db
      .prepare("SELECT id FROM museum_hidden_halls WHERE id=?")
      .bind(id)
      .first(),
  );
}

async function exhibitHalls(db, admin) {
  const query = `SELECT h.id,h.title,h.description,h.frame,h.published,
    (SELECT id FROM exhibition_images WHERE hall_id=h.id ORDER BY position,id LIMIT 1) AS cover,
    (SELECT COUNT(*) FROM exhibition_images WHERE hall_id=h.id) AS image_count
    FROM exhibition_halls h ${admin ? "" : "WHERE h.published=1"} ORDER BY h.created_at DESC,h.id`;
  const { results } = await db.prepare(query).all();
  return results.map(({ cover, ...hall }) => ({
    ...hall,
    managed: true,
    note: hall.description,
    image: cover ? "/exhibits/" + cover : null,
  }));
}

async function exhibitImages(db, id, offset, admin) {
  const room = await db
    .prepare("SELECT id,published FROM exhibition_halls WHERE id=?")
    .bind(id)
    .first();
  if (!room || (!admin && (!room.published || (await isHiddenHall(db, id)))))
    return json({ message: "Zal ochiq emas." }, 404);
  const { results } = await db
    .prepare(
      "SELECT id,caption FROM exhibition_images WHERE hall_id=? ORDER BY position,id LIMIT 25 OFFSET ?",
    )
    .bind(id, offset)
    .all();
  return json({
    images: results
      .slice(0, 24)
      .map((image) => ({ ...image, src: "/exhibits/" + image.id })),
    next: results.length > 24 ? offset + 24 : null,
  });
}

async function serveExhibit(request, env, path) {
  const id = path.slice("/exhibits/".length);
  if (!validExhibitId(id)) return new Response(null, { status: 404 });
  const managing = await hasMuseumAdmin(request, env);
  const user = managing ? null : await visitorIdentity(request, env);
  if (
    !managing &&
    (!user.id || (await member(env.DB, user.id))?.state !== "approved")
  )
    return json({ message: "Muzeyga kirish tasdiqlanmagan." }, 403);
  const image = await env.DB.prepare(
    "SELECT h.id,h.published FROM exhibition_images i JOIN exhibition_halls h ON h.id=i.hall_id WHERE i.id=?",
  )
    .bind(id)
    .first();
  if (
    !image ||
    (!managing && (!image.published || (await isHiddenHall(env.DB, image.id))))
  )
    return new Response(null, { status: 404 });
  const object =
    request.method === "HEAD"
      ? await env.BUCKET.head(id)
      : await env.BUCKET.get(id);
  if (!object) return new Response(null, { status: 404 });
  return new Response(request.method === "HEAD" ? null : object.body, {
    headers: {
      "content-type": object.httpMetadata.contentType,
      "cache-control": "private, no-store",
      "content-length": String(object.size),
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}

async function manageExhibits(request, env, path, url) {
  const db = env.DB;
  const id = url.searchParams.get("id");
  const offset =
    Math.max(
      0,
      Math.min(2147483647, Number(url.searchParams.get("offset")) || 0),
    ) | 0;
  if (request.method === "GET") {
    if (path === "halls") {
      const hidden = await hiddenHallIds(db);
      const builtin = rooms.map(({ id, title }) => ({
        id,
        title,
        builtin: true,
        published: true,
      }));
      return json({
        halls: [...(await exhibitHalls(db, true)), ...builtin].map((hall) => ({
          ...hall,
          removed: hidden.has(hall.id),
        })),
      });
    }
    if (path === "images" && validExhibitId(id))
      return exhibitImages(db, id, offset, true);
  }
  if (request.method !== "POST")
    return json({ message: "Yo‘l topilmadi." }, 404);
  if (request.headers.get("origin") !== url.origin)
    return json({ message: "So‘rov saytning o‘zidan yuborilishi kerak." }, 403);
  if (path === "upload" && validExhibitId(id)) {
    if (
      !(await db
        .prepare("SELECT id FROM exhibition_halls WHERE id=?")
        .bind(id)
        .first())
    )
      return json({ message: "Zal topilmadi." }, 404);
    if (Number(request.headers.get("content-length")) > maxExhibitBytes)
      return json({ message: "Bir rasm 12 MB gacha bo‘lishi kerak." }, 413);
    const bytes = await readExhibit(request);
    if (!bytes?.length)
      return json({ message: "Fayl bo‘sh yoki 12 MB dan katta." }, 413);
    const type = exhibitFormat(bytes);
    if (!type) return json({ message: "Rasm formati ochilmadi." }, 415);
    const imageId = crypto.randomUUID();
    const caption = (
      url.searchParams.get("caption")?.trim() || "Eksponat"
    ).slice(0, 100);
    await env.BUCKET.put(imageId, bytes, {
      httpMetadata: { contentType: type },
    });
    try {
      await db
        .prepare(
          "INSERT INTO exhibition_images SELECT ?,?,?,COALESCE(MAX(position),0)+1 FROM exhibition_images WHERE hall_id=?",
        )
        .bind(imageId, id, caption, id)
        .run();
    } catch (error) {
      await env.BUCKET.delete(imageId);
      throw error;
    }
    return json({ id: imageId }, 201);
  }
  const data = await parseInput(request);
  if (!data) return json({ message: "So‘rovni o‘qib bo‘lmadi." }, 400);
  if (path === "save") {
    const title = typeof data.title === "string" ? data.title.trim() : "";
    const description =
      typeof data.description === "string" ? data.description.trim() : "";
    if (
      !title ||
      title.length > 70 ||
      description.length > 350 ||
      !frameNames.includes(data.frame)
    )
      return json({ message: "Zal ma’lumotlarini tekshir." }, 400);
    if (data.id) {
      if (!validExhibitId(data.id))
        return json({ message: "Zal topilmadi." }, 404);
      const change = await db
        .prepare(
          "UPDATE exhibition_halls SET title=?,description=?,frame=? WHERE id=?",
        )
        .bind(title, description, data.frame, data.id)
        .run();
      return change.meta.changes
        ? json({ id: data.id })
        : json({ message: "Zal topilmadi." }, 404);
    }
    const hallId = crypto.randomUUID();
    await db
      .prepare(
        "INSERT INTO exhibition_halls (id,title,description,frame,created_at) VALUES (?,?,?,?,?)",
      )
      .bind(hallId, title, description, data.frame, Date.now())
      .run();
    return json({ id: hallId }, 201);
  }
  if (path === "visibility" && typeof data.removed === "boolean") {
    const builtin = rooms.some((room) => room.id === data.id);
    const custom =
      validExhibitId(data.id) &&
      (await db
        .prepare("SELECT id FROM exhibition_halls WHERE id=?")
        .bind(data.id)
        .first());
    if (!builtin && !custom) return json({ message: "Zal topilmadi." }, 404);
    if (data.removed)
      await db
        .prepare("INSERT OR IGNORE INTO museum_hidden_halls (id) VALUES (?)")
        .bind(data.id)
        .run();
    else
      await db
        .prepare("DELETE FROM museum_hidden_halls WHERE id=?")
        .bind(data.id)
        .run();
    return json({ saved: true });
  }
  if (
    path === "publish" &&
    validExhibitId(data.id) &&
    typeof data.published === "boolean"
  ) {
    await db
      .prepare("UPDATE exhibition_halls SET published=? WHERE id=?")
      .bind(Number(data.published), data.id)
      .run();
    return json({ saved: true });
  }
  if (!validExhibitId(data.id))
    return json({ message: "Eksponat topilmadi." }, 404);
  if (
    path === "caption" &&
    typeof data.caption === "string" &&
    data.caption.trim() &&
    data.caption.length <= 100
  ) {
    await db
      .prepare("UPDATE exhibition_images SET caption=? WHERE id=?")
      .bind(data.caption.trim(), data.id)
      .run();
    return json({ saved: true });
  }
  if (path === "remove") {
    await db
      .prepare("DELETE FROM exhibition_images WHERE id=?")
      .bind(data.id)
      .run();
    await env.BUCKET.delete(data.id);
    return json({ saved: true });
  }
  if (path === "cover") {
    await db
      .prepare(
        `UPDATE exhibition_images AS image SET position=(SELECT COALESCE(MIN(position),0)-1 FROM exhibition_images WHERE hall_id=image.hall_id) WHERE id=?`,
      )
      .bind(data.id)
      .run();
    return json({ saved: true });
  }
  return json({ message: "Yo‘l topilmadi." }, 404);
}
