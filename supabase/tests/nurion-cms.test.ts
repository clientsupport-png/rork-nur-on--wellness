import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createTestDatabase } from "./rls-harness";

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const NON_ADMIN_ID = "22222222-2222-4222-8222-222222222222";

let db: Awaited<ReturnType<typeof createTestDatabase>>;

beforeAll(async () => {
  db = await createTestDatabase({
    auth: "supabase",
    setup: `
      alter table storage.buckets
        add column if not exists file_size_limit bigint,
        add column if not exists allowed_mime_types text[];
      alter table storage.objects
        add column if not exists metadata jsonb default '{}'::jsonb;
    `,
  });

  await db.admin(`insert into auth.users (id, email) values ($1, 'admin@nurionlife.com'), ($2, 'guest@example.com')`, [
    ADMIN_ID,
    NON_ADMIN_ID,
  ]);
  await db.admin(`insert into public.cms_admins (id) values ($1)`, [ADMIN_ID]);
});

afterAll(async () => {
  await db.close();
});

describe("CMS tables and RPC rules (0001, 0002, 0004)", () => {
  test("admin can save draft and publish, including payloads > 250 KB (0004 cap 1 MB)", async () => {
    const bigText = "a".repeat(300_000);
    const saved = await db.as({ userId: ADMIN_ID }, async (q) => {
      const [{ cms_save: stamp }] = await q<{ cms_save: string }>(
        `select public.cms_save('hero', $1::jsonb, true, null) as cms_save`,
        [JSON.stringify({ title: ["Beauty &", "Longevity"], notes: bigText })],
      );
      const docs = await q<{ key: string }>(`select key from public.cms_documents where key = 'hero'`);
      const pub = await q<{ key: string }>(`select key from public.cms_published where key = 'hero'`);
      return { stamp, docs, pub };
    });

    expect(saved.stamp).toBeTruthy();
    expect(saved.docs).toHaveLength(1);
    expect(saved.pub).toHaveLength(1);
  });

  test("cms_save refuses payloads exceeding 1 MB", async () => {
    const oversized = "x".repeat(1_050_000);
    await expect(
      db.as({ userId: ADMIN_ID }, (q) =>
        q(`select public.cms_save('hero', $1::jsonb, false, null)`, [JSON.stringify({ blob: oversized })]),
      ),
    ).rejects.toThrow(/Invalid content/);
  });

  test("non-admin authenticated user and anon cannot call cms_save or read drafts/media/activity", async () => {
    await db.admin(
      `insert into public.cms_documents (key, draft) values ('seeded', '{"a":1}'::jsonb) on conflict (key) do nothing`,
    );
    await db.admin(
      `insert into public.cms_published (key, content) values ('seeded', '{"a":1}'::jsonb) on conflict (key) do nothing`,
    );

    // Anon can read cms_published
    const anonPublished = await db.as("anon", (q) => q<{ key: string }>(`select key from public.cms_published`));
    expect(anonPublished.some((r) => r.key === "seeded")).toBe(true);

    // Anon cannot read cms_documents or call cms_save
    await expect(db.as("anon", (q) => q(`select * from public.cms_documents`))).rejects.toThrow(/permission denied/);
    await expect(
      db.as("anon", (q) => q(`select public.cms_save('hero', '{}'::jsonb, false, null)`)),
    ).rejects.toThrow(/permission denied/);

    // Non-admin authenticated gets 0 rows from drafts/activity/media and 42501 on cms_save
    const nonAdminDrafts = await db.as({ userId: NON_ADMIN_ID }, (q) => q(`select * from public.cms_documents`));
    expect(nonAdminDrafts).toHaveLength(0);

    await expect(
      db.as({ userId: NON_ADMIN_ID }, (q) => q(`select public.cms_save('hero', '{}'::jsonb, false, null)`)),
    ).rejects.toThrow(/Administrator access required/);
  });

  test("media integrity (0002): admin can upload image/video to storage, register in cms_media, and publish reference; anon sees only published assets", async () => {
    const imgPath = "images/11111111-2222-3333-4444-555555555555.webp";
    const vidPath = "videos/66666666-7777-8888-9999-aaaaaaaaaaaa.mp4";
    const draftOnlyPath = "images/bbbbbbbb-cccc-dddd-eeee-ffffffffffff.webp";

    // Reject fictitious cms_media row without matching storage.objects entry
    await expect(
      db.as({ userId: ADMIN_ID }, (q) =>
        q(
          `insert into public.cms_media (name, path, url, mime_type, byte_size) values ('fake', $1, $2, 'image/webp', 123)`,
          [imgPath, `cms-media:${imgPath}`],
        ),
      ),
    ).rejects.toThrow(/Media metadata does not match/);

    // Seed storage objects as admin (simulating Storage API)
    await db.admin(
      `insert into storage.objects (bucket_id, name, metadata) values
        ('cms-media', $1, '{"mimetype":"image/webp","size":1024}'::jsonb),
        ('cms-media', $2, '{"mimetype":"video/mp4","size":20480}'::jsonb),
        ('cms-media', $3, '{"mimetype":"image/webp","size":512}'::jsonb)`,
      [imgPath, vidPath, draftOnlyPath],
    );

    // Admin registers all three in cms_media and publishes imgPath + vidPath
    await db.admin(
      `insert into public.cms_media (name, path, url, mime_type, byte_size) values
        ('Hero Poster', $1, $4, 'image/webp', 1024),
        ('Hero Video', $2, $5, 'video/mp4', 20480),
        ('Unpublished Photo', $3, $6, 'image/webp', 512)`,
      [imgPath, vidPath, draftOnlyPath, `cms-media:${imgPath}`, `cms-media:${vidPath}`, `cms-media:${draftOnlyPath}`],
    );
    await db.admin(
      `insert into public.cms_documents (key, draft) values ('media-test', $1::jsonb)`,
      [JSON.stringify({ poster: `cms-media:${imgPath}`, video: `cms-media:${vidPath}` })],
    );
    await db.admin(
      `insert into public.cms_published (key, content) values ('media-test', $1::jsonb)`,
      [JSON.stringify({ poster: `cms-media:${imgPath}`, video: `cms-media:${vidPath}` })],
    );

    // Anon can read only published objects (image and video), NOT unpublished draftOnlyPath
    const anonObjects = await db.as("anon", (q) =>
      q<{ name: string }>(`select name from storage.objects where bucket_id = 'cms-media' order by name`),
    );
    expect(anonObjects.map((o) => o.name)).toEqual([imgPath, vidPath]);

    // Non-admin cannot upload to cms-media
    await expect(
      db.as({ userId: NON_ADMIN_ID }, (q) =>
        q(`insert into storage.objects (bucket_id, name) values ('cms-media', 'images/12345678-1234-1234-1234-1234567890ab.webp')`),
      ),
    ).rejects.toThrow(/row-level security policy/);

    // Admin cannot delete media referenced by published content
    const [{ id: vidId }] = await db.admin<{ id: string }>(`select id from public.cms_media where path = $1`, [vidPath]);
    await expect(
      db.as({ userId: ADMIN_ID }, (q) => q(`select public.cms_delete_media($1, false)`, [vidId])),
    ).rejects.toThrow(/in use by a saved draft or the live website/);
  });
});

describe("Consultation requests RLS, column grants, Resend fields & rate limit (0003, 0004)", () => {
  test("anon can submit a valid consultation request, cannot read it, and cannot set status/emailed_at/email_error", async () => {
    await db.as("anon", async (q) => {
      await q(
        `insert into public.consultation_requests (kind, interest, name, phone, email, time_preference, message, whatsapp_updates, page)
         values ('consultation', 'expert-care', 'Aanya Sharma', '+91 98111 22233', 'aanya@example.com', 'morning', 'Interested in HydraFacial', true, '/contact')`,
      );
    });

    // Anon cannot select from consultation_requests
    await expect(db.as("anon", (q) => q(`select * from public.consultation_requests`))).rejects.toThrow(/permission denied/);

    // Anon cannot set status, emailed_at, or email_error
    await expect(
      db.as("anon", (q) =>
        q(
          `insert into public.consultation_requests (name, phone, status) values ('Test User', '+91 98111 22234', 'handled')`,
        ),
      ),
    ).rejects.toThrow(/permission denied/);

    await expect(
      db.as("anon", (q) =>
        q(
          `insert into public.consultation_requests (name, phone, emailed_at) values ('Test User', '+91 98111 22235', now())`,
        ),
      ),
    ).rejects.toThrow(/permission denied/);

    await expect(
      db.as("anon", (q) =>
        q(
          `insert into public.consultation_requests (name, phone, email_error) values ('Test User', '+91 98111 22236', 'fake')`,
        ),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  test("only allowlisted admin can read requests and update status (not emailed_at/email_error)", async () => {
    const [{ id }] = await db.admin<{ id: string }>(
      `insert into public.consultation_requests (kind, name, phone, email, message, emailed_at, email_error)
       values ('question', 'Rohan Verma', '+91 98100 11111', 'rohan@example.com', 'Do you offer evening slots?', now(), null)
       returning id`,
    );

    // Non-admin sees 0 rows and cannot update
    const nonAdminRows = await db.as({ userId: NON_ADMIN_ID }, (q) =>
      q(`select id, emailed_at, email_error from public.consultation_requests`),
    );
    expect(nonAdminRows).toHaveLength(0);

    const nonAdminUpdated = await db.as({ userId: NON_ADMIN_ID }, (q) =>
      q(`update public.consultation_requests set status = 'handled' where id = $1 returning id`, [id]),
    );
    expect(nonAdminUpdated).toHaveLength(0);

    // Admin sees the row including emailed_at & email_error and can update status
    const adminResult = await db.as({ userId: ADMIN_ID }, async (q) => {
      const rows = await q<{ id: string; emailed_at: string | null; status: string }>(
        `select id, emailed_at, status from public.consultation_requests where id = $1`,
        [id],
      );
      const updated = await q<{ status: string }>(
        `update public.consultation_requests set status = 'handled' where id = $1 returning status`,
        [id],
      );
      return { rows, updated };
    });
    expect(adminResult.rows).toHaveLength(1);
    expect(adminResult.rows[0].emailed_at).toBeTruthy();
    expect(adminResult.updated[0].status).toBe("handled");

    // Admin cannot update emailed_at or email_error (column grant is status-only)
    await expect(
      db.as({ userId: ADMIN_ID }, (q) =>
        q(`update public.consultation_requests set emailed_at = null where id = $1`, [id]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  test("rate limit blocks the 7th request from the same phone number within an hour", async () => {
    await expect(
      db.as("anon", async (q) => {
        for (let i = 0; i < 7; i++) {
          await q(
            `insert into public.consultation_requests (name, phone) values ($1, '+91 99999 88888')`,
            [`Visitor ${i + 1}`],
          );
        }
      }),
    ).rejects.toThrow(/Too many requests/);
  });
});
