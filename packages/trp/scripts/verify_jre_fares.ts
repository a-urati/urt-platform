import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { FARE_REVISION } from '../src/fare_rules.ts';
import { getPairBase, getSssp, getStationIndex, SUICA_AREA_BIT, evaluateSuicaEligibility } from '../src/graph.ts';
import type { TrpEdge, TrpStation } from '../src/types.ts';

const DATA_DIR = path.resolve(import.meta.dirname, '../data');
const stations = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'jre_stations.json'), 'utf8')) as TrpStation[];
const edges = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'jre_edges.json'), 'utf8')) as TrpEdge[];
const overrides = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'fare_overrides.json'), 'utf8')) as Array<{ fromId: string; toId: string }>;
const mappings = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'jre_stop_mappings.json'), 'utf8')) as Array<{ ntf_stop_id: string; trp_station_id: string; line_name: string }>;

interface Benchmark {
  fromId: string;
  toId: string;
  fare: number;
  cat: string;
  opKm?: number;
  memo: string;
}

const BENCHMARKS: Benchmark[] = [
  { fromId: 'jre_tokyo', toId: 'jre_kanda', fare: 155, cat: 'KANSEN', opKm: 1.3, memo: '1-3km 幹線' },
  { fromId: 'jre_shinjuku', toId: 'jre_ikebukuro', fare: 199, cat: 'KANSEN', opKm: 4.8, memo: '4-6km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_shinagawa', fare: 209, cat: 'KANSEN', opKm: 6.8, memo: '7-10km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_shinjuku', fare: 253, cat: 'KANSEN', opKm: 10.3, memo: '11-15km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_ikebukuro', fare: 253, cat: 'KANSEN', opKm: 12.3, memo: '11-15km 幹線' },
  { fromId: 'jre_kokubunji', toId: 'jre_musashikosugi', fare: 528, cat: 'KANSEN', opKm: 25.7, memo: '26-30km 幹線' },
  { fromId: 'jre_shinagawa', toId: 'jre_yokohama', fare: 341, cat: 'OVERRIDE', opKm: 22.0, memo: '継続特定区間（品川-横浜）' },
  { fromId: 'jre_shinjuku', toId: 'jre_hachioji', fare: 616, cat: 'OVERRIDE', opKm: 37.1, memo: '継続特定区間（新宿-八王子）' },
  { fromId: 'jre_tokyo', toId: 'jre_yokohama', fare: 528, cat: 'KANSEN', opKm: 28.8, memo: '26-30km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_tachikawa', fare: 715, cat: 'KANSEN', opKm: 37.5, memo: '36-40km 幹線' },
  { fromId: 'jre_tokyo', toId: 'jre_hachioji', fare: 902, cat: 'KANSEN', opKm: 47.4, memo: '46-50km 幹線' },
  // 第1陣（主要幹線）
  { fromId: 'jre_tokyo', toId: 'jre_atami', fare: 2090, cat: 'KANSEN', opKm: 104.6, memo: '東海道線延伸' },
  { fromId: 'jre_tokyo', toId: 'jre_kurihama', fare: 1408, cat: 'KANSEN', opKm: 70.4, memo: '横須賀線（川崎経由）' },
  { fromId: 'jre_tokyo', toId: 'jre_chiba', fare: 715, cat: 'KANSEN', opKm: 39.2, memo: '総武快速線' },
  { fromId: 'jre_tokyo', toId: 'jre_soga', fare: 803, cat: 'KANSEN', opKm: 43.0, memo: '京葉線' },
  { fromId: 'jre_tokyo', toId: 'jre_utsunomiya', fare: 2090, cat: 'KANSEN', opKm: 109.5, memo: '宇都宮線' },
  { fromId: 'jre_tokyo', toId: 'jre_kuroiso', fare: 3190, cat: 'KANSEN', opKm: 163.3, memo: '宇都宮線北端' },
  { fromId: 'jre_tokyo', toId: 'jre_takasaki', fare: 2090, cat: 'KANSEN', opKm: 105.0, memo: '高崎線' },
  { fromId: 'jre_omiya', toId: 'jre_yokohama', fare: 1034, cat: 'KANSEN', opKm: 59.1, memo: '京浜東北縦断（ワープ回帰防止）' },
  { fromId: 'jre_shimbashi', toId: 'jre_zushi', fare: 902, cat: 'OVERRIDE', opKm: 53.0, memo: '継続特定区間（新橋-逗子）' },
  { fromId: 'jre_tokyo', toId: 'jre_nishifunabashi', fare: 341, cat: 'OVERRIDE', opKm: 20.6, memo: '継続特定区間（東京-西船橋）' },
  { fromId: 'jre_higashitokorozawa', toId: 'jre_niiza', fare: 199, cat: 'KANSEN', opKm: 4.0, memo: '武蔵野線（距離回帰防止）' },
  // 第2陣（支線群・初の地方交通線）
  { fromId: 'jre_shinjuku', toId: 'jre_akishima', fare: 528, cat: 'OVERRIDE', opKm: 32.2, memo: '継続特定区間（新宿-昭島）' },
  { fromId: 'jre_shinjuku', toId: 'jre_haijima', fare: 528, cat: 'OVERRIDE', opKm: 34.1, memo: '継続特定区間（新宿-拝島）' },
  { fromId: 'jre_tachikawa', toId: 'jre_okutama', fare: 715, cat: 'KANSEN', opKm: 37.2, memo: '青梅線全線' },
  { fromId: 'jre_haijima', toId: 'jre_musashiitsukaichi', fare: 253, cat: 'KANSEN', opKm: 11.1, memo: '五日市線全線' },
  { fromId: 'jre_hachioji', toId: 'jre_komagawa', fare: 616, cat: 'CHIHOU', opKm: 31.1, memo: '八高線単独（CHIHOU）' },
  { fromId: 'jre_hachioji', toId: 'jre_kuragano', fare: 1980, cat: 'CHIHOU', opKm: 92.0, memo: '八高線全線（CHIHOU）' },
  { fromId: 'jre_nishihachioji', toId: 'jre_komiya', fare: 220, cat: 'CHIHOU', opKm: 7.5, memo: '幹線+地方交通線 10km以下特例（7.5km）' },
  { fromId: 'jre_higashinakagami', toId: 'jre_hakonegasaki', fare: 220, cat: 'CHIHOU', opKm: 10.0, memo: '幹線+地方交通線 10km境界特例（10.0km）' },
  { fromId: 'jre_shinjuku', toId: 'jre_kitahachioji', fare: 803, cat: 'CHIHOU', opKm: 40.2, memo: '幹線+地方交通線 跨ぎ' },
  { fromId: 'jre_chigasaki', toId: 'jre_hashimoto', fare: 616, cat: 'KANSEN', opKm: 33.3, memo: '相模線全線（KANSEN）' },
  { fromId: 'jre_tokyo', toId: 'jre_samukawa', fare: 1221, cat: 'KANSEN', opKm: 63.7, memo: '東海道+相模線' },
  { fromId: 'jre_tsurumi', toId: 'jre_okawa', fare: 199, cat: 'KANSEN', opKm: 5.1, memo: '鶴見線大川支線（安善分岐）' },
  { fromId: 'jre_hamakawasaki', toId: 'jre_okawa', fare: 199, cat: 'KANSEN', opKm: 3.8, memo: '浜川崎-大川（安善経由特例）' },
  { fromId: 'jre_shitte', toId: 'jre_hamakawasaki', fare: 199, cat: 'KANSEN', opKm: 4.1, memo: '南武支線' },
  // 第3陣（房総エリア：総武本線・外房・内房・成田・東金・久留里・鹿島）
  { fromId: 'jre_tokyo', toId: 'jre_choshi', fare: 2420, cat: 'KANSEN', opKm: 120.5, memo: '総武本線（運賃計算キロ優先）' },
  { fromId: 'jre_nishichiba', toId: 'jre_matsuo', fare: 803, cat: 'KANSEN', opKm: 44.7, memo: '佐倉経由44.7km vs 東金換算45.08km 回帰防止' },
  { fromId: 'jre_tokyo', toId: 'jre_naritaairport', fare: 1408, cat: 'KANSEN', opKm: 79.2, memo: '成田線・空港支線' },
  { fromId: 'jre_tokyo', toId: 'jre_awakamogawa', fare: 2420, cat: 'KANSEN', opKm: 132.5, memo: '外房線全線' },
  { fromId: 'jre_soga', toId: 'jre_tateyama', fare: 1595, cat: 'KANSEN', opKm: 85.9, memo: '内房線' },
  { fromId: 'jre_abiko', toId: 'jre_narita', fare: 616, cat: 'KANSEN', opKm: 32.9, memo: '成田線・我孫子支線' },
  { fromId: 'jre_ajiki', toId: 'jre_shimousamanzaki', fare: 199, cat: 'KANSEN', opKm: 4.6, memo: '我孫子支線 距離回帰防止' },
  { fromId: 'jre_shimousamanzaki', toId: 'jre_narita', fare: 199, cat: 'KANSEN', opKm: 5.1, memo: '我孫子支線 距離回帰防止' },
  { fromId: 'jre_oami', toId: 'jre_naruto', fare: 253, cat: 'CHIHOU', opKm: 13.8, memo: '東金線 CHIHOU' },
  { fromId: 'jre_chiba', toId: 'jre_togane', fare: 528, cat: 'CHIHOU', opKm: 28.7, memo: '外房+東金 跨ぎ' },
  { fromId: 'jre_kisarazu', toId: 'jre_kururi', fare: 440, cat: 'CHIHOU', opKm: 22.6, memo: '久留里線 CHIHOU/Suica非対応' },
  { fromId: 'jre_katori', toId: 'jre_kashimajingu', fare: 253, cat: 'CHIHOU', opKm: 14.2, memo: '鹿島線 CHIHOU' },
  { fromId: 'jre_sawara', toId: 'jre_itako', fare: 220, cat: 'CHIHOU', opKm: 8.8, memo: '成田+鹿島 10km以下特例' },
  { fromId: 'jre_tokyo', toId: 'jre_kashimajingu', fare: 2090, cat: 'CHIHOU', opKm: 113.1, memo: '総武+成田+鹿島 跨ぎ' },
  // 第4陣 4A-1（伊東・日光・信越・上越 高崎〜水上）
  { fromId: 'jre_atami', toId: 'jre_ito', fare: 341, cat: 'KANSEN', opKm: 16.9, memo: '伊東線全線' },
  { fromId: 'jre_tokyo', toId: 'jre_ito', fare: 2420, cat: 'KANSEN', opKm: 121.5, memo: '東海道+伊東線' },
  { fromId: 'jre_utsunomiya', toId: 'jre_nikko', fare: 803, cat: 'KANSEN', opKm: 40.5, memo: '日光線全線' },
  { fromId: 'jre_tokyo', toId: 'jre_nikko', fare: 2750, cat: 'KANSEN', opKm: 150.0, memo: '宇都宮+日光線' },
  { fromId: 'jre_takasaki', toId: 'jre_yokokawa', fare: 528, cat: 'KANSEN', opKm: 29.7, memo: '信越本線（高崎-横川）' },
  { fromId: 'jre_tokyo', toId: 'jre_yokokawa', fare: 2420, cat: 'KANSEN', opKm: 134.7, memo: '高崎+信越本線' },
  { fromId: 'jre_takasaki', toId: 'jre_shinmaebashi', fare: 209, cat: 'KANSEN', opKm: 7.3, memo: '上越線（高崎-新前橋）' },
  { fromId: 'jre_takasaki', toId: 'jre_minakami', fare: 1034, cat: 'KANSEN', opKm: 59.1, memo: '上越線（高崎-水上）' },
  { fromId: 'jre_tokyo', toId: 'jre_minakami', fare: 3190, cat: 'KANSEN', opKm: 164.1, memo: '高崎+上越線' },
  // 第4陣 4A-2（両毛・水戸・中央本線 高尾〜小淵沢・常磐線 取手〜大津港）
  { fromId: 'jre_oyama', toId: 'jre_shinmaebashi', fare: 1595, cat: 'KANSEN', opKm: 84.4, memo: '両毛線全線' },
  { fromId: 'jre_oyama', toId: 'jre_kiryu', fare: 1034, cat: 'KANSEN', opKm: 52.9, memo: '両毛線（小山-桐生）' },
  { fromId: 'jre_oyama', toId: 'jre_takasaki', fare: 1782, cat: 'KANSEN', opKm: 91.7, memo: '両毛+上越線' },
  { fromId: 'jre_oyama', toId: 'jre_tomobe', fare: 1034, cat: 'KANSEN', opKm: 50.2, memo: '水戸線全線' },
  { fromId: 'jre_oyama', toId: 'jre_mito', fare: 1221, cat: 'KANSEN', opKm: 66.7, memo: '水戸+常磐線' },
  { fromId: 'jre_takao', toId: 'jre_kobuchizawa', fare: 2420, cat: 'KANSEN', opKm: 120.6, memo: '中央本線（高尾-小淵沢）' },
  { fromId: 'jre_tokyo', toId: 'jre_kofu', fare: 2420, cat: 'KANSEN', opKm: 134.1, memo: '中央本線（東京-甲府）' },
  { fromId: 'jre_tokyo', toId: 'jre_kobuchizawa', fare: 3190, cat: 'KANSEN', opKm: 173.7, memo: '中央本線（東京-小淵沢）' },
  { fromId: 'jre_toride', toId: 'jre_otsuko', fare: 2750, cat: 'KANSEN', opKm: 141.3, memo: '常磐線（取手-大津港）' },
  { fromId: 'jre_ueno', toId: 'jre_mito', fare: 2090, cat: 'KANSEN', opKm: 117.5, memo: '常磐線（上野-水戸）' },
  { fromId: 'jre_tokyo', toId: 'jre_mito', fare: 2420, cat: 'KANSEN', opKm: 121.1, memo: '常磐線（東京-水戸）' },
  { fromId: 'jre_tokyo', toId: 'jre_otsuko', fare: 3520, cat: 'KANSEN', opKm: 184.5, memo: '常磐線（東京-大津港）' },
  // 第4陣 4B（烏山・吾妻・水郡・小海・上越 水上〜土合・東北 黒磯〜豊原）
  { fromId: 'jre_hoshakuji', toId: 'jre_karasuyama', fare: 440, cat: 'CHIHOU', opKm: 20.4, memo: '烏山線全線' },
  { fromId: 'jre_shibukawa', toId: 'jre_nakanojo', fare: 341, cat: 'CHIHOU', opKm: 19.8, memo: '吾妻線（渋川-中之条）' },
  { fromId: 'jre_iwashima', toId: 'jre_kawarayuonsen', fare: 220, cat: 'CHIHOU', opKm: 6.5, memo: '吾妻線新線 改キロ回帰防止' },
  { fromId: 'jre_kawarayuonsen', toId: 'jre_naganoharakusatsuguchi', fare: 199, cat: 'CHIHOU', opKm: 5.0, memo: '吾妻線新線 改キロ回帰防止' },
  { fromId: 'jre_shibukawa', toId: 'jre_omae', fare: 1221, cat: 'CHIHOU', opKm: 55.3, memo: '吾妻線全線（新線55.3km）' },
  { fromId: 'jre_mito', toId: 'jre_hitachiomiya', fare: 528, cat: 'CHIHOU', opKm: 23.4, memo: '水郡線（水戸-常陸大宮）' },
  { fromId: 'jre_mito', toId: 'jre_hitachidaigo', fare: 1221, cat: 'CHIHOU', opKm: 55.6, memo: '水郡線（水戸-常陸大子）' },
  { fromId: 'jre_mito', toId: 'jre_shimonomiya', fare: 1221, cat: 'CHIHOU', opKm: 62.0, memo: '水郡線（茨城端・下野宮）' },
  { fromId: 'jre_kamisugaya', toId: 'jre_hitachiota', fare: 220, cat: 'CHIHOU', opKm: 9.5, memo: '水郡線・常陸太田支線' },
  { fromId: 'jre_mito', toId: 'jre_hitachiota', fare: 341, cat: 'CHIHOU', opKm: 19.6, memo: '水郡線（水戸-常陸太田）' },
  { fromId: 'jre_katsuta', toId: 'jre_hitachiaoyagi', fare: 220, cat: 'CHIHOU', opKm: 7.7, memo: '常磐+水郡 10km以下特例' },
  { fromId: 'jre_kobuchizawa', toId: 'jre_kiyosato', fare: 341, cat: 'CHIHOU', opKm: 17.5, memo: '小海線（山梨側）' },
  { fromId: 'jre_minakami', toId: 'jre_doai', fare: 253, cat: 'KANSEN', opKm: 10.2, memo: '上越線（水上-土合）' },
  { fromId: 'jre_takasaki', toId: 'jre_doai', fare: 1221, cat: 'KANSEN', opKm: 69.3, memo: '上越線（群馬全線）' },
  { fromId: 'jre_kuroiso', toId: 'jre_toyohara', fare: 253, cat: 'KANSEN', opKm: 13.4, memo: '東北本線（黒磯-豊原）' },
  { fromId: 'jre_tokyo', toId: 'jre_toyohara', fare: 3190, cat: 'KANSEN', opKm: 176.7, memo: '東北本線（東京-栃木端）' },
  // 第5陣（5A長野・5B新潟・5C飯山/只見/磐越西/米坂）
  { fromId: 'jre_matsumoto', toId: 'jre_nagano', fare: 1221, cat: 'KANSEN', opKm: 62.7, memo: '5A 篠ノ井・信越本線（松本-長野）' },
  { fromId: 'jre_matsumoto', toId: 'jre_hakuba', fare: 1221, cat: 'CHIHOU', opKm: 59.7, memo: '5A 大糸線地方交通線（松本-白馬）' },
  { fromId: 'jre_kobuchizawa', toId: 'jre_nobeyama', fare: 528, cat: 'CHIHOU', opKm: 23.4, memo: '5A 小海線地方交通線（小淵沢-野辺山）' },
  { fromId: 'jre_okaya', toId: 'jre_shiojiri', fare: 253, cat: 'KANSEN', opKm: 11.7, memo: '5A 中央本線みどり湖最短（岡谷-塩尻）' },
  { fromId: 'jre_niigata', toId: 'jre_nagaoka', fare: 1221, cat: 'KANSEN', opKm: 63.3, memo: '5B 信越本線（新潟-長岡）' },
  { fromId: 'jre_niigata', toId: 'jre_kamitokoro', fare: 155, cat: 'CHIHOU', opKm: 1.5, memo: '5B 越後線2025新駅（新潟-上所）' },
  { fromId: 'jre_niigata', toId: 'jre_naoetsu', fare: 2420, cat: 'CHIHOU', opKm: 120.1, memo: '5B 越後線経由最短（新潟-直江津）' },
  { fromId: 'jre_kashiwazaki', toId: 'jre_niigata', fare: 1782, cat: 'CHIHOU', opKm: 83.8, memo: '5B 越後線全線（柏崎-新潟）' },
  { fromId: 'jre_yahiko', toId: 'jre_higashisanjo', fare: 341, cat: 'CHIHOU', opKm: 17.4, memo: '5B 弥彦線全線（弥彦-東三条）' },
  { fromId: 'jre_toyono', toId: 'jre_echigokawaguchi', fare: 1980, cat: 'CHIHOU', opKm: 96.7, memo: '5C 飯山線全線（豊野-越後川口）' },
  { fromId: 'jre_aizuwakamatsu', toId: 'jre_koide', fare: 2640, cat: 'CHIHOU', opKm: 135.2, memo: '5C 只見線全線（会津若松-小出）' },
  { fromId: 'jre_koriyama', toId: 'jre_niitsu', fare: 3190, cat: 'KANSEN', opKm: 175.6, memo: '5C 磐越西線全線（郡山-新津）' },
  { fromId: 'jre_yonezawa', toId: 'jre_sakamachi', fare: 1782, cat: 'CHIHOU', opKm: 90.7, memo: '5C 米坂線全線（米沢-坂町）' },
  // 第7陣7B（羽越・奥羽・男鹿・五能・津軽・花輪・八戸線飛地・大湊線飛地）
  { fromId: 'jre_niitsu', toId: 'jre_akita', fare: 4840, cat: 'KANSEN', opKm: 271.7, memo: '7B 羽越本線全線（新津-秋田）' },
  { fromId: 'jre_fuya', toId: 'jre_akita', fare: 3190, cat: 'KANSEN', opKm: 175.8, memo: '7B 羽越本線（府屋-秋田）' },
  { fromId: 'jre_amarume', toId: 'jre_akita', fare: 2090, cat: 'KANSEN', opKm: 117.0, memo: '7B 羽越本線（余目-秋田）' },
  { fromId: 'jre_fukushima', toId: 'jre_aomori', fare: 8470, cat: 'KANSEN', opKm: 484.5, memo: '7B 奥羽本線全線（福島-青森）' },
  { fromId: 'jre_innai', toId: 'jre_aomori', fare: 5170, cat: 'KANSEN', opKm: 290.1, memo: '7B 奥羽本線（院内-青森）' },
  { fromId: 'jre_omagari', toId: 'jre_akita', fare: 1034, cat: 'KANSEN', opKm: 51.7, memo: '7B 奥羽本線（大曲-秋田）' },
  { fromId: 'jre_akita', toId: 'jre_aomori', fare: 3520, cat: 'KANSEN', opKm: 185.8, memo: '7B 奥羽本線（秋田-青森）' },
  { fromId: 'jre_hirosaki', toId: 'jre_aomori', fare: 715, cat: 'KANSEN', opKm: 37.4, memo: '7B 奥羽本線 青森Suica内（弘前-青森）' },
  { fromId: 'jre_akita', toId: 'jre_oga', fare: 803, cat: 'CHIHOU', opKm: 39.6, memo: '7B 奥羽+男鹿線 秋田Suica内（秋田-男鹿）' },
  { fromId: 'jre_araya', toId: 'jre_oiwake', fare: 341, cat: 'KANSEN', opKm: 19.0, memo: '7B 羽越+奥羽 秋田Suica横断（新屋-追分）' },
  { fromId: 'jre_akita', toId: 'jre_hirosaki', fare: 2750, cat: 'KANSEN', opKm: 148.4, memo: '7B 奥羽本線 秋田-弘前' },
  { fromId: 'jre_akita', toId: 'jre_morioka', fare: 2420, cat: 'CHIHOU', opKm: 127.3, memo: '7B 奥羽+田沢湖線（秋田-盛岡）' },
  { fromId: 'jre_higashinoshiro', toId: 'jre_kawabe', fare: 1782, cat: 'KANSEN', opKm: 98.0, memo: '7B 東能代-川部（奥羽本線最短経由）' },
  { fromId: 'jre_aomori', toId: 'jre_mimmaya', fare: 1221, cat: 'CHIHOU', opKm: 55.8, memo: '7B 津軽線全線（青森-三厩）' },
  { fromId: 'jre_koma', toId: 'jre_odate', fare: 2310, cat: 'CHIHOU', opKm: 106.9, memo: '7B 花輪線全線（好摩-大館）' },
  { fromId: 'jre_hachinohe', toId: 'jre_kuji_iwate', fare: 1408, cat: 'CHIHOU', opKm: 64.9, memo: '7B 八戸線全線（飛地・八戸-久慈）' },
  { fromId: 'jre_noheji', toId: 'jre_ominato', fare: 1221, cat: 'CHIHOU', opKm: 58.4, memo: '7B 大湊線全線（飛地・野辺地-大湊）' },
];

const havKm = (a: TrpStation, b: TrpStation) => {
  const R = 6371;
  const dLa = ((b.lat - a.lat) * Math.PI) / 180;
  const dLo = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLo / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};

let errors = 0;
const fail = (msg: string) => { console.error(`[NG] ${msg}`); errors++; };

const stMap = new Map(stations.map((s) => [s.station_id, s]));

// 1. 到達性・オーバーライド整合・エッジ異常値監査
const componentSpecs = [
  { rootId: 'jre_tokyo', label: '本州本線網', expectedSize: stations.length - 35 },
  { rootId: 'jre_hachinohe', label: '八戸線飛地', expectedSize: 24 },
  { rootId: 'jre_noheji', label: '大湊線飛地', expectedSize: 11 },
];
const compSets = new Map<string, Set<string>>();
for (const spec of componentSpecs) {
  const sssp = getSssp(spec.rootId);
  if (!sssp) {
    fail(`Component root not found in graph: ${spec.rootId} (${spec.label})`);
    continue;
  }
  const reached = new Set<string>();
  for (const s of stations) {
    const idx = getStationIndex(s.station_id);
    if (idx !== undefined && sssp.distTotalOpU[idx] < 0x3fffffff) {
      reached.add(s.station_id);
    }
  }
  compSets.set(spec.rootId, reached);
  if (reached.size !== spec.expectedSize) {
    fail(`Component size mismatch on ${spec.label} (${spec.rootId}): got ${reached.size}, expected ${spec.expectedSize}`);
  }
}
for (const s of stations) {
  const owners = componentSpecs.filter((sp) => compSets.get(sp.rootId)?.has(s.station_id)).map((sp) => sp.rootId);
  if (owners.length === 0) {
    fail(`Unreachable station from all 3 components: ${s.station_id} (${s.station_name})`);
  } else if (owners.length > 1) {
    fail(`Station belongs to multiple disconnected components (${owners.join(',')}): ${s.station_id} (${s.station_name})`);
  }
}
for (const [a, b] of [
  ['jre_tokyo', 'jre_hachinohe'],
  ['jre_aomori', 'jre_noheji'],
  ['jre_hachinohe', 'jre_noheji'],
]) {
  if (getPairBase(a, b) !== null) {
    fail(`Disconnected enclave pair unexpectedly resolved: ${a} -> ${b}`);
  }
}

for (const o of overrides) {
  if (!stMap.has(o.fromId)) fail(`Override references missing station: ${o.fromId}`);
  if (!stMap.has(o.toId)) fail(`Override references missing station: ${o.toId}`);
}

for (const e of edges) {
  const a = stMap.get(e.from_station_id);
  const b = stMap.get(e.to_station_id);
  if (!a || !b) { fail(`Edge references missing station: ${e.from_station_id} -> ${e.to_station_id}`); continue; }
  if (e.operating_km <= 0 || e.pseudo_km < e.operating_km) {
    fail(`Invalid edge km: ${e.line_name} ${a.station_name}->${b.station_name} op=${e.operating_km} ps=${e.pseudo_km}`);
  }
  if (e.line_category === 'CHIHOU') {
    const expectedPseudo = Number((e.operating_km * 1.1).toFixed(2));
    if (e.pseudo_km <= e.operating_km || Math.abs(e.pseudo_km - expectedPseudo) > 0.05) {
      fail(`CHIHOU edge pseudo km mismatch: ${e.line_name} ${a.station_name}->${b.station_name} op=${e.operating_km} ps=${e.pseudo_km} exp~${expectedPseudo}`);
    }
  } else if (Math.abs(e.pseudo_km - e.operating_km) > 0.01) {
    fail(`KANSEN edge has unexpected pseudo km: ${e.line_name} ${a.station_name}->${b.station_name} op=${e.operating_km} ps=${e.pseudo_km}`);
  }
  const straight = havKm(a, b);
  if (e.operating_km - straight < -0.55 || (straight > 1.0 && e.operating_km / straight < 0.70)) {
    fail(`Possible edge warp (too short): ${e.line_name} ${a.station_name}->${b.station_name} op=${e.operating_km}km straight=${straight.toFixed(2)}km`);
  }
  if (e.operating_km > Math.max(straight * 2.5, straight + 4.0)) {
    fail(`Possible edge warp (too long): ${e.line_name} ${a.station_name}->${b.station_name} op=${e.operating_km}km straight=${straight.toFixed(2)}km`);
  }
}

// 2. ベンチマーク・対称性検証
console.log(`=== JR East Graph & Fare Audit (Revision: ${FARE_REVISION}, Stations: ${stations.length}, Edges: ${edges.length}) ===`);
for (const b of BENCHMARKS) {
  const fwd = getPairBase(b.fromId, b.toId);
  const rev = getPairBase(b.toId, b.fromId);
  const sssp = getSssp(b.fromId);
  const idx = getStationIndex(b.toId);
  const opKm = sssp && idx !== undefined ? Number((sssp.distTotalOpU[idx] / 100).toFixed(1)) : -1;

  if (!fwd || !rev) { fail(`${b.fromId}->${b.toId}: pair not resolved`); continue; }
  if (fwd.ic_fare !== rev.ic_fare || fwd.fare_category !== rev.fare_category) {
    fail(`Asymmetry ${b.fromId}<->${b.toId}: fwd=${fwd.ic_fare}(${fwd.fare_category}) rev=${rev.ic_fare}(${rev.fare_category})`);
  }
  const kmOk = b.opKm === undefined || Math.abs(opKm - b.opKm) < 0.05;
  if (fwd.ic_fare !== b.fare || fwd.fare_category !== b.cat || !kmOk) {
    fail(`${b.fromId}->${b.toId} (${b.memo}): got ${fwd.ic_fare}円/${fwd.fare_category}/${opKm}km, expected ${b.fare}円/${b.cat}/${b.opKm ?? '*'}km`);
  }
}

// 3. Suica データ整合 & 可否判定回帰テスト
const VALID_SUICA = new Set(['CAPITAL', 'SENDAI', 'NIIGATA', 'MORIOKA', 'AKITA', 'AOMORI', 'NONE']);
for (const st of stations) {
  const arr = st.suica_areas ?? [];
  if (arr.length === 0 || arr.some((a) => !VALID_SUICA.has(a))) {
    fail(`Invalid station suica_areas: ${st.station_id} -> ${JSON.stringify(arr)}`);
  }
  if (arr.includes('NONE') && arr.length > 1) {
    fail(`Mixed NONE and Suica area on station: ${st.station_id} -> ${JSON.stringify(arr)}`);
  }
}
for (const e of edges) {
  if (!e.suica_area || !VALID_SUICA.has(e.suica_area)) {
    fail(`Invalid edge suica_area: ${e.from_station_id}->${e.to_station_id} (${e.suica_area})`);
  }
}

const suicaPairChecks = [
  { fromId: 'jre_tokyo', toId: 'jre_shinjuku', ok: true, hasNon: false, cross: false, over200: false, req: [] as string[], memo: '首都圏内' },
  { fromId: 'jre_kisarazu', toId: 'jre_kururi', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '久留里線 往路' },
  { fromId: 'jre_kururi', toId: 'jre_kisarazu', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'PATH_NON_SUICA'], memo: '久留里線 復路(方向性)' },
  { fromId: 'jre_tokyo', toId: 'jre_mito', ok: true, hasNon: false, cross: false, over200: false, req: [] as string[], memo: '水戸は和集合でCAPITAL維持' },
  // 別表第1号の2（一部駅のみSuica対応：水郡線・吾妻線・小海線）
  { fromId: 'jre_mito', toId: 'jre_hitachiomiya', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '水郡線 一部対応駅(常陸大宮)' },
  { fromId: 'jre_mito', toId: 'jre_hitachidaigo', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '水郡線 一部対応駅(常陸大子)' },
  { fromId: 'jre_mito', toId: 'jre_hitachiota', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '水郡線支線 一部対応駅(常陸太田)' },
  { fromId: 'jre_mito', toId: 'jre_hitachiaoyagi', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '水郡線 通過可区間上の非対応駅' },
  { fromId: 'jre_mito', toId: 'jre_shimonomiya', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '水郡線 末端非対応区間(下野宮)' },
  { fromId: 'jre_tokyo', toId: 'jre_manzakazawaguchi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '吾妻線 一部対応駅(東京-万座・鹿沢口)' },
  { fromId: 'jre_shibukawa', toId: 'jre_kanashima', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '吾妻線 通過可区間上の非対応駅' },
  { fromId: 'jre_shibukawa', toId: 'jre_omae', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '吾妻線 末端非対応区間(大前)' },
  { fromId: 'jre_tokyo', toId: 'jre_kiyosato', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '小海線 一部対応駅(東京-清里)' },
  { fromId: 'jre_kobuchizawa', toId: 'jre_kaikoizumi', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '小海線 通過可区間上の非対応駅' },
  { fromId: 'jre_ito', toId: 'jre_otsuko', ok: false, hasNon: false, cross: false, over200: true, req: ['EXCEEDS_200KM'], memo: '200km超（首都圏内）' },
  // 第5陣5A（長野エリア：中央本線・辰野支線・小海線・篠ノ井線・信越本線・大糸線）
  { fromId: 'jre_shiojiri', toId: 'jre_matsumoto', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '篠ノ井線 首都圏Suica内' },
  { fromId: 'jre_matsumoto', toId: 'jre_nagano', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '篠ノ井・信越本線 首都圏Suica内' },
  { fromId: 'jre_kobuchizawa', toId: 'jre_nagano', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '中央・篠ノ井・信越 200km以内' },
  { fromId: 'jre_okaya', toId: 'jre_shiojiri', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '岡谷-塩尻はみどり湖経由最短でSuica可' },
  { fromId: 'jre_okaya', toId: 'jre_tatsuno', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '辰野支線 中間非対応駅(辰野)' },
  { fromId: 'jre_kobuchizawa', toId: 'jre_nobeyama', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '小海線 一部対応駅(野辺山)' },
  { fromId: 'jre_kobuchizawa', toId: 'jre_komoro', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '小海線 野辺山以北非対応区間(小諸)' },
  { fromId: 'jre_matsumoto', toId: 'jre_hotaka', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '大糸線 松本-穂高 全駅対応区間' },
  { fromId: 'jre_matsumoto', toId: 'jre_shinanoomachi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '大糸線 2026/3/14拡大駅(信濃大町)' },
  { fromId: 'jre_matsumoto', toId: 'jre_hakuba', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '大糸線 2026/3/14拡大駅(白馬)' },
  { fromId: 'jre_matsumoto', toId: 'jre_ariake', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '大糸線 通過可区間上の非対応駅(有明)' },
  { fromId: 'jre_matsumoto', toId: 'jre_minamiotari', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '大糸線 白馬以北非対応区間(南小谷)' },
  { fromId: 'jre_tokyo', toId: 'jre_matsumoto', ok: false, hasNon: false, cross: false, over200: true, req: ['EXCEEDS_200KM'], memo: '東京-松本 200km超(235.4km)' },
  { fromId: 'jre_hachioji', toId: 'jre_matsumoto', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '八王子-松本 200km以内(188.0km)' },
  // 第5陣5B（新潟エリア中核：NIIGATAエリア初導入・別表第3号/第3号の2・首都圏⇔新潟エリア跨ぎ）
  { fromId: 'jre_niigata', toId: 'jre_nagaoka', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '信越本線 新潟Suica内(新潟-長岡)' },
  { fromId: 'jre_niigata', toId: 'jre_kamitokoro', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '越後線 2025新駅(上所)' },
  { fromId: 'jre_niigata', toId: 'jre_yahiko', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '越後・弥彦線 新潟Suica内' },
  { fromId: 'jre_niigata', toId: 'jre_shibata', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '白新線 新潟Suica内' },
  { fromId: 'jre_niigata', toId: 'jre_murakami', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '羽越本線 一部対応駅(村上)' },
  { fromId: 'jre_niigata', toId: 'jre_kaji', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '羽越本線 通過可区間上の非対応駅(加治)' },
  { fromId: 'jre_niigata', toId: 'jre_fuya', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '羽越本線 村上以北非対応区間(府屋)' },
  { fromId: 'jre_nagaoka', toId: 'jre_ojiya', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '上越線 一部対応駅(小千谷)' },
  { fromId: 'jre_nagaoka', toId: 'jre_echigotakiya', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '上越線 通過可区間上の非対応駅(越後滝谷)' },
  { fromId: 'jre_nagaoka', toId: 'jre_echigoyuzawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '上越線 非対応区間(越後湯沢)' },
  { fromId: 'jre_niigata', toId: 'jre_naoetsu', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '信越本線 一部対応駅(直江津)' },
  { fromId: 'jre_niigata', toId: 'jre_kakizaki', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '信越本線 通過可区間上の非対応駅(柿崎)' },
  { fromId: 'jre_niigata', toId: 'jre_kashiwazaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '越後・信越本線 一部対応駅(柏崎)' },
  { fromId: 'jre_niigata', toId: 'jre_izumozaki', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '越後線 柏崎-吉田間の非対応駅(出雲崎)' },
  { fromId: 'jre_minakami', toId: 'jre_ojiya', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 首都圏(水上)⇔新潟(小千谷)エリア跨ぎ(90.3km)' },
  // 第5陣5C（飯山・只見・磐越西・米坂：SENDAIエリア初導入＆仙台⇔新潟エリア跨ぎ）
  { fromId: 'jre_koriyama', toId: 'jre_aizuwakamatsu', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '磐越西線 仙台Suica内(郡山-会津若松)' },
  { fromId: 'jre_koriyama', toId: 'jre_kitakata', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '磐越西線 一部対応駅(喜多方)' },
  { fromId: 'jre_koriyama', toId: 'jre_akogashima', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '磐越西線 通過可区間上の非対応駅(安子ヶ島)' },
  { fromId: 'jre_koriyama', toId: 'jre_yamato_fukushima', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '磐越西線 喜多方以西非対応区間(山都)' },
  { fromId: 'jre_niigata', toId: 'jre_gosen', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '信越・磐越西線 新潟Suica内(新潟-五泉)' },
  { fromId: 'jre_niigata', toId: 'jre_saruwada', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '磐越西線 五泉以東非対応区間(猿和田)' },
  { fromId: 'jre_kitakata', toId: 'jre_gosen', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 仙台(喜多方)⇔新潟(五泉)エリア跨ぎ(84.5km)' },
  { fromId: 'jre_echigokawaguchi', toId: 'jre_toyono', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '飯山線 全区間非対応' },
  { fromId: 'jre_koide', toId: 'jre_aizuwakamatsu', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'PATH_NON_SUICA'], memo: '只見線 小出(非対応)->会津若松(仙台Suica)' },
  { fromId: 'jre_sakamachi', toId: 'jre_yonezawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '米坂線 坂町(新潟Suica)->米沢(非対応)' },
  // 第6陣6A（南東北：東北本線・常磐線・磐越東線・水郡線：首都圏⇔仙台4ルート境界）
  { fromId: 'jre_koriyama', toId: 'jre_sendai', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 仙台Suica内(郡山-仙台)' },
  { fromId: 'jre_yabuki', toId: 'jre_sendai', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 仙台Suica南端(矢吹-仙台)' },
  { fromId: 'jre_koriyama', toId: 'jre_shinshirakawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '東北本線 矢吹以南非対応(新白河・2026/3/14時点)' },
  { fromId: 'jre_kuroiso', toId: 'jre_yabuki', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 首都圏(黒磯)⇔仙台(矢吹)エリア跨ぎ(40.1km)' },
  { fromId: 'jre_mito', toId: 'jre_iwaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '常磐線 首都圏Suica内(水戸-いわき)' },
  { fromId: 'jre_mito', toId: 'jre_namie', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '常磐線 首都圏Suica北端(水戸-浪江)' },
  { fromId: 'jre_namie', toId: 'jre_odaka', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 常磐線 首都圏(浪江)⇔仙台(小高)エリア跨ぎ(8.9km)' },
  { fromId: 'jre_sendai', toId: 'jre_odaka', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '常磐線 仙台Suica一部対応駅(仙台-小高)' },
  { fromId: 'jre_sendai', toId: 'jre_iwakiota', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '常磐線 仙台Suica全駅対応区間(仙台-磐城太田・別表第2号)' },
  { fromId: 'jre_koriyama', toId: 'jre_funehiki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '磐越東線 仙台Suica一部対応駅(郡山-船引)' },
  { fromId: 'jre_koriyama', toId: 'jre_mogi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '磐越東線 仙台Suica全駅対応区間(郡山-舞木・別表第2号)' },
  { fromId: 'jre_iwaki', toId: 'jre_koriyama', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 磐越東線 首都圏(いわき)⇔仙台(郡山)エリア跨ぎ(85.6km)' },
  { fromId: 'jre_hitachidaigo', toId: 'jre_asakanagamori', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 水郡線 首都圏(常陸大子)⇔仙台(安積永盛)エリア跨ぎ(81.9km)' },
  // 第6陣6B（仙台圏・宮城：東北本線北側・利府支線・仙石東北ライン接続線・仙山線・仙石線・石巻線・気仙沼線）
  { fromId: 'jre_sendai', toId: 'jre_kogota', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 仙台Suica全駅対応区間(仙台-小牛田)' },
  { fromId: 'jre_sendai', toId: 'jre_ichinoseki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 仙台Suica一部対応駅(仙台-一ノ関)' },
  { fromId: 'jre_sendai', toId: 'jre_ishikoshi', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '東北本線 通過可区間上の非対応駅(石越)' },
  { fromId: 'jre_sendai', toId: 'jre_rifu', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線・利府支線 仙台Suica内(仙台-利府)' },
  { fromId: 'jre_matsushima', toId: 'jre_takagimachi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '仙石線・東北本線接続線(松島-高城町0.3km)' },
  { fromId: 'jre_sendai', toId: 'jre_ishinomaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '仙台-石巻（接続線経由47.2km・仙台Suica内）' },
  { fromId: 'jre_aobadori', toId: 'jre_ishinomaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '仙石線全線 仙台Suica内(あおば通-石巻)' },
  { fromId: 'jre_sendai', toId: 'jre_ayashi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '仙山線 全駅対応区間(仙台-愛子)' },
  { fromId: 'jre_sendai', toId: 'jre_yamadera', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '仙山線 一部対応駅(仙台-山寺)' },
  { fromId: 'jre_sendai', toId: 'jre_uzenchitose', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '仙山線 一部対応駅(仙台-羽前千歳)' },
  { fromId: 'jre_sendai', toId: 'jre_omoshiroyamakogen', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '仙山線 通過可区間上の非対応駅(面白山高原)' },
  { fromId: 'jre_kogota', toId: 'jre_onagawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '石巻線 非対応区間(小牛田-女川)' },
  { fromId: 'jre_ishinomaki', toId: 'jre_onagawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '石巻線 非対応区間(石巻-女川)' },
  { fromId: 'jre_maeyachi', toId: 'jre_yanaizu', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '気仙沼線 全区間非対応(前谷地-柳津)' },
  // 6B 石巻線 別表第2号の2（小牛田-石巻 通過可・中間駅非対応）
  { fromId: 'jre_kogota', toId: 'jre_ishinomaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '石巻線 小牛田-石巻通過可区間(別表第2号の2)' },
  { fromId: 'jre_kogota', toId: 'jre_wakuya', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '石巻線 通過可区間上の非対応駅(涌谷)' },
  // 第6陣6C（山形・陸羽：奥羽本線 福島-院内・左沢線・陸羽東線・陸羽西線）
  { fromId: 'jre_kaminoyamaonsen', toId: 'jre_murayama', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '奥羽本線 仙台Suica全駅対応区間(かみのやま温泉-村山)' },
  { fromId: 'jre_fukushima', toId: 'jre_yamagata', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '奥羽本線 通過可区間経由(福島-山形・別表第2号の2)' },
  { fromId: 'jre_fukushima', toId: 'jre_yonezawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '奥羽本線 通過可区間上の非対応駅(米沢)' },
  { fromId: 'jre_yamagata', toId: 'jre_shinjo', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '奥羽本線 通過可区間上の非対応駅(新庄)' },
  { fromId: 'jre_yamagata', toId: 'jre_innai', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '奥羽本線 新庄以北非対応(院内)' },
  { fromId: 'jre_yamagata', toId: 'jre_sagae', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '左沢線 仙台Suica全駅対応区間(山形-寒河江)' },
  { fromId: 'jre_yamagata', toId: 'jre_aterazawa', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '左沢線 寒河江以西非対応(左沢)' },
  { fromId: 'jre_kogota', toId: 'jre_furukawa', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '陸羽東線 仙台Suica全駅対応区間(小牛田-古川)' },
  { fromId: 'jre_kogota', toId: 'jre_narukoonsen', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '陸羽東線 仙台Suica一部対応駅(小牛田-鳴子温泉)' },
  { fromId: 'jre_kogota', toId: 'jre_iwadeyama', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '陸羽東線 通過可区間上の非対応駅(岩出山)' },
  { fromId: 'jre_murayama', toId: 'jre_narukoonsen', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '奥羽+陸羽東線 通過可区間連続経由(村山-新庄-鳴子温泉)' },
  { fromId: 'jre_shinjo', toId: 'jre_amarume', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '陸羽西線 全区間非対応(新庄-余目)' },
  { fromId: 'jre_yamagata', toId: 'jre_amarume', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '奥羽+陸羽西線 非対応区間進入(山形-余目)' },
  // 第7陣7A（岩手・盛岡：東北本線 一ノ関-盛岡・北上線・釜石線・山田線・大船渡線・田沢湖線：MORIOKA初導入）
  { fromId: 'jre_sendai', toId: 'jre_hiraizumi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 仙台Suica北端一部対応駅(仙台-平泉)' },
  { fromId: 'jre_ichinoseki', toId: 'jre_hiraizumi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 仙台Suica一部対応駅(一ノ関-平泉)' },
  { fromId: 'jre_ichinoseki', toId: 'jre_yamanome', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA'], memo: '東北本線 通過可区間上の非対応駅(山ノ目)' },
  { fromId: 'jre_hiraizumi', toId: 'jre_kitakami', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 仙台(平泉)⇔盛岡(北上)エリア跨ぎ(35.2km)' },
  { fromId: 'jre_kitakami', toId: 'jre_morioka', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北本線 盛岡Suica全駅対応区間(北上-盛岡)' },
  { fromId: 'jre_morioka', toId: 'jre_shinhanamaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '釜石線 盛岡Suica全駅対応区間(盛岡-新花巻)' },
  { fromId: 'jre_kitakami', toId: 'jre_shinhanamaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '東北+釜石線 盛岡Suica内(北上-新花巻)' },
  { fromId: 'jre_morioka', toId: 'jre_shizukuishi', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '田沢湖線 盛岡Suica全駅対応区間(盛岡-雫石)' },
  { fromId: 'jre_shizukuishi', toId: 'jre_shinhanamaki', ok: true, hasNon: false, cross: false, over200: false, req: [], memo: '盛岡Suica横断(田沢湖線 雫石-東北本線-釜石線 新花巻)' },
  { fromId: 'jre_morioka', toId: 'jre_tono', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '釜石線 新花巻以東非対応(遠野)' },
  { fromId: 'jre_morioka', toId: 'jre_tazawako', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '田沢湖線 雫石以西非対応(田沢湖)' },
  { fromId: 'jre_morioka', toId: 'jre_miyako', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '山田線 全区間非対応(盛岡-宮古)' },
  { fromId: 'jre_kitakami', toId: 'jre_yokote', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '北上線 全区間非対応(北上-横手)' },
  { fromId: 'jre_ichinoseki', toId: 'jre_kesennuma', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '大船渡線 全区間非対応(一ノ関-気仙沼)' },
  // 第7陣7B（AKITA・AOMORI Suicaエリア・跨ぎ・非対応・飛地）
  { fromId: 'jre_hirosaki', toId: 'jre_aomori', ok: true, hasNon: false, cross: false, over200: false, req: [] as string[], memo: '奥羽本線 青森Suica内(弘前-青森)' },
  { fromId: 'jre_akita', toId: 'jre_oga', ok: true, hasNon: false, cross: false, over200: false, req: [] as string[], memo: '奥羽+男鹿線 秋田Suica内(秋田-男鹿)' },
  { fromId: 'jre_araya', toId: 'jre_oiwake', ok: true, hasNon: false, cross: false, over200: false, req: [] as string[], memo: '羽越+奥羽 秋田Suica横断(新屋-追分)' },
  { fromId: 'jre_akita', toId: 'jre_hirosaki', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 秋田⇔青森エリア跨ぎ(秋田-弘前)' },
  { fromId: 'jre_akita', toId: 'jre_aomori', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 秋田⇔青森エリア跨ぎ(秋田-青森)' },
  { fromId: 'jre_akita', toId: 'jre_morioka', ok: false, hasNon: true, cross: true, over200: false, req: ['PATH_NON_SUICA', 'CROSSES_AREA'], memo: '実路線 秋田⇔盛岡エリア跨ぎ(秋田-盛岡)' },
  { fromId: 'jre_niitsu', toId: 'jre_akita', ok: false, hasNon: true, cross: true, over200: true, req: ['PATH_NON_SUICA', 'CROSSES_AREA', 'EXCEEDS_200KM'], memo: '羽越本線 新潟⇔秋田エリア跨ぎ・200km超' },
  { fromId: 'jre_fukushima', toId: 'jre_aomori', ok: false, hasNon: true, cross: true, over200: true, req: ['PATH_NON_SUICA', 'CROSSES_AREA', 'EXCEEDS_200KM'], memo: '奥羽本線 仙台⇔秋田⇔青森・200km超' },
  { fromId: 'jre_fuya', toId: 'jre_akita', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'PATH_NON_SUICA'], memo: '羽越本線 非対応区間進入(府屋-秋田)' },
  { fromId: 'jre_omagari', toId: 'jre_akita', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'PATH_NON_SUICA'], memo: '奥羽本線 非対応区間進入(大曲-秋田)' },
  { fromId: 'jre_higashinoshiro', toId: 'jre_kawabe', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'PATH_NON_SUICA'], memo: '奥羽本線 非対応(東能代)->青森Suica(川部)' },
  { fromId: 'jre_aomori', toId: 'jre_mimmaya', ok: false, hasNon: true, cross: false, over200: false, req: ['DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '津軽線 青森Suica->非対応区間(三厩)' },
  { fromId: 'jre_koma', toId: 'jre_odate', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '花輪線 全区間非対応(好摩-大館)' },
  { fromId: 'jre_hachinohe', toId: 'jre_kuji_iwate', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '八戸線 全区間非対応(飛地)' },
  { fromId: 'jre_noheji', toId: 'jre_ominato', ok: false, hasNon: true, cross: false, over200: false, req: ['SRC_NON_SUICA', 'DST_NON_SUICA', 'PATH_NON_SUICA'], memo: '大湊線 全区間非対応(飛地)' },
];
for (const sc of suicaPairChecks) {
  const pair = getPairBase(sc.fromId, sc.toId);
  if (!pair) { fail(`Suica check pair missing: ${sc.fromId}->${sc.toId}`); continue; }
  const r = pair.suica;
  const reqOk = r.reasons.length === sc.req.length && sc.req.every((x) => r.reasons.includes(x as never));
  if (r.ok !== sc.ok || r.has_non_suica !== sc.hasNon || r.crosses_area !== sc.cross || r.exceeds_200km !== sc.over200 || !reqOk) {
    fail(`Suica mismatch ${sc.fromId}->${sc.toId} (${sc.memo}): got ${JSON.stringify(r)}`);
  }
}

// 一部駅対応・エリア跨ぎ・境界重複駅の合成ビットマスク検証
const C = SUICA_AREA_BIT.CAPITAL;
const N = SUICA_AREA_BIT.NIIGATA;
const X = SUICA_AREA_BIT.NONE;
const unitChecks = [
  { name: 'partial-pass-ok', got: evaluateSuicaEligibility(C, C, C, 80), expectOk: true, expectReason: null },
  { name: 'partial-dst-none', got: evaluateSuicaEligibility(C, X, C, 20), expectOk: false, expectReason: 'DST_NON_SUICA' },
  { name: 'area-cross', got: evaluateSuicaEligibility(C, N, C | N, 120), expectOk: false, expectReason: 'CROSSES_AREA' },
  { name: 'boundary-from-capital', got: evaluateSuicaEligibility(C, C | N, C, 50), expectOk: true, expectReason: null },
  { name: 'boundary-from-niigata', got: evaluateSuicaEligibility(C | N, N, N, 50), expectOk: true, expectReason: null },
  { name: 'boundary-via-other-area', got: evaluateSuicaEligibility(C, C | N, C | N, 80), expectOk: false, expectReason: 'CROSSES_AREA' },
];
for (const uc of unitChecks) {
  const rOk = uc.expectReason === null ? uc.got.reasons.length === 0 : uc.got.reasons.includes(uc.expectReason as never);
  if (uc.got.ok !== uc.expectOk || !rOk) {
    fail(`Suica unit mismatch (${uc.name}): got ${JSON.stringify(uc.got)}`);
  }
}

// 4. Suicaトポロジー不変条件・NTFマッピング整合・D1差分同期SQL退行防止
const stationEdgeAreas = new Map<string, Set<string>>(stations.map((s) => [s.station_id, new Set()]));
for (const e of edges) {
  if (e.suica_area && e.suica_area !== 'NONE') {
    stationEdgeAreas.get(e.from_station_id)?.add(e.suica_area);
    stationEdgeAreas.get(e.to_station_id)?.add(e.suica_area);
  }
}
for (const st of stations) {
  const incident = stationEdgeAreas.get(st.station_id) ?? new Set<string>();
  for (const area of (st.suica_areas ?? []).filter((a) => a !== 'NONE')) {
    if (!incident.has(area)) {
      fail(`Isolated Suica station: ${st.station_id} (${st.station_name}) has ${area} but 0 incident ${area} edges`);
    }
  }
}

const mappedStationIds = new Set<string>();
const seenStopIds = new Map<string, string>();
for (const m of mappings) {
  if (!stMap.has(m.trp_station_id)) {
    fail(`Mapping references missing station: ${m.ntf_stop_id} -> ${m.trp_station_id}`);
  }
  const prevSt = seenStopIds.get(m.ntf_stop_id);
  if (prevSt && prevSt !== m.trp_station_id) {
    fail(`Duplicate ntf_stop_id mapped to multiple stations: ${m.ntf_stop_id} -> ${prevSt}, ${m.trp_station_id}`);
  }
  seenStopIds.set(m.ntf_stop_id, m.trp_station_id);
  mappedStationIds.add(m.trp_station_id);
}
for (const st of stations) {
  if (!mappedStationIds.has(st.station_id)) {
    fail(`Unmapped station in jre_stop_mappings.json: ${st.station_id} (${st.station_name})`);
  }
}

const syncSql = fs.readFileSync(path.join(DATA_DIR, 'sync_trp_catalog.sql'), 'utf8');
const sqlLines = syncSql.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('--'));
const stInserts = sqlLines.filter((l) => l.startsWith('INSERT INTO trp_stations '));
const mapInserts = sqlLines.filter((l) => l.startsWith('INSERT INTO trp_stop_mappings '));
if (stInserts.length !== stations.length) {
  fail(`sync_trp_catalog.sql station UPSERT count mismatch: ${stInserts.length} vs ${stations.length}`);
}
if (mapInserts.length !== mappings.length) {
  fail(`sync_trp_catalog.sql mapping UPSERT count mismatch: ${mapInserts.length} vs ${mappings.length}`);
}
for (const l of [...stInserts, ...mapInserts]) {
  if (!l.includes(' ON CONFLICT(') || !l.includes(' WHERE ')) {
    fail(`Non-differential UPSERT detected in sync_trp_catalog.sql (rows_written regression): ${l.slice(0, 90)}`);
    break;
  }
}
if (sqlLines.some((l) => /^DELETE\s+FROM\s+trp_stations\b/i.test(l) || /^DELETE\s+FROM\s+trp_stop_mappings\s*;/i.test(l))) {
  fail('Unconditional DELETE detected in sync_trp_catalog.sql');
}

// 5. MLIT 意図的除外管理 & 既収録路線内の未収録駅・全体進捗監視
const INTENTIONAL_MLIT_EXCLUSIONS: Record<string, string> = {
  rail_mlit_all_c435836c5f3a: 'ガーラ湯沢（新幹線専用・冬季臨時駅）',
  rail_mlit_all_d351d5556392: '猪苗代湖畔（2007年より通年休止）',
  rail_mlit_all_e3ecfe31723d: '羽沢横浜国大（相鉄・JR直通線の貨物支線：在来線普通運賃グラフに混ぜると最短経路・加算運賃が崩れるため意図的除外）',
};
let mlitSummary = '';
try {
  const rootDir = path.resolve(DATA_DIR, '../../..');
  const rawMlit = execFileSync('git', ['show', 'origin/data:rail/mlit_stations.json'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const mlitAll = JSON.parse(rawMlit) as Array<{ id: string; name: string; operator_name?: string; line_name: string; pref_code: string }>;
  const jrMlit = mlitAll.filter((r) => r.operator_name === '東日本旅客鉄道' && !/新幹線/.test(r.line_name));
  const coveredLineNames = new Set(mappings.map((m) => m.line_name));
  const missingInCoveredLines: string[] = [];
  let mappedCount = 0;
  let excludedCount = 0;
  let remainingCount = 0;
  for (const r of jrMlit) {
    const stopId = `rail_mlit_all_${r.id}`;
    if (seenStopIds.has(stopId)) {
      mappedCount++;
    } else if (INTENTIONAL_MLIT_EXCLUSIONS[stopId]) {
      excludedCount++;
    } else {
      remainingCount++;
      if (coveredLineNames.has(r.line_name)) {
        missingInCoveredLines.push(`${r.line_name}/${r.name}(pref=${r.pref_code}, ${stopId})`);
      }
    }
  }
  const denom = jrMlit.length - excludedCount;
  const pct = denom > 0 ? ((mappedCount / denom) * 100).toFixed(1) : '0.0';
  mlitSummary = `・MLIT網羅 ${mappedCount}/${denom} (${pct}%, 除外${excludedCount}, 残${remainingCount})`;
  if (missingInCoveredLines.length > 0 && missingInCoveredLines.length <= 20) {
    console.warn(`[WARN] 既収録路線名に未収録MLIT駅あり (${missingInCoveredLines.length}件): ${missingInCoveredLines.join(', ')}`);
  } else if (missingInCoveredLines.length > 0) {
    const byLine = new Map<string, number>();
    for (const item of missingInCoveredLines) {
      const ln = item.split('/')[0];
      byLine.set(ln, (byLine.get(ln) ?? 0) + 1);
    }
    const detail = missingInCoveredLines.filter((x) => (byLine.get(x.split('/')[0]) ?? 99) <= 2);
    if (detail.length > 0) {
      console.warn(`[WARN] 既収録路線に少数の未収録MLIT駅（漏れ/新駅候補）: ${detail.join(', ')}`);
    }
  }
} catch {
  mlitSummary = '・MLIT監視スキップ(origin/data未取得)';
}

if (errors > 0) {
  console.error(`\n監査失敗: エラー ${errors} 件`);
  process.exit(1);
}
console.log(`[OK] 到達性 ${stations.length}/${stations.length}駅・エッジ/トポロジー/SQL異常 0件・ベンチマーク ${BENCHMARKS.length}/${BENCHMARKS.length}件 一致・Suica整合 ${suicaPairChecks.length + unitChecks.length}/${suicaPairChecks.length + unitChecks.length}件 通過${mlitSummary}`);
