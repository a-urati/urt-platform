import type { AreaLineDef } from './kanto_lines.ts';

export const TOHOKU_PHASE7A_JR_LINES: AreaLineDef[] = [
  {
    "lineName": "東北本線（一ノ関〜盛岡）",
    "mlitLines": [
      "東北線"
    ],
    "lineCategory": "KANSEN",
    "expectedTotalKm": 90.2,
    "suicaArea": "MORIOKA",
    "stations": [
      {
        "id": "jre_ichinoseki",
        "name": "一ノ関",
        "kana": "いちのせき",
        "pref": "03",
        "kmFromPrev": 0,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ]
      },
      {
        "id": "jre_yamanome",
        "name": "山ノ目",
        "kana": "やまのめ",
        "pref": "03",
        "kmFromPrev": 2.9,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_hiraizumi",
        "name": "平泉",
        "kana": "ひらいずみ",
        "pref": "03",
        "kmFromPrev": 4.3,
        "hub": 1,
        "suicaAreas": [
          "SENDAI"
        ],
        "suicaAreaFromPrev": "SENDAI"
      },
      {
        "id": "jre_maesawa",
        "name": "前沢",
        "kana": "まえさわ",
        "pref": "03",
        "kmFromPrev": 7.6,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_rikuchuorii",
        "name": "陸中折居",
        "kana": "りくちゅうおりい",
        "pref": "03",
        "kmFromPrev": 5.2,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_mizusawa",
        "name": "水沢",
        "kana": "みずさわ",
        "pref": "03",
        "kmFromPrev": 5,
        "hub": 1,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_kanegasaki",
        "name": "金ヶ崎",
        "kana": "かねがさき",
        "pref": "03",
        "kmFromPrev": 7.6,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_rokuhara",
        "name": "六原",
        "kana": "ろくはら",
        "pref": "03",
        "kmFromPrev": 3.4,
        "suicaAreas": [
          "NONE"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_kitakami",
        "name": "北上",
        "kana": "きたかみ",
        "pref": "03",
        "kmFromPrev": 6.4,
        "hub": 1,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "NONE"
      },
      {
        "id": "jre_murasakino",
        "name": "村崎野",
        "kana": "むらさきの",
        "pref": "03",
        "kmFromPrev": 4.7
      },
      {
        "id": "jre_hanamaki",
        "name": "花巻",
        "kana": "はなまき",
        "pref": "03",
        "kmFromPrev": 7.8,
        "hub": 1
      },
      {
        "id": "jre_hanamakikuko",
        "name": "花巻空港",
        "kana": "はなまきくうこう",
        "pref": "03",
        "kmFromPrev": 5.7
      },
      {
        "id": "jre_ishidoriya",
        "name": "石鳥谷",
        "kana": "いしどりや",
        "pref": "03",
        "kmFromPrev": 5.7
      },
      {
        "id": "jre_hizume",
        "name": "日詰",
        "kana": "ひづめ",
        "pref": "03",
        "kmFromPrev": 5.4
      },
      {
        "id": "jre_shiwachuo",
        "name": "紫波中央",
        "kana": "しわちゅうおう",
        "pref": "03",
        "kmFromPrev": 1.8
      },
      {
        "id": "jre_furudate",
        "name": "古館",
        "kana": "ふるだて",
        "pref": "03",
        "kmFromPrev": 2.9
      },
      {
        "id": "jre_yahaba",
        "name": "矢幅",
        "kana": "やはば",
        "pref": "03",
        "kmFromPrev": 3.6,
        "hub": 1
      },
      {
        "id": "jre_iwateiioka",
        "name": "岩手飯岡",
        "kana": "いわていいおか",
        "pref": "03",
        "kmFromPrev": 4.5
      },
      {
        "id": "jre_sembokucho",
        "name": "仙北町",
        "kana": "せんぼくちょう",
        "pref": "03",
        "kmFromPrev": 3.9
      },
      {
        "id": "jre_morioka",
        "name": "盛岡",
        "kana": "もりおか",
        "pref": "03",
        "kmFromPrev": 1.8,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "北上線（北上〜横手）",
    "mlitLines": [
      "北上線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 61.1,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_kitakami",
        "name": "北上",
        "kana": "きたかみ",
        "pref": "03",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_yanagihara",
        "name": "柳原",
        "kana": "やなぎはら",
        "pref": "03",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31
      },
      {
        "id": "jre_ezuriko",
        "name": "江釣子",
        "kana": "えづりこ",
        "pref": "03",
        "kmFromPrev": 3.1,
        "pseudoKmFromPrev": 3.41
      },
      {
        "id": "jre_fujine",
        "name": "藤根",
        "kana": "ふじね",
        "pref": "03",
        "kmFromPrev": 3.2,
        "pseudoKmFromPrev": 3.52
      },
      {
        "id": "jre_tatekawame",
        "name": "立川目",
        "kana": "たてかわめ",
        "pref": "03",
        "kmFromPrev": 3.7,
        "pseudoKmFromPrev": 4.07
      },
      {
        "id": "jre_yokokawame",
        "name": "横川目",
        "kana": "よこかわめ",
        "pref": "03",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42
      },
      {
        "id": "jre_iwasawa",
        "name": "岩沢",
        "kana": "いわさわ",
        "pref": "03",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_wakasennin",
        "name": "和賀仙人",
        "kana": "わかせんにん",
        "pref": "03",
        "kmFromPrev": 2.2,
        "pseudoKmFromPrev": 2.42
      },
      {
        "id": "jre_yudakinshuko",
        "name": "ゆだ錦秋湖",
        "kana": "ゆだきんしゅうこ",
        "pref": "03",
        "kmFromPrev": 8.5,
        "pseudoKmFromPrev": 9.35
      },
      {
        "id": "jre_hottoyuda",
        "name": "ほっとゆだ",
        "kana": "ほっとゆだ",
        "pref": "03",
        "kmFromPrev": 6.4,
        "pseudoKmFromPrev": 7.04,
        "hub": 1
      },
      {
        "id": "jre_yudakogen",
        "name": "ゆだ高原",
        "kana": "ゆだこうげん",
        "pref": "03",
        "kmFromPrev": 3.9,
        "pseudoKmFromPrev": 4.29
      },
      {
        "id": "jre_kurosawa",
        "name": "黒沢",
        "kana": "くろさわ",
        "pref": "05",
        "kmFromPrev": 5.2,
        "pseudoKmFromPrev": 5.72
      },
      {
        "id": "jre_komatsukawa",
        "name": "小松川",
        "kana": "こまつかわ",
        "pref": "05",
        "kmFromPrev": 5.3,
        "pseudoKmFromPrev": 5.83
      },
      {
        "id": "jre_ainono",
        "name": "相野々",
        "kana": "あいのの",
        "pref": "05",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_yokote",
        "name": "横手",
        "kana": "よこて",
        "pref": "05",
        "kmFromPrev": 7.7,
        "pseudoKmFromPrev": 8.47,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "釜石線（花巻〜釜石）",
    "mlitLines": [
      "釜石線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 90.2,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_hanamaki",
        "name": "花巻",
        "kana": "はなまき",
        "pref": "03",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1,
        "suicaAreas": [
          "MORIOKA"
        ]
      },
      {
        "id": "jre_nitanai",
        "name": "似内",
        "kana": "にたない",
        "pref": "03",
        "kmFromPrev": 3.5,
        "pseudoKmFromPrev": 3.85,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "MORIOKA"
      },
      {
        "id": "jre_shinhanamaki",
        "name": "新花巻",
        "kana": "しんはなまき",
        "pref": "03",
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19,
        "hub": 1,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "MORIOKA"
      },
      {
        "id": "jre_oyamada",
        "name": "小山田",
        "kana": "おやまだ",
        "pref": "03",
        "kmFromPrev": 1.9,
        "pseudoKmFromPrev": 2.09
      },
      {
        "id": "jre_tsuchizawa",
        "name": "土沢",
        "kana": "つちざわ",
        "pref": "03",
        "kmFromPrev": 4.4,
        "pseudoKmFromPrev": 4.84
      },
      {
        "id": "jre_haruyama",
        "name": "晴山",
        "kana": "はるやま",
        "pref": "03",
        "kmFromPrev": 3.2,
        "pseudoKmFromPrev": 3.52
      },
      {
        "id": "jre_iwanebashi",
        "name": "岩根橋",
        "kana": "いわねばし",
        "pref": "03",
        "kmFromPrev": 5.8,
        "pseudoKmFromPrev": 6.38
      },
      {
        "id": "jre_miyamori",
        "name": "宮守",
        "kana": "みやもり",
        "pref": "03",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74
      },
      {
        "id": "jre_kashiwagidaira",
        "name": "柏木平",
        "kana": "かしわぎだいら",
        "pref": "03",
        "kmFromPrev": 6.1,
        "pseudoKmFromPrev": 6.71
      },
      {
        "id": "jre_masuzawa",
        "name": "鱒沢",
        "kana": "ますざわ",
        "pref": "03",
        "kmFromPrev": 2.4,
        "pseudoKmFromPrev": 2.64
      },
      {
        "id": "jre_arayamae",
        "name": "荒谷前",
        "kana": "あらやまえ",
        "pref": "03",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_iwatefutsukamachi",
        "name": "岩手二日町",
        "kana": "いわてふつかまち",
        "pref": "03",
        "kmFromPrev": 2.9,
        "pseudoKmFromPrev": 3.19
      },
      {
        "id": "jre_ayaori",
        "name": "綾織",
        "kana": "あやおり",
        "pref": "03",
        "kmFromPrev": 1.8,
        "pseudoKmFromPrev": 1.98
      },
      {
        "id": "jre_tono",
        "name": "遠野",
        "kana": "とおの",
        "pref": "03",
        "kmFromPrev": 4.9,
        "pseudoKmFromPrev": 5.39,
        "hub": 1
      },
      {
        "id": "jre_aozasa",
        "name": "青笹",
        "kana": "あおざさ",
        "pref": "03",
        "kmFromPrev": 4.3,
        "pseudoKmFromPrev": 4.73
      },
      {
        "id": "jre_iwatekamigo",
        "name": "岩手上郷",
        "kana": "いわてかみごう",
        "pref": "03",
        "kmFromPrev": 3.5,
        "pseudoKmFromPrev": 3.85
      },
      {
        "id": "jre_hirakura",
        "name": "平倉",
        "kana": "ひらくら",
        "pref": "03",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_ashigase",
        "name": "足ヶ瀬",
        "kana": "あしがせ",
        "pref": "03",
        "kmFromPrev": 4.6,
        "pseudoKmFromPrev": 5.06
      },
      {
        "id": "jre_kamiarisu",
        "name": "上有住",
        "kana": "かみありす",
        "pref": "03",
        "kmFromPrev": 4.2,
        "pseudoKmFromPrev": 4.62
      },
      {
        "id": "jre_rikuchuohashi",
        "name": "陸中大橋",
        "kana": "りくちゅうおおはし",
        "pref": "03",
        "kmFromPrev": 8.3,
        "pseudoKmFromPrev": 9.13
      },
      {
        "id": "jre_dosen",
        "name": "洞泉",
        "kana": "どうせん",
        "pref": "03",
        "kmFromPrev": 5.9,
        "pseudoKmFromPrev": 6.49
      },
      {
        "id": "jre_matsukura",
        "name": "松倉",
        "kana": "まつくら",
        "pref": "03",
        "kmFromPrev": 3.6,
        "pseudoKmFromPrev": 3.96
      },
      {
        "id": "jre_kosano",
        "name": "小佐野",
        "kana": "こさの",
        "pref": "03",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63
      },
      {
        "id": "jre_kamaishi",
        "name": "釜石",
        "kana": "かまいし",
        "pref": "03",
        "kmFromPrev": 3.7,
        "pseudoKmFromPrev": 4.07,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "山田線（盛岡〜宮古）",
    "mlitLines": [
      "山田線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 102.1,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_morioka",
        "name": "盛岡",
        "kana": "もりおか",
        "pref": "03",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_kamimorioka",
        "name": "上盛岡",
        "kana": "かみもりおか",
        "pref": "03",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_yamagishi",
        "name": "山岸",
        "kana": "やまぎし",
        "pref": "03",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31
      },
      {
        "id": "jre_kamiyonai",
        "name": "上米内",
        "kana": "かみよない",
        "pref": "03",
        "kmFromPrev": 5,
        "pseudoKmFromPrev": 5.5
      },
      {
        "id": "jre_kuzakai",
        "name": "区界",
        "kana": "くざかい",
        "pref": "03",
        "kmFromPrev": 25.7,
        "pseudoKmFromPrev": 28.27
      },
      {
        "id": "jre_matsukusa",
        "name": "松草",
        "kana": "まつくさ",
        "pref": "03",
        "kmFromPrev": 8,
        "pseudoKmFromPrev": 8.8
      },
      {
        "id": "jre_kawauchi",
        "name": "川内",
        "kana": "かわうち",
        "pref": "03",
        "kmFromPrev": 17.9,
        "pseudoKmFromPrev": 19.69
      },
      {
        "id": "jre_hakoishi",
        "name": "箱石",
        "kana": "はこいし",
        "pref": "03",
        "kmFromPrev": 4.2,
        "pseudoKmFromPrev": 4.62
      },
      {
        "id": "jre_rikuchukawai",
        "name": "陸中川井",
        "kana": "りくちゅうかわい",
        "pref": "03",
        "kmFromPrev": 7.8,
        "pseudoKmFromPrev": 8.58
      },
      {
        "id": "jre_haratai",
        "name": "腹帯",
        "kana": "はらたい",
        "pref": "03",
        "kmFromPrev": 9.1,
        "pseudoKmFromPrev": 10.01
      },
      {
        "id": "jre_moichi",
        "name": "茂市",
        "kana": "もいち",
        "pref": "03",
        "kmFromPrev": 4.4,
        "pseudoKmFromPrev": 4.84
      },
      {
        "id": "jre_hikime",
        "name": "蟇目",
        "kana": "ひきめ",
        "pref": "03",
        "kmFromPrev": 4.5,
        "pseudoKmFromPrev": 4.95
      },
      {
        "id": "jre_kebaraichi",
        "name": "花原市",
        "kana": "けばらいち",
        "pref": "03",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97
      },
      {
        "id": "jre_sentoku",
        "name": "千徳",
        "kana": "せんとく",
        "pref": "03",
        "kmFromPrev": 4.6,
        "pseudoKmFromPrev": 5.06
      },
      {
        "id": "jre_miyako",
        "name": "宮古",
        "kana": "みやこ",
        "pref": "03",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "大船渡線（一ノ関〜気仙沼）",
    "mlitLines": [
      "大船渡線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 62,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_ichinoseki",
        "name": "一ノ関",
        "kana": "いちのせき",
        "pref": "03",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1
      },
      {
        "id": "jre_mataki",
        "name": "真滝",
        "kana": "またき",
        "pref": "03",
        "kmFromPrev": 5.7,
        "pseudoKmFromPrev": 6.27
      },
      {
        "id": "jre_rikuchukanzaki",
        "name": "陸中門崎",
        "kana": "りくちゅうかんざき",
        "pref": "03",
        "kmFromPrev": 8,
        "pseudoKmFromPrev": 8.8
      },
      {
        "id": "jre_iwanoshita",
        "name": "岩ノ下",
        "kana": "いわのした",
        "pref": "03",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_rikuchumatsukawa",
        "name": "陸中松川",
        "kana": "りくちゅうまつかわ",
        "pref": "03",
        "kmFromPrev": 3.8,
        "pseudoKmFromPrev": 4.18
      },
      {
        "id": "jre_geibikei",
        "name": "猊鼻渓",
        "kana": "げいびけい",
        "pref": "03",
        "kmFromPrev": 2,
        "pseudoKmFromPrev": 2.2
      },
      {
        "id": "jre_shibajuku",
        "name": "柴宿",
        "kana": "しばじゅく",
        "pref": "03",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_surisawa",
        "name": "摺沢",
        "kana": "すりさわ",
        "pref": "03",
        "kmFromPrev": 4.5,
        "pseudoKmFromPrev": 4.95
      },
      {
        "id": "jre_semmaya",
        "name": "千厩",
        "kana": "せんまや",
        "pref": "03",
        "kmFromPrev": 9.2,
        "pseudoKmFromPrev": 10.12,
        "hub": 1
      },
      {
        "id": "jre_konashi",
        "name": "小梨",
        "kana": "こなし",
        "pref": "03",
        "kmFromPrev": 3.6,
        "pseudoKmFromPrev": 3.96
      },
      {
        "id": "jre_yagoshi",
        "name": "矢越",
        "kana": "やごし",
        "pref": "03",
        "kmFromPrev": 4.2,
        "pseudoKmFromPrev": 4.62
      },
      {
        "id": "jre_orikabe",
        "name": "折壁",
        "kana": "おりかべ",
        "pref": "03",
        "kmFromPrev": 2.1,
        "pseudoKmFromPrev": 2.31
      },
      {
        "id": "jre_niitsuki",
        "name": "新月",
        "kana": "にいつき",
        "pref": "03",
        "kmFromPrev": 5.6,
        "pseudoKmFromPrev": 6.16
      },
      {
        "id": "jre_kesennuma",
        "name": "気仙沼",
        "kana": "けせんぬま",
        "pref": "04",
        "kmFromPrev": 6.7,
        "pseudoKmFromPrev": 7.37,
        "hub": 1
      }
    ]
  },
  {
    "lineName": "田沢湖線（盛岡〜大曲）",
    "mlitLines": [
      "田沢湖線"
    ],
    "lineCategory": "CHIHOU",
    "expectedTotalKm": 75.6,
    "suicaArea": "NONE",
    "stations": [
      {
        "id": "jre_morioka",
        "name": "盛岡",
        "kana": "もりおか",
        "pref": "03",
        "kmFromPrev": 0,
        "pseudoKmFromPrev": 0,
        "hub": 1,
        "suicaAreas": [
          "MORIOKA"
        ]
      },
      {
        "id": "jre_maegata",
        "name": "前潟",
        "kana": "まえがた",
        "pref": "03",
        "kmFromPrev": 3.4,
        "pseudoKmFromPrev": 3.74,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "MORIOKA"
      },
      {
        "id": "jre_okama",
        "name": "大釜",
        "kana": "おおかま",
        "pref": "03",
        "kmFromPrev": 2.6,
        "pseudoKmFromPrev": 2.86,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "MORIOKA"
      },
      {
        "id": "jre_koiwai",
        "name": "小岩井",
        "kana": "こいわい",
        "pref": "03",
        "kmFromPrev": 4.5,
        "pseudoKmFromPrev": 4.95,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "MORIOKA"
      },
      {
        "id": "jre_shizukuishi",
        "name": "雫石",
        "kana": "しずくいし",
        "pref": "03",
        "kmFromPrev": 5.5,
        "pseudoKmFromPrev": 6.05,
        "hub": 1,
        "suicaAreas": [
          "MORIOKA"
        ],
        "suicaAreaFromPrev": "MORIOKA"
      },
      {
        "id": "jre_harukiba",
        "name": "春木場",
        "kana": "はるきば",
        "pref": "03",
        "kmFromPrev": 2.7,
        "pseudoKmFromPrev": 2.97
      },
      {
        "id": "jre_akabuchi",
        "name": "赤渕",
        "kana": "あかぶち",
        "pref": "03",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63
      },
      {
        "id": "jre_tazawako",
        "name": "田沢湖",
        "kana": "たざわこ",
        "pref": "05",
        "kmFromPrev": 18.1,
        "pseudoKmFromPrev": 19.91,
        "hub": 1
      },
      {
        "id": "jre_sashimaki",
        "name": "刺巻",
        "kana": "さしまき",
        "pref": "05",
        "kmFromPrev": 4.3,
        "pseudoKmFromPrev": 4.73
      },
      {
        "id": "jre_jindai",
        "name": "神代",
        "kana": "じんだい",
        "pref": "05",
        "kmFromPrev": 8.4,
        "pseudoKmFromPrev": 9.24
      },
      {
        "id": "jre_shoden",
        "name": "生田",
        "kana": "しょうでん",
        "pref": "05",
        "kmFromPrev": 2.5,
        "pseudoKmFromPrev": 2.75
      },
      {
        "id": "jre_kakunodate",
        "name": "角館",
        "kana": "かくのだて",
        "pref": "05",
        "kmFromPrev": 3.5,
        "pseudoKmFromPrev": 3.85,
        "hub": 1
      },
      {
        "id": "jre_uguisuno",
        "name": "鶯野",
        "kana": "うぐいすの",
        "pref": "05",
        "kmFromPrev": 2.8,
        "pseudoKmFromPrev": 3.08
      },
      {
        "id": "jre_ugonagano",
        "name": "羽後長野",
        "kana": "うごながの",
        "pref": "05",
        "kmFromPrev": 3,
        "pseudoKmFromPrev": 3.3
      },
      {
        "id": "jre_yariminai",
        "name": "鑓見内",
        "kana": "やりみない",
        "pref": "05",
        "kmFromPrev": 3.3,
        "pseudoKmFromPrev": 3.63
      },
      {
        "id": "jre_ugoyotsuya",
        "name": "羽後四ツ屋",
        "kana": "うごよつや",
        "pref": "05",
        "kmFromPrev": 2.3,
        "pseudoKmFromPrev": 2.53
      },
      {
        "id": "jre_kitaomagari",
        "name": "北大曲",
        "kana": "きたおおまがり",
        "pref": "05",
        "kmFromPrev": 1.8,
        "pseudoKmFromPrev": 1.98
      },
      {
        "id": "jre_omagari",
        "name": "大曲",
        "kana": "おおまがり",
        "pref": "05",
        "kmFromPrev": 3.6,
        "pseudoKmFromPrev": 3.96,
        "hub": 1
      }
    ]
  }
];
