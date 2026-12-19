import type { AreaLineDef } from './kanto_lines.ts';

export const TOHOKU_PHASE6B_JR_LINES: AreaLineDef[] = [
  {
    "lineName": "東北本線（仙台〜一ノ関）",
    "mlitLines": [
      "東北線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 93.3,
    "suicaArea": "SENDAI",
    "stations": [
      {
        "id": "jre_sendai",
        "name": "仙台",
        "kana": "せんだい",
        "pref": "04",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_higashisendai",
        "name": "東仙台",
        "kana": "ひがしせんだい",
        "pref": "04",
        "kmFromPrev": 4
      },
      {
        "id": "jre_iwakiri",
        "name": "岩切",
        "kana": "いわきり",
        "pref": "04",
        "kmFromPrev": 4.1,
        "hub": 1
      },
      {
        "id": "jre_rikuzensanno",
        "name": "陸前山王",
        "kana": "りくぜんさんのう",
        "pref": "04",
        "kmFromPrev": 2.3
      },
      {
        "id": "jre_kokufutagajo",
        "name": "国府多賀城",
        "kana": "こくふたがじょう",
        "pref": "04",
        "kmFromPrev": 1.3
      },
      {
        "id": "jre_shiogama",
        "name": "塩釜",
        "kana": "しおがま",
        "pref": "04",
        "kmFromPrev": 1.7,
        "hub": 1
      },
      {
        "id": "jre_matsushima",
        "name": "松島",
        "kana": "まつしま",
        "pref": "04",
        "kmFromPrev": 10
      },
      {
        "id": "jre_atago",
        "name": "愛宕",
        "kana": "あたご",
        "pref": "04",
        "kmFromPrev": 2
      },
      {
        "id": "jre_shinainuma",
        "name": "品井沼",
        "kana": "しないぬま",
        "pref": "04",
        "kmFromPrev": 4.4
      },
      {
        "id": "jre_kashimadai",
        "name": "鹿島台",
        "kana": "かしまだい",
        "pref": "04",
        "kmFromPrev": 5
      },
      {
        "id": "jre_matsuyamamachi",
        "name": "松山町",
        "kana": "まつやままち",
        "pref": "04",
        "kmFromPrev": 4.9
      },
      {
        "id": "jre_kogota",
        "name": "小牛田",
        "kana": "こごた",
        "pref": "04",
        "kmFromPrev": 3.5,
        "hub": 1
      },
      {
        "id": "jre_tajiri",
        "name": "田尻",
        "kana": "たじり",
        "pref": "04",
        "kmFromPrev": 6.1,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_semine",
        "name": "瀬峰",
        "kana": "せみね",
        "pref": "04",
        "kmFromPrev": 6.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_umegasawa",
        "name": "梅ヶ沢",
        "kana": "うめがさわ",
        "pref": "04",
        "kmFromPrev": 3.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_nitta",
        "name": "新田",
        "kana": "にった",
        "pref": "04",
        "kmFromPrev": 4.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ishikoshi",
        "name": "石越",
        "kana": "いしこし",
        "pref": "04",
        "kmFromPrev": 7.3,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yushima",
        "name": "油島",
        "kana": "ゆしま",
        "pref": "03",
        "kmFromPrev": 3.5,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_hanaizumi",
        "name": "花泉",
        "kana": "はないずみ",
        "pref": "03",
        "kmFromPrev": 4.2,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_shimizuhara",
        "name": "清水原",
        "kana": "しみずはら",
        "pref": "03",
        "kmFromPrev": 3.2,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_arikabe",
        "name": "有壁",
        "kana": "ありかべ",
        "pref": "04",
        "kmFromPrev": 3.4,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_ichinoseki",
        "name": "一ノ関",
        "kana": "いちのせき",
        "pref": "03",
        "kmFromPrev": 7.3,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ]
      }
    ]
  },
  {
    "lineName": "東北本線・利府支線（岩切〜利府）",
    "mlitLines": [
      "東北線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 4.2,
    "suicaArea": "SENDAI",
    "stations": [
      {
        "id": "jre_iwakiri",
        "name": "岩切",
        "kana": "いわきり",
        "pref": "04",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_shinrifu",
        "name": "新利府",
        "kana": "しんりふ",
        "pref": "04",
        "kmFromPrev": 2.5
      },
      {
        "id": "jre_rifu",
        "name": "利府",
        "kana": "りふ",
        "pref": "04",
        "kmFromPrev": 1.7
      }
    ]
  },
  {
    "lineName": "東北本線・仙石線接続線（松島〜高城町）",
    "mlitLines": [
      "東北線",
      "仙石線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 0.3,
    "suicaArea": "SENDAI",
    "stations": [
      {
        "id": "jre_matsushima",
        "name": "松島",
        "kana": "まつしま",
        "pref": "04",
        "kmFromPrev": 0
      },
      {
        "id": "jre_takagimachi",
        "name": "高城町",
        "kana": "たかぎまち",
        "pref": "04",
        "kmFromPrev": 0.3,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "仙山線（仙台〜羽前千歳）",
    "mlitLines": [
      "仙山線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 58,
    "suicaArea": "SENDAI",
    "stations": [
      {
        "id": "jre_sendai",
        "name": "仙台",
        "kana": "せんだい",
        "pref": "04",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_toshogu",
        "name": "東照宮",
        "kana": "とうしょうぐう",
        "pref": "04",
        "kmFromPrev": 3.2
      },
      {
        "id": "jre_kitasendai",
        "name": "北仙台",
        "kana": "きたせんだい",
        "pref": "04",
        "kmFromPrev": 1.6,
        "hub": 1
      },
      {
        "id": "jre_kitayama",
        "name": "北山",
        "kana": "きたやま",
        "pref": "04",
        "kmFromPrev": 1.7
      },
      {
        "id": "jre_tohokufukushidaimae",
        "name": "東北福祉大前",
        "kana": "とうほくふくしだいまえ",
        "pref": "04",
        "kmFromPrev": 1
      },
      {
        "id": "jre_kunimi",
        "name": "国見",
        "kana": "くにみ",
        "pref": "04",
        "kmFromPrev": 1.1
      },
      {
        "id": "jre_kuzuoka",
        "name": "葛岡",
        "kana": "くずおか",
        "pref": "04",
        "kmFromPrev": 1.5
      },
      {
        "id": "jre_rikuzenochiai",
        "name": "陸前落合",
        "kana": "りくぜんおちあい",
        "pref": "04",
        "kmFromPrev": 2.6
      },
      {
        "id": "jre_ayashi",
        "name": "愛子",
        "kana": "あやし",
        "pref": "04",
        "kmFromPrev": 2.5,
        "hub": 1
      },
      {
        "id": "jre_rikuzenshirasawa",
        "name": "陸前白沢",
        "kana": "りくぜんしらさわ",
        "pref": "04",
        "kmFromPrev": 5.4,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_kumagane",
        "name": "熊ヶ根",
        "kana": "くまがね",
        "pref": "04",
        "kmFromPrev": 3.1,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_sakunami",
        "name": "作並",
        "kana": "さくなみ",
        "pref": "04",
        "kmFromPrev": 5,
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_okunikkawa",
        "name": "奥新川",
        "kana": "おくにっかわ",
        "pref": "04",
        "kmFromPrev": 5.1,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_omoshiroyamakogen",
        "name": "面白山高原",
        "kana": "おもしろやまこうげん",
        "pref": "06",
        "kmFromPrev": 8.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_yamadera",
        "name": "山寺",
        "kana": "やまでら",
        "pref": "06",
        "kmFromPrev": 6.2,
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_takase",
        "name": "高瀬",
        "kana": "たかせ",
        "pref": "06",
        "kmFromPrev": 3.7,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_tateyama_yamagata",
        "name": "楯山",
        "kana": "たてやま",
        "pref": "06",
        "kmFromPrev": 2.5,
        "suicaAreas": [
          "NONE"
        ]
      },
      {
        "id": "jre_uzenchitose",
        "name": "羽前千歳",
        "kana": "うぜんちとせ",
        "pref": "06",
        "kmFromPrev": 3.1,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ]
      }
    ]
  },
  {
    "lineName": "仙石線（あおば通〜石巻）",
    "mlitLines": [
      "仙石線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 49,
    "suicaArea": "SENDAI",
    "stations": [
      {
        "id": "jre_aobadori",
        "name": "あおば通",
        "kana": "あおばどおり",
        "pref": "04",
        "kmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_sendai",
        "name": "仙台",
        "kana": "せんだい",
        "pref": "04",
        "kmFromPrev": 0.5,
        "hub": 1
      },
      {
        "id": "jre_tsutsujigaoka",
        "name": "榴ヶ岡",
        "kana": "つつじがおか",
        "pref": "04",
        "kmFromPrev": 0.8
      },
      {
        "id": "jre_miyaginohara",
        "name": "宮城野原",
        "kana": "みやぎのはら",
        "pref": "04",
        "kmFromPrev": 1.1
      },
      {
        "id": "jre_rikuzenharanomachi",
        "name": "陸前原ノ町",
        "kana": "りくぜんはらのまち",
        "pref": "04",
        "kmFromPrev": 0.8
      },
      {
        "id": "jre_nigatake",
        "name": "苦竹",
        "kana": "にがたけ",
        "pref": "04",
        "kmFromPrev": 0.8
      },
      {
        "id": "jre_kozurushinden",
        "name": "小鶴新田",
        "kana": "こづるしんでん",
        "pref": "04",
        "kmFromPrev": 1.6
      },
      {
        "id": "jre_fukudamachi",
        "name": "福田町",
        "kana": "ふくだまち",
        "pref": "04",
        "kmFromPrev": 2.1
      },
      {
        "id": "jre_rikuzentakasago",
        "name": "陸前高砂",
        "kana": "りくぜんたかさご",
        "pref": "04",
        "kmFromPrev": 0.9
      },
      {
        "id": "jre_nakanosakae",
        "name": "中野栄",
        "kana": "なかのさかえ",
        "pref": "04",
        "kmFromPrev": 1.7
      },
      {
        "id": "jre_tagajo",
        "name": "多賀城",
        "kana": "たがじょう",
        "pref": "04",
        "kmFromPrev": 2.3,
        "hub": 1
      },
      {
        "id": "jre_geba",
        "name": "下馬",
        "kana": "げば",
        "pref": "04",
        "kmFromPrev": 1.8
      },
      {
        "id": "jre_nishishiogama",
        "name": "西塩釜",
        "kana": "にししおがま",
        "pref": "04",
        "kmFromPrev": 0.8
      },
      {
        "id": "jre_honshiogama",
        "name": "本塩釜",
        "kana": "ほんしおがま",
        "pref": "04",
        "kmFromPrev": 0.8,
        "hub": 1
      },
      {
        "id": "jre_higashishiogama",
        "name": "東塩釜",
        "kana": "ひがししおがま",
        "pref": "04",
        "kmFromPrev": 1.2
      },
      {
        "id": "jre_rikuzenhamada",
        "name": "陸前浜田",
        "kana": "りくぜんはまだ",
        "pref": "04",
        "kmFromPrev": 3.1
      },
      {
        "id": "jre_matsushimakaigan",
        "name": "松島海岸",
        "kana": "まつしまかいがん",
        "pref": "04",
        "kmFromPrev": 2.9,
        "hub": 1
      },
      {
        "id": "jre_takagimachi",
        "name": "高城町",
        "kana": "たかぎまち",
        "pref": "04",
        "kmFromPrev": 2.3,
        "hub": 1
      },
      {
        "id": "jre_tetaru",
        "name": "手樽",
        "kana": "てたる",
        "pref": "04",
        "kmFromPrev": 1.8
      },
      {
        "id": "jre_rikuzentomiyama",
        "name": "陸前富山",
        "kana": "りくぜんとみやま",
        "pref": "04",
        "kmFromPrev": 1.3
      },
      {
        "id": "jre_rikuzenotsuka",
        "name": "陸前大塚",
        "kana": "りくぜんおおつか",
        "pref": "04",
        "kmFromPrev": 2.2
      },
      {
        "id": "jre_tona",
        "name": "東名",
        "kana": "とうな",
        "pref": "04",
        "kmFromPrev": 1.4
      },
      {
        "id": "jre_nobiru",
        "name": "野蒜",
        "kana": "のびる",
        "pref": "04",
        "kmFromPrev": 1.2
      },
      {
        "id": "jre_rikuzenono",
        "name": "陸前小野",
        "kana": "りくぜんおの",
        "pref": "04",
        "kmFromPrev": 2.6
      },
      {
        "id": "jre_kazuma",
        "name": "鹿妻",
        "kana": "かづま",
        "pref": "04",
        "kmFromPrev": 1.6
      },
      {
        "id": "jre_yamoto",
        "name": "矢本",
        "kana": "やもと",
        "pref": "04",
        "kmFromPrev": 2.6,
        "hub": 1
      },
      {
        "id": "jre_higashiyamoto",
        "name": "東矢本",
        "kana": "ひがしやもと",
        "pref": "04",
        "kmFromPrev": 1.4
      },
      {
        "id": "jre_rikuzenakai",
        "name": "陸前赤井",
        "kana": "りくぜんあかい",
        "pref": "04",
        "kmFromPrev": 1.5
      },
      {
        "id": "jre_ishinomakiayumino",
        "name": "石巻あゆみ野",
        "kana": "いしのまきあゆみの",
        "pref": "04",
        "kmFromPrev": 2.1
      },
      {
        "id": "jre_hebita",
        "name": "蛇田",
        "kana": "へびた",
        "pref": "04",
        "kmFromPrev": 1.4
      },
      {
        "id": "jre_rikuzenyamashita",
        "name": "陸前山下",
        "kana": "りくぜんやました",
        "pref": "04",
        "kmFromPrev": 1
      },
      {
        "id": "jre_ishinomaki",
        "name": "石巻",
        "kana": "いしのまき",
        "pref": "04",
        "kmFromPrev": 1.4,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "石巻線（小牛田〜女川）",
    "mlitLines": [
      "石巻線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 44.7,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_kogota",
        "name": "小牛田",
        "kana": "こごた",
        "pref": "04",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_kamiwakuya",
        "name": "上涌谷",
        "kana": "かみわくや",
        "pref": "04",
        "kmFromPrev": 3.5,
        "pseudoKmFromPrev": 3.85,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_wakuya",
        "name": "涌谷",
        "kana": "わくや",
        "pref": "04",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_maeyachi",
        "name": "前谷地",
        "kana": "まえやち",
        "pref": "04",
        "kmFromPrev": 6.6,
        "pseudoKmFromPrev": 7.26,
        "hub": 1,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_kakeyama",
        "name": "佳景山",
        "kana": "かけやま",
        "pref": "04",
        "kmFromPrev": 4.3,
        "pseudoKmFromPrev": 4.73,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_kanomata",
        "name": "鹿又",
        "kana": "かのまた",
        "pref": "04",
        "kmFromPrev": 4.1,
        "pseudoKmFromPrev": 4.51,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_sobanokami",
        "name": "曽波神",
        "kana": "そばのかみ",
        "pref": "04",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_ishinomaki",
        "name": "石巻",
        "kana": "いしのまき",
        "pref": "04",
        "kmFromPrev": 4.2,
        "pseudoKmFromPrev": 4.62,
        "hub": 1,
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_rikuzeninai",
        "name": "陸前稲井",
        "kana": "りくぜんいない",
        "pref": "04",
        "kmFromPrev": 3,
        "pseudoKmFromPrev": 3.3
      },
      {
        "id": "jre_watanoha",
        "name": "渡波",
        "kana": "わたのは",
        "pref": "04",
        "kmFromPrev": 5,
        "pseudoKmFromPrev": 5.5
      },
      {
        "id": "jre_mangokuura",
        "name": "万石浦",
        "kana": "まんごくうら",
        "pref": "04",
        "kmFromPrev": 1.1,
        "pseudoKmFromPrev": 1.21
      },
      {
        "id": "jre_sawada",
        "name": "沢田",
        "kana": "さわだ",
        "pref": "04",
        "kmFromPrev": 1.3,
        "pseudoKmFromPrev": 1.43
      },
      {
        "id": "jre_urashuku",
        "name": "浦宿",
        "kana": "うらしゅく",
        "pref": "04",
        "kmFromPrev": 4.1,
        "pseudoKmFromPrev": 4.51
      },
      {
        "id": "jre_onagawa",
        "name": "女川",
        "kana": "おながわ",
        "pref": "04",
        "kmFromPrev": 2.3,
        "pseudoKmFromPrev": 2.53,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "気仙沼線（前谷地〜柳津）",
    "mlitLines": [
      "気仙沼線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 17.5,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_maeyachi",
        "name": "前谷地",
        "kana": "まえやち",
        "pref": "04",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_wabuchi",
        "name": "和渕",
        "kana": "わぶち",
        "pref": "04",
        "kmFromPrev": 3.2,
        "pseudoKmFromPrev": 3.52
      },
      {
        "id": "jre_nonodake",
        "name": "のの岳",
        "kana": "ののだけ",
        "pref": "04",
        "kmFromPrev": 3,
        "pseudoKmFromPrev": 3.3
      },
      {
        "id": "jre_rikuzentoyosato",
        "name": "陸前豊里",
        "kana": "りくぜんとよさと",
        "pref": "04",
        "kmFromPrev": 4.1,
        "pseudoKmFromPrev": 4.51
      },
      {
        "id": "jre_mitakedo",
        "name": "御岳堂",
        "kana": "みたけどう",
        "pref": "04",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63
      },
      {
        "id": "jre_yanaizu",
        "name": "柳津",
        "kana": "やないづ",
        "pref": "04",
        "kmFromPrev": 3.9,
        "pseudoKmFromPrev": 4.29
      }
    ]
  }
];
