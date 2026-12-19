import type { AreaLineDef } from './kanto_lines.ts';

export const NAGANO_PHASE5A_JR_LINES: AreaLineDef[] = [
  {
    "lineName": "中央本線（小淵沢〜塩尻）",
    "mlitLines": [
      "中央線",
      "篠ノ井線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_kobuchizawa",
        "name": "小淵沢",
        "kana": "こぶちざわ",
        "pref": "19",
        "hub": 1,
        "kmFromPrev": 0
      },
      {
        "id": "jre_shinanosakai",
        "name": "信濃境",
        "kana": "しなのさかい",
        "pref": "20",
        "kmFromPrev": 4.5
      },
      {
        "id": "jre_fujimi",
        "name": "富士見",
        "kana": "ふじみ",
        "pref": "20",
        "kmFromPrev": 4.7
      },
      {
        "id": "jre_suzurannosato",
        "name": "すずらんの里",
        "kana": "すずらんのさと",
        "pref": "20",
        "kmFromPrev": 3.2
      },
      {
        "id": "jre_aoyagi",
        "name": "青柳",
        "kana": "あおやぎ",
        "pref": "20",
        "kmFromPrev": 1.9
      },
      {
        "id": "jre_chino",
        "name": "茅野",
        "kana": "ちの",
        "pref": "20",
        "kmFromPrev": 7.2,
        "hub": 1
      },
      {
        "id": "jre_kamisuwa",
        "name": "上諏訪",
        "kana": "かみすわ",
        "pref": "20",
        "kmFromPrev": 6.7,
        "hub": 1
      },
      {
        "id": "jre_shimosuwa",
        "name": "下諏訪",
        "kana": "しもすわ",
        "pref": "20",
        "kmFromPrev": 4.4
      },
      {
        "id": "jre_okaya",
        "name": "岡谷",
        "kana": "おかや",
        "pref": "20",
        "kmFromPrev": 4.1,
        "hub": 1
      },
      {
        "id": "jre_midoriko",
        "name": "みどり湖",
        "kana": "みどりこ",
        "pref": "20",
        "kmFromPrev": 7.8
      },
      {
        "id": "jre_shiojiri",
        "name": "塩尻",
        "kana": "しおじり",
        "pref": "20",
        "kmFromPrev": 3.9,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "中央本線・辰野支線（岡谷〜辰野〜塩尻）",
    "mlitLines": [
      "中央線",
      "篠ノ井線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_okaya",
        "name": "岡谷",
        "kana": "おかや",
        "pref": "20",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_kawagishi",
        "name": "川岸",
        "kana": "かわぎし",
        "pref": "20",
        "kmFromPrev": 3.5,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_tatsuno",
        "name": "辰野",
        "kana": "たつの",
        "pref": "20",
        "kmFromPrev": 6,
        "hub": 1,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shinanokawashima",
        "name": "信濃川島",
        "kana": "しなのかわしま",
        "pref": "20",
        "kmFromPrev": 4.3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ono",
        "name": "小野",
        "kana": "おの",
        "pref": "20",
        "kmFromPrev": 4,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shiojiri",
        "name": "塩尻",
        "kana": "しおじり",
        "pref": "20",
        "kmFromPrev": 9.9,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "小海線（清里〜小諸）",
    "mlitLines": [
      "小海線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_kiyosato",
        "name": "清里",
        "kana": "きよさと",
        "pref": "19",
        "hub": 1,
        "kmFromPrev": 0,
        "suicaAreas": [
          "CAPITAL"
        ]
      },
      {
        "id": "jre_nobeyama",
        "name": "野辺山",
        "kana": "のべやま",
        "pref": "20",
        "kmFromPrev": 5.9,
        "pseudoKmFromPrev": 6.49,
        "suicaAreas": [
          "CAPITAL"
        ],
        "suicaAreaFromPrev": "CAPITAL"
      },
      {
        "id": "jre_shinanokawakami",
        "name": "信濃川上",
        "kana": "しなのかわかみ",
        "pref": "20",
        "kmFromPrev": 8.1,
        "pseudoKmFromPrev": 8.91
      },
      {
        "id": "jre_sakuhirose",
        "name": "佐久広瀬",
        "kana": "さくひろせ",
        "pref": "20",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74
      },
      {
        "id": "jre_sakuuminokuchi",
        "name": "佐久海ノ口",
        "kana": "さくうみのくち",
        "pref": "20",
        "kmFromPrev": 4.8,
        "pseudoKmFromPrev": 5.28
      },
      {
        "id": "jre_umijiri",
        "name": "海尻",
        "kana": "うみじり",
        "pref": "20",
        "kmFromPrev": 2.4,
        "pseudoKmFromPrev": 2.64
      },
      {
        "id": "jre_matsubarako",
        "name": "松原湖",
        "kana": "まつばらこ",
        "pref": "20",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97
      },
      {
        "id": "jre_koumi",
        "name": "小海",
        "kana": "こうみ",
        "pref": "20",
        "kmFromPrev": 3.5,
        "pseudoKmFromPrev": 3.85
      },
      {
        "id": "jre_managashi",
        "name": "馬流",
        "kana": "まながし",
        "pref": "20",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76
      },
      {
        "id": "jre_takaiwa",
        "name": "高岩",
        "kana": "たかいわ",
        "pref": "20",
        "kmFromPrev": 1.8,
        "pseudoKmFromPrev": 1.98
      },
      {
        "id": "jre_yachiho",
        "name": "八千穂",
        "kana": "やちほ",
        "pref": "20",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42
      },
      {
        "id": "jre_kaize",
        "name": "海瀬",
        "kana": "かいぜ",
        "pref": "20",
        "kmFromPrev": 2.6,
        "pseudoKmFromPrev": 2.86
      },
      {
        "id": "jre_haguroshita",
        "name": "羽黒下",
        "kana": "はぐろした",
        "pref": "20",
        "kmFromPrev": 1.3,
        "pseudoKmFromPrev": 1.43
      },
      {
        "id": "jre_aonuma",
        "name": "青沼",
        "kana": "あおぬま",
        "pref": "20",
        "kmFromPrev": 1.7,
        "pseudoKmFromPrev": 1.87
      },
      {
        "id": "jre_usuda",
        "name": "臼田",
        "kana": "うすだ",
        "pref": "20",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54
      },
      {
        "id": "jre_tatsuokajo",
        "name": "龍岡城",
        "kana": "たつおかじょう",
        "pref": "20",
        "kmFromPrev": 1.2,
        "pseudoKmFromPrev": 1.32
      },
      {
        "id": "jre_otabe",
        "name": "太田部",
        "kana": "おおたべ",
        "pref": "20",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2
      },
      {
        "id": "jre_nakagomi",
        "name": "中込",
        "kana": "なかごみ",
        "pref": "20",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54,
        "hub": 1
      },
      {
        "id": "jre_namedzu",
        "name": "滑津",
        "kana": "なめづ",
        "pref": "20",
        "kmFromPrev": 1,
        "pseudoKmFromPrev": 1.1
      },
      {
        "id": "jre_kitanakagomi",
        "name": "北中込",
        "kana": "きたなかごみ",
        "pref": "20",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09
      },
      {
        "id": "jre_iwamurada",
        "name": "岩村田",
        "kana": "いわむらだ",
        "pref": "20",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42
      },
      {
        "id": "jre_sakudaira",
        "name": "佐久平",
        "kana": "さくだいら",
        "pref": "20",
        "kmFromPrev": 0.9,
        "pseudoKmFromPrev": 0.99,
        "hub": 1
      },
      {
        "id": "jre_nakasato",
        "name": "中佐都",
        "kana": "なかさと",
        "pref": "20",
        "kmFromPrev": 0.9,
        "pseudoKmFromPrev": 0.99
      },
      {
        "id": "jre_misato_nagano",
        "name": "美里",
        "kana": "みさと",
        "pref": "20",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54
      },
      {
        "id": "jre_mitsuoka",
        "name": "三岡",
        "kana": "みつおか",
        "pref": "20",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65
      },
      {
        "id": "jre_otome",
        "name": "乙女",
        "kana": "おとめ",
        "pref": "20",
        "kmFromPrev": 1.1,
        "pseudoKmFromPrev": 1.21
      },
      {
        "id": "jre_higashikomoro",
        "name": "東小諸",
        "kana": "ひがしこもろ",
        "pref": "20",
        "kmFromPrev": 1,
        "pseudoKmFromPrev": 1.1
      },
      {
        "id": "jre_komoro",
        "name": "小諸",
        "kana": "こもろ",
        "pref": "20",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "篠ノ井線（塩尻〜篠ノ井）",
    "mlitLines": [
      "篠ノ井線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_shiojiri",
        "name": "塩尻",
        "kana": "しおじり",
        "pref": "20",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_hirooka",
        "name": "広丘",
        "kana": "ひろおか",
        "pref": "20",
        "kmFromPrev": 3.8
      },
      {
        "id": "jre_murai",
        "name": "村井",
        "kana": "むらい",
        "pref": "20",
        "kmFromPrev": 3
      },
      {
        "id": "jre_hirata",
        "name": "平田",
        "kana": "ひらた",
        "pref": "20",
        "kmFromPrev": 2
      },
      {
        "id": "jre_minamimatsumoto",
        "name": "南松本",
        "kana": "みなみまつもと",
        "pref": "20",
        "kmFromPrev": 2.1
      },
      {
        "id": "jre_matsumoto",
        "name": "松本",
        "kana": "まつもと",
        "pref": "20",
        "kmFromPrev": 2.4,
        "hub": 1
      },
      {
        "id": "jre_tazawa",
        "name": "田沢",
        "kana": "たざわ",
        "pref": "20",
        "kmFromPrev": 8.3
      },
      {
        "id": "jre_akashina",
        "name": "明科",
        "kana": "あかしな",
        "pref": "20",
        "kmFromPrev": 6.6
      },
      {
        "id": "jre_saijo",
        "name": "西条",
        "kana": "にしじょう",
        "pref": "20",
        "kmFromPrev": 9
      },
      {
        "id": "jre_sakakita",
        "name": "坂北",
        "kana": "さかきた",
        "pref": "20",
        "kmFromPrev": 3.7
      },
      {
        "id": "jre_hijirikogen",
        "name": "聖高原",
        "kana": "ひじりこうげん",
        "pref": "20",
        "kmFromPrev": 4.1
      },
      {
        "id": "jre_kamuriki",
        "name": "冠着",
        "kana": "かむりき",
        "pref": "20",
        "kmFromPrev": 3.3
      },
      {
        "id": "jre_obasute",
        "name": "姨捨",
        "kana": "おばすて",
        "pref": "20",
        "kmFromPrev": 5.9
      },
      {
        "id": "jre_inariyama",
        "name": "稲荷山",
        "kana": "いなりやま",
        "pref": "20",
        "kmFromPrev": 8.7
      },
      {
        "id": "jre_shinonoi",
        "name": "篠ノ井",
        "kana": "しののい",
        "pref": "20",
        "kmFromPrev": 3.8,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "信越本線（篠ノ井〜長野）",
    "mlitLines": [
      "信越線"
    ],
    "lineCategory": "KANSEN",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_shinonoi",
        "name": "篠ノ井",
        "kana": "しののい",
        "pref": "20",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_imai",
        "name": "今井",
        "kana": "いまい",
        "pref": "20",
        "kmFromPrev": 2.1
      },
      {
        "id": "jre_kawanakajima",
        "name": "川中島",
        "kana": "かわなかじま",
        "pref": "20",
        "kmFromPrev": 2.2
      },
      {
        "id": "jre_amori",
        "name": "安茂里",
        "kana": "あもり",
        "pref": "20",
        "kmFromPrev": 2.1
      },
      {
        "id": "jre_nagano",
        "name": "長野",
        "kana": "ながの",
        "pref": "20",
        "kmFromPrev": 2.9,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "大糸線（松本〜南小谷）",
    "mlitLines": [
      "大糸線"
    ],
    "lineCategory": "CHIHOU",
    "suicaArea": "CAPITAL",
    "stations": [
      {
        "id": "jre_matsumoto",
        "name": "松本",
        "kana": "まつもと",
        "pref": "20",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_kitamatsumoto",
        "name": "北松本",
        "kana": "きたまつもと",
        "pref": "20",
        "kmFromPrev": 0.7,
        "pseudoKmFromPrev": 0.77
      },
      {
        "id": "jre_shimauchi",
        "name": "島内",
        "kana": "しまうち",
        "pref": "20",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09
      },
      {
        "id": "jre_shimatakamatsu",
        "name": "島高松",
        "kana": "しまたかまつ",
        "pref": "20",
        "kmFromPrev": 1.2,
        "pseudoKmFromPrev": 1.32
      },
      {
        "id": "jre_azusabashi",
        "name": "梓橋",
        "kana": "あずさばし",
        "pref": "20",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54
      },
      {
        "id": "jre_hitoichiba",
        "name": "一日市場",
        "kana": "ひといちば",
        "pref": "20",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76
      },
      {
        "id": "jre_nakagaya",
        "name": "中萱",
        "kana": "なかがや",
        "pref": "20",
        "kmFromPrev": 1.6,
        "pseudoKmFromPrev": 1.76
      },
      {
        "id": "jre_minamitoyoshina",
        "name": "南豊科",
        "kana": "みなみとよしな",
        "pref": "20",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2
      },
      {
        "id": "jre_toyoshina",
        "name": "豊科",
        "kana": "とよしな",
        "pref": "20",
        "kmFromPrev": 1,
        "pseudoKmFromPrev": 1.1,
        "hub": 1
      },
      {
        "id": "jre_hakuyacho",
        "name": "柏矢町",
        "kana": "はくやちょう",
        "pref": "20",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_hotaka",
        "name": "穂高",
        "kana": "ほたか",
        "pref": "20",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2,
        "hub": 1
      },
      {
        "id": "jre_ariake",
        "name": "有明",
        "kana": "ありあけ",
        "pref": "20",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_azumioiwake",
        "name": "安曇追分",
        "kana": "あずみおいわけ",
        "pref": "20",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hosono",
        "name": "細野",
        "kana": "ほその",
        "pref": "20",
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kitahosono",
        "name": "北細野",
        "kana": "きたほその",
        "pref": "20",
        "kmFromPrev": 1,
        "pseudoKmFromPrev": 1.1,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shinanomatsukawa",
        "name": "信濃松川",
        "kana": "しなのまつかわ",
        "pref": "20",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_azumikutsukake",
        "name": "安曇沓掛",
        "kana": "あずみくつかけ",
        "pref": "20",
        "kmFromPrev": 2.6,
        "pseudoKmFromPrev": 2.86,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shinanotokiwa",
        "name": "信濃常盤",
        "kana": "しなのときわ",
        "pref": "20",
        "kmFromPrev": 2.3,
        "pseudoKmFromPrev": 2.53,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_minamiomachi",
        "name": "南大町",
        "kana": "みなみおおまち",
        "pref": "20",
        "kmFromPrev": 3.1,
        "pseudoKmFromPrev": 3.41,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shinanoomachi",
        "name": "信濃大町",
        "kana": "しなのおおまち",
        "pref": "20",
        "kmFromPrev": 1.1,
        "pseudoKmFromPrev": 1.21,
        "hub": 1
      },
      {
        "id": "jre_kitaomachi",
        "name": "北大町",
        "kana": "きたおおまち",
        "pref": "20",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shinanokizaki",
        "name": "信濃木崎",
        "kana": "しなのきざき",
        "pref": "20",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_inao",
        "name": "稲尾",
        "kana": "いなお",
        "pref": "20",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_uminokuchi",
        "name": "海ノ口",
        "kana": "うみのくち",
        "pref": "20",
        "kmFromPrev": 1.3,
        "pseudoKmFromPrev": 1.43,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yanaba",
        "name": "簗場",
        "kana": "やなば",
        "pref": "20",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_minamikamishiro",
        "name": "南神城",
        "kana": "みなみかみしろ",
        "pref": "20",
        "kmFromPrev": 6.5,
        "pseudoKmFromPrev": 7.15,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kamishiro",
        "name": "神城",
        "kana": "かみしろ",
        "pref": "20",
        "kmFromPrev": 2.4,
        "pseudoKmFromPrev": 2.64,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_iimori",
        "name": "飯森",
        "kana": "いいもり",
        "pref": "20",
        "kmFromPrev": 1.5,
        "pseudoKmFromPrev": 1.65,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hakuba",
        "name": "白馬",
        "kana": "はくば",
        "pref": "20",
        "kmFromPrev": 3,
        "pseudoKmFromPrev": 3.3,
        "hub": 1
      },
      {
        "id": "jre_shinanomoriue",
        "name": "信濃森上",
        "kana": "しなのもりうえ",
        "pref": "20",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_hakubaoike",
        "name": "白馬大池",
        "kana": "はくばおおいけ",
        "pref": "20",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_chikuni",
        "name": "千国",
        "kana": "ちくに",
        "pref": "20",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_minamiotari",
        "name": "南小谷",
        "kana": "みなみおたり",
        "pref": "20",
        "kmFromPrev": 1.4,
        "pseudoKmFromPrev": 1.54,
        "hub": 1,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      }
    ]
  }
];
