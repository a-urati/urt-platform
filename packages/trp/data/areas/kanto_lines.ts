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
}

export interface AreaLineDef {
  lineName: string;
  mlitLines: string[];
  lineCategory?: LineCategory;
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
];
