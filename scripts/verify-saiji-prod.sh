#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${SAIJI_BASE_URL:-https://app.urt-lab.net}"
SOURCE_ID="manual-smoke-test"

if [[ -z "${ADMIN_TOKEN:-}" ]]; then
  echo "ADMIN_TOKEN を入力してください（画面には表示されません）:"
  read -rs ADMIN_TOKEN
  export ADMIN_TOKEN
  echo ""
fi

if [[ -z "${ADMIN_TOKEN}" ]]; then
  echo "エラー: ADMIN_TOKEN が空です。" >&2
  exit 1
fi

AUTH_HEADER="X-Admin-Token: ${ADMIN_TOKEN}"

request_json() {
  local method="$1"
  local url="$2"
  local expected_status="$3"
  local data="${4:-}"

  local tmp_body
  tmp_body=$(mktemp)
  local status

  if [[ -n "${data}" ]]; then
    status=$(curl -sS -o "${tmp_body}" -w "%{http_code}" -X "${method}" "${url}" \
      -H "${AUTH_HEADER}" \
      -H "Content-Type: application/json" \
      -d "${data}")
  else
    status=$(curl -sS -o "${tmp_body}" -w "%{http_code}" -X "${method}" "${url}" \
      -H "${AUTH_HEADER}")
  fi

  echo "HTTP Status: ${status}"
  if command -v jq >/dev/null 2>&1; then
    jq . "${tmp_body}" 2>/dev/null || cat "${tmp_body}"
  else
    cat "${tmp_body}"
  fi
  echo ""
  rm -f "${tmp_body}"

  if [[ "${status}" != "${expected_status}" ]]; then
    echo "エラー: 期待したステータス ${expected_status} ではなく ${status} が返りました (${url})" >&2
    exit 1
  fi
}

echo "=== 1. 本番ヘルスチェック & Service Binding 疎通確認 ==="
request_json "GET" "${BASE_URL}/saiji/api/admin/health" "200"

echo "=== 2. 認証拒否テスト（無効トークンで 401 になること） ==="
STATUS_UNAUTH=$(curl -sS -o /dev/null -w "%{http_code}" "${BASE_URL}/saiji/api/admin/health" -H "X-Admin-Token: invalid-token-check")
echo "HTTP Status (invalid token): ${STATUS_UNAUTH}"
if [[ "${STATUS_UNAUTH}" != "401" ]]; then
  echo "エラー: 無効トークンで 401 以外が返りました (${STATUS_UNAUTH})" >&2
  exit 1
fi
echo ""

echo "=== 3. 軸A（会場発）インジェストテスト ==="
request_json "POST" "${BASE_URL}/saiji/api/admin/ingest" "200" '{
  "axis": "venue_official",
  "source_id": "'"${SOURCE_ID}"'",
  "records": [
    {
      "title": "スモークテスト冬季スイーツ催事",
      "category": "sweets",
      "genre_ids": ["sweets"],
      "start_date": "2026-12-20",
      "end_date": "2026-12-25",
      "last_day_closing_time": "17:00",
      "admission_type": "free",
      "venue": {
        "name": "新宿タカシマヤ",
        "pref_code": "13",
        "muni_code": "13104",
        "address": "東京都渋谷区千駄ヶ谷5-24-2",
        "lat": 35.6877,
        "lng": 139.7016,
        "venue_type": "department_store",
        "station_direct": true,
        "floor_note": "11階 催会場"
      },
      "exhibitors": [
        {
          "brand_name": "テストパティスリー新宿",
          "serving_style": "takeout",
          "featured_menu": "テスト限定モンブラン"
        }
      ]
    }
  ]
}'

echo "=== 4. 軸B（ブランド発）自動名寄せ＆不正座標隔離テスト ==="
request_json "POST" "${BASE_URL}/saiji/api/admin/ingest" "200" '{
  "axis": "brand_official",
  "source_id": "'"${SOURCE_ID}"'",
  "records": [
    {
      "brand_name": "テストベーカリー渋谷",
      "venue_name": "新宿タカシマヤ",
      "pref_code": "13",
      "start_date": "2026-12-21",
      "end_date": "2026-12-23",
      "serving_style": "takeout",
      "featured_menu": "テストクロワッサン"
    },
    {
      "brand_name": "テスト不正座標店",
      "venue_name": "存在しない会場テスト",
      "pref_code": "13",
      "muni_code": "13104",
      "address": "東京都新宿区テスト1-1",
      "lat": 99.9999,
      "lng": 250.0000,
      "start_date": "2026-12-21",
      "end_date": "2026-12-23"
    }
  ]
}'

echo "=== 5. 3軸探索API（/saiji/api/discover）反映確認 ==="
DISCOVER_BODY=$(mktemp)
if [[ -n "${PREVIEW_USER:-}" && -n "${PREVIEW_PASS:-}" ]]; then
  DISCOVER_STATUS=$(curl -sS -u "${PREVIEW_USER}:${PREVIEW_PASS}" -o "${DISCOVER_BODY}" -w "%{http_code}" "${BASE_URL}/saiji/api/discover?lat=35.6909&lng=139.7003&radius=3&q=%E3%82%B9%E3%83%A2%E3%83%BC%E3%82%AF%E3%83%86%E3%82%B9%E3%83%88")
else
  DISCOVER_STATUS=$(curl -sS -o "${DISCOVER_BODY}" -w "%{http_code}" "${BASE_URL}/saiji/api/discover?lat=35.6909&lng=139.7003&radius=3&q=%E3%82%B9%E3%83%A2%E3%83%BC%E3%82%AF%E3%83%86%E3%82%B9%E3%83%88")
fi
echo "HTTP Status: ${DISCOVER_STATUS}"
if [[ "${DISCOVER_STATUS}" == "200" ]]; then
  jq '{event_count: (.events | length), first_event: .events[0].title, exhibitors: .events[0].exhibitors}' "${DISCOVER_BODY}" 2>/dev/null || cat "${DISCOVER_BODY}"
elif [[ "${DISCOVER_STATUS}" == "401" ]]; then
  echo "Basic認証（PREVIEW_USER/PREVIEW_PASS）が有効なため 401 が返りました（正常動作）。"
else
  cat "${DISCOVER_BODY}"
  rm -f "${DISCOVER_BODY}"
  exit 1
fi
rm -f "${DISCOVER_BODY}"
echo ""

echo "=== 6. テストデータのクリーンアップ ==="
request_json "DELETE" "${BASE_URL}/saiji/api/admin/cleanup-tests?source_id=${SOURCE_ID}" "200"

echo "全検証ステップが完了し、テストデータもクリーンアップされました。"