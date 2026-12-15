// packages/saiji/src/ai_extractor.ts

export interface ExtractedEventRecord {
  external_id: string;
  title: string;
  category: 'sweets_bakery' | 'bussanten' | 'beer_garden' | 'sake_wine' | 'ramen_noodles' | 'meat_gourmet';
  genre_ids: string[];
  card_variant: 'department_fair' | 'brand_popup' | 'outdoor_fes';
  venue_id?: string;
  start_date: string;
  end_date: string;
  regular_hours: string | null;
  last_day_closing_time: string | null;
  has_eat_in: 0 | 1;
  admission_type: 'free' | 'ticket_required' | 'drink_ticket';
  summary: string;
  official_url: string;
  exhibitors: Array<{
    brand_name: string;
    origin_pref: string | null;
    primary_genre_id: string;
    serving_style: 'eat_in' | 'takeout' | 'packaged';
    featured_menu: string | null;
  }>;
}

/**
 * HTML文字列からスクリプト・スタイル・ナビゲーションを削ぎ落とし、AI解析用のプレーンテキストを抽出
 */
export async function extractCleanTextFromHtml(html: string, maxChars = 14000): Promise<string> {
  const chunks: string[] = [];
  let skipDepth = 0;

  const rewriter = new HTMLRewriter()
    .on('script, style, noscript, svg, nav, footer, header', {
      element(el) {
        skipDepth++;
        el.onEndTag(() => {
          skipDepth = Math.max(0, skipDepth - 1);
        });
      },
    })
    .on('h1, h2, h3, h4, p, li, dt, dd, td, th, div, span, a', {
      text(text) {
        if (skipDepth === 0 && text.text.trim()) {
          chunks.push(text.text.trim());
        }
      },
    });

  await rewriter.transform(new Response(html)).text();
  return chunks.join(' ').replace(/\s+/g, ' ').slice(0, maxChars);
}

/**
 * Workers AI を使ってWebページのテキストから飲食催事の統一JSONレコード配列を生成
 */
export async function extractEventsWithWorkersAi(
  ai: Ai,
  params: {
    pageText: string;
    sourceUrl: string;
    defaultVenueId: string | null;
    todayJst: string;
  }
): Promise<ExtractedEventRecord[]> {
  const systemPrompt = `あなたは日本の百貨店・商業施設・屋外イベントの「飲食催事データ構造化エンジン」です。
与えられたWebページ本文から、これから開催される・現在開催中の【飲食・グルメ・スイーツ・物産展・酒類関連の催事】のみを抽出し、厳密なJSONで出力してください。衣料品・宝飾・美術展など飲食に関係ない催事は除外してください。

基準日（JST）: ${params.todayJst}
※年が省略されている日付（例: 12月18日〜24日）は基準日から最も近い未来または開催中の西暦（YYYY-MM-DD）を補完してください。

【ジャンルID定義（必ずこの6種から選択）】
- sweets_bakery: スイーツ・和洋菓子・ショコラ・パン・ベーカリー
- bussanten: 全国物産展・北海道展・九州展・ご当地グルメフェア
- beer_garden: ビアガーデン・クラフトビールフェス
- sake_wine: 日本酒・ワイン・焼酎・酒蔵まつり
- ramen_noodles: ラーメン・麺類・ご当地麺フェア
- meat_gourmet: 肉フェス・カレー・屋台グルメ・弁当実演

【名刺カード表示用レイアウト種別（card_variant）】
- department_fair: 百貨店・商業施設の催事場で行われる複数店舗集結型の物産展・グルメフェア
- brand_popup: 1つの人気ブランド・店舗が期間限定で出店するPOP-UPストア
- outdoor_fes: 公園・広場・駅前等で行われる屋外フードフェス・マルシェ`;

  const response = await ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `対象URL: ${params.sourceUrl}\nデフォルト会場ID: ${params.defaultVenueId ?? '未指定'}\n\n--- ページ本文 ---\n${params.pageText}`,
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        type: 'object',
        properties: {
          records: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                external_id: { type: 'string', description: 'URLパスや開催日とタイトルから作る一意ID' },
                title: { type: 'string' },
                category: {
                  type: 'string',
                  enum: ['sweets_bakery', 'bussanten', 'beer_garden', 'sake_wine', 'ramen_noodles', 'meat_gourmet'],
                },
                genre_ids: {
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: ['sweets_bakery', 'bussanten', 'beer_garden', 'sake_wine', 'ramen_noodles', 'meat_gourmet'],
                  },
                },
                card_variant: {
                  type: 'string',
                  enum: ['department_fair', 'brand_popup', 'outdoor_fes'],
                },
                start_date: { type: 'string', description: 'YYYY-MM-DD' },
                end_date: { type: 'string', description: 'YYYY-MM-DD' },
                regular_hours: { type: ['string', 'null'], description: '例: 10:00〜20:00' },
                last_day_closing_time: { type: ['string', 'null'], description: '例: 17:00' },
                has_eat_in: { type: 'integer', enum: [0, 1] },
                admission_type: { type: 'string', enum: ['free', 'ticket_required', 'drink_ticket'] },
                summary: { type: 'string', description: '名刺カード表面に収まる60〜100文字の魅力的な要約' },
                official_url: { type: 'string' },
                exhibitors: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      brand_name: { type: 'string' },
                      origin_pref: { type: ['string', 'null'], description: '都道府県JISコード2桁（例: 01）。不明ならnull' },
                      primary_genre_id: {
                        type: 'string',
                        enum: ['sweets_bakery', 'bussanten', 'beer_garden', 'sake_wine', 'ramen_noodles', 'meat_gourmet'],
                      },
                      serving_style: { type: 'string', enum: ['eat_in', 'takeout', 'packaged'] },
                      featured_menu: { type: ['string', 'null'] },
                    },
                    required: ['brand_name', 'primary_genre_id', 'serving_style'],
                  },
                },
              },
              required: [
                'external_id',
                'title',
                'category',
                'genre_ids',
                'card_variant',
                'start_date',
                'end_date',
                'has_eat_in',
                'admission_type',
                'summary',
                'official_url',
                'exhibitors',
              ],
            },
          },
        },
        required: ['records'],
      },
    },
  });

  const parsed = (
    typeof response === 'string'
      ? JSON.parse(response)
      : (response as { response?: { records?: ExtractedEventRecord[] } }).response
  ) as { records?: ExtractedEventRecord[] } | undefined;

  const records: ExtractedEventRecord[] = Array.isArray(parsed?.records) ? parsed.records : [];

  return records.map((r: ExtractedEventRecord) => ({
    ...r,
    venue_id: params.defaultVenueId ?? r.venue_id,
    official_url: r.official_url || params.sourceUrl,
  }));
}