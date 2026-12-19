import type { AreaLineDef } from './kanto_lines.ts';

export const NIIGATA_PHASE5B_JR_LINES: AreaLineDef[] = [
  {
    "lineName": "上越線（土合〜宮内）",
    "mlitLines": [
      "上越線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_doai",
        "name": "土合",
        "kana": "どあい",
        "pref": "10",
        "kmFromPrev": 0
      },
      {
        "id": "jre_tsuchitaru",
        "name": "土樽",
        "kana": "つちたる",
        "pref": "15",
        "kmFromPrev": 10.8
      },
      {
        "id": "jre_echigonakazato",
        "name": "越後中里",
        "kana": "えちごなかざと",
        "pref": "15",
        "kmFromPrev": 7.3
      },
      {
        "id": "jre_iwapparasukijomae",
        "name": "岩原スキー場前",
        "kana": "いわっぱらすきーじょうまえ",
        "pref": "15",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_echigoyuzawa",
        "name": "越後湯沢",
        "kana": "えちごゆざわ",
        "pref": "15",
        "kmFromPrev": 3.1,
        "hub": 1
      },
      {
        "id": "jre_ishiuchi",
        "name": "石打",
        "kana": "いしうち",
        "pref": "15",
        "kmFromPrev": 6.4
      },
      {
        "id": "jre_osawa",
        "name": "大沢",
        "kana": "おおさわ",
        "pref": "15",
        "kmFromPrev": 4
      },
      {
        "id": "jre_joetsukokusaisukijomae",
        "name": "上越国際スキー場前",
        "kana": "じょうえつこくさいすきーじょうまえ",
        "pref": "15",
        "kmFromPrev": 1
      },
      {
        "id": "jre_shiozawa",
        "name": "塩沢",
        "kana": "しおざわ",
        "pref": "15",
        "kmFromPrev": 2.3
      },
      {
        "id": "jre_muikamachi",
        "name": "六日町",
        "kana": "むいかまち",
        "pref": "15",
        "kmFromPrev": 3.9,
        "hub": 1
      },
      {
        "id": "jre_itsukamachi",
        "name": "五日町",
        "kana": "いつかまち",
        "pref": "15",
        "kmFromPrev": 6.6
      },
      {
        "id": "jre_urasa",
        "name": "浦佐",
        "kana": "うらさ",
        "pref": "15",
        "kmFromPrev": 5.5,
        "hub": 1
      },
      {
        "id": "jre_yairo",
        "name": "八色",
        "kana": "やいろ",
        "pref": "15",
        "kmFromPrev": 3.1
      },
      {
        "id": "jre_koide",
        "name": "小出",
        "kana": "こいで",
        "pref": "15",
        "kmFromPrev": 5.2,
        "hub": 1
      },
      {
        "id": "jre_echigohorinouchi",
        "name": "越後堀之内",
        "kana": "えちごほりのうち",
        "pref": "15",
        "kmFromPrev": 2.5
      },
      {
        "id": "jre_kitahorinouchi",
        "name": "北堀之内",
        "kana": "きたほりのうち",
        "pref": "15",
        "kmFromPrev": 3.4
      },
      {
        "id": "jre_echigokawaguchi",
        "name": "越後川口",
        "kana": "えちごかわぐち",
        "pref": "15",
        "kmFromPrev": 4.7,
        "hub": 1
      },
      {
        "id": "jre_ojiya",
        "name": "小千谷",
        "kana": "おぢや",
        "pref": "15",
        "kmFromPrev": 6.6,
        "hub": 1,
        "suicaAreas": [
          "NIIGATA"
        ]
      },
      {
        "id": "jre_echigotakiya",
        "name": "越後滝谷",
        "kana": "えちごたきや",
        "pref": "15",
        "kmFromPrev": 7.2,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NIIGATA"
      },
      {
        "id": "jre_miyauchi",
        "name": "宮内",
        "kana": "みやうち",
        "pref": "15",
        "kmFromPrev": 6,
        "hub": 1,
        "suicaAreas": [
          "NIIGATA"
        ],
        "suicaAreaFromPrev": "NIIGATA"
      }
    ]
  },
  {
    "lineName": "信越本線（直江津〜新潟）",
    "mlitLines": [
      "信越線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "NIIGATA",
    "stations": [
      {
        "id": "jre_naoetsu",
        "name": "直江津",
        "kana": "なおえつ",
        "pref": "15",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_kuroi",
        "name": "黒井",
        "kana": "くろい",
        "pref": "15",
        "kmFromPrev": 2.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_saigata",
        "name": "犀潟",
        "kana": "さいがた",
        "pref": "15",
        "kmFromPrev": 4.4,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_dosokohama",
        "name": "土底浜",
        "kana": "どそこはま",
        "pref": "15",
        "kmFromPrev": 2.3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_katamachi",
        "name": "潟町",
        "kana": "かたまち",
        "pref": "15",
        "kmFromPrev": 1.8,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_jogehama",
        "name": "上下浜",
        "kana": "じょうげはま",
        "pref": "15",
        "kmFromPrev": 2.8,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kakizaki",
        "name": "柿崎",
        "kana": "かきざき",
        "pref": "15",
        "kmFromPrev": 3.6,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yoneyama",
        "name": "米山",
        "kana": "よねやま",
        "pref": "15",
        "kmFromPrev": 5.9,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kasashima",
        "name": "笠島",
        "kana": "かさしま",
        "pref": "15",
        "kmFromPrev": 3.9,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_oumigawa",
        "name": "青海川",
        "kana": "おうみがわ",
        "pref": "15",
        "kmFromPrev": 2.2,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kujiranami",
        "name": "鯨波",
        "kana": "くじらなみ",
        "pref": "15",
        "kmFromPrev": 3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kashiwazaki",
        "name": "柏崎",
        "kana": "かしわざき",
        "pref": "15",
        "kmFromPrev": 3.7,
        "hub": 1
      },
      {
        "id": "jre_ibarame",
        "name": "茨目",
        "kana": "いばらめ",
        "pref": "15",
        "kmFromPrev": 3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yasuda",
        "name": "安田",
        "kana": "やすだ",
        "pref": "15",
        "kmFromPrev": 2.9,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kitajo",
        "name": "北条",
        "kana": "きたじょう",
        "pref": "15",
        "kmFromPrev": 2.6,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_echigohirota",
        "name": "越後広田",
        "kana": "えちごひろた",
        "pref": "15",
        "kmFromPrev": 3.3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nagatori",
        "name": "長鳥",
        "kana": "ながとり",
        "pref": "15",
        "kmFromPrev": 2.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_tsukayama",
        "name": "塚山",
        "kana": "つかやま",
        "pref": "15",
        "kmFromPrev": 5,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_echigoiwatsuka",
        "name": "越後岩塚",
        "kana": "えちごいわつか",
        "pref": "15",
        "kmFromPrev": 4.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_raikoji",
        "name": "来迎寺",
        "kana": "らいこうじ",
        "pref": "15",
        "kmFromPrev": 2.8,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_maekawa",
        "name": "前川",
        "kana": "まえかわ",
        "pref": "15",
        "kmFromPrev": 4.1,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_miyauchi",
        "name": "宮内",
        "kana": "みやうち",
        "pref": "15",
        "kmFromPrev": 2.6,
        "hub": 1
      },
      {
        "id": "jre_nagaoka",
        "name": "長岡",
        "kana": "ながおか",
        "pref": "15",
        "kmFromPrev": 3,
        "hub": 1
      },
      {
        "id": "jre_kitanagaoka",
        "name": "北長岡",
        "kana": "きたながおか",
        "pref": "15",
        "kmFromPrev": 2.5
      },
      {
        "id": "jre_oshikiri",
        "name": "押切",
        "kana": "おしきり",
        "pref": "15",
        "kmFromPrev": 4.4
      },
      {
        "id": "jre_mitsuke",
        "name": "見附",
        "kana": "みつけ",
        "pref": "15",
        "kmFromPrev": 4.5,
        "hub": 1
      },
      {
        "id": "jre_obiori",
        "name": "帯織",
        "kana": "おびおり",
        "pref": "15",
        "kmFromPrev": 4.1
      },
      {
        "id": "jre_tokoji",
        "name": "東光寺",
        "kana": "とうこうじ",
        "pref": "15",
        "kmFromPrev": 2.6
      },
      {
        "id": "jre_sanjo",
        "name": "三条",
        "kana": "さんじょう",
        "pref": "15",
        "kmFromPrev": 3.5
      },
      {
        "id": "jre_higashisanjo",
        "name": "東三条",
        "kana": "ひがしさんじょう",
        "pref": "15",
        "kmFromPrev": 1.6,
        "hub": 1
      },
      {
        "id": "jre_honai",
        "name": "保内",
        "kana": "ほない",
        "pref": "15",
        "kmFromPrev": 3.8
      },
      {
        "id": "jre_kamo",
        "name": "加茂",
        "kana": "かも",
        "pref": "15",
        "kmFromPrev": 3.8,
        "hub": 1
      },
      {
        "id": "jre_hanyuda",
        "name": "羽生田",
        "kana": "はにゅうだ",
        "pref": "15",
        "kmFromPrev": 4.1
      },
      {
        "id": "jre_tagami",
        "name": "田上",
        "kana": "たがみ",
        "pref": "15",
        "kmFromPrev": 3.2
      },
      {
        "id": "jre_yashiroda",
        "name": "矢代田",
        "kana": "やしろだ",
        "pref": "15",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_furutsu",
        "name": "古津",
        "kana": "ふるつ",
        "pref": "15",
        "kmFromPrev": 3.1
      },
      {
        "id": "jre_niitsu",
        "name": "新津",
        "kana": "にいつ",
        "pref": "15",
        "kmFromPrev": 3.2,
        "hub": 1
      },
      {
        "id": "jre_satsukino",
        "name": "さつき野",
        "kana": "さつきの",
        "pref": "15",
        "kmFromPrev": 1.5
      },
      {
        "id": "jre_ogikawa",
        "name": "荻川",
        "kana": "おぎかわ",
        "pref": "15",
        "kmFromPrev": 2.3
      },
      {
        "id": "jre_kameda",
        "name": "亀田",
        "kana": "かめだ",
        "pref": "15",
        "kmFromPrev": 4.9
      },
      {
        "id": "jre_echigoishiyama",
        "name": "越後石山",
        "kana": "えちごいしやま",
        "pref": "15",
        "kmFromPrev": 2.4
      },
      {
        "id": "jre_niigata",
        "name": "新潟",
        "kana": "にいがた",
        "pref": "15",
        "kmFromPrev": 4.1,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "越後線（柏崎〜新潟）",
    "mlitLines": [
      "越後線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "NIIGATA",
    "stations": [
      {
        "id": "jre_kashiwazaki",
        "name": "柏崎",
        "kana": "かしわざき",
        "pref": "15",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_higashikashiwazaki",
        "name": "東柏崎",
        "kana": "ひがしかしわざき",
        "pref": "15",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nishinakadori",
        "name": "西中通",
        "kana": "にしなかどおり",
        "pref": "15",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_arahama",
        "name": "荒浜",
        "kana": "あらはま",
        "pref": "15",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kariwa",
        "name": "刈羽",
        "kana": "かりわ",
        "pref": "15",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nishiyama",
        "name": "西山",
        "kana": "にしやま",
        "pref": "15",
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_raihai",
        "name": "礼拝",
        "kana": "らいはい",
        "pref": "15",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ishiji",
        "name": "石地",
        "kana": "いしじ",
        "pref": "15",
        "kmFromPrev": 3.7,
        "pseudoKmFromPrev": 4.07,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_oginojo",
        "name": "小木ノ城",
        "kana": "おぎのじょう",
        "pref": "15",
        "kmFromPrev": 4,
        "pseudoKmFromPrev": 4.4,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_izumozaki",
        "name": "出雲崎",
        "kana": "いずもざき",
        "pref": "15",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_myohoji",
        "name": "妙法寺",
        "kana": "みょうほうじ",
        "pref": "15",
        "kmFromPrev": 4.6,
        "pseudoKmFromPrev": 5.06,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ojimaya",
        "name": "小島谷",
        "kana": "おじまや",
        "pref": "15",
        "kmFromPrev": 3,
        "pseudoKmFromPrev": 3.3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kirihara",
        "name": "桐原",
        "kana": "きりはら",
        "pref": "15",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_teradomari",
        "name": "寺泊",
        "kana": "てらどまり",
        "pref": "15",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_bunsui",
        "name": "分水",
        "kana": "ぶんすい",
        "pref": "15",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_aozu",
        "name": "粟生津",
        "kana": "あおうづ",
        "pref": "15",
        "kmFromPrev": 4.3,
        "pseudoKmFromPrev": 4.73,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_minamiyoshida",
        "name": "南吉田",
        "kana": "みなみよしだ",
        "pref": "15",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yoshida",
        "name": "吉田",
        "kana": "よしだ",
        "pref": "15",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2,
        "hub": 1
      },
      {
        "id": "jre_kitayoshida",
        "name": "北吉田",
        "kana": "きたよしだ",
        "pref": "15",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09
      },
      {
        "id": "jre_iwamuro",
        "name": "岩室",
        "kana": "いわむろ",
        "pref": "15",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31
      },
      {
        "id": "jre_maki",
        "name": "巻",
        "kana": "まき",
        "pref": "15",
        "kmFromPrev": 4,
        "pseudoKmFromPrev": 4.4,
        "hub": 1
      },
      {
        "id": "jre_echigosone",
        "name": "越後曽根",
        "kana": "えちごそね",
        "pref": "15",
        "kmFromPrev": 4.6,
        "pseudoKmFromPrev": 5.06
      },
      {
        "id": "jre_echigoakatsuka",
        "name": "越後赤塚",
        "kana": "えちごあかつか",
        "pref": "15",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75
      },
      {
        "id": "jre_uchinonishigaoka",
        "name": "内野西が丘",
        "kana": "うちのにしがおか",
        "pref": "15",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_uchino",
        "name": "内野",
        "kana": "うちの",
        "pref": "15",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76,
        "hub": 1
      },
      {
        "id": "jre_niigatadaigakumae",
        "name": "新潟大学前",
        "kana": "にいがただいがくまえ",
        "pref": "15",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2
      },
      {
        "id": "jre_terao",
        "name": "寺尾",
        "kana": "てらお",
        "pref": "15",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31
      },
      {
        "id": "jre_kobari",
        "name": "小針",
        "kana": "こばり",
        "pref": "15",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09
      },
      {
        "id": "jre_aoyama",
        "name": "青山",
        "kana": "あおやま",
        "pref": "15",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54
      },
      {
        "id": "jre_sekiya",
        "name": "関屋",
        "kana": "せきや",
        "pref": "15",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65
      },
      {
        "id": "jre_hakusan",
        "name": "白山",
        "kana": "はくさん",
        "pref": "15",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65,
        "hub": 1
      },
      {
        "id": "jre_kamitokoro",
        "name": "上所",
        "kana": "かみところ",
        "pref": "15",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76
      },
      {
        "id": "jre_niigata",
        "name": "新潟",
        "kana": "にいがた",
        "pref": "15",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "弥彦線（弥彦〜東三条）",
    "mlitLines": [
      "弥彦線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "NIIGATA",
    "stations": [
      {
        "id": "jre_yahiko",
        "name": "弥彦",
        "kana": "やひこ",
        "pref": "15",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_yahagi",
        "name": "矢作",
        "kana": "やはぎ",
        "pref": "15",
        "kmFromPrev": 2.3,
        "pseudoKmFromPrev": 2.53
      },
      {
        "id": "jre_yoshida",
        "name": "吉田",
        "kana": "よしだ",
        "pref": "15",
        "kmFromPrev": 2.6,
        "pseudoKmFromPrev": 2.86,
        "hub": 1
      },
      {
        "id": "jre_nishitsubame",
        "name": "西燕",
        "kana": "にしつばめ",
        "pref": "15",
        "kmFromPrev": 3.1,
        "pseudoKmFromPrev": 3.41
      },
      {
        "id": "jre_tsubame",
        "name": "燕",
        "kana": "つばめ",
        "pref": "15",
        "kmFromPrev": 2.3,
        "pseudoKmFromPrev": 2.53
      },
      {
        "id": "jre_tsubamesanjo",
        "name": "燕三条",
        "kana": "つばめさんじょう",
        "pref": "15",
        "kmFromPrev": 2.6,
        "pseudoKmFromPrev": 2.86,
        "hub": 1
      },
      {
        "id": "jre_kitasanjo",
        "name": "北三条",
        "kana": "きたさんじょう",
        "pref": "15",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75
      },
      {
        "id": "jre_higashisanjo",
        "name": "東三条",
        "kana": "ひがしさんじょう",
        "pref": "15",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "白新線（新潟〜新発田）",
    "mlitLines": [
      "白新線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "NIIGATA",
    "stations": [
      {
        "id": "jre_niigata",
        "name": "新潟",
        "kana": "にいがた",
        "pref": "15",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_higashiniigata",
        "name": "東新潟",
        "kana": "ひがしにいがた",
        "pref": "15",
        "kmFromPrev": 5
      },
      {
        "id": "jre_ogata",
        "name": "大形",
        "kana": "おおがた",
        "pref": "15",
        "kmFromPrev": 2
      },
      {
        "id": "jre_niizaki",
        "name": "新崎",
        "kana": "にいざき",
        "pref": "15",
        "kmFromPrev": 2.6
      },
      {
        "id": "jre_hayadori",
        "name": "早通",
        "kana": "はやどおり",
        "pref": "15",
        "kmFromPrev": 1.9
      },
      {
        "id": "jre_toyosaka",
        "name": "豊栄",
        "kana": "とよさか",
        "pref": "15",
        "kmFromPrev": 3.5,
        "hub": 1
      },
      {
        "id": "jre_kuroyama",
        "name": "黒山",
        "kana": "くろやま",
        "pref": "15",
        "kmFromPrev": 3
      },
      {
        "id": "jre_sasaki",
        "name": "佐々木",
        "kana": "ささき",
        "pref": "15",
        "kmFromPrev": 3
      },
      {
        "id": "jre_nishishibata",
        "name": "西新発田",
        "kana": "にししばた",
        "pref": "15",
        "kmFromPrev": 3.3
      },
      {
        "id": "jre_shibata",
        "name": "新発田",
        "kana": "しばた",
        "pref": "15",
        "kmFromPrev": 3,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "羽越本線（新津〜府屋）",
    "mlitLines": [
      "羽越線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "NIIGATA",
    "stations": [
      {
        "id": "jre_niitsu",
        "name": "新津",
        "kana": "にいつ",
        "pref": "15",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_kyogase",
        "name": "京ヶ瀬",
        "kana": "きょうがせ",
        "pref": "15",
        "kmFromPrev": 6.1
      },
      {
        "id": "jre_suibara",
        "name": "水原",
        "kana": "すいばら",
        "pref": "15",
        "kmFromPrev": 4.1
      },
      {
        "id": "jre_kamiyama",
        "name": "神山",
        "kana": "かみやま",
        "pref": "15",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_tsukioka",
        "name": "月岡",
        "kana": "つきおか",
        "pref": "15",
        "kmFromPrev": 3.9
      },
      {
        "id": "jre_nakaura",
        "name": "中浦",
        "kana": "なかうら",
        "pref": "15",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_shibata",
        "name": "新発田",
        "kana": "しばた",
        "pref": "15",
        "kmFromPrev": 4.5,
        "hub": 1
      },
      {
        "id": "jre_kaji",
        "name": "加治",
        "kana": "かじ",
        "pref": "15",
        "kmFromPrev": 4.3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kanazuka",
        "name": "金塚",
        "kana": "かなづか",
        "pref": "15",
        "kmFromPrev": 5,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nakajo",
        "name": "中条",
        "kana": "なかじょう",
        "pref": "15",
        "kmFromPrev": 3.8,
        "hub": 1
      },
      {
        "id": "jre_hirakida",
        "name": "平木田",
        "kana": "ひらきだ",
        "pref": "15",
        "kmFromPrev": 5.6,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_sakamachi",
        "name": "坂町",
        "kana": "さかまち",
        "pref": "15",
        "kmFromPrev": 3.3,
        "hub": 1
      },
      {
        "id": "jre_hirabayashi",
        "name": "平林",
        "kana": "ひらばやし",
        "pref": "15",
        "kmFromPrev": 3.6,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_iwafunemachi",
        "name": "岩船町",
        "kana": "いわふねまち",
        "pref": "15",
        "kmFromPrev": 3.6,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_murakami",
        "name": "村上",
        "kana": "むらかみ",
        "pref": "15",
        "kmFromPrev": 4.2,
        "hub": 1
      },
      {
        "id": "jre_majima",
        "name": "間島",
        "kana": "まじま",
        "pref": "15",
        "kmFromPrev": 7.1,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_echigohayakawa",
        "name": "越後早川",
        "kana": "えちごはやかわ",
        "pref": "15",
        "kmFromPrev": 4.9,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_kuwagawa",
        "name": "桑川",
        "kana": "くわがわ",
        "pref": "15",
        "kmFromPrev": 6.9,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_imagawa",
        "name": "今川",
        "kana": "いまがわ",
        "pref": "15",
        "kmFromPrev": 4.3,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_echigokangawa",
        "name": "越後寒川",
        "kana": "えちごかんがわ",
        "pref": "15",
        "kmFromPrev": 4.9,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_gatsugi",
        "name": "勝木",
        "kana": "がつぎ",
        "pref": "15",
        "kmFromPrev": 5.3,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_fuya",
        "name": "府屋",
        "kana": "ふや",
        "pref": "15",
        "kmFromPrev": 3.1,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      }
    ]
  }
];
