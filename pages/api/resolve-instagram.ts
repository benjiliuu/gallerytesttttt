import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { rows } = req.body;
  if (!rows) return res.status(400).json({ error: "rows missing" });

  const IG_APP_ID = process.env.IG_APP_ID;
  const IG_CLIENT_TOKEN = process.env.IG_CLIENT_TOKEN;
  const IG_ACCESS_TOKEN = process.env.IG_ACCESS_TOKEN;

  if (!IG_APP_ID || !IG_CLIENT_TOKEN || !IG_ACCESS_TOKEN) {
    return res.status(500).json({ error: "Missing env vars" });
  }

  try {
    const results: any[] = [];
    for (const r of rows) {
      const permalink = r.link?.split("#")[0];
      const mediaId = await getMediaIdFromOEmbed(permalink, IG_APP_ID, IG_CLIENT_TOKEN);
      const media = await getMedia(mediaId, IG_ACCESS_TOKEN);
      results.push({
        id: mediaId,
        permalink,
        label: r.name,
        thumbnail_url: media.thumbnail_url || media.media_url,
        video_url: media.media_type === "VIDEO" ? media.media_url : undefined,
        stats: { results: r.results, cpr: r.cpr }
      });
    }
    res.status(200).json(results);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}

async function getMediaIdFromOEmbed(url: string, appId: string, clientToken: string) {
  const qs = new URLSearchParams({ url, access_token: `${appId}|${clientToken}` });
  const resp = await fetch(`https://graph.facebook.com/v19.0/instagram_oembed?${qs.toString()}`);
  if (!resp.ok) throw new Error(await resp.text());
  const data = await resp.json();
  return data.media_id;
}

async function getMedia(mediaId: string, accessToken: string) {
  const fields = "media_type,media_url,thumbnail_url";
  const resp = await fetch(`https://graph.facebook.com/v19.0/${mediaId}?fields=${fields}&access_token=${accessToken}`);
  if (!resp.ok) throw new Error(await resp.text());
  return await resp.json();
}
