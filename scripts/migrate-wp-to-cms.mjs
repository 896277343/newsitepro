#!/usr/bin/env node
/**
 * One-command WordPress -> Site CMS API article migrator
 * Preserves exact slugs, dates, categories, tags, and migrates cover + inline images to /api/cms/media.
 *
 * Usage:
 *   node migrate-wp-to-cms.mjs <OLD_WP_URL> <NEW_SITE_URL> <CMS_API_KEY>
 * Example:
 *   node migrate-wp-to-cms.mjs https://wp.old-domain.com https://sf6inswitchgear.com your-cms-api-key
 */

const [wpUrlRaw, targetUrlRaw, apiKey] = process.argv.slice(2);

if (!wpUrlRaw || !targetUrlRaw || !apiKey) {
  console.error("Usage: node migrate-wp-to-cms.mjs <OLD_WP_URL> <NEW_SITE_URL> <CMS_API_KEY>");
  process.exit(1);
}

const wpBase = wpUrlRaw.replace(/\/$/, "");
const targetBase = targetUrlRaw.replace(/\/$/, "");

function decodeEntities(str) {
  return str
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, "-")
    .replace(/&#8212;/g, "—")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function migrateImage(imgUrl) {
  if (!imgUrl || !/^https?:\/\//i.test(imgUrl)) return imgUrl;
  try {
    const res = await fetch(imgUrl, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return imgUrl;
    const mimeType = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
    const buf = Buffer.from(await res.arrayBuffer());
    const urlPath = new URL(imgUrl).pathname;
    const filename = urlPath.split("/").pop() || "wp-image.jpg";

    const up = await fetch(`${targetBase}/api/cms/media`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        dataBase64: buf.toString("base64"),
        mimeType,
        filename,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!up.ok) return imgUrl;
    const data = await up.json();
    console.log(`   ↳ migrated image: ${filename} -> ${data.url}`);
    return data.url || imgUrl;
  } catch (err) {
    console.warn(`   ↳ skipped image (${imgUrl}): ${err.message}`);
    return imgUrl;
  }
}

async function main() {
  console.log(`Fetching posts from ${wpBase}/wp-json/wp/v2/posts?_embed&per_page=50 ...`);
  const res = await fetch(`${wpBase}/wp-json/wp/v2/posts?_embed&per_page=50`, {
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`WordPress API returned HTTP ${res.status}`);
  }
  const posts = await res.json();
  console.log(`Found ${posts.length} WordPress post(s).\n`);

  for (const post of posts) {
    const slug = post.slug;
    const title = decodeEntities(post.title?.rendered || slug);
    const excerpt = decodeEntities(post.excerpt?.rendered || "").slice(0, 200);
    let contentHtml = post.content?.rendered || "";

    console.log(`Migrating: [${slug}] ${title}`);

    // 1. Migrate featured cover image
    const rawCover = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "";
    const coverImage = rawCover ? await migrateImage(rawCover) : "";

    // 2. Migrate inline <img> URLs inside contentHtml
    const imgMatches = [...contentHtml.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
    const uniqueImgs = [...new Set(imgMatches.map((m) => m[1]))];
    for (const oldSrc of uniqueImgs) {
      const newSrc = await migrateImage(oldSrc);
      if (newSrc !== oldSrc) {
        contentHtml = contentHtml.split(oldSrc).join(newSrc);
      }
    }

    // 3. Extract category & tags
    const terms = (post._embedded?.["wp:term"] || []).flat();
    const category = terms.find((t) => t.taxonomy === "category")?.name || "Engineering";
    const tags = terms.filter((t) => t.taxonomy === "post_tag").map((t) => t.name);

    // 4. Push to new CMS API
    const pub = await fetch(`${targetBase}/api/cms/articles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        slug,
        status: "published",
        category,
        tags,
        coverImage,
        publishedAt: post.date_gmt ? `${post.date_gmt}Z` : post.date,
        locales: {
          en: {
            title,
            excerpt,
            contentHtml,
            seoTitle: title.slice(0, 60),
            seoDescription: excerpt.slice(0, 158),
          },
        },
      }),
    });

    const out = await pub.json();
    if (!pub.ok) {
      console.error(`   ✗ Failed: ${JSON.stringify(out)}`);
    } else {
      console.log(`   ✓ Published -> ${targetBase}/blog/${out.article.slug}\n`);
    }
  }

  console.log("Migration complete!");
}

main().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
