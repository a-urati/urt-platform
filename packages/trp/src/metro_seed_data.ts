import type { ZoneType } from './types.ts';

export interface LineStationNode {
  id: string;
  name: string;
  kana: string;
  pref: string;
  muni: string;
  lat: number;
  lng: number;
  zone: ZoneType;
  hub?: 1;
  kmFromPrev: number; // 0 for line origin
}

export interface MetroLineDef {
  lineName: string;
  stations: LineStationNode[];
}

export const TOKYO_METRO_JR_LINES: MetroLineDef[] = [
  {
    lineName: '山手線',
    stations: [
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', muni: '13101', lat: 35.6812, lng: 139.7671, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0 },
      { id: 'jre_kanda', name: '神田', kana: 'かんだ', pref: '13', muni: '13101', lat: 35.6918, lng: 139.7709, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.3 },
      { id: 'jre_akihabara', name: '秋葉原', kana: 'あきはばら', pref: '13', muni: '13101', lat: 35.6984, lng: 139.7731, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.7 },
      { id: 'jre_okachimachi', name: '御徒町', kana: 'おかちまち', pref: '13', muni: '13106', lat: 35.7074, lng: 139.7747, zone: 'YAMANOTE', kmFromPrev: 1.0 },
      { id: 'jre_ueno', name: '上野', kana: 'うえの', pref: '13', muni: '13106', lat: 35.7141, lng: 139.7774, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.6 },
      { id: 'jre_uguisudani', name: '鶯谷', kana: 'うぐいすだに', pref: '13', muni: '13106', lat: 35.7215, lng: 139.7780, zone: 'YAMANOTE', kmFromPrev: 1.1 },
      { id: 'jre_nippori', name: '日暮里', kana: 'にっぽり', pref: '13', muni: '13118', lat: 35.7281, lng: 139.7707, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.1 },
      { id: 'jre_nishinippori', name: '西日暮里', kana: 'にしにっぽり', pref: '13', muni: '13118', lat: 35.7321, lng: 139.7668, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.5 },
      { id: 'jre_tabata', name: '田端', kana: 'たばた', pref: '13', muni: '13117', lat: 35.7381, lng: 139.7608, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.8 },
      { id: 'jre_komagome', name: '駒込', kana: 'こまごめ', pref: '13', muni: '13116', lat: 35.7365, lng: 139.7468, zone: 'YAMANOTE', kmFromPrev: 1.6 },
      { id: 'jre_sugamo', name: '巣鴨', kana: 'すがも', pref: '13', muni: '13116', lat: 35.7334, lng: 139.7393, zone: 'YAMANOTE', kmFromPrev: 0.7 },
      { id: 'jre_otsuka', name: '大塚', kana: 'おおつか', pref: '13', muni: '13116', lat: 35.7314, lng: 139.7286, zone: 'YAMANOTE', kmFromPrev: 1.1 },
      { id: 'jre_ikebukuro', name: '池袋', kana: 'いけぶくろ', pref: '13', muni: '13116', lat: 35.7295, lng: 139.7109, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.8 },
      { id: 'jre_mejiro', name: '目白', kana: 'めじろ', pref: '13', muni: '13116', lat: 35.7212, lng: 139.7066, zone: 'YAMANOTE', kmFromPrev: 1.2 },
      { id: 'jre_takadanobaba', name: '高田馬場', kana: 'たかだのばば', pref: '13', muni: '13104', lat: 35.7123, lng: 139.7038, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.9 },
      { id: 'jre_shinokubo', name: '新大久保', kana: 'しんおおくぼ', pref: '13', muni: '13104', lat: 35.7013, lng: 139.7000, zone: 'YAMANOTE', kmFromPrev: 1.4 },
      { id: 'jre_shinjuku', name: '新宿', kana: 'しんじゅく', pref: '13', muni: '13104', lat: 35.6896, lng: 139.7006, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.3 },
      { id: 'jre_yoyogi', name: '代々木', kana: 'よよぎ', pref: '13', muni: '13113', lat: 35.6830, lng: 139.7020, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.7 },
      { id: 'jre_harajuku', name: '原宿', kana: 'はらじゅく', pref: '13', muni: '13113', lat: 35.6702, lng: 139.7027, zone: 'YAMANOTE', kmFromPrev: 1.5 },
      { id: 'jre_shibuya', name: '渋谷', kana: 'しぶや', pref: '13', muni: '13113', lat: 35.6580, lng: 139.7016, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.2 },
      { id: 'jre_ebisu', name: '恵比寿', kana: 'えびす', pref: '13', muni: '13113', lat: 35.6467, lng: 139.7101, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.6 },
      { id: 'jre_meguro', name: '目黒', kana: 'めぐろ', pref: '13', muni: '13109', lat: 35.6339, lng: 139.7158, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.5 },
      { id: 'jre_gotanda', name: '五反田', kana: 'ごたんだ', pref: '13', muni: '13109', lat: 35.6264, lng: 139.7234, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.2 },
      { id: 'jre_osaki', name: '大崎', kana: 'おおさき', pref: '13', muni: '13109', lat: 35.6197, lng: 139.7285, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.9 },
      { id: 'jre_shinagawa', name: '品川', kana: 'しながわ', pref: '13', muni: '13103', lat: 35.6284, lng: 139.7387, zone: 'YAMANOTE', hub: 1, kmFromPrev: 2.0 },
      { id: 'jre_takanawagateway', name: '高輪ゲートウェイ', kana: 'たかなわげーとうぇい', pref: '13', muni: '13103', lat: 35.6355, lng: 139.7407, zone: 'YAMANOTE', kmFromPrev: 0.9 },
      { id: 'jre_tamachi', name: '田町', kana: 'たまち', pref: '13', muni: '13103', lat: 35.6457, lng: 139.7476, zone: 'YAMANOTE', kmFromPrev: 1.3 },
      { id: 'jre_hamamatsucho', name: '浜松町', kana: 'はままつちょう', pref: '13', muni: '13103', lat: 35.6556, lng: 139.7567, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.5 },
      { id: 'jre_shimbashi', name: '新橋', kana: 'しんばし', pref: '13', muni: '13103', lat: 35.6664, lng: 139.7583, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.2 },
      { id: 'jre_yurakucho', name: '有楽町', kana: 'ゆうらくちょう', pref: '13', muni: '13101', lat: 35.6751, lng: 139.7633, zone: 'YAMANOTE', kmFromPrev: 1.1 },
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', muni: '13101', lat: 35.6812, lng: 139.7671, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.8 }
    ]
  },
  {
    lineName: '中央線（東京〜高尾）',
    stations: [
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', muni: '13101', lat: 35.6812, lng: 139.7671, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0 },
      { id: 'jre_kanda', name: '神田', kana: 'かんだ', pref: '13', muni: '13101', lat: 35.6918, lng: 139.7709, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.3 },
      { id: 'jre_ochanomizu', name: '御茶ノ水', kana: 'おちゃのみず', pref: '13', muni: '13101', lat: 35.6996, lng: 139.7652, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.3 },
      { id: 'jre_suidobashi', name: '水道橋', kana: 'すいどうばし', pref: '13', muni: '13101', lat: 35.7020, lng: 139.7536, zone: 'YAMANOTE', kmFromPrev: 0.8 },
      { id: 'jre_iidabashi', name: '飯田橋', kana: 'いいだばし', pref: '13', muni: '13101', lat: 35.7020, lng: 139.7450, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.9 },
      { id: 'jre_ichigaya', name: '市ケ谷', kana: 'いちがや', pref: '13', muni: '13101', lat: 35.6911, lng: 139.7356, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.5 },
      { id: 'jre_yotsuya', name: '四ツ谷', kana: 'よつや', pref: '13', muni: '13104', lat: 35.6860, lng: 139.7306, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.8 },
      { id: 'jre_shinanomachi', name: '信濃町', kana: 'しなのまち', pref: '13', muni: '13104', lat: 35.6801, lng: 139.7203, zone: 'YAMANOTE', kmFromPrev: 1.3 },
      { id: 'jre_sendagaya', name: '千駄ケ谷', kana: 'せんだがや', pref: '13', muni: '13113', lat: 35.6812, lng: 139.7116, zone: 'YAMANOTE', kmFromPrev: 0.7 },
      { id: 'jre_yoyogi', name: '代々木', kana: 'よよぎ', pref: '13', muni: '13113', lat: 35.6830, lng: 139.7020, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.0 },
      { id: 'jre_shinjuku', name: '新宿', kana: 'しんじゅく', pref: '13', muni: '13104', lat: 35.6896, lng: 139.7006, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.7 },
      { id: 'jre_okubo', name: '大久保', kana: 'おおくぼ', pref: '13', muni: '13104', lat: 35.7008, lng: 139.6973, zone: 'DENSHA', kmFromPrev: 1.4 },
      { id: 'jre_higashinakano', name: '東中野', kana: 'ひがしなかの', pref: '13', muni: '13114', lat: 35.7062, lng: 139.6837, zone: 'DENSHA', kmFromPrev: 1.1 },
      { id: 'jre_nakano', name: '中野', kana: 'なかの', pref: '13', muni: '13114', lat: 35.7058, lng: 139.6658, zone: 'DENSHA', hub: 1, kmFromPrev: 1.9 },
      { id: 'jre_koenji', name: '高円寺', kana: 'こうえんじ', pref: '13', muni: '13115', lat: 35.7053, lng: 139.6497, zone: 'DENSHA', kmFromPrev: 1.4 },
      { id: 'jre_asagaya', name: '阿佐ケ谷', kana: 'あさがや', pref: '13', muni: '13115', lat: 35.7049, lng: 139.6358, zone: 'DENSHA', kmFromPrev: 1.2 },
      { id: 'jre_ogikubo', name: '荻窪', kana: 'おぎくぼ', pref: '13', muni: '13115', lat: 35.7045, lng: 139.6201, zone: 'DENSHA', hub: 1, kmFromPrev: 1.4 },
      { id: 'jre_nishiogikubo', name: '西荻窪', kana: 'にしおぎくぼ', pref: '13', muni: '13115', lat: 35.7039, lng: 139.5993, zone: 'DENSHA', kmFromPrev: 1.9 },
      { id: 'jre_kichijoji', name: '吉祥寺', kana: 'きちじょうじ', pref: '13', muni: '13203', lat: 35.7031, lng: 139.5798, zone: 'DENSHA', hub: 1, kmFromPrev: 1.9 },
      { id: 'jre_mitaka', name: '三鷹', kana: 'みたか', pref: '13', muni: '13204', lat: 35.7027, lng: 139.5608, zone: 'DENSHA', hub: 1, kmFromPrev: 1.6 },
      { id: 'jre_musashisakai', name: '武蔵境', kana: 'むさしさかい', pref: '13', muni: '13203', lat: 35.7021, lng: 139.5439, zone: 'DENSHA', hub: 1, kmFromPrev: 1.6 },
      { id: 'jre_higashikoganei', name: '東小金井', kana: 'ひがしこがねい', pref: '13', muni: '13210', lat: 35.7016, lng: 139.5244, zone: 'DENSHA', kmFromPrev: 1.7 },
      { id: 'jre_musashikoganei', name: '武蔵小金井', kana: 'むさしこがねい', pref: '13', muni: '13210', lat: 35.7011, lng: 139.5064, zone: 'DENSHA', kmFromPrev: 1.7 },
      { id: 'jre_kokubunji', name: '国分寺', kana: 'こくぶんじ', pref: '13', muni: '13214', lat: 35.7001, lng: 139.4803, zone: 'DENSHA', hub: 1, kmFromPrev: 2.3 },
      { id: 'jre_nishikokubunji', name: '西国分寺', kana: 'にしこくぶんじ', pref: '13', muni: '13214', lat: 35.6997, lng: 139.4658, zone: 'DENSHA', hub: 1, kmFromPrev: 1.4 },
      { id: 'jre_kunitachi', name: '国立', kana: 'くにたち', pref: '13', muni: '13215', lat: 35.6992, lng: 139.4463, zone: 'DENSHA', kmFromPrev: 1.7 },
      { id: 'jre_tachikawa', name: '立川', kana: 'たちかわ', pref: '13', muni: '13202', lat: 35.6980, lng: 139.4137, zone: 'DENSHA', hub: 1, kmFromPrev: 3.0 },
      { id: 'jre_hino', name: '日野', kana: 'ひの', pref: '13', muni: '13212', lat: 35.6793, lng: 139.3941, zone: 'DENSHA', kmFromPrev: 3.3 },
      { id: 'jre_toyoda', name: '豊田', kana: 'とよだ', pref: '13', muni: '13212', lat: 35.6596, lng: 139.3814, zone: 'DENSHA', kmFromPrev: 2.3 },
      { id: 'jre_hachioji', name: '八王子', kana: 'はちおうじ', pref: '13', muni: '13201', lat: 35.6556, lng: 139.3389, zone: 'DENSHA', hub: 1, kmFromPrev: 4.3 },
      { id: 'jre_nishihachioji', name: '西八王子', kana: 'にしはちおうじ', pref: '13', muni: '13201', lat: 35.6567, lng: 139.3125, zone: 'DENSHA', kmFromPrev: 2.4 },
      { id: 'jre_takao', name: '高尾', kana: 'たかお', pref: '13', muni: '13201', lat: 35.6422, lng: 139.2822, zone: 'DENSHA', hub: 1, kmFromPrev: 3.3 }
    ]
  },
  {
    lineName: '東海道線（東京〜大船）',
    stations: [
      { id: 'jre_tokyo', name: '東京', kana: 'とうきょう', pref: '13', muni: '13101', lat: 35.6812, lng: 139.7671, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0 },
      { id: 'jre_shimbashi', name: '新橋', kana: 'しんばし', pref: '13', muni: '13103', lat: 35.6664, lng: 139.7583, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.9 },
      { id: 'jre_shinagawa', name: '品川', kana: 'しながわ', pref: '13', muni: '13103', lat: 35.6284, lng: 139.7387, zone: 'YAMANOTE', hub: 1, kmFromPrev: 4.9 },
      { id: 'jre_kawasaki', name: '川崎', kana: 'かわさき', pref: '14', muni: '14131', lat: 35.5314, lng: 139.6969, zone: 'DENSHA', hub: 1, kmFromPrev: 11.4 },
      { id: 'jre_yokohama', name: '横浜', kana: 'よこはま', pref: '14', muni: '14103', lat: 35.4658, lng: 139.6223, zone: 'DENSHA', hub: 1, kmFromPrev: 10.6 },
      { id: 'jre_totsuka', name: '戸塚', kana: 'とつか', pref: '14', muni: '14110', lat: 35.4009, lng: 139.5342, zone: 'DENSHA', hub: 1, kmFromPrev: 12.1 },
      { id: 'jre_ofuna', name: '大船', kana: 'おおふな', pref: '14', muni: '14204', lat: 35.3541, lng: 139.5313, zone: 'DENSHA', hub: 1, kmFromPrev: 5.6 }
    ]
  },
  {
    lineName: '京浜東北線（大宮〜横浜）',
    stations: [
      { id: 'jre_omiya', name: '大宮', kana: 'おおみや', pref: '11', muni: '11103', lat: 35.9063, lng: 139.6240, zone: 'DENSHA', hub: 1, kmFromPrev: 0 },
      { id: 'jre_saitamashintoshin', name: 'さいたま新都心', kana: 'さいたましんとしん', pref: '11', muni: '11103', lat: 35.8943, lng: 139.6336, zone: 'DENSHA', kmFromPrev: 1.6 },
      { id: 'jre_yono', name: '与野', kana: 'よの', pref: '11', muni: '11107', lat: 35.8845, lng: 139.6391, zone: 'DENSHA', kmFromPrev: 1.1 },
      { id: 'jre_kitauraisawa', name: '北浦和', kana: 'きたうらわ', pref: '11', muni: '11107', lat: 35.8720, lng: 139.6458, zone: 'DENSHA', kmFromPrev: 1.6 },
      { id: 'jre_urawa', name: '浦和', kana: 'うらわ', pref: '11', muni: '11107', lat: 35.8588, lng: 139.6573, zone: 'DENSHA', hub: 1, kmFromPrev: 1.8 },
      { id: 'jre_minamiurawa', name: '南浦和', kana: 'みなみうらわ', pref: '11', muni: '11108', lat: 35.8476, lng: 139.6691, zone: 'DENSHA', hub: 1, kmFromPrev: 1.7 },
      { id: 'jre_warabi', name: '蕨', kana: 'わらび', pref: '11', muni: '11223', lat: 35.8280, lng: 139.6904, zone: 'DENSHA', kmFromPrev: 2.8 },
      { id: 'jre_nishikawaguchi', name: '西川口', kana: 'にしかわぐち', pref: '11', muni: '11203', lat: 35.8156, lng: 139.7044, zone: 'DENSHA', kmFromPrev: 1.9 },
      { id: 'jre_kawaguchi', name: '川口', kana: 'かわぐち', pref: '11', muni: '11203', lat: 35.8016, lng: 139.7176, zone: 'DENSHA', kmFromPrev: 2.0 },
      { id: 'jre_akabane', name: '赤羽', kana: 'あかばね', pref: '13', muni: '13117', lat: 35.7777, lng: 139.7210, zone: 'DENSHA', hub: 1, kmFromPrev: 2.6 },
      { id: 'jre_higashijujo', name: '東十条', kana: 'ひがしじゅうじょう', pref: '13', muni: '13117', lat: 35.7644, lng: 139.7266, zone: 'DENSHA', kmFromPrev: 1.8 },
      { id: 'jre_oji', name: '王子', kana: 'おうじ', pref: '13', muni: '13117', lat: 35.7525, lng: 139.7383, zone: 'DENSHA', hub: 1, kmFromPrev: 1.5 },
      { id: 'jre_kaminakazato', name: '上中里', kana: 'かみなかざと', pref: '13', muni: '13117', lat: 35.7468, lng: 139.7469, zone: 'DENSHA', kmFromPrev: 1.1 },
      { id: 'jre_tabata', name: '田端', kana: 'たばた', pref: '13', muni: '13117', lat: 35.7381, lng: 139.7608, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.7 },
      { id: 'jre_oimachi', name: '大井町', kana: 'おおいまち', pref: '13', muni: '13109', lat: 35.6061, lng: 139.7347, zone: 'DENSHA', hub: 1, kmFromPrev: 2.4 },
      { id: 'jre_omori', name: '大森', kana: 'おおもり', pref: '13', muni: '13111', lat: 35.5885, lng: 139.7280, zone: 'DENSHA', kmFromPrev: 2.2 },
      { id: 'jre_kamata', name: '蒲田', kana: 'かまた', pref: '13', muni: '13111', lat: 35.5625, lng: 139.7160, zone: 'DENSHA', hub: 1, kmFromPrev: 3.0 },
      { id: 'jre_kawasaki', name: '川崎', kana: 'かわさき', pref: '14', muni: '14131', lat: 35.5314, lng: 139.6969, zone: 'DENSHA', hub: 1, kmFromPrev: 3.8 },
      { id: 'jre_tsurumi', name: '鶴見', kana: 'つるみ', pref: '14', muni: '14101', lat: 35.5085, lng: 139.6762, zone: 'DENSHA', hub: 1, kmFromPrev: 3.5 },
      { id: 'jre_shinkoyasu', name: '新子安', kana: 'しんこやす', pref: '14', muni: '14102', lat: 35.4869, lng: 139.6542, zone: 'DENSHA', kmFromPrev: 3.1 },
      { id: 'jre_higashikanagawa', name: '東神奈川', kana: 'ひがしかながわ', pref: '14', muni: '14102', lat: 35.4779, lng: 139.6334, zone: 'DENSHA', hub: 1, kmFromPrev: 2.2 },
      { id: 'jre_yokohama', name: '横浜', kana: 'よこはま', pref: '14', muni: '14103', lat: 35.4658, lng: 139.6223, zone: 'DENSHA', hub: 1, kmFromPrev: 1.8 }
    ]
  },
  {
    lineName: '総武線（御茶ノ水〜千葉）',
    stations: [
      { id: 'jre_ochanomizu', name: '御茶ノ水', kana: 'おちゃのみず', pref: '13', muni: '13101', lat: 35.6996, lng: 139.7652, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0 },
      { id: 'jre_akihabara', name: '秋葉原', kana: 'あきはばら', pref: '13', muni: '13101', lat: 35.6984, lng: 139.7731, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0.9 },
      { id: 'jre_asakusabashi', name: '浅草橋', kana: 'あさくさばし', pref: '13', muni: '13106', lat: 35.6974, lng: 139.7860, zone: 'DENSHA', kmFromPrev: 1.1 },
      { id: 'jre_ryogoku', name: '両国', kana: 'りょうごく', pref: '13', muni: '13107', lat: 35.6958, lng: 139.7931, zone: 'DENSHA', kmFromPrev: 0.8 },
      { id: 'jre_kinshicho', name: '錦糸町', kana: 'きんしちょう', pref: '13', muni: '13107', lat: 35.6967, lng: 139.8144, zone: 'DENSHA', hub: 1, kmFromPrev: 1.5 },
      { id: 'jre_kameido', name: '亀戸', kana: 'かめいど', pref: '13', muni: '13108', lat: 35.6975, lng: 139.8266, zone: 'DENSHA', kmFromPrev: 1.2 },
      { id: 'jre_hirai', name: '平井', kana: 'ひらい', pref: '13', muni: '13123', lat: 35.7064, lng: 139.8423, zone: 'DENSHA', kmFromPrev: 1.9 },
      { id: 'jre_shinkoiwa', name: '新小岩', kana: 'しんこいわ', pref: '13', muni: '13122', lat: 35.7169, lng: 139.8580, zone: 'DENSHA', kmFromPrev: 1.8 },
      { id: 'jre_koiwa', name: '小岩', kana: 'こいわ', pref: '13', muni: '13123', lat: 35.7332, lng: 139.8818, zone: 'DENSHA', kmFromPrev: 2.8 },
      { id: 'jre_ichikawa', name: '市川', kana: 'いちかわ', pref: '12', muni: '12203', lat: 35.7290, lng: 139.9081, zone: 'DENSHA', kmFromPrev: 2.6 },
      { id: 'jre_motoyawata', name: '本八幡', kana: 'もとやわた', pref: '12', muni: '12203', lat: 35.7211, lng: 139.9272, zone: 'DENSHA', hub: 1, kmFromPrev: 2.0 },
      { id: 'jre_shimousanakayama', name: '下総中山', kana: 'しもうさなかやま', pref: '12', muni: '12204', lat: 35.7143, lng: 139.9430, zone: 'DENSHA', kmFromPrev: 1.6 },
      { id: 'jre_nishifunabashi', name: '西船橋', kana: 'にしふなばし', pref: '12', muni: '12204', lat: 35.7073, lng: 139.9593, zone: 'DENSHA', hub: 1, kmFromPrev: 1.6 },
      { id: 'jre_funabashi', name: '船橋', kana: 'ふなばし', pref: '12', muni: '12204', lat: 35.7016, lng: 139.9853, zone: 'DENSHA', hub: 1, kmFromPrev: 2.6 },
      { id: 'jre_tsudanuma', name: '津田沼', kana: 'つだぬま', pref: '12', muni: '12216', lat: 35.6913, lng: 140.0204, zone: 'DENSHA', hub: 1, kmFromPrev: 3.5 },
      { id: 'jre_makuharihongo', name: '幕張本郷', kana: 'まくはりほんごう', pref: '12', muni: '12102', lat: 35.6728, lng: 140.0423, zone: 'DENSHA', kmFromPrev: 2.9 },
      { id: 'jre_makuhari', name: '幕張', kana: 'まくはり', pref: '12', muni: '12102', lat: 35.6594, lng: 140.0579, zone: 'DENSHA', kmFromPrev: 2.0 },
      { id: 'jre_shinkemigawa', name: '新検見川', kana: 'しんけみがわ', pref: '12', muni: '12102', lat: 35.6517, lng: 140.0729, zone: 'DENSHA', kmFromPrev: 1.6 },
      { id: 'jre_inage', name: '稲毛', kana: 'いなげ', pref: '12', muni: '12103', lat: 35.6371, lng: 140.0924, zone: 'DENSHA', kmFromPrev: 2.2 },
      { id: 'jre_nishichiba', name: '西千葉', kana: 'にしちば', pref: '12', muni: '12101', lat: 35.6224, lng: 140.1033, zone: 'DENSHA', kmFromPrev: 1.9 },
      { id: 'jre_chiba', name: '千葉', kana: 'ちば', pref: '12', muni: '12101', lat: 35.6131, lng: 140.1134, zone: 'DENSHA', hub: 1, kmFromPrev: 1.4 }
    ]
  },
  {
    lineName: '武蔵野線（府中本町〜西船橋）',
    stations: [
      { id: 'jre_fuchuhommachi', name: '府中本町', kana: 'ふちゅうほんまち', pref: '13', muni: '13206', lat: 35.6660, lng: 139.4773, zone: 'DENSHA', hub: 1, kmFromPrev: 0 },
      { id: 'jre_kitafuchu', name: '北府中', kana: 'きたふちゅう', pref: '13', muni: '13206', lat: 35.6813, lng: 139.4716, zone: 'DENSHA', kmFromPrev: 1.7 },
      { id: 'jre_nishikokubunji', name: '西国分寺', kana: 'にしこくぶんじ', pref: '13', muni: '13214', lat: 35.6997, lng: 139.4658, zone: 'DENSHA', hub: 1, kmFromPrev: 2.2 },
      { id: 'jre_shinkodaira', name: '新小平', kana: 'しんこだいら', pref: '13', muni: '13211', lat: 35.7308, lng: 139.4711, zone: 'DENSHA', kmFromPrev: 3.5 },
      { id: 'jre_shinakitsu', name: '新秋津', kana: 'しんあきつ', pref: '13', muni: '13213', lat: 35.7779, lng: 139.4936, zone: 'DENSHA', hub: 1, kmFromPrev: 5.6 },
      { id: 'jre_higashitokorozawa', name: '東所沢', kana: 'ひがしところざわ', pref: '11', muni: '11208', lat: 35.7946, lng: 139.5140, zone: 'DENSHA', kmFromPrev: 2.7 },
      { id: 'jre_niiza', name: '新座', kana: 'にいざ', pref: '11', muni: '11230', lat: 35.8037, lng: 139.5562, zone: 'DENSHA', kmFromPrev: 3.8 },
      { id: 'jre_kitaasaka', name: '北朝霞', kana: 'きたあさか', pref: '11', muni: '11227', lat: 35.8154, lng: 139.5873, zone: 'DENSHA', hub: 1, kmFromPrev: 3.1 },
      { id: 'jre_nishiurawa', name: '西浦和', kana: 'にしうらわ', pref: '11', muni: '11106', lat: 35.8442, lng: 139.6276, zone: 'DENSHA', kmFromPrev: 5.0 },
      { id: 'jre_musashiurawa', name: '武蔵浦和', kana: 'むさしうらわ', pref: '11', muni: '11108', lat: 35.8458, lng: 139.6479, zone: 'DENSHA', hub: 1, kmFromPrev: 2.0 },
      { id: 'jre_minamiurawa', name: '南浦和', kana: 'みなみうらわ', pref: '11', muni: '11108', lat: 35.8476, lng: 139.6691, zone: 'DENSHA', hub: 1, kmFromPrev: 1.9 },
      { id: 'jre_higashiurawa', name: '東浦和', kana: 'ひがしうらわ', pref: '11', muni: '11109', lat: 35.8641, lng: 139.7046, zone: 'DENSHA', kmFromPrev: 3.7 },
      { id: 'jre_higashikawaguchi', name: '東川口', kana: 'ひがしかわぐち', pref: '11', muni: '11203', lat: 35.8753, lng: 139.7441, zone: 'DENSHA', hub: 1, kmFromPrev: 3.8 },
      { id: 'jre_minamikoshigaya', name: '南越谷', kana: 'みなみこしがや', pref: '11', muni: '11222', lat: 35.8760, lng: 139.7908, zone: 'DENSHA', hub: 1, kmFromPrev: 4.3 },
      { id: 'jre_minaminagareyama', name: '南流山', kana: 'みなみながれやま', pref: '12', muni: '12220', lat: 35.8380, lng: 139.9038, zone: 'DENSHA', hub: 1, kmFromPrev: 11.4 },
      { id: 'jre_shinmatsudo', name: '新松戸', kana: 'しんまつど', pref: '12', muni: '12207', lat: 35.8255, lng: 139.9212, zone: 'DENSHA', hub: 1, kmFromPrev: 2.1 },
      { id: 'jre_shinkamagaya', name: '東松戸', kana: 'ひがしまつど', pref: '12', muni: '12207', lat: 35.7703, lng: 139.9437, zone: 'DENSHA', hub: 1, kmFromPrev: 6.6 },
      { id: 'jre_nishifunabashi', name: '西船橋', kana: 'にしふなばし', pref: '12', muni: '12204', lat: 35.7073, lng: 139.9593, zone: 'DENSHA', hub: 1, kmFromPrev: 7.5 }
    ]
  },
  {
    lineName: '南武線（川崎〜立川）',
    stations: [
      { id: 'jre_kawasaki', name: '川崎', kana: 'かわさき', pref: '14', muni: '14131', lat: 35.5314, lng: 139.6969, zone: 'DENSHA', hub: 1, kmFromPrev: 0 },
      { id: 'jre_musashikosugi', name: '武蔵小杉', kana: 'むさしこすぎ', pref: '14', muni: '14133', lat: 35.5764, lng: 139.6596, zone: 'DENSHA', hub: 1, kmFromPrev: 7.5 },
      { id: 'jre_musashinakahara', name: '武蔵中原', kana: 'むさしなかはら', pref: '14', muni: '14133', lat: 35.5847, lng: 139.6416, zone: 'DENSHA', kmFromPrev: 1.7 },
      { id: 'jre_musashishinjo', name: '武蔵新城', kana: 'むさししんじょう', pref: '14', muni: '14133', lat: 35.5872, lng: 139.6293, zone: 'DENSHA', kmFromPrev: 1.3 },
      { id: 'jre_musashimizonokuchi', name: '武蔵溝ノ口', kana: 'むさしみぞのくち', pref: '14', muni: '14134', lat: 35.5990, lng: 139.6111, zone: 'DENSHA', hub: 1, kmFromPrev: 2.2 },
      { id: 'jre_noborito', name: '登戸', kana: 'のぼりと', pref: '14', muni: '14135', lat: 35.6209, lng: 139.5698, zone: 'DENSHA', hub: 1, kmFromPrev: 4.6 },
      { id: 'jre_inaginaganuma', name: '稲城長沼', kana: 'いなぎながぬま', pref: '13', muni: '13225', lat: 35.6416, lng: 139.5008, zone: 'DENSHA', kmFromPrev: 6.8 },
      { id: 'jre_fuchuhommachi', name: '府中本町', kana: 'ふちゅうほんまち', pref: '13', muni: '13206', lat: 35.6660, lng: 139.4773, zone: 'DENSHA', hub: 1, kmFromPrev: 3.8 },
      { id: 'jre_bubaigawara', name: '分倍河原', kana: 'ぶばいがわら', pref: '13', muni: '13206', lat: 35.6684, lng: 139.4686, zone: 'DENSHA', hub: 1, kmFromPrev: 0.9 },
      { id: 'jre_nishikunitachi', name: '西国立', kana: 'にしくにたち', pref: '13', muni: '13202', lat: 35.6913, lng: 139.4270, zone: 'DENSHA', kmFromPrev: 5.5 },
      { id: 'jre_tachikawa', name: '立川', kana: 'たちかわ', pref: '13', muni: '13202', lat: 35.6980, lng: 139.4137, zone: 'DENSHA', hub: 1, kmFromPrev: 1.2 }
    ]
  },
  {
    lineName: '埼京線（大崎〜大宮）',
    stations: [
      { id: 'jre_osaki', name: '大崎', kana: 'おおさき', pref: '13', muni: '13109', lat: 35.6197, lng: 139.7285, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0 },
      { id: 'jre_ebisu', name: '恵比寿', kana: 'えびす', pref: '13', muni: '13113', lat: 35.6467, lng: 139.7101, zone: 'YAMANOTE', hub: 1, kmFromPrev: 3.6 },
      { id: 'jre_shibuya', name: '渋谷', kana: 'しぶや', pref: '13', muni: '13113', lat: 35.6580, lng: 139.7016, zone: 'YAMANOTE', hub: 1, kmFromPrev: 1.6 },
      { id: 'jre_shinjuku', name: '新宿', kana: 'しんじゅく', pref: '13', muni: '13104', lat: 35.6896, lng: 139.7006, zone: 'YAMANOTE', hub: 1, kmFromPrev: 3.4 },
      { id: 'jre_ikebukuro', name: '池袋', kana: 'いけぶくろ', pref: '13', muni: '13116', lat: 35.7295, lng: 139.7109, zone: 'YAMANOTE', hub: 1, kmFromPrev: 4.8 },
      { id: 'jre_itabashi', name: '板橋', kana: 'いたばし', pref: '13', muni: '13119', lat: 35.7453, lng: 139.7196, zone: 'DENSHA', kmFromPrev: 1.8 },
      { id: 'jre_jujo', name: '十条', kana: 'じゅうじょう', pref: '13', muni: '13117', lat: 35.7606, lng: 139.7224, zone: 'DENSHA', kmFromPrev: 1.7 },
      { id: 'jre_akabane', name: '赤羽', kana: 'あかばね', pref: '13', muni: '13117', lat: 35.7777, lng: 139.7210, zone: 'DENSHA', hub: 1, kmFromPrev: 2.0 },
      { id: 'jre_ukimafunado', name: '浮間舟渡', kana: 'うきまふなど', pref: '13', muni: '13117', lat: 35.7913, lng: 139.6914, zone: 'DENSHA', kmFromPrev: 3.2 },
      { id: 'jre_todakoen', name: '戸田公園', kana: 'とだこうえん', pref: '11', muni: '11224', lat: 35.8079, lng: 139.6780, zone: 'DENSHA', kmFromPrev: 2.4 },
      { id: 'jre_musashiurawa', name: '武蔵浦和', kana: 'むさしうらわ', pref: '11', muni: '11108', lat: 35.8458, lng: 139.6479, zone: 'DENSHA', hub: 1, kmFromPrev: 5.1 },
      { id: 'jre_omiya', name: '大宮', kana: 'おおみや', pref: '11', muni: '11103', lat: 35.9063, lng: 139.6240, zone: 'DENSHA', hub: 1, kmFromPrev: 7.3 }
    ]
  },
  {
    lineName: '常磐線（上野〜取手）',
    stations: [
      { id: 'jre_ueno', name: '上野', kana: 'うえの', pref: '13', muni: '13106', lat: 35.7141, lng: 139.7774, zone: 'YAMANOTE', hub: 1, kmFromPrev: 0 },
      { id: 'jre_nippori', name: '日暮里', kana: 'にっぽり', pref: '13', muni: '13118', lat: 35.7281, lng: 139.7707, zone: 'YAMANOTE', hub: 1, kmFromPrev: 2.2 },
      { id: 'jre_mikawashima', name: '三河島', kana: 'みかわしま', pref: '13', muni: '13118', lat: 35.7336, lng: 139.7773, zone: 'DENSHA', kmFromPrev: 1.2 },
      { id: 'jre_minamisenju', name: '南千住', kana: 'みなみせんじゅ', pref: '13', muni: '13118', lat: 35.7333, lng: 139.7991, zone: 'DENSHA', hub: 1, kmFromPrev: 2.2 },
      { id: 'jre_kitasenju', name: '北千住', kana: 'きたせんじゅ', pref: '13', muni: '13121', lat: 35.7497, lng: 139.8049, zone: 'DENSHA', hub: 1, kmFromPrev: 1.8 },
      { id: 'jre_ayase', name: '綾瀬', kana: 'あやせ', pref: '13', muni: '13121', lat: 35.7622, lng: 139.8249, zone: 'DENSHA', hub: 1, kmFromPrev: 2.5 },
      { id: 'jre_kameari', name: '亀有', kana: 'かめあり', pref: '13', muni: '13122', lat: 35.7664, lng: 139.8475, zone: 'DENSHA', kmFromPrev: 2.2 },
      { id: 'jre_kanamachi', name: '金町', kana: 'かなまち', pref: '13', muni: '13122', lat: 35.7697, lng: 139.8705, zone: 'DENSHA', hub: 1, kmFromPrev: 1.9 },
      { id: 'jre_matsudo', name: '松戸', kana: 'まつど', pref: '12', muni: '12207', lat: 35.7844, lng: 139.9008, zone: 'DENSHA', hub: 1, kmFromPrev: 3.9 },
      { id: 'jre_shinmatsudo', name: '新松戸', kana: 'しんまつど', pref: '12', muni: '12207', lat: 35.8255, lng: 139.9212, zone: 'DENSHA', hub: 1, kmFromPrev: 5.1 },
      { id: 'jre_kashiwa', name: '柏', kana: 'かしわ', pref: '12', muni: '12217', lat: 35.8622, lng: 139.9708, zone: 'DENSHA', hub: 1, kmFromPrev: 6.2 },
      { id: 'jre_abiko', name: '我孫子', kana: 'あびこ', pref: '12', muni: '12222', lat: 35.8726, lng: 140.0104, zone: 'DENSHA', hub: 1, kmFromPrev: 4.4 },
      { id: 'jre_toride', name: '取手', kana: 'とりで', pref: '08', muni: '08217', lat: 35.8962, lng: 140.0631, zone: 'DENSHA', hub: 1, kmFromPrev: 6.1 }
    ]
  },
  {
    lineName: '横浜線（東神奈川〜八王子）',
    stations: [
      { id: 'jre_higashikanagawa', name: '東神奈川', kana: 'ひがしかながわ', pref: '14', muni: '14102', lat: 35.4779, lng: 139.6334, zone: 'DENSHA', hub: 1, kmFromPrev: 0 },
      { id: 'jre_kikuna', name: '菊名', kana: 'きくな', pref: '14', muni: '14109', lat: 35.5097, lng: 139.6311, zone: 'DENSHA', hub: 1, kmFromPrev: 4.8 },
      { id: 'jre_shinyokohama', name: '新横浜', kana: 'しんよこはま', pref: '14', muni: '14109', lat: 35.5068, lng: 139.6176, zone: 'DENSHA', hub: 1, kmFromPrev: 1.3 },
      { id: 'jre_nagatsuta', name: '長津田', kana: 'ながつた', pref: '14', muni: '14117', lat: 35.5318, lng: 139.4947, zone: 'DENSHA', hub: 1, kmFromPrev: 11.8 },
      { id: 'jre_machida', name: '町田', kana: 'まちだ', pref: '13', muni: '13209', lat: 35.5422, lng: 139.4454, zone: 'DENSHA', hub: 1, kmFromPrev: 5.0 },
      { id: 'jre_hashimoto', name: '橋本', kana: 'はしもと', pref: '14', muni: '14151', lat: 35.5947, lng: 139.3450, zone: 'DENSHA', hub: 1, kmFromPrev: 10.9 },
      { id: 'jre_hachioji', name: '八王子', kana: 'はちおうじ', pref: '13', muni: '13201', lat: 35.6556, lng: 139.3389, zone: 'DENSHA', hub: 1, kmFromPrev: 8.8 }
    ]
  }
];
