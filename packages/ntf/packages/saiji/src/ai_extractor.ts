import { normalizeDate, RawSaijiCandidate } from './validator';

export interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

const MODEL_ID = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

const SYSTEM_PROMPT = `あなたは日本の飲食催事・百貨店物産展・グルメフェスの情報抽出アナリストです。
与えられたWebページ本文から、現在または今後開催される「飲食関連の催事・POP-UPイベント」を抽出し、必ず以下のJSON形式のみで返答してください。Markdownのコードブロックや解説文は一切出力しないでください。

{
  "events": [
    {
      "external_id": "ページ内の一意な識別子またはURLスラッグ（不明なら省略可）",
      "title": "催事タイトル（例: 冬の大北海道展）",
      "category": "sweets_bakery | bussanten | beer_garden | sake_wine | ramen_noodles | meat_gourmet のいずれか1つ",
      "venue_name": "会場・百貨店名（例: 伊勢丹新宿店）",
      "pref_code": "都道府県コード2桁（東京都=13, 大阪府=27 など。不明なら省略）",
      "address": "住所（記載があれば）",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD",
      "regular_hours": "通常営業時間（例: 10:00〜20:00）",
      "last_day_closing_time": "最終日閉場時刻（例: 17:00）",
      "has_eat_in": true,
      "summary": "催事の概要（120文字以内）",
      "official_url": "詳細ページURL（あれば）",
      "genres": ["該当するジャンルID配列"],
      "exhibitors": [
        {
          "brand_name": "出店ブランド・店舗名",
          "origin_pref": "産地都道府県コード2桁（例: 北海道=01）",
          "serving_style": "eat_in | takeout | packaged",
          "featured_menu": "目玉商品・限定メニュー名",
          "exhibit_start_date": "出店開始日 YYYY-MM-DD（通期なら催事開始日）",
          "exhibit_end_date": "出店終了日 YYYY-MM-DD（通期なら催事終了日）"
        }
      ]
    }
  ]
}

抽出ルール:
- 飲食と無関係な催事（美術展・呉服・ジュエリーのみ等）は除外すること。
- 年が省略されている日付は、基準日から最も近い未来の開催年（2026年または2027年）として YYYY-MM-DD に補完すること。
- 出店店舗情報がある場合は可能な限り exhibitors 配列に抽出すること。`;

export async function extractPlainTextFromHtml(html: string, baseUrl: string): Promise<{ text: string; links: string[] }> {
  const chunks: string[] = [];
  const links = new Set<string>();
  let skipDepth = 0;

  const rewriter = new HTMLRewriter()
    .on('script, style, nav, footer, header, noscript, svg, iframe', {
      element(el) {
        skipDepth++;
        el.onEndTag(() => {
          skipDepth = Math.max(0, skipDepth - 1);
        });
      },
    })
    .on('a[href]', {
      element(el) {
        const href = el.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
        try {
          const abs = new URL(href, baseUrl).toString();
          if (abs.startsWith('http')) links.add(abs);
        } catch {}
      },
    })
    .on('h1, h2, h3, h4, p, li, td, th, dt, dd, span, div, article, section', {
      text(t) {
        if (skipDepth > 0) return;
        const s = t.text.replace(/\s+/g, ' ').trim();
        if (s) chunks.push(s);
      },
    });

  await rewriter.transform(new Response(html)).text();

  if (!chunks.length) {
    const stripped = html
      .replace(/<(script|style|nav|footer|header|noscript)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (stripped) chunks.push(stripped);
  }

  for (const m of html.matchAll(/<a\s+[^>]*href=["']([^"'#]+)["']/gi)) {
    try {
      const abs = new URL(m[1], baseUrl).toString();
      if (abs.startsWith('http')) links.add(abs);
    } catch {}
  }

  const deduped: string[] = [];
  for (const line of chunks) {
    if (deduped[deduped.length - 1] !== line) deduped.push(line);
  }
  return { text: deduped.join('\n').slice(0, 14000), links: Array.from(links).slice(0, 60) };
}

function parseAiJsonResponse(rawOutput: unknown): RawSaijiCandidate[] {
  const text =
    typeof rawOutput === 'string'
      ? rawOutput
      : typeof (rawOutput as any)?.response === 'string'
        ? (rawOutput as any).response
        : JSON.stringify(rawOutput ?? {});

  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) return [];
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  return Array.isArray(parsed?.events) ? parsed.events : Array.isArray(parsed) ? parsed : [];
}

function inferCategory(text: string): string {
  if (/スイーツ|チョコ|ケーキ|パン|菓子|パフェ|ジェラート/.test(text)) return 'sweets_bakery';
  if (/ビール|クラフトビール|ビアガーデン|オクトーバー/.test(text)) return 'beer_garden';
  if (/日本酒|ワイン|焼酎|蔵元|地酒|ウイスキー/.test(text)) return 'sake_wine';
  if (/ラーメン|麺|そば|うどん|餃子/.test(text)) return 'ramen_noodles';
  if (/肉|ステーキ|カレー|唐揚げ|グルメフェス/.test(text)) return 'meat_gourmet';
  return 'bussanten';
}

export async function extractSaijiFromHtml(
  ai: AiBinding,
  html: string,
  sourceUrl: string,
  defaults: { venueName?: string; prefCode?: string; brandName?: string } = {}
): Promise<RawSaijiCandidate[]> {
  const { text, links } = await extractPlainTextFromHtml(html, sourceUrl);
  if (text.length < 40) return [];

  const todayJst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const userPrompt = [
    `基準日(JST): ${todayJst}`,
    `取得元URL: ${sourceUrl}`,
    defaults.venueName ? `既定の会場名: ${defaults.venueName}` : '',
    defaults.prefCode ? `既定の都道府県コード: ${defaults.prefCode}` : '',
    defaults.brandName ? `既定のブランド名: ${defaults.brandName}` : '',
    links.length ? `ページ内リンク候補:\n${links.slice(0, 20).join('\n')}` : '',
    `--- ページ本文 ---\n${text}`,
  ].filter(Boolean).join('\n');

  const rawRes = await ai.run(MODEL_ID, {
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.1,
    max_tokens: 2048,
  });

  return parseAiJsonResponse(rawRes).map((ev) => ({
    ...ev,
    venue_name: ev.venue_name || defaults.venueName,
    pref_code: ev.pref_code || defaults.prefCode,
    official_url: ev.official_url || sourceUrl,
    category: ev.category || inferCategory(`${ev.title ?? ''} ${ev.summary ?? ''}`),
    start_date: normalizeDate(ev.start_date),
    end_date: normalizeDate(ev.end_date),
    exhibitors:
      ev.exhibitors?.length
        ? ev.exhibitors
        : defaults.brandName
          ? [{ brand_name: defaults.brandName, serving_style: 'takeout' as const }]
          : [],
  }));
}
