import { APP_BODY_HTML, VERIFY_MODAL_HTML, STATION_INFO_MODAL_HTML, TELEMETRY_MODAL_HTML, REPEAT_MODAL_HTML } from './ui/template.ts';
import { BASE_CSS } from './ui/styles/base.ts';
import { ROUTEMAP_CSS } from './ui/styles/routemap.ts';
import { FARES_CSS } from './ui/styles/fares.ts';
import { RESULTS_CSS } from './ui/styles/results.ts';
import { MODAL_CSS } from './ui/styles/modal.ts';
import { SORTABLE_CSS } from './ui/styles/sortable.ts';
import { STATION_SIGN_CSS } from './ui/styles/station_sign.ts';
import { JOURNEY_PLANS_CSS } from './ui/styles/journey_plans.ts';
import { REPEAT_PROGRESS_CSS } from './ui/styles/repeat_progress.ts';
import { CORE_SCRIPT } from './ui/scripts/core.ts';
import { TELEMETRY_SCRIPT } from './ui/scripts/telemetry.ts';
import { SORTABLE_LIST_SCRIPT } from './ui/scripts/sortable_list.ts';
import { FAVORITES_SCRIPT } from './ui/scripts/favorites.ts';
import { REPEAT_PROGRESS_SCRIPT } from './ui/scripts/repeat_progress.ts';
import { STATION_PICKER_SCRIPT } from './ui/scripts/station_picker.ts';
import { ROUTEMAP_SCRIPT } from './ui/scripts/routemap.ts';
import { FARES_SCRIPT } from './ui/scripts/fares.ts';
import { SEARCH_RESULTS_SCRIPT } from './ui/scripts/search_results.ts';
import { VERIFY_MODAL_SCRIPT } from './ui/scripts/verify_modal.ts';
import { STATION_INFO_MODAL_SCRIPT } from './ui/scripts/station_info_modal.ts';
import { JOURNEY_PLANS_SCRIPT } from './ui/scripts/journey_plans.ts';
import { BOOTSTRAP_SCRIPT } from './ui/scripts/bootstrap.ts';

export function renderAppHtml(): string {
  const styles = [
    BASE_CSS,
    ROUTEMAP_CSS,
    FARES_CSS,
    RESULTS_CSS,
    MODAL_CSS,
    SORTABLE_CSS,
    STATION_SIGN_CSS,
    JOURNEY_PLANS_CSS,
    REPEAT_PROGRESS_CSS,
  ].join('\n');

  const scripts = [
    CORE_SCRIPT,
    TELEMETRY_SCRIPT,
    SORTABLE_LIST_SCRIPT,
    FAVORITES_SCRIPT,
    REPEAT_PROGRESS_SCRIPT,
    STATION_PICKER_SCRIPT,
    ROUTEMAP_SCRIPT,
    FARES_SCRIPT,
    SEARCH_RESULTS_SCRIPT,
    VERIFY_MODAL_SCRIPT,
    STATION_INFO_MODAL_SCRIPT,
    JOURNEY_PLANS_SCRIPT,
    BOOTSTRAP_SCRIPT,
  ].join('\n');

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>TRP | Suica同一運賃・分割ルート計算ナビ</title>
  <style>
${styles}
  </style>
</head>
${APP_BODY_HTML}
${VERIFY_MODAL_HTML}
${STATION_INFO_MODAL_HTML}
${TELEMETRY_MODAL_HTML}
${REPEAT_MODAL_HTML}
  <script>
${scripts}
  </script>
</body>
</html>`;
}
