import type { CompactRarePromptInput } from './rareCallTypes';

/**
 * 10 diverse rule/dataset-backed Rare Call challenges (topics #51–#60 from the expansion brief).
 *
 * NOTE ON IDs:
 * `cur-rare-51` through `cur-rare-60` are already occupied by existing league/crossover questions
 * in `rareCallBankPart1.ts`. To preserve every existing question without ID collisions, these 10
 * new questions use sequential IDs `cur-rare-122` through `cur-rare-131` and pair with
 * `src/data/rareCallRuleEngine.ts` for normalized, diacritic-insensitive, alias/surname, and
 * dataset-predicate validation plus grouped Krillion-style Full Time breakdowns.
 */
export const RARE_CALL_RULE_ENTRIES: CompactRarePromptInput[] = [
  // #51 — Single-Season Golden Shoe
  {
    id: 'cur-rare-122',
    topic: 'Single-Season Golden Shoe',
    prompt:
      'Name any player who won the European Golden Shoe OR finished as top scorer in a European top-division league season since 2000.',
    criteria:
      'Won the ESM European Golden Shoe or led any European top-tier domestic league (e.g., PL, La Liga, Serie A, Bundesliga, Ligue 1, Eredivisie, Liga Portugal, Scotland, Turkey, Belgium, Austria) in goals in a season from 1999–2000 onward.',
    hint: 'Massive pool: think Messi, Kane, Mbappé, Haaland, Suárez, and Lewandowski — or deep league cuts like Kevin Phillips, Mário Jardel, Henrik Larsson, Viktor Gyökeres, Dani Güiza, or Marek Mintál.',
    difficulty: 2,
    note: 'Rule-based validation accepts European Golden Shoe winners plus top-division league golden boots across Europe since 1999–2000.',
    explanation:
      'Beyond Messi, Ronaldo, Kane, and Mbappé, hunting for domestic golden boots in Scotland, Portugal, the Netherlands, Turkey, or surprise Top-5 winners pushes the shot deep into Worldie and GOAT territory.',
    validationRule: {
      id: 'golden_shoe_since_2000',
      label: 'Rule Engine: European Golden Shoe & Top-Division Golden Boots (1999–2026)',
      tags: ['golden-shoe', 'top-scorer', 'europe', 'since-2000'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'European Golden Shoe Winners',
        description: 'ESM Golden Shoe recipients (1999–2000 through 2025–26)',
        answers: [
          ['Lionel Messi', 10, '6x European Golden Shoe (record)', ['messi']],
          ['Cristiano Ronaldo', 12, '4x European Golden Shoe', ['ronaldo', 'cr7']],
          ['Kylian Mbappé', 14, '2025 & 2026 Pichichi / Golden Shoe contender', ['mbappe', 'kylian mbappe']],
          ['Harry Kane', 16, '2023–24, 2024–25 & 2025–26 Bundesliga Golden Boot', ['kane']],
          ['Erling Haaland', 18, '2022–23 European Golden Shoe (36 PL goals)', ['haaland']],
          ['Robert Lewandowski', 18, '2020–21 (41 goals) & 2021–22', ['lewandowski']],
          ['Luis Suárez', 24, '2013–14 & 2015–16 (40 La Liga goals)', ['suarez', 'luis suarez']],
          ['Ciro Immobile', 38, '2019–20 (36 Serie A goals)', ['immobile']],
          ['Thierry Henry', 40, '2003–04 & 2004–05', ['henry']],
          ['Diego Forlán', 48, '2004–05 & 2008–09', ['forlan']],
          ['Francesco Totti', 52, '2006–07 (26 Serie A goals)', ['totti']],
          ['Luca Toni', 58, '2005–06 (31 Serie A goals)', ['toni']],
          ['Roy Makaay', 66, '2002–03 (Deportivo)', ['makaay']],
          ['Henrik Larsson', 72, '2000–01 (Celtic, 35 goals)', ['larsson']],
          ['Mário Jardel', 82, '2001–02 (Sporting CP, 42 goals)', ['jardel', 'mario jardel']],
          ['Kevin Phillips', 88, '1999–2000 (Sunderland, 30 PL goals)', ['phillips']],
        ],
      },
      {
        label: 'Top-5 League Surprise Boots',
        description: 'Memorable domestic scoring leaders across England, Spain, Italy, Germany & France',
        answers: [
          ['Mohamed Salah', 20, 'Premier League Golden Boot (multiple)', ['salah', 'mo salah']],
          ['Didier Drogba', 30, '2006–07 & 2009–10 Premier League', ['drogba']],
          ['Jamie Vardy', 34, '2019–20 Premier League (23 goals)', ['vardy']],
          ['Son Heung-min', 36, '2021–22 Premier League (shared)', ['son', 'son heung min']],
          ['Victor Osimhen', 32, '2022–23 Serie A & 2024–25 Süper Lig', ['osimhen']],
          ['Artem Dovbyk', 46, '2023–24 La Liga Pichichi (Girona)', ['dovbyk']],
          ['Mateo Retegui', 42, '2024–25 Serie A Capocannoniere (Atalanta)', ['retegui']],
          ['Ousmane Dembélé', 38, '2024–25 Ligue 1 top scorer (PSG)', ['dembele', 'ousmane dembele']],
          ['Olivier Giroud', 44, '2011–12 Ligue 1 (Montpellier)', ['giroud']],
          ['Fabio Quagliarella', 70, '2018–19 Serie A (Sampdoria)', ['quagliarella']],
          ['Alexander Meier', 78, '2014–15 Bundesliga (Frankfurt)', ['meier']],
          ['Dani Güiza', 86, '2007–08 La Liga Pichichi (Mallorca)', ['guiza', 'dani guiza']],
          ['Salva Ballesta', 94, '1999–2000 La Liga (Racing Santander)', ['salva']],
          ['Cristiano Lucarelli', 96, '2004–05 Serie A (Livorno)', ['lucarelli']],
          ['Marek Mintál', 97, '2004–05 Bundesliga (Nürnberg)', ['mintal', 'marek mintal']],
        ],
      },
      {
        label: 'Beyond the Top 5',
        description: 'Portugal, Netherlands, Scotland, Turkey, Belgium & Austria golden boots',
        answers: [
          ['Viktor Gyökeres', 36, 'Liga Portugal top scorer (2023–24, 2024–25)', ['gyokeres']],
          ['Zlatan Ibrahimović', 26, 'Ligue 1 & Serie A top scorer', ['zlatan', 'ibrahimovic']],
          ['Klaas-Jan Huntelaar', 54, 'Eredivisie (2006, 2008) & Bundesliga (2012)', ['huntelaar']],
          ['Ruud van Nistelrooy', 46, 'Eredivisie (2000), PL (2003), La Liga (2007)', ['van nistelrooy', 'rvn']],
          ['Bas Dost', 76, '2016–17 Liga Portugal (Sporting CP)', ['dost']],
          ['Luuk de Jong', 68, '2023–24 Eredivisie (PSV, shared)', ['de jong']],
          ['Dušan Tadić', 64, '2018–19 Eredivisie (Ajax, shared)', ['tadic', 'dusan tadic']],
          ['Jonathan David', 56, '2019–20 Belgian Pro League (Gent)', ['david']],
          ['Mauro Icardi', 48, 'Serie A (2015, 2018) & Süper Lig (2024)', ['icardi']],
          ['Jonas', 80, '2015–16 & 2017–18 Liga Portugal (Benfica)', ['jonas']],
          ['Afonso Alves', 91, '2006–07 Eredivisie (Heerenveen, 34 goals)', ['alves']],
          ['Kris Boyd', 92, 'Scottish Premiership top scorer (multiple)', ['boyd']],
          ['Georgios Giakoumakis', 95, '2020–21 Eredivisie (VVV-Venlo, 26 goals)', ['giakoumakis']],
          ['Theofanis Gekas', 100, '2006–07 Bundesliga (Bochum) & Greece', ['gekas']],
        ],
      },
    ],
  },

  // #52 — Defender Goal Threat
  {
    id: 'cur-rare-123',
    topic: 'Defender Goal Threat',
    prompt:
      "Name a defender (DEF) who scored 50+ senior league goals in Europe's Top-5 leagues.",
    criteria:
      'Must be classified as a defender/libero/full-back (DEF) with at least 50 career senior league goals strictly across England, Spain, Italy, Germany, and France top divisions.',
    hint: 'Think penalty, free-kick, and attacking full-back icons: Ramos, Koeman, Hierro, Roberto Carlos, Laurent Blanc, Giacinto Facchetti, Stuart Pearce, and Bundesliga legends.',
    difficulty: 4,
    note: 'Forwards, midfielders, and defenders under 50 Top-5 league goals are excluded by rule validation.',
    explanation:
      'Scoring 50+ league goals strictly as a defender in Europe’s top five divisions is rare territory—dominated by dead-ball specialists and German sweepers like Manfred Kaltz and Bernard Dietz.',
    validationRule: {
      id: 'defender_50_top5_goals',
      label: 'Rule Engine: DEF position with 50+ Top-5 league goals',
      requirePositionGroups: ['DEF'],
      tags: ['defender', '50-goals', 'top-5-leagues'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Modern & La Liga Icons',
        description: 'High-scoring centre-backs and full-backs from Spain & France',
        answers: [
          ['Sergio Ramos', 18, '78 Top-5 league goals (74 La Liga, 4 Ligue 1)', ['ramos']],
          ['Roberto Carlos', 26, '51 Top-5 league goals (46 La Liga, 5 Serie A)', ['roberto carlos']],
          ['Ronald Koeman', 32, '67 La Liga goals (Barcelona)', ['koeman']],
          ['Fernando Hierro', 40, '105 La Liga goals (Real Madrid/Valladolid)', ['hierro']],
          ['Laurent Blanc', 48, '92+ Top-5 league goals (Ligue 1, Serie A, La Liga, PL)', ['blanc']],
          ['Pirri', 86, '123 La Liga goals (Real Madrid libero/CB/DM)', ['pirri', 'jose martinez']],
          ['Frank Lebœuf', 88, '50+ Ligue 1 / Premier League goals (Strasbourg/Chelsea)', ['leboeuf', 'lebeouf']],
        ],
      },
      {
        label: 'Bundesliga & Serie A Sweepers',
        description: 'Free-kick specialists, overlapping wing-backs, and attacking liberators',
        answers: [
          ['Giacinto Facchetti', 58, '59 Serie A goals (Inter Milan LB)', ['facchetti']],
          ['Paul Breitner', 62, '103 Bundesliga & La Liga goals (LB/DM)', ['breitner']],
          ['Andreas Brehme', 66, '51 Top-5 league goals (Bundesliga & Serie A)', ['brehme']],
          ['Manfred Kaltz', 74, '76 Bundesliga goals (Hamburger SV RB)', ['kaltz']],
          ['Hans-Peter Briegel', 78, '59 Top-5 league goals (Bundesliga & Serie A)', ['briegel']],
          ['Klaus Augenthaler', 80, '52 Bundesliga goals (Bayern Munich)', ['augenthaler']],
          ['Rainer Bonhof', 82, '57 Bundesliga goals (Gladbach/Köln)', ['bonhof']],
          ['Bernard Dietz', 92, '77 Bundesliga goals (Duisburg/Schalke)', ['dietz']],
          ['Wilfried Hannes', 95, '58 Bundesliga goals (Gladbach/Schalke)', ['hannes']],
          ['Holger Fach', 97, '67 Bundesliga goals (Düsseldorf/Uerdingen/Gladbach)', ['fach']],
          ['Horst-Dieter Höttges', 100, '55 Bundesliga goals (Werder Bremen)', ['hottges', 'horst dieter hottges']],
        ],
      },
      {
        label: 'English Top-Flight Set-Piece Heroes',
        description: 'Defenders clearing 50+ English First Division / Premier League goals',
        answers: [
          ['Stuart Pearce', 68, '63 English top-flight league goals (Forest/Newcastle/West Ham)', ['pearce', 'psycho']],
        ],
      },
    ],
  },

  // #53 — Teenage World Cup Scorers
  {
    id: 'cur-rare-124',
    topic: 'Teenage World Cup Scorers',
    prompt:
      "Name any player who scored a goal at a men's FIFA World Cup before turning 20 years old.",
    criteria:
      "Netted in a men's FIFA World Cup finals match (1930–2026) while aged 17, 18, or 19.",
    hint: 'Pelé (17), Michael Owen (18), Messi (18), Mbappé (19), Gavi (18), Bellingham (19), and Lamine Yamal headline a surprisingly small club that includes 1930 pioneers.',
    difficulty: 3,
    note: 'Strictly players aged under 20 on the date they scored in a World Cup finals match (shootouts excluded).',
    explanation:
      'Only a select group have found the net on football’s biggest stage as teenagers—spanning 1930 pioneers Manuel Rosas and Nicolae Kovács to Pelé, Mbappé, Gavi, and Lamine Yamal.',
    validationRule: {
      id: 'teenage_world_cup_scorers',
      label: 'Rule Engine: Men’s World Cup Scorers Under Age 20 (1930–2026)',
      tags: ['world-cup', 'teenager', 'under-20'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Modern Era (2006–2026)',
        description: 'Teenage breakout scorers in the contemporary World Cup era',
        answers: [
          ['Kylian Mbappé', 12, 'Age 19 · 2018 (4 goals incl. Final)', ['mbappe', 'kylian mbappe']],
          ['Lionel Messi', 14, 'Age 18 · 2006 (vs Serbia & Montenegro)', ['messi']],
          ['Lamine Yamal', 16, 'Age 18 · 2026 World Cup (Spain)', ['yamal', 'lamine yamal']],
          ['Jude Bellingham', 22, 'Age 19 · 2022 (vs Iran)', ['bellingham']],
          ['Gavi', 26, 'Age 18 · 2022 (vs Costa Rica)', ['gavi']],
          ['Divock Origi', 56, 'Age 19 · 2014 (vs Russia)', ['origi']],
          ['Julian Green', 66, 'Age 19 · 2014 (vs Belgium)', ['green']],
        ],
      },
      {
        label: 'Classic Icons (1958–2002)',
        description: 'Post-war prodigies who lit up the tournament before turning 20',
        answers: [
          ['Pelé', 10, 'Age 17 · 1958 (6 goals incl. Final brace)', ['pele']],
          ['Michael Owen', 24, 'Age 18 · 1998 (vs Romania & Argentina)', ['owen']],
          ['Dmitri Sychev', 80, 'Age 18 · 2002 (vs Belgium)', ['sychev']],
          ['José Altafini', 84, 'Age 19 · 1958 (2 goals vs Austria)', ['altafini', 'mazzola']],
        ],
      },
      {
        label: '1930 Pioneers',
        description: 'Teenage scorers from the inaugural World Cup in Uruguay',
        answers: [
          ['Manuel Rosas', 92, 'Age 18 · 1930 (Mexico, 2 vs Argentina)', ['rosas']],
          ['Nicolae Kovács', 96, 'Age 18 · 1930 (Romania, vs Peru)', ['kovacs', 'nicolae kovacs']],
          ['Aleksandar Tirnanić', 100, 'Age 19 · 1930 (Yugoslavia, vs Brazil)', ['tirnanic', 'aleksandar tirnanic']],
        ],
      },
    ],
  },

  // #54 — UCL Knockout Hat-Tricks
  {
    id: 'cur-rare-125',
    topic: 'UCL Knockout Hat-Tricks',
    prompt:
      'Name a player who scored a hat-trick (3+ goals) in a UEFA Champions League knockout match (R16 to Final).',
    criteria:
      'Scored 3 or more goals in a single Champions League-era knockout tie match (Round of 16, Quarter-Final, Semi-Final, Final, or Knockout Phase Playoff) from 1992–93 through 2025–26.',
    hint: 'Beyond Ronaldo (4x), Messi (2x), Benzema (2x), Lewandowski (2x), Haaland, and Mbappé — think Lucas Moura, Josip Iličić, Ivica Olić, and Nicklas Bendtner.',
    difficulty: 3,
    note: 'Group/league-phase hat-tricks (e.g., Vinícius Jr vs Dortmund, Raphinha vs Bayern, Salah vs Rangers) do not count.',
    explanation:
      'Knockout hat-tricks in the Champions League are genuinely rare—Cristiano Ronaldo owns four of them, while surprise heroes like Nicklas Bendtner, Ivica Olić, and Josip Iličić deliver monster distance.',
    validationRule: {
      id: 'ucl_knockout_hat_tricks',
      label: 'Rule Engine: UCL Knockout Hat-Tricks (R16–Final, 1992–2026)',
      tags: ['ucl', 'knockout', 'hat-trick'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Multi-Time KO Hat-Trick Kings',
        description: 'Players with 2+ UCL knockout hat-tricks',
        answers: [
          ['Cristiano Ronaldo', 10, '4x KO (2016 QF, 2017 QF/SF, 2019 R16)', ['ronaldo', 'cr7']],
          ['Lionel Messi', 14, '2x KO (4 vs Arsenal 2010 QF, 5 vs Leverkusen 2012 R16)', ['messi']],
          ['Karim Benzema', 16, '2x KO (2022 R16 vs PSG & 2022 QF vs Chelsea)', ['benzema']],
          ['Robert Lewandowski', 20, '2x KO (4 vs Real Madrid 2013 SF, 2022 R16 vs Salzburg)', ['lewandowski']],
          ['Kylian Mbappé', 22, '2x KO (2021 R16 vs Barcelona, 2025 Playoff vs Man City)', ['mbappe', 'kylian mbappe']],
        ],
      },
      {
        label: 'Modern Era (2017–2026)',
        description: 'Recent single-match knockout trebles and hauls',
        answers: [
          ['Erling Haaland', 24, '5 goals vs RB Leipzig (2023 R16)', ['haaland']],
          ['Lucas Moura', 36, 'vs Ajax (2019 SF)', ['lucas moura', 'lucas']],
          ['Sadio Mané', 44, 'vs Porto (2018 R16)', ['mane', 'sadio mane']],
          ['Serhou Guirassy', 58, 'vs Barcelona (2025 QF)', ['guirassy']],
          ['Pierre-Emerick Aubameyang', 62, 'vs Benfica (2017 R16)', ['aubameyang']],
          ['Josip Iličić', 80, '4 goals vs Valencia (2020 R16)', ['ilicic', 'josip ilicic']],
        ],
      },
      {
        label: 'Classic UCL Era (1992–2012)',
        description: 'Unforgettable treble nights from the early knockout decades',
        answers: [
          ['Ronaldo Nazário', 34, 'vs Manchester United (2003 QF)', ['r9', 'ronaldo nazario']],
          ['Alessandro Del Piero', 54, 'vs AS Monaco (1998 SF)', ['del piero']],
          ['Filippo Inzaghi', 66, 'vs Dynamo Kyiv (1998 QF)', ['inzaghi', 'pippo inzaghi']],
          ['Mario Gómez', 78, '4 goals vs Basel (2012 R16)', ['gomez', 'mario gomez']],
          ['Nicklas Bendtner', 88, 'vs Porto (2010 R16)', ['bendtner', 'lord bendtner']],
          ['Ivica Olić', 100, 'vs Lyon (2010 SF)', ['olic', 'ivica olic']],
        ],
      },
    ],
  },

  // #55 — 35+ Club Scorers (OUTFIELD ONLY — EXCLUDE GK)
  {
    id: 'cur-rare-126',
    topic: '35+ Club Scorers',
    prompt:
      "Name an OUTFIELD player who scored in a major European Top-5 league or UEFA Champions League after turning 35.",
    criteria:
      'Must be an outfield player (DEF, MID, or FWD — goalkeepers strictly excluded) who scored an official Top-5 league or UCL goal aged 35 or older.',
    hint: 'Massive pool across generations: Modrić, Giroud, Zlatan, Vardy, Totti, Maldini, Pepe, Aduriz, Quagliarella, Pizarro, Di Natale, Joaquín, or active 35+ veterans.',
    difficulty: 2,
    note: 'Goalkeepers (GK) are strictly excluded by dataset validation — only outfield scorers count.',
    explanation:
      'Longevity in Europe’s elite competitions spans active veterans like Modrić and Giroud, late-blooming strikers like Aduriz and Quagliarella, and timeless defenders like Maldini, Pepe, and Zanetti.',
    validationRule: {
      id: 'over_35_europe_scorers',
      label: 'Rule Engine + Dataset: Outfield Age 35+ Top-5/UCL Scorers (GK Excluded)',
      excludePositions: ['GK'],
      tags: ['over-35', 'outfield-only', 'europe', 'ucl'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Modern Icons & Active 35+',
        description: 'Contemporary veterans scoring in Top-5 leagues or the Champions League',
        answers: [
          ['Cristiano Ronaldo', 10, 'Juventus & Man Utd (scored in Serie A, PL & UCL after 35)', ['ronaldo', 'cr7']],
          ['Robert Lewandowski', 14, 'Barcelona (La Liga & UCL after 35)', ['lewandowski']],
          ['Luka Modrić', 16, 'Real Madrid & AC Milan (La Liga, Serie A & UCL after 35)', ['modric', 'luka modric']],
          ['Lionel Messi', 18, 'PSG (Ligue 1 & UCL aged 35)', ['messi']],
          ['Olivier Giroud', 24, 'AC Milan & Lille (Serie A, Ligue 1 & UCL after 35)', ['giroud']],
          ['Zlatan Ibrahimović', 20, 'Man Utd & AC Milan (scored in Serie A aged 41)', ['zlatan', 'ibrahimovic']],
          ['Jamie Vardy', 30, 'Leicester City (Premier League after 35)', ['vardy']],
          ['Karim Benzema', 26, 'Real Madrid (La Liga & UCL aged 35)', ['benzema']],
          ['Ángel Di María', 34, 'Juventus & Benfica (Serie A & UCL after 35)', ['di maria', 'angel di maria']],
          ['Edin Džeko', 38, 'Inter Milan (Serie A & UCL after 35)', ['dzeko', 'edin dzeko']],
          ['Ivan Perišić', 48, 'PSV & Tottenham (UCL knockout scorer after 35)', ['perisic', 'ivan perisic']],
          ['Danny Welbeck', 52, 'Active 35+ Premier League forward', ['welbeck']],
        ],
      },
      {
        label: 'Late-Career Goal Machines',
        description: 'Forwards who aged like fine wine in Spain, Italy, Germany & England',
        answers: [
          ['Francesco Totti', 36, 'AS Roma (Serie A & UCL until age 40)', ['totti']],
          ['Didier Drogba', 42, 'Galatasaray & Chelsea (PL & UCL after 35)', ['drogba']],
          ['Alessandro Del Piero', 44, 'Juventus (Serie A after 35)', ['del piero']],
          ['Filippo Inzaghi', 50, 'AC Milan (Serie A & UCL after 35)', ['inzaghi', 'pippo inzaghi']],
          ['Fabio Quagliarella', 58, 'Sampdoria (Capocannoniere aged 36)', ['quagliarella']],
          ['Antonio Di Natale', 60, 'Udinese (Serie A after 35)', ['di natale']],
          ['Aritz Aduriz', 66, 'Athletic Club (La Liga bicycle kick aged 38)', ['aduriz']],
          ['Claudio Pizarro', 72, 'Werder Bremen (scored in Bundesliga aged 40)', ['pizarro']],
          ['Miroslav Klose', 64, 'Lazio (Serie A after 35)', ['klose']],
          ['Luca Toni', 68, 'Hellas Verona (Capocannoniere aged 38)', ['toni']],
          ['Joaquín Sánchez', 78, 'Real Betis (oldest La Liga hat-trick aged 38)', ['joaquin', 'joaquin sanchez']],
          ['Jorge Molina', 94, 'Granada (La Liga hat-trick aged 39)', ['molina']],
          ['Manfred Burgsmüller', 100, 'Werder Bremen (scored in Bundesliga aged 40)', ['burgsmuller', 'manfred burgsmuller']],
        ],
      },
      {
        label: 'Defenders & Midfield Centurions',
        description: 'Non-forwards who still found the net in Europe after 35 (GK excluded)',
        answers: [
          ['Pepe', 32, 'Porto (oldest-ever UCL goalscorer aged 40)', ['pepe']],
          ['Sergio Ramos', 28, 'PSG & Sevilla (Ligue 1, La Liga & UCL after 35)', ['ramos']],
          ['Paolo Maldini', 40, 'AC Milan (Serie A & UCL Final scorer aged 36)', ['maldini']],
          ['Thiago Silva', 46, 'Chelsea (Premier League after 35)', ['thiago silva']],
          ['Ryan Giggs', 38, 'Manchester United (PL & UCL after 35)', ['giggs']],
          ['Paul Scholes', 44, 'Manchester United (Premier League after 35)', ['scholes']],
          ['Frank Lampard', 42, 'Chelsea & Man City (Premier League after 35)', ['lampard']],
          ['Javier Zanetti', 76, 'Inter Milan (UCL scorer vs Spurs aged 37)', ['zanetti']],
          ['Gary Speed', 84, 'Bolton Wanderers (Premier League after 35)', ['speed']],
          ['Teddy Sheringham', 74, 'Tottenham, Portsmouth & West Ham (PL aged 40)', ['sheringham']],
          ['Glenn Murray', 88, 'Brighton (Premier League after 35)', ['murray']],
        ],
      },
    ],
  },

  // #56 — Asian & African Nations Champions
  {
    id: 'cur-rare-127',
    topic: 'Asian & African Nations Champions',
    prompt:
      'Name any player who has won EITHER the Africa Cup of Nations (AFCON) OR the AFC Asian Cup.',
    criteria:
      "Won an official men's AFCON title (CAF) or AFC Asian Cup title (AFC) with their senior national team.",
    hint: 'Watch the traps: Drogba, Salah, and Son Heung-min never won it — instead try Mané, Mahrez, Eto’o, Yaya Touré, Kessié, Akram Afif, Tim Cahill, Honda, or Younis Mahmoud.',
    difficulty: 2,
    note: 'Includes verified champions through Senegal’s 2025 AFCON triumph and Qatar’s 2023 AFC Asian Cup title.',
    explanation:
      'Both confederation crowns hold iconic squads—while superstars like Drogba, Salah, and Son missed out, legends like Samuel Eto’o, Sadio Mané, Shunsuke Nakamura, and Younis Mahmoud lifted gold.',
    validationRule: {
      id: 'afcon_or_asian_cup_winners',
      label: 'Rule Engine: AFCON & AFC Asian Cup Champions (1956–2025)',
      tags: ['afcon', 'asian-cup', 'international'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'AFCON Champions (Modern)',
        description: 'Winners with Senegal (2021, 2025), Ivory Coast (2015, 2023), Algeria (2019), Cameroon (2017) & Nigeria (2013)',
        answers: [
          ['Sadio Mané', 12, 'Senegal (2021 & 2025 AFCON)', ['mane', 'sadio mane']],
          ['Riyad Mahrez', 14, 'Algeria (2019 AFCON)', ['mahrez']],
          ['Yaya Touré', 18, 'Ivory Coast (2015 AFCON)', ['yaya toure', 'yaya']],
          ['Kalidou Koulibaly', 24, 'Senegal (2021 & 2025 AFCON)', ['koulibaly']],
          ['Édouard Mendy', 28, 'Senegal (2021 & 2025 AFCON)', ['mendy', 'edouard mendy']],
          ['Franck Kessié', 32, 'Ivory Coast (2023 AFCON)', ['kessie', 'franck kessie']],
          ['Sébastien Haller', 36, 'Ivory Coast (2023 AFCON final winner)', ['haller', 'sebastien haller']],
          ['John Obi Mikel', 42, 'Nigeria (2013 AFCON)', ['mikel', 'obi mikel']],
          ['Victor Moses', 44, 'Nigeria (2013 AFCON)', ['moses']],
          ['Vincent Aboubakar', 52, 'Cameroon (2017 AFCON final winner)', ['aboubakar']],
          ['Stoppila Sunzu', 88, 'Zambia (2012 AFCON winning penalty)', ['sunzu']],
          ['Christopher Katongo', 92, 'Zambia (2012 AFCON captain)', ['katongo']],
        ],
      },
      {
        label: 'AFCON Classics (1982–2010)',
        description: 'Egypt three-peat heroes, Cameroon icons, Nigeria ’94, Ghana & South Africa ’96',
        answers: [
          ['Samuel Eto’o', 16, 'Cameroon (2000 & 2002 AFCON)', ['etoo', "eto'o", 'samuel etoo']],
          ['Jay-Jay Okocha', 30, 'Nigeria (1994 AFCON)', ['okocha', 'jay jay okocha']],
          ['Mohamed Aboutrika', 46, 'Egypt (2006 & 2008 AFCON)', ['aboutrika']],
          ['Roger Milla', 48, 'Cameroon (1984 & 1988 AFCON)', ['milla']],
          ['Rigobert Song', 54, 'Cameroon (2000 & 2002 AFCON)', ['song']],
          ['Abedi Pelé', 62, 'Ghana (1982 AFCON)', ['abedi pele', 'abedi ayew']],
          ['Essam El-Hadary', 66, 'Egypt (1998, 2006, 2008 & 2010 AFCON)', ['el hadary', 'hadary']],
          ['Lucas Radebe', 74, 'South Africa (1996 AFCON)', ['radebe']],
          ['Rabah Madjer', 76, 'Algeria (1990 AFCON)', ['madjer']],
          ['Ahmed Hassan', 80, 'Egypt (1998, 2006, 2008 & 2010 AFCON)', ['ahmed hassan']],
          ['Francileudo Santos', 98, 'Tunisia (2004 AFCON)', ['santos']],
        ],
      },
      {
        label: 'AFC Asian Cup Champions',
        description: 'Winners with Japan, Qatar, Australia, Iraq & Saudi Arabia',
        answers: [
          ['Keisuke Honda', 34, 'Japan (2011 AFC Asian Cup)', ['honda']],
          ['Shinji Kagawa', 38, 'Japan (2011 AFC Asian Cup)', ['kagawa']],
          ['Tim Cahill', 40, 'Australia (2015 AFC Asian Cup)', ['cahill']],
          ['Akram Afif', 50, 'Qatar (2019 & 2023 AFC Asian Cup)', ['afif', 'akram afif']],
          ['Almoez Ali', 58, 'Qatar (2019 & 2023 AFC Asian Cup)', ['almoez ali', 'almoez']],
          ['Yuto Nagatomo', 56, 'Japan (2011 AFC Asian Cup)', ['nagatomo']],
          ['Shunsuke Nakamura', 60, 'Japan (2000 & 2004 AFC Asian Cup)', ['nakamura']],
          ['Mathew Ryan', 64, 'Australia (2015 AFC Asian Cup)', ['ryan', 'mat ryan']],
          ['Mile Jedinak', 70, 'Australia (2015 AFC Asian Cup captain)', ['jedinak']],
          ['Younis Mahmoud', 84, 'Iraq (2007 AFC Asian Cup hero)', ['younis mahmoud', 'mahmoud']],
          ['Majed Abdullah', 86, 'Saudi Arabia (1984 & 1988 Asian Cup)', ['majed abdullah']],
          ['Kazuyoshi Miura', 90, 'Japan (1992 Asian Cup)', ['king kazu', 'miura']],
          ['Nashat Akram', 100, 'Iraq (2007 AFC Asian Cup)', ['nashat akram', 'akram']],
        ],
      },
    ],
  },

  // #57 — World Cup Final Scorers (1930–2026, excl. shootouts)
  {
    id: 'cur-rare-128',
    topic: 'World Cup Final Scorers',
    prompt:
      "Name any player who scored in a men's FIFA World Cup Final (1930–2026, excluding penalty shootouts).",
    criteria:
      'Scored in regulation or extra time of a men’s World Cup final match from 1930 through 2026 (including the decisive 1950 Maracanazo match).',
    hint: 'Spans 1930 pioneers (Stábile, Cea, Dorado) and 1950s icons (Ghiggia, Puskás, Rahn) to Hurst, Pelé, Zidane, Iniesta, Mbappé, Messi, and 2026 winner Ferran Torres.',
    difficulty: 3,
    note: 'Penalty shootouts do NOT count (1994 ended 0–0; Montiel, Grosso, Trezeguet, Baggio shootout kicks excluded). Ferran Torres scored the 2026 extra-time winner.',
    explanation:
      'Scoring in normal or extra time of the World Cup final puts a player in football immortality—from early South American legends to modern icons and Spain’s 2026 hero Ferran Torres.',
    validationRule: {
      id: 'world_cup_final_scorers',
      label: 'Rule Engine: World Cup Final Scorers (1930–2026, Shootouts Excluded)',
      tags: ['world-cup-final', 'no-shootouts'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Modern Era (1998–2026)',
        description: 'Normal and extra-time final scorers from France ’98 through 2026',
        answers: [
          ['Kylian Mbappé', 10, '2018 & 2022 (hat-trick)', ['mbappe', 'kylian mbappe']],
          ['Lionel Messi', 12, '2022 (brace)', ['messi']],
          ['Zinedine Zidane', 16, '1998 (brace) & 2006 (pen)', ['zidane', 'zizou']],
          ['Ferran Torres', 20, '2026 extra-time winner (Spain vs Argentina)', ['torres', 'ferran torres']],
          ['Ronaldo Nazário', 22, '2002 (brace)', ['r9', 'ronaldo nazario']],
          ['Andrés Iniesta', 26, '2010 extra-time winner', ['iniesta']],
          ['Mario Götze', 28, '2014 extra-time winner', ['gotze', 'mario gotze']],
          ['Ángel Di María', 34, '2022', ['di maria', 'angel di maria']],
          ['Antoine Griezmann', 38, '2018', ['griezmann']],
          ['Paul Pogba', 40, '2018', ['pogba']],
          ['Marco Materazzi', 46, '2006', ['materazzi']],
          ['Ivan Perišić', 50, '2018', ['perisic', 'ivan perisic']],
          ['Mario Mandžukić', 52, '2018', ['mandzukic']],
          ['Emmanuel Petit', 68, '1998', ['petit']],
        ],
      },
      {
        label: 'Classic Broadcast Era (1966–1994)',
        description: 'Iconic finals from Wembley ’66 to Rome ’90 (1994 ended 0–0)',
        answers: [
          ['Pelé', 24, '1958 (brace) & 1970', ['pele']],
          ['Geoff Hurst', 32, '1966 (hat-trick)', ['hurst']],
          ['Gerd Müller', 54, '1974 winner', ['gerd muller']],
          ['Carlos Alberto', 56, '1970', ['carlos alberto']],
          ['Jairzinho', 60, '1970', ['jairzinho']],
          ['Mario Kempes', 62, '1978 (brace)', ['kempes']],
          ['Andreas Brehme', 66, '1990 (penalty)', ['brehme']],
          ['Johan Neeskens', 70, '1974 (penalty)', ['neeskens']],
          ['Paul Breitner', 72, '1974 & 1982', ['breitner']],
          ['Marco Tardelli', 74, '1982', ['tardelli']],
          ['Paolo Rossi', 64, '1982', ['paolo rossi', 'rossi']],
          ['Jorge Valdano', 76, '1986', ['valdano']],
          ['Jorge Burruchaga', 78, '1986 winner', ['burruchaga']],
          ['Rudi Völler', 76, '1986', ['voller', 'rudi voller']],
          ['Martin Peters', 82, '1966', ['peters']],
          ['Daniel Bertoni', 88, '1978', ['bertoni']],
          ['Helmut Haller', 90, '1966', ['haller']],
          ['Wolfgang Weber', 94, '1966 (89th-min equaliser)', ['weber']],
        ],
      },
      {
        label: 'Early Pioneers (1930–1962)',
        description: 'Founding finals from Montevideo 1930 through Chile 1962',
        answers: [
          ['Ferenc Puskás', 48, '1954 (Hungary)', ['puskas']],
          ['Vavá', 74, '1958 (brace) & 1962', ['vava']],
          ['Alcides Ghiggia', 84, '1950 Maracanazo winner (Uruguay)', ['ghiggia']],
          ['Juan Alberto Schiaffino', 86, '1950 (Uruguay)', ['schiaffino']],
          ['Helmut Rahn', 88, '1954 Miracle of Bern brace', ['rahn']],
          ['Mário Zagallo', 80, '1958 (Brazil)', ['zagallo']],
          ['Guillermo Stábile', 82, '1930 (Argentina)', ['stabile']],
          ['Silvio Piola', 92, '1938 brace (Italy)', ['piola']],
          ['Angelo Schiavio', 96, '1934 ET winner (Italy)', ['schiavio']],
          ['Pablo Dorado', 97, '1930 (Uruguay)', ['dorado']],
          ['Oldřich Nejedlý', 100, '1934 (Czechoslovakia)', ['nejedly', 'oldrich nejedly']],
        ],
      },
    ],
  },

  // #58 — One-Club Icons
  {
    id: 'cur-rare-129',
    topic: 'One-Club Icons',
    prompt:
      'Name a player who spent their ENTIRE senior club career at a single club.',
    criteria:
      'Played official senior club football strictly for ONE club across their career (youth spells excluded; players who later moved like Gerrard, Lampard, Casillas, or Thomas Müller do not count).',
    hint: 'Maldini, Totti, Puyol, Giggs, Scholes, Baresi, and Tony Adams open fast—go deep with Xabi Prieto, Bruno Soriano, Ricardo Bochini, Charly Körbel, or Piet Keizer.',
    difficulty: 3,
    note: 'Strictly single-club senior careers (excludes Zanetti, Gerrard, Lampard, Müller, Casillas, and Nacho).',
    explanation:
      'True one-club legends are vanishingly rare in modern football—celebrating fierce loyalty from AC Milan and Manchester United lifers to Villarreal’s Bruno Soriano and Independiente’s Ricardo Bochini.',
    validationRule: {
      id: 'one_club_icons',
      label: 'Rule Engine: Verified Single-Club Senior Careers',
      tags: ['one-club-men', 'loyalty', 'icons'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Italy & Spain Loyals',
        description: 'Serie A and La Liga icons who never wore another senior club shirt',
        answers: [
          ['Paolo Maldini', 12, 'AC Milan (1985–2009)', ['maldini']],
          ['Francesco Totti', 14, 'AS Roma (1992–2017)', ['totti']],
          ['Carles Puyol', 18, 'Barcelona (1999–2014)', ['puyol']],
          ['Franco Baresi', 40, 'AC Milan (1977–1997)', ['baresi']],
          ['Giuseppe Bergomi', 68, 'Inter Milan (1979–1999)', ['bergomi']],
          ['Giacinto Facchetti', 74, 'Inter Milan (1960–1978)', ['facchetti']],
          ['Sandro Mazzola', 78, 'Inter Milan (1960–1977)', ['mazzola']],
          ['Manolo Sanchís', 80, 'Real Madrid (1983–2001)', ['sanchis']],
          ['José Antonio Camacho', 82, 'Real Madrid (1973–1989)', ['camacho']],
          ['Xabi Prieto', 84, 'Real Sociedad (2003–2018)', ['xabi prieto', 'prieto']],
          ['Julen Guerrero', 86, 'Athletic Club (1992–2006)', ['guerrero']],
          ['Bruno Soriano', 90, 'Villarreal (2006–2020)', ['bruno soriano']],
          ['Giampiero Boniperti', 92, 'Juventus (1946–1961)', ['boniperti']],
        ],
      },
      {
        label: 'British Isles One-Club Greats',
        description: 'English and Scottish league icons devoted to a single badge',
        answers: [
          ['Ryan Giggs', 20, 'Manchester United (1990–2014)', ['giggs']],
          ['Paul Scholes', 22, 'Manchester United (1993–2013)', ['scholes']],
          ['Gary Neville', 26, 'Manchester United (1992–2011)', ['neville']],
          ['Jamie Carragher', 30, 'Liverpool (1996–2013)', ['carragher']],
          ['Tony Adams', 34, 'Arsenal (1983–2002)', ['adams']],
          ['Ledley King', 48, 'Tottenham Hotspur (1999–2012)', ['ledley king', 'king']],
          ['Matt Le Tissier', 54, 'Southampton (1986–2002)', ['le tissier']],
          ['Jack Charlton', 76, 'Leeds United (1952–1973)', ['jack charlton']],
          ['Billy McNeill', 88, 'Celtic (1957–1975)', ['mcneill']],
          ['Tom Finney', 94, 'Preston North End (1946–1960)', ['finney']],
          ['Nat Lofthouse', 96, 'Bolton Wanderers (1946–1960)', ['lofthouse']],
        ],
      },
      {
        label: 'Europe & South America Icons',
        description: 'German, Dutch, Eastern European & South American single-club legends',
        answers: [
          ['Lev Yashin', 60, 'Dynamo Moscow (1950–1970)', ['yashin']],
          ['Sepp Maier', 72, 'Bayern Munich (1962–1979)', ['maier']],
          ['Berti Vogts', 78, 'Borussia Mönchengladbach (1965–1979)', ['vogts']],
          ['Klaus Augenthaler', 82, 'Bayern Munich (1976–1991)', ['augenthaler']],
          ['Michael Zorc', 84, 'Borussia Dortmund (1981–1998)', ['zorc']],
          ['Charly Körbel', 90, 'Eintracht Frankfurt (1972–1991)', ['korbel', 'karl heinz korbel']],
          ['Piet Keizer', 88, 'Ajax (1961–1974)', ['keizer']],
          ['Sjaak Swart', 90, 'Ajax (1956–1973)', ['swart']],
          ['Ricardo Bochini', 94, 'Independiente (1972–1991)', ['bochini']],
          ['Nilton Santos', 92, 'Botafogo (1948–1964)', ['nilton santos']],
          ['Antonio Rattín', 97, 'Boca Juniors (1956–1970)', ['rattin']],
          ['Marcos', 95, 'Palmeiras (1992–2011)', ['marcos']],
          ['Reinaldo Merlo', 100, 'River Plate (1969–1984)', ['merlo']],
        ],
      },
    ],
  },

  // #59 — Record-Fee Transfers
  {
    id: 'cur-rare-130',
    topic: 'Record-Fee Transfers',
    prompt:
      'Name any player who broke the ALL-TIME world-record transfer fee at the time of their move.',
    criteria:
      'Set or equalled the global world-record men’s football transfer fee at the moment their transfer was completed (1893–2026).',
    hint: 'Neymar, Pogba, Bale, Ronaldo, Zidane, Figo, Shearer, and Maradona are quick picks—dig back to Lentini, Vialli, Savoldi, Cruyff, Sívori, or Alf Common.',
    difficulty: 3,
    note: 'Covers the verified global transfer-record timeline from Willie Groves (1893) to Neymar (2017, €222m).',
    explanation:
      'From £100 in 1893 and £1,000 in 1905 to Italy’s 1990s spending boom and Neymar’s €222m move in 2017, every entry reset the global football market.',
    validationRule: {
      id: 'world_record_transfers',
      label: 'Rule Engine: World-Record Transfer Fee Progression (1893–2026)',
      tags: ['transfers', 'world-record', 'market'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: '2000–Present',
        description: 'Galácticos, Premier League power & PSG’s €222m benchmark',
        answers: [
          ['Neymar', 10, '2017 · Barcelona → PSG (€222m)', ['neymar jr']],
          ['Paul Pogba', 16, '2016 · Juventus → Man Utd (€105m)', ['pogba']],
          ['Gareth Bale', 18, '2013 · Tottenham → Real Madrid (€100m)', ['bale']],
          ['Cristiano Ronaldo', 14, '2009 · Man Utd → Real Madrid (€94m)', ['ronaldo', 'cr7']],
          ['Kaká', 28, '2009 · AC Milan → Real Madrid (€67m)', ['kaka']],
          ['Zinedine Zidane', 20, '2001 · Juventus → Real Madrid (€77.5m)', ['zidane']],
          ['Luís Figo', 26, '2000 · Barcelona → Real Madrid (€62m)', ['figo']],
          ['Hernán Crespo', 48, '2000 · Parma → Lazio (£35.5m)', ['crespo']],
        ],
      },
      {
        label: '1970s–1999 Boom',
        description: 'Cruyff, Maradona, the 1990s Serie A surge & Alan Shearer',
        answers: [
          ['Christian Vieri', 50, '1999 · Lazio → Inter Milan (£32m)', ['vieri']],
          ['Denílson', 60, '1998 · São Paulo → Real Betis (£21.5m)', ['denilson']],
          ['Ronaldo Nazário', 24, '1996 Barcelona & 1997 Inter Milan (£19.5m)', ['r9', 'ronaldo nazario']],
          ['Alan Shearer', 34, '1996 · Blackburn → Newcastle (£15m)', ['shearer']],
          ['Gianluigi Lentini', 78, '1992 · Torino → AC Milan (£13m)', ['lentini']],
          ['Gianluca Vialli', 64, '1992 · Sampdoria → Juventus (£12m)', ['vialli']],
          ['Jean-Pierre Papin', 68, '1992 · Marseille → AC Milan (£10m)', ['papin']],
          ['Roberto Baggio', 44, '1990 · Fiorentina → Juventus (£8m)', ['baggio']],
          ['Ruud Gullit', 52, '1987 · PSV → AC Milan (£6m)', ['gullit']],
          ['Diego Maradona', 22, '1982 Barcelona & 1984 Napoli (£6.9m)', ['maradona']],
          ['Johan Cruyff', 38, '1973 · Ajax → Barcelona (£922k)', ['cruyff']],
          ['Giuseppe Savoldi', 90, '1975 · Bologna → Napoli (£1.2m)', ['savoldi']],
          ['Paolo Rossi', 62, '1976 · Juventus → Vicenza (£1.75m)', ['paolo rossi', 'rossi']],
        ],
      },
      {
        label: 'Historical Pioneers (1893–1968)',
        description: 'Early British, Argentine, and Italian market breakers',
        answers: [
          ['Luis Suárez Miramontes', 76, '1961 · Barcelona → Inter Milan (£152k)', ['luis suarez miramontes']],
          ['Omar Sívori', 80, '1961 · River Plate → Juventus (record)', ['sivori']],
          ['Juan Alberto Schiaffino', 84, '1954 · Peñarol → AC Milan (£72k)', ['schiaffino']],
          ['Pietro Anastasi', 88, '1968 · Varese → Juventus (£500k)', ['anastasi']],
          ['Harald Nielsen', 92, '1967 · Bologna → Inter Milan (£300k)', ['nielsen']],
          ['Bernabé Ferreyra', 94, '1932 · Tigre → River Plate (£23k)', ['ferreyra']],
          ['David Jack', 96, '1928 · Bolton → Arsenal (£10,890)', ['david jack']],
          ['Alf Common', 98, '1905 · Sunderland → Middlesbrough (£1,000)', ['common']],
          ['Willie Groves', 100, '1893 · West Brom → Aston Villa (£100)', ['groves']],
        ],
      },
    ],
  },

  // #60 — Copa Libertadores Winners
  {
    id: 'cur-rare-131',
    topic: 'Copa Libertadores Winners',
    prompt:
      'Name any player who has won South America’s Copa Libertadores.',
    criteria:
      'Earned a senior winners’ medal in CONMEBOL’s Copa Libertadores (1960–2025).',
    hint: 'Watch the traps: Maradona, Messi, Batistuta, Romário, and Ronaldo never won it—try Pelé, Riquelme, Tévez, Neymar, Gabigol, Julián Álvarez, Ronaldinho, Cafu, or Zico.',
    difficulty: 2,
    note: 'Rule engine covers verified winners from Peñarol 1960 through recent Brazilian & Argentine champions (2025).',
    explanation:
      'South America’s premier club trophy links legends like Pelé, Zico, Bochini, and Riquelme with modern stars like Neymar, Julián Álvarez, Thiago Almada, and Gabigol.',
    validationRule: {
      id: 'copa_libertadores_winners',
      label: 'Rule Engine: CONMEBOL Copa Libertadores Winners (1960–2025)',
      tags: ['copa-libertadores', 'south-america', 'conmebol'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Modern Era (2015–2025)',
        description: 'Recent River Plate, Flamengo, Palmeiras, Fluminense, Grêmio, Atlético Nacional & Botafogo winners',
        answers: [
          ['Julián Álvarez', 18, 'River Plate (2018)', ['julian alvarez', 'alvarez']],
          ['Gabriel Barbosa', 26, 'Flamengo (2019, 2022)', ['gabigol', 'gabriel barbosa']],
          ['Filipe Luís', 32, 'Flamengo (2019, 2022)', ['filipe luis']],
          ['Marcelo', 16, 'Fluminense (2023)', ['marcelo']],
          ['Arthur Melo', 44, 'Grêmio (2017)', ['arthur', 'arthur melo']],
          ['Giorgian de Arrascaeta', 40, 'Flamengo (2019, 2022)', ['arrascaeta', 'de arrascaeta']],
          ['Thiago Almada', 38, 'Botafogo (2024)', ['almada', 'thiago almada']],
          ['Enzo Pérez', 46, 'Estudiantes (2009) & River Plate (2018)', ['enzo perez']],
          ['Raphael Veiga', 54, 'Palmeiras (2020, 2021)', ['veiga', 'raphael veiga']],
          ['Davinson Sánchez', 58, 'Atlético Nacional (2016)', ['davinson sanchez']],
          ['Germán Cano', 62, 'Fluminense (2023)', ['cano', 'german cano']],
          ['Rafael Santos Borré', 66, 'River Plate (2018)', ['borre', 'santos borre']],
          ['Paulo Henrique Ganso', 50, 'Santos (2011) & Fluminense (2023)', ['ganso']],
          ['Alex Telles', 42, 'Botafogo (2024)', ['telles', 'alex telles']],
          ['Danilo', 34, 'Santos (2011) & Flamengo (2025)', ['danilo']],
        ],
      },
      {
        label: '2000–2014 Champions',
        description: 'Boca’s golden run, São Paulo, Inter, Santos 2011, Corinthians 2012 & Atlético Mineiro 2013',
        answers: [
          ['Neymar', 10, 'Santos (2011)', ['neymar jr']],
          ['Ronaldinho Gaúcho', 12, 'Atlético Mineiro (2013)', ['ronaldinho']],
          ['Carlos Tévez', 20, 'Boca Juniors (2003)', ['tevez', 'carlos tevez']],
          ['Juan Román Riquelme', 22, 'Boca Juniors (2000, 2001, 2007)', ['riquelme']],
          ['Rogério Ceni', 48, 'São Paulo (1992, 1993, 2005)', ['rogerio ceni', 'ceni']],
          ['Martín Palermo', 52, 'Boca Juniors (2000, 2007)', ['palermo']],
          ['Juan Sebastián Verón', 46, 'Estudiantes (2009)', ['veron', 'juan sebastian veron']],
          ['Paulinho', 56, 'Corinthians (2012)', ['paulinho']],
          ['Bernard', 64, 'Atlético Mineiro (2013)', ['bernard']],
          ['Andrés D’Alessandro', 70, 'Internacional (2010)', ['dalessandro', "d'alessandro"]],
          ['Diego Lugano', 76, 'São Paulo (2005)', ['lugano']],
          ['Óscar Córdoba', 82, 'Boca Juniors (2000, 2001)', ['cordoba']],
          ['Emerson Sheik', 86, 'Corinthians (2012)', ['sheik', 'emerson']],
        ],
      },
      {
        label: 'Classic Legends (1960–1999)',
        description: 'Pelé’s Santos, Zico’s Flamengo, Independiente dynasty, River ’96 & Peñarol icons',
        answers: [
          ['Pelé', 14, 'Santos (1962, 1963)', ['pele']],
          ['Cafu', 24, 'São Paulo (1992, 1993)', ['cafu']],
          ['Zico', 28, 'Flamengo (1981)', ['zico']],
          ['Hernán Crespo', 30, 'River Plate (1996)', ['crespo']],
          ['Raí', 60, 'São Paulo (1992, 1993)', ['rai']],
          ['Dida', 36, 'Cruzeiro (1997)', ['dida']],
          ['Enzo Francescoli', 68, 'River Plate (1996)', ['francescoli']],
          ['Ariel Ortega', 66, 'River Plate (1996)', ['ortega']],
          ['Ricardo Bochini', 78, 'Independiente (1973, 1974, 1975, 1984)', ['bochini']],
          ['José Luis Chilavert', 72, 'Vélez Sarsfield (1994)', ['chilavert']],
          ['Marcos', 74, 'Palmeiras (1999)', ['marcos']],
          ['Alberto Spencer', 94, 'Peñarol (all-time top scorer, 3 titles)', ['spencer', 'alberto spencer']],
          ['Francisco Sá', 100, 'Record 6x champion (Independiente & Boca)', ['francisco sa', 'pancho sa']],
        ],
      },
    ],
  },
];
