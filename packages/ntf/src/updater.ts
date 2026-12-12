import { Env, StopRecord } from './types';

// 文字列からSHA-256ハッシュの先頭16文字を生成（Workers標準のWeb Crypto APIを使用）
async function computeRowHash(stop: StopRecord): Promise<string> {
  const raw = `${stop.name}|${stop.line_name}|${stop.pref_code}|${stop.muni_code}|${stop.lat.toFixed(5)}|${stop.lng.toFixed(5)}`;
  const msgUint8 = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

/**
 * 深夜Cronで実行されるローテーション更新処理
 * 1回の起動で最大3ソースまでチェックし、改版があったソースのみ差分更新する
 */
export async function runScheduledDataSync(env: Env): Promise<void> {
  const now = new Date().toISOString();

  // 1. 投票数が閾値に達した市区町村があれば、該当都道府県のカタログソースを 'active' に昇格
  await promoteRequestedSources(env);

  // 2. active なデータソースのうち、最も長くチェックしていないものを最大3件取得
  const { results: sources } = await env.DB.prepare(`
    SELECT * FROM data_sources
    WHERE status = 'active'
    ORDER BY COALESCE(last_checked_at, '1970-01-01') ASC
    LIMIT 3
  `).all<{
    source_id: string;
    type: 'rail' | 'bus';
    data_url: string;
    etag: string | null;
    last_modified: string | null;
  }>();

  for (const src of sources) {
    try {
      // 第1段階：HTTP HEAD でメタデータのみ確認（本体はダウンロードしない）
      const headRes = await fetch(src.data_url, { method: 'HEAD' });
      if (!headRes.ok) {
        console.warn(`HEAD failed for ${src.source_id}: ${headRes.status}`);
        await markChecked(env, src.source_id, now);
        continue;
      }

      const newEtag = headRes.headers.get('etag');
      const newLastMod = headRes.headers.get('last-modified');

      // ETag と Last-Modified が前回と同じなら「改版なし」として即スキップ
      if (
        (newEtag && newEtag === src.etag) ||
        (!newEtag && newLastMod && newLastMod === src.last_modified)
      ) {
        console.log(`[Skip] No updates for ${src.source_id}`);
        await markChecked(env, src.source_id, now);
        continue;
      }

      // 第2段階：改版検知時のみ本体を取得してパース（※実運用では軽量JSON変換済みフィードまたはGTFSストリーム展開を接続）
      console.log(`[Update Detected] Fetching ${src.source_id}...`);
      const incomingStops = await fetchAndParseStops(src.source_id, src.type, src.data_url);

      // 第3段階：レコード単位のハッシュ比較で差分のみ D1 へ書き込み
      await syncStopsWithDiff(env, src.source_id, incomingStops, now);

      // 管理台帳の ETag / Last-Modified を更新
      await env.DB.prepare(`
        UPDATE data_sources
        SET etag = ?, last_modified = ?, last_checked_at = ?, last_updated_at = ?
        WHERE source_id = ?
      `).bind(newEtag, newLastMod, now, now, src.source_id).run();

    } catch (err) {
      console.error(`Error syncing ${src.source_id}:`, err);
      await markChecked(env, src.source_id, now);
    }
  }
}

async function markChecked(env: Env, sourceId: string, now: string) {
  await env.DB.prepare(`UPDATE data_sources SET last_checked_at = ? WHERE source_id = ?`)
    .bind(now, sourceId)
    .run();
}

// 投票数が閾値を超えた地域のバスデータを自動で有効化（オンデマンド同期トリガー）
async function promoteRequestedSources(env: Env) {
  await env.DB.prepare(`
    UPDATE data_sources
    SET status = 'active'
    WHERE status = 'catalog'
      AND pref_code IN (
        SELECT DISTINCT pref_code FROM area_requests
        WHERE vote_count >= auto_activate_threshold
      )
  `).run();
}

// 差分比較とD1バッチ更新
async function syncStopsWithDiff(
  env: Env,
  sourceId: string,
  incoming: StopRecord[],
  now: string
) {
  // 既存の有効レコードのハッシュ一覧を取得
  const { results: existingRows } = await env.DB.prepare(
    `SELECT stop_id, row_hash FROM stops WHERE source_id = ? AND is_active = 1`
  ).bind(sourceId).all<{ stop_id: string; row_hash: string }>();

  const existingMap = new Map(existingRows.map((r) => [r.stop_id, r.row_hash]));
  const incomingIds = new Set<string>();
  const statements: D1PreparedStatement[] = [];

  for (const item of incoming) {
    incomingIds.add(item.stop_id);
    const newHash = await computeRowHash(item);
    const oldHash = existingMap.get(item.stop_id);

    // 新規または内容変更があった場合のみ UPSERT キューに追加
    if (oldHash !== newHash) {
      statements.push(
        env.DB.prepare(`
          INSERT INTO stops (stop_id, source_id, type, name, line_name, pref_code, muni_code, lat, lng, row_hash, is_active, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          ON CONFLICT(stop_id) DO UPDATE SET
            name = excluded.name,
            line_name = excluded.line_name,
            pref_code = excluded.pref_code,
            muni_code = excluded.muni_code,
            lat = excluded.lat,
            lng = excluded.lng,
            row_hash = excluded.row_hash,
            is_active = 1,
            updated_at = excluded.updated_at
        `).bind(
          item.stop_id, item.source_id, item.type, item.name, item.line_name,
          item.pref_code, item.muni_code, item.lat, item.lng, newHash, now
        )
      );
    }
  }

  // 新データから消えた停留所は論理削除 (is_active = 0)
  for (const [oldId] of existingMap) {
    if (!incomingIds.has(oldId)) {
      statements.push(
        env.DB.prepare(`UPDATE stops SET is_active = 0, updated_at = ? WHERE stop_id = ?`)
          .bind(now, oldId)
      );
    }
  }

  // D1の batch() で1トランザクションとして一括実行（書き込み効率最大化）
  if (statements.length > 0) {
    // D1の1バッチ上限を考慮し、500件ずつチャンク分割して実行
    for (let i = 0; i < statements.length; i += 500) {
      await env.DB.batch(statements.slice(i, i + 500));
    }
    console.log(`[Diff Applied] ${statements.length} rows updated for ${sourceId}`);
  }
}

// パーサーのプレースホルダ（GTFS stops.txt または事前変換JSONの読み込み）
async function fetchAndParseStops(
  sourceId: string,
  type: 'rail' | 'bus',
  url: string
): Promise<StopRecord[]> {
  // ※ここに実際のGTFS/JSON取得パース処理を実装
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as any[];
  return data.map((row) => ({
    stop_id: `${sourceId}_${row.id}`,
    source_id: sourceId,
    type,
    name: row.name,
    line_name: row.line_name ?? '',
    pref_code: row.pref_code,
    muni_code: row.muni_code,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));
}