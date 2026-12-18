import type { AreaLineDef } from './kanto_lines.ts';

export const KANTO_PHASE4B_JR_LINES: AreaLineDef[] = [
  {
    "lineName": "烏山線（宝積寺〜烏山）",
    "mlitLines": [
      "烏山線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_hoshakuji",
        "name": "宝積寺",
        "kana": "ほうしゃくじ",
        "pref": "09",
        "hub": 1,
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0
      },
      {
        "id": "jre_shimotsukehanaoka",
        "name": "下野花岡",
        "kana": "しもつけはなおか",
        "pref": "09",
        "kmFromPrev": 3.9,
        "pseudoKmFromPrev": 4.29
      },
      {
        "id": "jre_niita",
        "name": "仁井田",
        "kana": "にいた",
        "pref": "09",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2
      },
      {
        "id": "jre_konoyama",
        "name": "鴻野山",
        "kana": "こうのやま",
        "pref": "09",
        "kmFromPrev": 2.4,
        "pseudoKmFromPrev": 2.64
      },
      {
        "id": "jre_ogane",
        "name": "大金",
        "kana": "おおがね",
        "pref": "09",
        "kmFromPrev": 4.4,
        "pseudoKmFromPrev": 4.84
      },
      {
        "id": "jre_kobana",
        "name": "小塙",
        "kana": "こばな",
        "pref": "09",
        "kmFromPrev": 2.6,
        "pseudoKmFromPrev": 2.86
      },
      {
        "id": "jre_taki",
        "name": "滝",
        "kana": "たき",
        "pref": "09",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42
      },
      {
        "id": "jre_karasuyama",
        "name": "烏山",
        "kana": "からすやま",
        "pref": "09",
        "hub": 1,
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19
      }
    ]
  },
  {
    "lineName": "吾妻線（渋川〜大前）",
    "mlitLines": [
      "吾妻線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_shibukawa",
        "name": "渋川",
        "kana": "しぶかわ",
        "pref": "10",
        "hub": 1,
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0
      },
      {
        "id": "jre_kanashima",
        "name": "金島",
        "kana": "かなしま",
        "pref": "10",
        "kmFromPrev": 5.5,
        "pseudoKmFromPrev": 6.05,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ubashima",
        "name": "祖母島",
        "kana": "うばしま",
        "pref": "10",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_onogami",
        "name": "小野上",
        "kana": "おのがみ",
        "pref": "10",
        "kmFromPrev": 4.2,
        "pseudoKmFromPrev": 4.62,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_onogamionsen",
        "name": "小野上温泉",
        "kana": "おのがみおんせん",
        "pref": "10",
        "kmFromPrev": 1.8,
        "pseudoKmFromPrev": 1.98,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ichishiro",
        "name": "市城",
        "kana": "いちしろ",
        "pref": "10",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nakanojo",
        "name": "中之条",
        "kana": "なかのじょう",
        "pref": "10",
        "hub": 1,
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74
      },
      {
        "id": "jre_gunmaharamachi",
        "name": "群馬原町",
        "kana": "ぐんまはらまち",
        "pref": "10",
        "kmFromPrev": 3.1,
        "pseudoKmFromPrev": 3.41,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_gobara",
        "name": "郷原",
        "kana": "ごうばら",
        "pref": "10",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yagura",
        "name": "矢倉",
        "kana": "やぐら",
        "pref": "10",
        "kmFromPrev": 1.7,
        "pseudoKmFromPrev": 1.87,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_iwashima",
        "name": "岩島",
        "kana": "いわしま",
        "pref": "10",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kawarayuonsen",
        "name": "川原湯温泉",
        "kana": "かわらゆおんせん",
        "pref": "10",
        "kmFromPrev": 6.5,
        "pseudoKmFromPrev": 7.15,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_naganoharakusatsuguchi",
        "name": "長野原草津口",
        "kana": "ながのはらくさつぐち",
        "pref": "10",
        "hub": 1,
        "kmFromPrev": 5,
        "pseudoKmFromPrev": 5.5
      },
      {
        "id": "jre_gunmaotsu",
        "name": "群馬大津",
        "kana": "ぐんまおおつ",
        "pref": "10",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_haneo",
        "name": "羽根尾",
        "kana": "はねお",
        "pref": "10",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_fukurogura",
        "name": "袋倉",
        "kana": "ふくろぐら",
        "pref": "10",
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_manzakazawaguchi",
        "name": "万座・鹿沢口",
        "kana": "まんざ・かざわぐち",
        "pref": "10",
        "hub": 1,
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19
      },
      {
        "id": "jre_omae",
        "name": "大前",
        "kana": "おおまえ",
        "pref": "10",
        "kmFromPrev": 3.1,
        "pseudoKmFromPrev": 3.41,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      }
    ]
  },
  {
    "lineName": "上越線（水上〜土合）",
    "mlitLines": [
      "上越線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_minakami",
        "name": "水上",
        "kana": "みなかみ",
        "pref": "10",
        "hub": 1,
        "kmFromPrev": 0
      },
      {
        "id": "jre_yubiso",
        "name": "湯檜曽",
        "kana": "ゆびそ",
        "pref": "10",
        "kmFromPrev": 3.8
      },
      {
        "id": "jre_doai",
        "name": "土合",
        "kana": "どあい",
        "pref": "10",
        "kmFromPrev": 6.6
      }
    ]
  },
  {
    "lineName": "東北本線（黒磯〜豊原）",
    "mlitLines": [
      "東北線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_kuroiso",
        "name": "黒磯",
        "kana": "くろいそ",
        "pref": "09",
        "hub": 1,
        "kmFromPrev": 0
      },
      {
        "id": "jre_takaku",
        "name": "高久",
        "kana": "たかく",
        "pref": "09",
        "kmFromPrev": 4
      },
      {
        "id": "jre_kurodahara",
        "name": "黒田原",
        "kana": "くろだはら",
        "pref": "09",
        "kmFromPrev": 4.2
      },
      {
        "id": "jre_toyohara",
        "name": "豊原",
        "kana": "とよはら",
        "pref": "09",
        "kmFromPrev": 5.2
      }
    ]
  },
  {
    "lineName": "水郡線（水戸〜下野宮）",
    "mlitLines": [
      "水郡線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_mito",
        "name": "水戸",
        "kana": "みと",
        "pref": "08",
        "hub": 1,
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0
      },
      {
        "id": "jre_hitachiaoyagi",
        "name": "常陸青柳",
        "kana": "ひたちあおやぎ",
        "pref": "08",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hitachitsuda",
        "name": "常陸津田",
        "kana": "ひたちつだ",
        "pref": "08",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_godai",
        "name": "後台",
        "kana": "ごだい",
        "pref": "08",
        "kmFromPrev": 2.4,
        "pseudoKmFromPrev": 2.64,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shimosugaya",
        "name": "下菅谷",
        "kana": "しもすがや",
        "pref": "08",
        "kmFromPrev": 1.3,
        "pseudoKmFromPrev": 1.43,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nakasugaya",
        "name": "中菅谷",
        "kana": "なかすがや",
        "pref": "08",
        "kmFromPrev": 1.2,
        "pseudoKmFromPrev": 1.32,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kamisugaya",
        "name": "上菅谷",
        "kana": "かみすがや",
        "pref": "08",
        "hub": 1,
        "kmFromPrev": 1.1,
        "pseudoKmFromPrev": 1.21
      },
      {
        "id": "jre_hitachikonosu",
        "name": "常陸鴻巣",
        "kana": "ひたちこうのす",
        "pref": "08",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_urizura",
        "name": "瓜連",
        "kana": "うりづら",
        "pref": "08",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shizu",
        "name": "静",
        "kana": "しず",
        "pref": "08",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hitachiomiya",
        "name": "常陸大宮",
        "kana": "ひたちおおみや",
        "pref": "08",
        "hub": 1,
        "kmFromPrev": 5.3,
        "pseudoKmFromPrev": 5.83
      },
      {
        "id": "jre_tamagawamura",
        "name": "玉川村",
        "kana": "たまがわむら",
        "pref": "08",
        "kmFromPrev": 5.4,
        "pseudoKmFromPrev": 5.94,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nogamihara",
        "name": "野上原",
        "kana": "のがみはら",
        "pref": "08",
        "kmFromPrev": 3.7,
        "pseudoKmFromPrev": 4.07,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yamagatajuku",
        "name": "山方宿",
        "kana": "やまがたじゅく",
        "pref": "08",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nakafunyu",
        "name": "中舟生",
        "kana": "なかふにゅう",
        "pref": "08",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shimoogawa",
        "name": "下小川",
        "kana": "しもおがわ",
        "pref": "08",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_saigane",
        "name": "西金",
        "kana": "さいがね",
        "pref": "08",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kamiogawa",
        "name": "上小川",
        "kana": "かみおがわ",
        "pref": "08",
        "kmFromPrev": 3.2,
        "pseudoKmFromPrev": 3.52,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_fukuroda",
        "name": "袋田",
        "kana": "ふくろだ",
        "pref": "08",
        "kmFromPrev": 4.5,
        "pseudoKmFromPrev": 4.95,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hitachidaigo",
        "name": "常陸大子",
        "kana": "ひたちだいご",
        "pref": "08",
        "hub": 1,
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_shimonomiya",
        "name": "下野宮",
        "kana": "しものみや",
        "pref": "08",
        "kmFromPrev": 6.4,
        "pseudoKmFromPrev": 7.04,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      }
    ]
  },
  {
    "lineName": "水郡線・常陸太田支線（上菅谷〜常陸太田）",
    "mlitLines": [
      "水郡線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_kamisugaya",
        "name": "上菅谷",
        "kana": "かみすがや",
        "pref": "08",
        "hub": 1,
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0
      },
      {
        "id": "jre_minamisakaide",
        "name": "南酒出",
        "kana": "みなみさかいで",
        "pref": "08",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nukada",
        "name": "額田",
        "kana": "ぬかだ",
        "pref": "08",
        "kmFromPrev": 1.1,
        "pseudoKmFromPrev": 1.21,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kawai_ibaraki",
        "name": "河合",
        "kana": "かわい",
        "pref": "08",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yagawara",
        "name": "谷河原",
        "kana": "やがわら",
        "pref": "08",
        "kmFromPrev": 1.8,
        "pseudoKmFromPrev": 1.98,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hitachiota",
        "name": "常陸太田",
        "kana": "ひたちおおた",
        "pref": "08",
        "hub": 1,
        "kmFromPrev": 1.3,
        "pseudoKmFromPrev": 1.43
      }
    ]
  },
  {
    "lineName": "小海線（小淵沢〜清里）",
    "mlitLines": [
      "小海線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_kobuchizawa",
        "name": "小淵沢",
        "kana": "こぶちざわ",
        "pref": "19",
        "hub": 1,
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0
      },
      {
        "id": "jre_kaikoizumi",
        "name": "甲斐小泉",
        "kana": "かいこいずみ",
        "pref": "19",
        "kmFromPrev": 7.1,
        "pseudoKmFromPrev": 7.81,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kaioizumi",
        "name": "甲斐大泉",
        "kana": "かいおおいずみ",
        "pref": "19",
        "kmFromPrev": 5.1,
        "pseudoKmFromPrev": 5.61,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kiyosato",
        "name": "清里",
        "kana": "きよさと",
        "pref": "19",
        "hub": 1,
        "kmFromPrev": 5.3,
        "pseudoKmFromPrev": 5.83
      }
    ]
  }
];
