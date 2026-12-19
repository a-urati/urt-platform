import type { AreaLineDef } from './kanto_lines.ts';

export const TOHOKU_PHASE6A_JR_LINES: AreaLineDef[] = [
  {
    "lineName": "東北本線（豊原〜仙台）",
    "mlitLines": [
      "東北線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 175.1,
    "suicaArea": "SENDAI",
    "stations": [
      {
        "id": "jre_toyohara",
        "name": "豊原",
        "kana": "とよはら",
        "pref": "09",
        "kmFromPrev": 0,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shirasaka",
        "name": "白坂",
        "kana": "しらさか",
        "pref": "07",
        "kmFromPrev": 5.3,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_shinshirakawa",
        "name": "新白河",
        "kana": "しんしらかわ",
        "pref": "07",
        "kmFromPrev": 3.4,
        "hub": 1,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_shirakawa",
        "name": "白河",
        "kana": "しらかわ",
        "pref": "07",
        "kmFromPrev": 2.8,
        "hub": 1,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_kutano",
        "name": "久田野",
        "kana": "くたの",
        "pref": "07",
        "kmFromPrev": 4.7,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_izumizaki",
        "name": "泉崎",
        "kana": "いずみざき",
        "pref": "07",
        "kmFromPrev": 4.5,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_yabuki",
        "name": "矢吹",
        "kana": "やぶき",
        "pref": "07",
        "kmFromPrev": 6,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_kagamiishi",
        "name": "鏡石",
        "kana": "かがみいし",
        "pref": "07",
        "kmFromPrev": 5.4
      },
      {
        "id": "jre_sukagawa",
        "name": "須賀川",
        "kana": "すかがわ",
        "pref": "07",
        "kmFromPrev": 6.3,
        "hub": 1
      },
      {
        "id": "jre_asakanagamori",
        "name": "安積永盛",
        "kana": "あさかながもり",
        "pref": "07",
        "kmFromPrev": 6.7,
        "hub": 1
      },
      {
        "id": "jre_koriyama",
        "name": "郡山",
        "kana": "こおりやま",
        "pref": "07",
        "kmFromPrev": 4.9,
        "hub": 1
      },
      {
        "id": "jre_hiwada",
        "name": "日和田",
        "kana": "ひわだ",
        "pref": "07",
        "kmFromPrev": 5.7
      },
      {
        "id": "jre_gohyakugawa",
        "name": "五百川",
        "kana": "ごひゃくがわ",
        "pref": "07",
        "kmFromPrev": 4.5
      },
      {
        "id": "jre_motomiya",
        "name": "本宮",
        "kana": "もとみや",
        "pref": "07",
        "kmFromPrev": 3.8
      },
      {
        "id": "jre_sugita",
        "name": "杉田",
        "kana": "すぎた",
        "pref": "07",
        "kmFromPrev": 5.9
      },
      {
        "id": "jre_nihommatsu",
        "name": "二本松",
        "kana": "にほんまつ",
        "pref": "07",
        "kmFromPrev": 3.7,
        "hub": 1
      },
      {
        "id": "jre_adachi",
        "name": "安達",
        "kana": "あだち",
        "pref": "07",
        "kmFromPrev": 4.2
      },
      {
        "id": "jre_matsukawa",
        "name": "松川",
        "kana": "まつかわ",
        "pref": "07",
        "kmFromPrev": 5
      },
      {
        "id": "jre_kanayagawa",
        "name": "金谷川",
        "kana": "かなやがわ",
        "pref": "07",
        "kmFromPrev": 4.5
      },
      {
        "id": "jre_minamifukushima",
        "name": "南福島",
        "kana": "みなみふくしま",
        "pref": "07",
        "kmFromPrev": 5.4
      },
      {
        "id": "jre_fukushima",
        "name": "福島",
        "kana": "ふくしま",
        "pref": "07",
        "kmFromPrev": 3.4,
        "hub": 1
      },
      {
        "id": "jre_higashifukushima",
        "name": "東福島",
        "kana": "ひがしふくしま",
        "pref": "07",
        "kmFromPrev": 6
      },
      {
        "id": "jre_date",
        "name": "伊達",
        "kana": "だて",
        "pref": "07",
        "kmFromPrev": 3.1
      },
      {
        "id": "jre_koori",
        "name": "桑折",
        "kana": "こおり",
        "pref": "07",
        "kmFromPrev": 4
      },
      {
        "id": "jre_fujita",
        "name": "藤田",
        "kana": "ふじた",
        "pref": "07",
        "kmFromPrev": 3.4
      },
      {
        "id": "jre_kaida",
        "name": "貝田",
        "kana": "かいだ",
        "pref": "07",
        "kmFromPrev": 5.6
      },
      {
        "id": "jre_kosugo",
        "name": "越河",
        "kana": "こすごう",
        "pref": "04",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_shiroishi",
        "name": "白石",
        "kana": "しろいし",
        "pref": "04",
        "kmFromPrev": 8.2,
        "hub": 1
      },
      {
        "id": "jre_higashishiroishi",
        "name": "東白石",
        "kana": "ひがししろいし",
        "pref": "04",
        "kmFromPrev": 4.2
      },
      {
        "id": "jre_kitashirakawa",
        "name": "北白川",
        "kana": "きたしらかわ",
        "pref": "04",
        "kmFromPrev": 4.3
      },
      {
        "id": "jre_ogawara",
        "name": "大河原",
        "kana": "おおがわら",
        "pref": "04",
        "kmFromPrev": 4.8
      },
      {
        "id": "jre_funaoka",
        "name": "船岡",
        "kana": "ふなおか",
        "pref": "04",
        "kmFromPrev": 3
      },
      {
        "id": "jre_tsukinoki",
        "name": "槻木",
        "kana": "つきのき",
        "pref": "04",
        "kmFromPrev": 4.6,
        "hub": 1
      },
      {
        "id": "jre_iwanuma",
        "name": "岩沼",
        "kana": "いわぬま",
        "pref": "04",
        "kmFromPrev": 6.5,
        "hub": 1
      },
      {
        "id": "jre_tatekoshi",
        "name": "館腰",
        "kana": "たてこし",
        "pref": "04",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_natori",
        "name": "名取",
        "kana": "なとり",
        "pref": "04",
        "kmFromPrev": 3.5,
        "hub": 1
      },
      {
        "id": "jre_minamisendai",
        "name": "南仙台",
        "kana": "みなみせんだい",
        "pref": "04",
        "kmFromPrev": 2.7
      },
      {
        "id": "jre_taishido",
        "name": "太子堂",
        "kana": "たいしどう",
        "pref": "04",
        "kmFromPrev": 2.2
      },
      {
        "id": "jre_nagamachi",
        "name": "長町",
        "kana": "ながまち",
        "pref": "04",
        "kmFromPrev": 1,
        "hub": 1
      },
      {
        "id": "jre_sendai",
        "name": "仙台",
        "kana": "せんだい",
        "pref": "04",
        "kmFromPrev": 4.5,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "常磐線（大津港〜岩沼）",
    "mlitLines": [
      "常磐線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 165,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_otsuko",
        "name": "大津港",
        "kana": "おおつこう",
        "pref": "08",
        "kmFromPrev": 0,
        "suicaAreas": [
          "CAPITAL"
        ]
      },
      {
        "id": "jre_nakoso",
        "name": "勿来",
        "kana": "なこそ",
        "pref": "07",
        "kmFromPrev": 4.5,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_ueda",
        "name": "植田",
        "kana": "うえだ",
        "pref": "07",
        "kmFromPrev": 4.6,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_izumi",
        "name": "泉",
        "kana": "いずみ",
        "pref": "07",
        "kmFromPrev": 7.2,
        "hub": 1,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_yumoto",
        "name": "湯本",
        "kana": "ゆもと",
        "pref": "07",
        "kmFromPrev": 6.5,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_uchigo",
        "name": "内郷",
        "kana": "うちごう",
        "pref": "07",
        "kmFromPrev": 3.5,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_iwaki",
        "name": "いわき",
        "kana": "いわき",
        "pref": "07",
        "kmFromPrev": 4.4,
        "hub": 1,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_kusano",
        "name": "草野",
        "kana": "くさの",
        "pref": "07",
        "kmFromPrev": 5.4,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_yotsukura",
        "name": "四ツ倉",
        "kana": "よつくら",
        "pref": "07",
        "kmFromPrev": 4.4,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_hisanohama",
        "name": "久ノ浜",
        "kana": "ひさのはま",
        "pref": "07",
        "kmFromPrev": 4.8,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_suetsugi",
        "name": "末続",
        "kana": "すえつぎ",
        "pref": "07",
        "kmFromPrev": 3.6,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_hirono",
        "name": "広野",
        "kana": "ひろの",
        "pref": "07",
        "kmFromPrev": 4.8,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_jvillage",
        "name": "Jヴィレッジ",
        "kana": "じぇいびれっじ",
        "pref": "07",
        "kmFromPrev": 3.5,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_kido",
        "name": "木戸",
        "kana": "きど",
        "pref": "07",
        "kmFromPrev": 1.9,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_tatsuta",
        "name": "竜田",
        "kana": "たつた",
        "pref": "07",
        "kmFromPrev": 3.1,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_tomioka",
        "name": "富岡",
        "kana": "とみおか",
        "pref": "07",
        "kmFromPrev": 6.9,
        "hub": 1,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_yonomori",
        "name": "夜ノ森",
        "kana": "よのもり",
        "pref": "07",
        "kmFromPrev": 5.2,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_ono_fukushima",
        "name": "大野",
        "kana": "おおの",
        "pref": "07",
        "kmFromPrev": 4.9,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_futaba",
        "name": "双葉",
        "kana": "ふたば",
        "pref": "07",
        "kmFromPrev": 5.8,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_namie",
        "name": "浪江",
        "kana": "なみえ",
        "pref": "07",
        "kmFromPrev": 4.9,
        "hub": 1,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_momouchi",
        "name": "桃内",
        "kana": "ももうち",
        "pref": "07",
        "kmFromPrev": 4.9
      },
      {
        "id": "jre_odaka",
        "name": "小高",
        "kana": "おだか",
        "pref": "07",
        "kmFromPrev": 4,
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_iwakiota",
        "name": "磐城太田",
        "kana": "いわきおおた",
        "pref": "07",
        "kmFromPrev": 4.9,
        "suicaAreaFromPrev": "SENDAI",
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_haranomachi",
        "name": "原ノ町",
        "kana": "はらのまち",
        "pref": "07",
        "kmFromPrev": 4.5,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_kashima",
        "name": "鹿島",
        "kana": "かしま",
        "pref": "07",
        "kmFromPrev": 7.5,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_nittaki",
        "name": "日立木",
        "kana": "にったき",
        "pref": "07",
        "kmFromPrev": 6.7,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_soma",
        "name": "相馬",
        "kana": "そうま",
        "pref": "07",
        "kmFromPrev": 5.9,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_komagamine",
        "name": "駒ヶ嶺",
        "kana": "こまがみね",
        "pref": "07",
        "kmFromPrev": 4.4,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_shinchi",
        "name": "新地",
        "kana": "しんち",
        "pref": "07",
        "kmFromPrev": 4.2,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_sakamoto",
        "name": "坂元",
        "kana": "さかもと",
        "pref": "04",
        "kmFromPrev": 5.5,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_yamashita",
        "name": "山下",
        "kana": "やました",
        "pref": "04",
        "kmFromPrev": 4.9,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_hamayoshida",
        "name": "浜吉田",
        "kana": "はまよしだ",
        "pref": "04",
        "kmFromPrev": 4.2,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_watari",
        "name": "亘理",
        "kana": "わたり",
        "pref": "04",
        "kmFromPrev": 5,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_okuma",
        "name": "逢隈",
        "kana": "おおくま",
        "pref": "04",
        "kmFromPrev": 3.2,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_iwanuma",
        "name": "岩沼",
        "kana": "いわぬま",
        "pref": "04",
        "kmFromPrev": 5.3,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      }
    ]
  },
  {
    "lineName": "磐越東線（いわき〜郡山）",
    "mlitLines": [
      "磐越東線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 85.6,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_iwaki",
        "name": "いわき",
        "kana": "いわき",
        "pref": "07",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_akai",
        "name": "赤井",
        "kana": "あかい",
        "pref": "07",
        "kmFromPrev": 4.8,
        "pseudoKmFromPrev": 5.28
      },
      {
        "id": "jre_ogawago",
        "name": "小川郷",
        "kana": "おがわごう",
        "pref": "07",
        "kmFromPrev": 5.5,
        "pseudoKmFromPrev": 6.05
      },
      {
        "id": "jre_eda",
        "name": "江田",
        "kana": "えだ",
        "pref": "07",
        "kmFromPrev": 8,
        "pseudoKmFromPrev": 8.8
      },
      {
        "id": "jre_kawamae",
        "name": "川前",
        "kana": "かわまえ",
        "pref": "07",
        "kmFromPrev": 8,
        "pseudoKmFromPrev": 8.8
      },
      {
        "id": "jre_natsui",
        "name": "夏井",
        "kana": "なつい",
        "pref": "07",
        "kmFromPrev": 10.4,
        "pseudoKmFromPrev": 11.44
      },
      {
        "id": "jre_ononiimachi",
        "name": "小野新町",
        "kana": "おのにいまち",
        "pref": "07",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74,
        "hub": 1
      },
      {
        "id": "jre_kanmata",
        "name": "神俣",
        "kana": "かんまた",
        "pref": "07",
        "kmFromPrev": 6.5,
        "pseudoKmFromPrev": 7.15
      },
      {
        "id": "jre_sugaya",
        "name": "菅谷",
        "kana": "すがや",
        "pref": "07",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63
      },
      {
        "id": "jre_ogoe",
        "name": "大越",
        "kana": "おおごえ",
        "pref": "07",
        "kmFromPrev": 4.4,
        "pseudoKmFromPrev": 4.84
      },
      {
        "id": "jre_iwakitokiwa",
        "name": "磐城常葉",
        "kana": "いわきときわ",
        "pref": "07",
        "kmFromPrev": 4.4,
        "pseudoKmFromPrev": 4.84
      },
      {
        "id": "jre_funehiki",
        "name": "船引",
        "kana": "ふねひき",
        "pref": "07",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_kanameta",
        "name": "要田",
        "kana": "かなめた",
        "pref": "07",
        "kmFromPrev": 5.5,
        "pseudoKmFromPrev": 6.05,
        "suicaAreaFromPrev": "SENDAI",
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_miharu",
        "name": "三春",
        "kana": "みはる",
        "pref": "07",
        "kmFromPrev": 5.7,
        "pseudoKmFromPrev": 6.27,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_mogi",
        "name": "舞木",
        "kana": "もうぎ",
        "pref": "07",
        "kmFromPrev": 6.1,
        "pseudoKmFromPrev": 6.71,
        "suicaAreaFromPrev": "SENDAI",
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_koriyama",
        "name": "郡山",
        "kana": "こおりやま",
        "pref": "07",
        "kmFromPrev": 5.8,
        "pseudoKmFromPrev": 6.38,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      }
    ]
  },
  {
    "lineName": "水郡線（下野宮〜安積永盛）",
    "mlitLines": [
      "水郡線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 75.5,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_shimonomiya",
        "name": "下野宮",
        "kana": "しものみや",
        "pref": "08",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0
      },
      {
        "id": "jre_yamatsuriyama",
        "name": "矢祭山",
        "kana": "やまつりやま",
        "pref": "07",
        "kmFromPrev": 4.9,
        "pseudoKmFromPrev": 5.39
      },
      {
        "id": "jre_higashidate",
        "name": "東館",
        "kana": "ひがしだて",
        "pref": "07",
        "kmFromPrev": 4.1,
        "pseudoKmFromPrev": 4.51
      },
      {
        "id": "jre_minamiishii",
        "name": "南石井",
        "kana": "みなみいしい",
        "pref": "07",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_iwakiishii",
        "name": "磐城石井",
        "kana": "いわきいしい",
        "pref": "07",
        "kmFromPrev": 1.1,
        "pseudoKmFromPrev": 1.21
      },
      {
        "id": "jre_iwakihanawa",
        "name": "磐城塙",
        "kana": "いわきはなわ",
        "pref": "07",
        "kmFromPrev": 6.4,
        "pseudoKmFromPrev": 7.04
      },
      {
        "id": "jre_chikatsu",
        "name": "近津",
        "kana": "ちかつ",
        "pref": "07",
        "kmFromPrev": 5.1,
        "pseudoKmFromPrev": 5.61
      },
      {
        "id": "jre_nakatoyo",
        "name": "中豊",
        "kana": "なかとよ",
        "pref": "07",
        "kmFromPrev": 2.4,
        "pseudoKmFromPrev": 2.64
      },
      {
        "id": "jre_iwakitanakura",
        "name": "磐城棚倉",
        "kana": "いわきたなくら",
        "pref": "07",
        "kmFromPrev": 1.7,
        "pseudoKmFromPrev": 1.87,
        "hub": 1
      },
      {
        "id": "jre_iwakiasakawa",
        "name": "磐城浅川",
        "kana": "いわきあさかわ",
        "pref": "07",
        "kmFromPrev": 6.5,
        "pseudoKmFromPrev": 7.15
      },
      {
        "id": "jre_satoshiraishi",
        "name": "里白石",
        "kana": "さとしらいし",
        "pref": "07",
        "kmFromPrev": 3,
        "pseudoKmFromPrev": 3.3
      },
      {
        "id": "jre_iwakiishikawa",
        "name": "磐城石川",
        "kana": "いわきいしかわ",
        "pref": "07",
        "kmFromPrev": 5.3,
        "pseudoKmFromPrev": 5.83,
        "hub": 1
      },
      {
        "id": "jre_nogisawa",
        "name": "野木沢",
        "kana": "のぎさわ",
        "pref": "07",
        "kmFromPrev": 4.8,
        "pseudoKmFromPrev": 5.28
      },
      {
        "id": "jre_kawabeoki",
        "name": "川辺沖",
        "kana": "かわべおき",
        "pref": "07",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75
      },
      {
        "id": "jre_izumigo",
        "name": "泉郷",
        "kana": "いずみごう",
        "pref": "07",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97
      },
      {
        "id": "jre_kawahigashi",
        "name": "川東",
        "kana": "かわひがし",
        "pref": "07",
        "kmFromPrev": 6.9,
        "pseudoKmFromPrev": 7.59
      },
      {
        "id": "jre_oshioe",
        "name": "小塩江",
        "kana": "おしおえ",
        "pref": "07",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_yatagawa",
        "name": "谷田川",
        "kana": "やたがわ",
        "pref": "07",
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19
      },
      {
        "id": "jre_iwakimoriyama",
        "name": "磐城守山",
        "kana": "いわきもりやま",
        "pref": "07",
        "kmFromPrev": 3.2,
        "pseudoKmFromPrev": 3.52
      },
      {
        "id": "jre_asakanagamori",
        "name": "安積永盛",
        "kana": "あさかながもり",
        "pref": "07",
        "kmFromPrev": 5.4,
        "pseudoKmFromPrev": 5.94,
        "hub": 1
      }
    ]
  }
];
