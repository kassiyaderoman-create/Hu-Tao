const museumAdminCookie = "__Host-wangsheng-owner";
const museumAdminSeconds = 8 * 60 * 60;

async function passwordRecord(db) {
  return db
    .prepare(
      "SELECT salt, password_hash FROM museum_admin_password WHERE id = 1",
    )
    .first();
}

async function verifyAdminPassword(env, record, code) {
  if (!code || code.length > 64) return false;
  if (record)
    return matches(await digest(code, record.salt), record.password_hash);
  return Boolean(env.MUSEUM_ADMIN_CODE && matches(env.MUSEUM_ADMIN_CODE, code));
}

async function museumAdminSignature(env, record, token) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.MUSEUM_ADMIN_SESSION_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const version = record?.password_hash ?? env.MUSEUM_ADMIN_CODE;
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(JSON.stringify(["museum-admin", version, token])),
  );
  return bytesToHex(new Uint8Array(signed));
}

async function hasMuseumAdmin(request, env) {
  if (!env.MUSEUM_ADMIN_SESSION_KEY) return false;
  const session = readCookie(request, museumAdminCookie)?.match(
    /^(\d{10}\.[a-f0-9]{32})\.([a-f0-9]{64})$/,
  );
  if (
    !session ||
    Number(session[1].slice(0, 10)) <= Math.floor(Date.now() / 1000)
  )
    return false;
  const record = await passwordRecord(env.DB);
  if (!record && !env.MUSEUM_ADMIN_CODE) return false;
  return matches(
    await museumAdminSignature(env, record, session[1]),
    session[2],
  );
}

function adminCookieResponse(value, maxAge, data) {
  const response = json(data);
  response.headers.set(
    "set-cookie",
    `${museumAdminCookie}=${value}; Max-Age=${maxAge}; Path=/; Secure; HttpOnly; SameSite=Strict`,
  );
  return response;
}

async function museumAdminLogin(request, env) {
  if (!env.MUSEUM_ADMIN_SESSION_KEY)
    return json({ message: "Admin kirishi hali sozlanmagan." }, 503);
  const input = await parseInput(request);
  const code = typeof input?.code === "string" ? input.code : "";
  if (!code || code.length > 64)
    return json({ message: "Admin parolini yoz." }, 400);
  const rateKey =
    "owner-login:" +
    (await fingerprint(request.headers.get("cf-connecting-ip") ?? "unknown"));
  if (!(await recordAttempt(env.DB, rateKey)))
    return json({ message: "15 daqiqadan keyin qayta urin." }, 429);
  const record = await passwordRecord(env.DB);
  if (!(await verifyAdminPassword(env, record, code)))
    return json({ message: "Admin paroli xato." }, 403);
  await env.DB.prepare("DELETE FROM museum_attempts WHERE user_id=?")
    .bind(rateKey)
    .run();
  const token = `${Math.floor(Date.now() / 1000) + museumAdminSeconds}.${bytesToHex(crypto.getRandomValues(new Uint8Array(16)))}`;
  return adminCookieResponse(
    `${token}.${await museumAdminSignature(env, record, token)}`,
    museumAdminSeconds,
    { unlocked: true },
  );
}

async function changeMuseumAdminPassword(env, input) {
  const { current, password, confirmation } = input;
  if (
    typeof current !== "string" ||
    typeof password !== "string" ||
    password.trim().length < 12 ||
    password.length > 64 ||
    password === current
  )
    return json(
      { message: "Avvalgisidan boshqa, 12–64 belgili yangi parol yoz." },
      400,
    );
  if (password !== confirmation)
    return json({ message: "Yangi parol va tasdiq bir xil bo‘lsin." }, 400);
  const record = await passwordRecord(env.DB);
  if (!(await verifyAdminPassword(env, record, current)))
    return json({ message: "Hozirgi parol xato." }, 403);
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await digest(password, salt);
  const db = env.DB;
  const update = record
    ? await db
        .prepare(
          "UPDATE museum_admin_password SET salt = ?, password_hash = ? WHERE id = 1 AND salt = ?",
        )
        .bind(salt, hash, record.salt)
        .run()
    : await db
        .prepare(
          "INSERT INTO museum_admin_password VALUES (1, ?, ?) ON CONFLICT(id) DO NOTHING",
        )
        .bind(salt, hash)
        .run();
  if (!update.meta.changes)
    return json({ message: "Parol allaqachon yangilangan. Qayta kir." }, 409);
  return adminCookieResponse("", 0, { message: "Parol yangilandi." });
}
