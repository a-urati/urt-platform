import type { LineCategory, SuicaArea, ZoneType } from '../../src/types.ts';

export interface AreaStationNode {
  id: string;
  name: string;
  kana: string;
  pref: string;
  muni?: string;
  lat?: number;
  lng?: number;
  zone?: ZoneType;
  hub?: 1;
  kmFromPrev: number;
  pseudoKmFromPrev?: number;
  reentryMinutes?: number;
  suicaAreas?: SuicaArea[];
  suicaAreaFromPrev?: SuicaArea;
}

export interface AreaLineDef {
  lineName: string;
  replacesLineName?: string;
  mlitLines: string[];
  lineCategory?: LineCategory;
  expectedTotalKm?: number;
  suicaArea?: SuicaArea;
  stations: AreaStationNode[];
}

export const KANTO_ADDITIONAL_JR_LINES: AreaLineDef[] = [
  {
    lineName: '根岸線（横浜〜大船）',
    mlitLines: ['根岸線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_yokohama', name: '横浜', kana: 'よこはま', pref: '14', hub: 1, kmFromPrev: 0 },
      { id: 'jre_sakuragicho', name: '桜木町', kana: 'さくらぎちょう', pref: '14', kmFromPrev: 2.0 },
      { id: 'jre_kannai', name: '関内', kana: 'かんない', pref: '14', kmFromPrev: 1.0 },
      { id: 'jre_ishikawacho', name: '石川町', kana: 'いしかわちょう', pref: '14', kmFromPrev: 0.8 },
      { id: 'jre_yamate', name: '山手', kana: 'やまて', pref: '14', kmFromPrev: 1.2 },
      { id: 'jre_negishi', name: '根岸', kana: 'ねぎし', pref: '14', kmFromPrev: 2.1 },
      { id: 'jre_isogo', name: '磯子', kana: 'いそご', pref: '14', kmFromPrev: 2.4 },
      { id: 'jre_shinsugita', name: '新杉田', kana: 'しんすぎた', pref: '14', hub: 1, kmFromPrev: 1.6 },
      { id: 'jre_yokodai', name: '洋光台', kana: 'ようこうだい', pref: '14', kmFromPrev: 3.0 },
      { id: 'jre_konandai', name: '港南台', kana: 'こうなんだい', pref: '14', kmFromPrev: 1.9 },
      { id: 'jre_hongodai', name: '本郷台', kana: 'ほんごうだい', pref: '14', kmFromPrev: 2.5 },
      { id: 'jre_ofuna', name: '大船', kana: 'おおふな', pref: '14', hub: 1, kmFromPrev: 3.6 },
    ],
  },
  {
    lineName: '川越線（大宮〜高麗川）',
    mlitLines: ['川越線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_omiya', name: '大宮', kana: 'おおみや', pref: '11', hub: 1, kmFromPrev: 0 },
      { id: 'jre_nisshin', name: '日進', kana: 'にっしん', pref: '11', kmFromPrev: 3.7 },
      { id: 'jre_nishiomiya', name: '西大宮', kana: 'にしおおみや', pref: '11', kmFromPrev: 2.6 },
      { id: 'jre_sashiogi', name: '指扇', kana: 'さしおうぎ', pref: '11', kmFromPrev: 1.4 },
      { id: 'jre_minamifuruya', name: '南古谷', kana: 'みなみふるや', pref: '11', kmFromPrev: 4.7 },
      { id: 'jre_kawagoe', name: '川越', kana: 'かわごえ', pref: '11', hub: 1, kmFromPrev: 3.7 },
      { id: 'jre_nishikawagoe', name: '西川越', kana: 'にしかわごえ', pref: '11', kmFromPrev: 2.6 },
      { id: 'jre_matoba', name: '的場', kana: 'まとば', pref: '11', kmFromPrev: 2.2 },
      { id: 'jre_kasahata', name: '笠幡', kana: 'かさはた', pref: '11', kmFromPrev: 2.9 },
      { id: 'jre_musashitakahagi', name: '武蔵高萩', kana: 'むさしたかはぎ', pref: '11', kmFromPrev: 3.2 },
      { id: 'jre_komagawa', name: '高麗川', kana: 'こまがわ', pref: '11', hub: 1, kmFromPrev: 3.6 },
    ],
  },
  // --- 第1陣：主要幹線 ---
  {
    lineName: '横須賀線（東京〜久里浜）',
    mlitLines: ['横須賀線', '東海道線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', hub: 1, kmFromPrev: 0 },
      { id: 'jre_shimbashi', name: '新橋', kana: 'しんばし', pref: '13', hub: 1, kmFromPrev: 1.9 },
      { id: 'jre_shinagawa', name: '品川', kana: 'しながわ', pref: '13', hub: 1, kmFromPrev: 4.9 },
      { id: 'jre_nishioi', name: '西大井', kana: 'にしおおい', pref: '13', kmFromPrev: 3.6 },
      { id: 'jre_musashikosugi', name: '武蔵小杉', kana: 'むさしこすぎ', pref: '14', hub: 1, kmFromPrev: 6.4 },
      { id: 'jre_shinkawasaki', name: '新川崎', kana: 'しんかわさき', pref: '14', kmFromPrev: 2.7 },
      { id: 'jre_tsurumi', name: '鶴見', kana: 'つるみ', pref: '14', hub: 1, kmFromPrev: 5.1 },
      { id: 'jre_yokohama', name: '横浜', kana: 'よこはま', pref: '14', hub: 1, kmFromPrev: 7.1 },
      { id: 'jre_hodogaya', name: '保土ケ谷', kana: 'ほどがや', pref: '14', kmFromPrev: 3.0 },
      { id: 'jre_higashitotsuka', name: '東戸塚', kana: 'ひがしとつか', pref: '14', kmFromPrev: 4.9 },
      { id: 'jre_totsuka', name: '戸塚', kana: 'とつか', pref: '14', hub: 1, kmFromPrev: 4.2 },
      { id: 'jre_ofuna', name: '大船', kana: 'おおふな', pref: '14', hub: 1, kmFromPrev: 5.6 },
      { id: 'jre_kitakamakura', name: '北鎌倉', kana: 'きたかまくら', pref: '14', kmFromPrev: 2.3 },
      { id: 'jre_kamakura', name: '鎌倉', kana: 'かまくら', pref: '14', hub: 1, kmFromPrev: 2.2 },
      { id: 'jre_zushi', name: '逗子', kana: 'ずし', pref: '14', hub: 1, kmFromPrev: 3.9 },
      { id: 'jre_higashizushi', name: '東逗子', kana: 'ひがしずし', pref: '14', kmFromPrev: 2.0 },
      { id: 'jre_taura', name: '田浦', kana: 'たうら', pref: '14', kmFromPrev: 3.4 },
      { id: 'jre_yokosuka', name: '横須賀', kana: 'よこすか', pref: '14', kmFromPrev: 2.1 },
      { id: 'jre_kinugasa', name: '衣笠', kana: 'きぬがさ', pref: '14', kmFromPrev: 3.4 },
      { id: 'jre_kurihama', name: '久里浜', kana: 'くりはま', pref: '14', hub: 1, kmFromPrev: 4.6 },
    ],
  },
  {
    lineName: '総武快速線（東京〜錦糸町）',
    mlitLines: ['総武線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', hub: 1, kmFromPrev: 0 },
      { id: 'jre_shinnihombashi', name: '新日本橋', kana: 'しんにほんばし', pref: '13', kmFromPrev: 1.2 },
      { id: 'jre_bakurocho', name: '馬喰町', kana: 'ばくろちょう', pref: '13', kmFromPrev: 1.1 },
      { id: 'jre_kinshicho', name: '錦糸町', kana: 'きんしちょう', pref: '13', hub: 1, kmFromPrev: 2.5 },
    ],
  },
  {
    lineName: '京葉線（東京〜蘇我）',
    mlitLines: ['京葉線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', hub: 1, kmFromPrev: 0 },
      { id: 'jre_hatchobori', name: '八丁堀', kana: 'はっちょうぼり', pref: '13', hub: 1, kmFromPrev: 1.2 },
      { id: 'jre_etchujima', name: '越中島', kana: 'えっちゅうじま', pref: '13', kmFromPrev: 1.6 },
      { id: 'jre_shiomi', name: '潮見', kana: 'しおみ', pref: '13', kmFromPrev: 2.6 },
      { id: 'jre_shinkiba', name: '新木場', kana: 'しんきば', pref: '13', hub: 1, kmFromPrev: 2.0 },
      { id: 'jre_kasairinkaikoen', name: '葛西臨海公園', kana: 'かさいりんかいこうえん', pref: '13', kmFromPrev: 3.2 },
      { id: 'jre_maihama', name: '舞浜', kana: 'まいはま', pref: '12', hub: 1, kmFromPrev: 2.1 },
      { id: 'jre_shinurayasu', name: '新浦安', kana: 'しんうらやす', pref: '12', kmFromPrev: 3.4 },
      { id: 'jre_ichikawashiohama', name: '市川塩浜', kana: 'いちかわしおはま', pref: '12', kmFromPrev: 2.1 },
      { id: 'jre_futamatashimmachi', name: '二俣新町', kana: 'ふたまたしんまち', pref: '12', kmFromPrev: 4.4 },
      { id: 'jre_minamifunabashi', name: '南船橋', kana: 'みなみふなばし', pref: '12', hub: 1, kmFromPrev: 3.4 },
      { id: 'jre_shinnarashino', name: '新習志野', kana: 'しんならしの', pref: '12', kmFromPrev: 2.3 },
      { id: 'jre_makuharitoyosuna', name: '幕張豊砂', kana: 'まくはりとよすな', pref: '12', kmFromPrev: 1.7 },
      { id: 'jre_kaihinmakuhari', name: '海浜幕張', kana: 'かいひんまくはり', pref: '12', hub: 1, kmFromPrev: 1.7 },
      { id: 'jre_kemigawahama', name: '検見川浜', kana: 'けみがわはま', pref: '12', kmFromPrev: 2.0 },
      { id: 'jre_inagekaigan', name: '稲毛海岸', kana: 'いなげかいがん', pref: '12', kmFromPrev: 1.6 },
      { id: 'jre_chibaminato', name: '千葉みなと', kana: 'ちばみなと', pref: '12', hub: 1, kmFromPrev: 3.7 },
      { id: 'jre_soga', name: '蘇我', kana: 'そが', pref: '12', hub: 1, kmFromPrev: 4.0 },
    ],
  },
  {
    lineName: '京葉線・高谷支線（市川塩浜〜西船橋）',
    mlitLines: ['京葉線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_ichikawashiohama', name: '市川塩浜', kana: 'いちかわしおはま', pref: '12', kmFromPrev: 0 },
      { id: 'jre_nishifunabashi', name: '西船橋', kana: 'にしふなばし', pref: '12', hub: 1, kmFromPrev: 5.9 },
    ],
  },
  {
    lineName: '京葉線・二俣支線（南船橋〜西船橋）',
    mlitLines: ['京葉線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_minamifunabashi', name: '南船橋', kana: 'みなみふなばし', pref: '12', hub: 1, kmFromPrev: 0 },
      { id: 'jre_nishifunabashi', name: '西船橋', kana: 'にしふなばし', pref: '12', hub: 1, kmFromPrev: 5.4 },
    ],
  },
  {
    lineName: '東海道線（大船〜熱海）',
    mlitLines: ['東海道線', '伊東線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_ofuna', name: '大船', kana: 'おおふな', pref: '14', hub: 1, kmFromPrev: 0 },
      { id: 'jre_fujisawa', name: '藤沢', kana: 'ふじさわ', pref: '14', hub: 1, kmFromPrev: 4.6 },
      { id: 'jre_tsujido', name: '辻堂', kana: 'つじどう', pref: '14', kmFromPrev: 3.7 },
      { id: 'jre_chigasaki', name: '茅ケ崎', kana: 'ちがさき', pref: '14', hub: 1, kmFromPrev: 3.8 },
      { id: 'jre_hiratsuka', name: '平塚', kana: 'ひらつか', pref: '14', kmFromPrev: 5.2 },
      { id: 'jre_oiso', name: '大磯', kana: 'おおいそ', pref: '14', kmFromPrev: 4.0 },
      { id: 'jre_ninomiya', name: '二宮', kana: 'にのみや', pref: '14', kmFromPrev: 5.3 },
      { id: 'jre_kozu', name: '国府津', kana: 'こうづ', pref: '14', hub: 1, kmFromPrev: 4.6 },
      { id: 'jre_kamonomiya', name: '鴨宮', kana: 'かものみや', pref: '14', kmFromPrev: 3.1 },
      { id: 'jre_odawara', name: '小田原', kana: 'おだわら', pref: '14', hub: 1, kmFromPrev: 3.1 },
      { id: 'jre_hayakawa', name: '早川', kana: 'はやかわ', pref: '14', kmFromPrev: 2.1 },
      { id: 'jre_nebukawa', name: '根府川', kana: 'ねぶかわ', pref: '14', kmFromPrev: 4.4 },
      { id: 'jre_manazuru', name: '真鶴', kana: 'まなづる', pref: '14', kmFromPrev: 5.4 },
      { id: 'jre_yugawara', name: '湯河原', kana: 'ゆがわら', pref: '14', kmFromPrev: 3.3 },
      { id: 'jre_atami', name: '熱海', kana: 'あたみ', pref: '22', hub: 1, kmFromPrev: 5.5 },
    ],
  },
  {
    lineName: '高崎線（大宮〜高崎）',
    mlitLines: ['高崎線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_omiya', name: '大宮', kana: 'おおみや', pref: '11', hub: 1, kmFromPrev: 0 },
      { id: 'jre_miyahara', name: '宮原', kana: 'みやはら', pref: '11', kmFromPrev: 4.0 },
      { id: 'jre_ageo', name: '上尾', kana: 'あげお', pref: '11', kmFromPrev: 4.2 },
      { id: 'jre_kitaageo', name: '北上尾', kana: 'きたあげお', pref: '11', kmFromPrev: 1.7 },
      { id: 'jre_okegawa', name: '桶川', kana: 'おけがわ', pref: '11', kmFromPrev: 1.9 },
      { id: 'jre_kitamoto', name: '北本', kana: 'きたもと', pref: '11', kmFromPrev: 4.6 },
      { id: 'jre_konosu', name: '鴻巣', kana: 'こうのす', pref: '11', kmFromPrev: 3.6 },
      { id: 'jre_kitakonosu', name: '北鴻巣', kana: 'きたこうのす', pref: '11', kmFromPrev: 4.3 },
      { id: 'jre_fukiage', name: '吹上', kana: 'ふきあげ', pref: '11', kmFromPrev: 3.0 },
      { id: 'jre_gyoda', name: '行田', kana: 'ぎょうだ', pref: '11', kmFromPrev: 2.3 },
      { id: 'jre_kumagaya', name: '熊谷', kana: 'くまがや', pref: '11', hub: 1, kmFromPrev: 4.8 },
      { id: 'jre_kagohara', name: '籠原', kana: 'かごはら', pref: '11', kmFromPrev: 6.6 },
      { id: 'jre_fukaya', name: '深谷', kana: 'ふかや', pref: '11', kmFromPrev: 4.8 },
      { id: 'jre_okabe', name: '岡部', kana: 'おかべ', pref: '11', kmFromPrev: 4.3 },
      { id: 'jre_honjo', name: '本庄', kana: 'ほんじょう', pref: '11', kmFromPrev: 5.6 },
      { id: 'jre_jimbohara', name: '神保原', kana: 'じんぼはら', pref: '11', kmFromPrev: 4.0 },
      { id: 'jre_shimmachi', name: '新町', kana: 'しんまち', pref: '10', kmFromPrev: 4.5 },
      { id: 'jre_kuragano', name: '倉賀野', kana: 'くらがの', pref: '10', hub: 1, kmFromPrev: 6.1 },
      { id: 'jre_takasaki', name: '高崎', kana: 'たかさき', pref: '10', hub: 1, kmFromPrev: 4.4 },
    ],
  },
  {
    lineName: '宇都宮線・尾久支線（日暮里〜尾久〜赤羽）',
    mlitLines: ['東北線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_nippori', name: '日暮里', kana: 'にっぽり', pref: '13', hub: 1, kmFromPrev: 0 },
      { id: 'jre_oku', name: '尾久', kana: 'おく', pref: '13', kmFromPrev: 2.6 },
      { id: 'jre_akabane', name: '赤羽', kana: 'あかばね', pref: '13', hub: 1, kmFromPrev: 5.0 },
    ],
  },
  {
    lineName: '宇都宮線（大宮〜黒磯）',
    mlitLines: ['東北線'],
    lineCategory: 'KANSEN',
    suicaArea: 'CAPITAL',
    stations: [
      { id: 'jre_omiya', name: '大宮', kana: 'おおみや', pref: '11', hub: 1, kmFromPrev: 0 },
      { id: 'jre_toro', name: '土呂', kana: 'とろ', pref: '11', kmFromPrev: 3.0 },
      { id: 'jre_higashiomiya', name: '東大宮', kana: 'ひがしおおみや', pref: '11', kmFromPrev: 2.1 },
      { id: 'jre_hasuda', name: '蓮田', kana: 'はすだ', pref: '11', kmFromPrev: 3.8 },
      { id: 'jre_shiraoka', name: '白岡', kana: 'しらおか', pref: '11', kmFromPrev: 4.3 },
      { id: 'jre_shinshiraoka', name: '新白岡', kana: 'しんしらおか', pref: '11', kmFromPrev: 2.4 },
      { id: 'jre_kuki', name: '久喜', kana: 'くき', pref: '11', hub: 1, kmFromPrev: 3.0 },
      { id: 'jre_higashiwashinomiya', name: '東鷲宮', kana: 'ひがしわしのみや', pref: '11', kmFromPrev: 2.7 },
      { id: 'jre_kurihashi', name: '栗橋', kana: 'くりはし', pref: '11', hub: 1, kmFromPrev: 5.6 },
      { id: 'jre_koga', name: '古河', kana: 'こが', pref: '08', kmFromPrev: 7.5 },
      { id: 'jre_nogi', name: '野木', kana: 'のぎ', pref: '09', kmFromPrev: 4.7 },
      { id: 'jre_mamada', name: '間々田', kana: 'ままだ', pref: '09', kmFromPrev: 3.9 },
      { id: 'jre_oyama', name: '小山', kana: 'おやま', pref: '09', hub: 1, kmFromPrev: 7.3 },
      { id: 'jre_koganei', name: '小金井', kana: 'こがねい', pref: '09', kmFromPrev: 7.5 },
      { id: 'jre_jichiidai', name: '自治医大', kana: 'じちいだい', pref: '09', kmFromPrev: 2.6 },
      { id: 'jre_ishibashi', name: '石橋', kana: 'いしばし', pref: '09', kmFromPrev: 4.7 },
      { id: 'jre_suzumenomiya', name: '雀宮', kana: 'すずめのみや', pref: '09', kmFromPrev: 6.4 },
      { id: 'jre_utsunomiya', name: '宇都宮', kana: 'うつのみや', pref: '09', hub: 1, kmFromPrev: 7.7 },
      { id: 'jre_okamoto', name: '岡本', kana: 'おかもと', pref: '09', kmFromPrev: 6.2 },
      { id: 'jre_hoshakuji', name: '宝積寺', kana: 'ほうしゃくじ', pref: '09', hub: 1, kmFromPrev: 5.5 },
      { id: 'jre_ujiie', name: '氏家', kana: 'うじいえ', pref: '09', kmFromPrev: 5.9 },
      { id: 'jre_kamasusaka', name: '蒲須坂', kana: 'かますさか', pref: '09', kmFromPrev: 4.5 },
      { id: 'jre_kataoka', name: '片岡', kana: 'かたおか', pref: '09', kmFromPrev: 3.9 },
      { id: 'jre_yaita', name: '矢板', kana: 'やいた', pref: '09', kmFromPrev: 6.3 },
      { id: 'jre_nozaki', name: '野崎', kana: 'のざき', pref: '09', kmFromPrev: 4.8 },
      { id: 'jre_nishinasuno', name: '西那須野', kana: 'にしなすの', pref: '09', kmFromPrev: 5.2 },
      { id: 'jre_nasushiobara', name: '那須塩原', kana: 'なすしおばら', pref: '09', hub: 1, kmFromPrev: 6.0 },
      { id: 'jre_kuroiso', name: '黒磯', kana: 'くろいそ', pref: '09', hub: 1, kmFromPrev: 5.5 },
    ],
  },
];