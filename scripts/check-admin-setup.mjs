// Checks that the admin media bucket (0016) and activity log (0017) migrations
// are live, using only the public URL and publishable key.
const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("Supabase URL and publishable key are missing.");

const bucket = await fetch(`${url}/storage/v1/object/public/site-media/__setup-check.txt`);
const bucketBody = await bucket.text();
const bucketReady = !/Bucket not found/i.test(bucketBody);
console.log(`Media uploads (0016_site_media_storage.sql): ${bucketReady ? "ready" : "NOT applied"}`);

const log = await fetch(`${url}/rest/v1/admin_activity_log?select=id&limit=1`, {
  headers: { apikey: key },
});
const logBody = await log.text();
const logReady = !/Could not find the table|does not exist/i.test(logBody);
console.log(`Activity log (0017_admin_activity_log.sql): ${logReady ? "ready" : "NOT applied"}`);

if (!bucketReady || !logReady) process.exitCode = 1;
