import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getAllowedClientKeys(): string[] {
  const keys: string[] = [];
  const rawPub = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (rawPub) {
    try {
      const parsed = JSON.parse(rawPub);
      for (const val of Object.values(parsed)) {
        if (typeof val === "string" && val) keys.push(val);
      }
    } catch {
      // ignore malformed JSON
    }
  }
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (anon) keys.push(anon);
  return keys;
}

function getServerKey(): string {
  const rawSecret = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (rawSecret) {
    try {
      const parsed = JSON.parse(rawSecret);
      if (typeof parsed?.default === "string" && parsed.default) return parsed.default;
      const first = Object.values(parsed)[0];
      if (typeof first === "string" && first) return first;
    } catch {
      // fall through
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

function sanitizeNameToken(name: string): string {
  const token = name
    .toUpperCase()
    .replace(/Ä/g, "AE")
    .replace(/Ö/g, "OE")
    .replace(/Ü/g, "UE")
    .replace(/ß/g, "SS")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  return token || "USER";
}

function isValidBirthDateUnder2021(rawDate: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(rawDate)) return false;
  const [yStr, mStr, dStr] = rawDate.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (y < 1900 || y > 2020) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2_100000$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "pbkdf2_100000") return false;
  const salt = fromHex(parts[1]);
  const expected = fromHex(parts[2]);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      key,
      256,
    ),
  );
  if (bits.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ expected[i];
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  const incomingKey = req.headers.get("apikey") ?? "";
  const allowedKeys = getAllowedClientKeys();
  if (allowedKeys.length > 0 && !allowedKeys.includes(incomingKey)) {
    return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serverKey = getServerKey();
  if (!supabaseUrl || !serverKey) {
    return jsonResponse({ ok: false, error: "Server configuration missing" }, 500);
  }

  const admin = createClient(supabaseUrl, serverKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON" }, 400);
  }

  const action = String(body.action ?? "");

  if (action === "verify-id") {
    const cleanId = String(body.staffId ?? "").trim().toUpperCase();
    if (!cleanId) {
      return jsonResponse({ ok: true, valid: false });
    }
    if (cleanId === "CREATEUSER") {
      return jsonResponse({ ok: true, valid: true, mode: "createuser" });
    }

    const { data, error } = await admin
      .from("ehoser_users")
      .select("id, password_hash")
      .eq("staff_id", cleanId)
      .maybeSingle();

    if (error) {
      return jsonResponse({ ok: false, error: "Database lookup failed" }, 500);
    }

    return jsonResponse({
      ok: true,
      valid: Boolean(data),
      mode: data ? "login" : null,
      requiresPassword: Boolean(data?.password_hash),
    });
  }

  if (action === "verify-password") {
    const cleanId = String(body.staffId ?? "").trim().toUpperCase();
    const password = String(body.password ?? "");
    if (!cleanId) {
      return jsonResponse({ ok: true, valid: false });
    }

    const { data, error } = await admin
      .from("ehoser_users")
      .select("id, password_hash")
      .eq("staff_id", cleanId)
      .maybeSingle();

    if (error || !data) {
      return jsonResponse({ ok: true, valid: false });
    }

    if (!data.password_hash) {
      return jsonResponse({ ok: true, valid: true });
    }

    const valid = password.length > 0 && await verifyPassword(password, data.password_hash);
    return jsonResponse({ ok: true, valid });
  }

  if (action === "init-create") {
    const firstName = String(body.firstName ?? "").trim();
    if (!firstName || firstName.length > 60) {
      return jsonResponse({ ok: false, error: "Bitte einen gültigen Vornamen eingeben." }, 400);
    }

    const token = crypto.randomUUID().replace(/-/g, "");
    const { error } = await admin.from("create_sessions").insert({
      token,
      first_name: firstName,
    });

    if (error) {
      return jsonResponse({ ok: false, error: "Link konnte nicht gespeichert werden." }, 500);
    }

    return jsonResponse({ ok: true, token, firstName });
  }

  if (action === "get-create-session") {
    const token = String(body.token ?? "").trim();
    if (!token) {
      return jsonResponse({ ok: false, error: "Fehlender Token." }, 400);
    }

    const { data, error } = await admin
      .from("create_sessions")
      .select("token, first_name, completed, created_staff_id, expires_at")
      .eq("token", token)
      .maybeSingle();

    if (error || !data) {
      return jsonResponse({ ok: false, error: "Erstellungs-Link nicht gefunden." }, 404);
    }

    if (new Date(data.expires_at).getTime() < Date.now()) {
      return jsonResponse({ ok: false, error: "Dieser Link ist abgelaufen." }, 410);
    }

    return jsonResponse({
      ok: true,
      token: data.token,
      firstName: data.first_name,
      completed: Boolean(data.completed),
      staffId: data.created_staff_id ?? null,
    });
  }

  if (action === "complete-create") {
    const token = String(body.token ?? "").trim();
    const lastName = String(body.lastName ?? "").trim();
    const birthDate = String(body.birthDate ?? "").trim();
    const sexualOrientationRaw = String(body.sexualOrientation ?? "").trim().toLowerCase();
    const safeCode = String(body.safeCode ?? "").trim().toLowerCase();
    const gender = String(body.gender ?? "").trim();
    const contact = String(body.contact ?? "").trim();
    const focus = String(body.focus ?? "").trim();
    const notes = String(body.notes ?? "").trim();
    const customStaffId = String(body.customStaffId ?? "").trim().toUpperCase();
    const password = String(body.password ?? "");

    if (!token) {
      return jsonResponse({ ok: false, error: "Fehlender Erstellungs-Token." }, 400);
    }

    const { data: session, error: sessionErr } = await admin
      .from("create_sessions")
      .select("token, first_name, completed, created_staff_id, expires_at")
      .eq("token", token)
      .maybeSingle();

    if (sessionErr || !session) {
      return jsonResponse({ ok: false, error: "Erstellungs-Link nicht gefunden." }, 404);
    }
    if (new Date(session.expires_at).getTime() < Date.now()) {
      return jsonResponse({ ok: false, error: "Dieser Link ist abgelaufen." }, 410);
    }
    if (session.completed) {
      return jsonResponse({
        ok: true,
        alreadyCompleted: true,
        staffId: session.created_staff_id,
        firstName: session.first_name,
      });
    }

    if (!lastName || lastName.length > 80) {
      return jsonResponse({ ok: false, error: "Bitte Nachnamen angeben." }, 400);
    }
    if (!isValidBirthDateUnder2021(birthDate)) {
      return jsonResponse({ ok: false, error: "Geburtsdatum muss 2020 oder früher sein." }, 400);
    }

    const safeBypass = safeCode === "safe";
    const allowedOrientations = ["aro", "bis", "homo"];
    let sexualOrientation: string | null = null;

    if (allowedOrientations.includes(sexualOrientationRaw)) {
      sexualOrientation = sexualOrientationRaw;
    } else if (!safeBypass) {
      return jsonResponse({ ok: false, error: "Bitte wähle eine sexuelle Orientierung (aro, bis, homo)." }, 400);
    }

    if (!gender || gender.length > 40) {
      return jsonResponse({ ok: false, error: "Bitte Geschlecht angeben." }, 400);
    }
    if (contact.length > 120) {
      return jsonResponse({ ok: false, error: "Kontakt darf maximal 120 Zeichen haben." }, 400);
    }
    if (!focus || focus.length > 80) {
      return jsonResponse({ ok: false, error: "Bitte Bereich / Schwerpunkt angeben." }, 400);
    }
    if (password.length > 128) {
      return jsonResponse({ ok: false, error: "Passwort darf maximal 128 Zeichen haben." }, 400);
    }

    let generatedStaffId = "";
    if (customStaffId) {
      if (customStaffId === "CREATEUSER" || !/^[A-Z0-9._-]{3,40}$/.test(customStaffId)) {
        return jsonResponse({ ok: false, error: "Ungültige benutzerdefinierte Mitarbeiter-ID (3–40 Zeichen: A–Z, 0–9, ., _, -)." }, 400);
      }
      const { data: existingCustom } = await admin
        .from("ehoser_users")
        .select("id")
        .eq("staff_id", customStaffId)
        .maybeSingle();
      if (existingCustom) {
        return jsonResponse({ ok: false, error: "Diese Mitarbeiter-ID ist bereits vergeben." }, 409);
      }
      generatedStaffId = customStaffId;
    } else {
      const nameToken = sanitizeNameToken(session.first_name);
      for (let attempt = 0; attempt < 10; attempt++) {
        const randBytes = new Uint32Array(1);
        crypto.getRandomValues(randBytes);
        const num = 1000 + (randBytes[0] % 9000);
        const candidate = `EL-SCI-EL${num}-${nameToken}`;

        const { data: existing } = await admin
          .from("ehoser_users")
          .select("id")
          .eq("staff_id", candidate)
          .maybeSingle();

        if (!existing) {
          generatedStaffId = candidate;
          break;
        }
      }
    }

    if (!generatedStaffId) {
      return jsonResponse({ ok: false, error: "Konnte keine eindeutige ID erzeugen." }, 500);
    }

    const passwordHash = password.length > 0 ? await hashPassword(password) : null;

    const { error: insertErr } = await admin.from("ehoser_users").insert({
      staff_id: generatedStaffId,
      first_name: session.first_name,
      last_name: lastName,
      birth_date: birthDate,
      sexual_orientation: sexualOrientation,
      orientation_bypassed: safeBypass && !sexualOrientation,
      gender,
      contact: contact || null,
      focus,
      notes: notes || null,
      password_hash: passwordHash,
    });

    if (insertErr) {
      return jsonResponse({ ok: false, error: "Nutzerdaten konnten nicht gespeichert werden." }, 500);
    }

    await admin
      .from("create_sessions")
      .update({ completed: true, created_staff_id: generatedStaffId })
      .eq("token", session.token);

    return jsonResponse({
      ok: true,
      staffId: generatedStaffId,
      firstName: session.first_name,
      lastName,
    });
  }

  return jsonResponse({ ok: false, error: "Unknown action" }, 400);
});
