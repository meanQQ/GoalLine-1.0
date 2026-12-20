import type { CompactRarePromptInput } from './rareCallTypes';

/**
 * 10 teammate / "played-with" Rare Call questions (`cur-rare-132` through `cur-rare-141`).
 *
 * Each prompt uses `src/data/rareCallTeammateEngine.ts` + `SHARED_PLAYERS_POOL` (`careerPath`,
 * `team`, and `country` overlap metadata) alongside extended historical teammate registries so
 * active squadmates, past career-path overlaps, and retired legends are all accepted while
 * strictly blocking the subject player themselves.
 *
 * Every prompt groups representative highlights by club / national-team era for the expandable
 * Krillion-style Full Time breakdown.
 */
export const RARE_CALL_TEAMMATE_ENTRIES: CompactRarePromptInput[] = [
  // #1 — Played with Cristiano Ronaldo
  {
    id: 'cur-rare-132',
    topic: 'Played with Cristiano Ronaldo',
    prompt:
      'Name a player who played alongside Cristiano Ronaldo at club or international level.',
    criteria:
      'Shared a senior squad with Cristiano Ronaldo at Sporting CP, Manchester United, Real Madrid, Juventus, Al-Nassr, or Portugal (excluding Ronaldo himself).',
    hint: 'Massive pool across 6 teams: try Rooney, Modrić, Benzema, Ramos, Dybala, Bruno Fernandes, Sadio Mané, or go deep with Sporting CP 2002–03 teammates like Mário Jardel or Pedro Barbosa.',
    difficulty: 1,
    note: 'Validated via Sporting CP / Man Utd / Real Madrid / Juventus / Al-Nassr / Portugal roster overlap + historical registry.',
    explanation:
      'Across five clubs and over two decades with Portugal, hundreds of players shared a dressing room with CR7—from Galácticos and United treble heroes to early Sporting CP veterans.',
    validationRule: {
      id: 'teammate_cristiano_ronaldo',
      label: 'Roster Overlap: Sporting · Man Utd · Real Madrid · Juventus · Al-Nassr · Portugal',
      tags: ['teammate', 'played-with', 'cristiano-ronaldo'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Sporting CP (2002–2003)',
        description: 'Early senior debut season in Lisbon',
        answers: [
          ['Ricardo Quaresma', 52, 'Sporting CP (2002–2003) & Portugal', ['quaresma']],
          ['Mário Jardel', 74, 'Sporting CP (2002–2003)', ['jardel']],
          ['João Pinto', 78, 'Sporting CP (2002–2003) & Portugal', ['joao pinto']],
          ['Beto', 88, 'Sporting CP (2002–2003) & Portugal'],
          ['Pedro Barbosa', 100, 'Sporting CP (2002–2003) captain', ['barbosa']],
        ],
      },
      {
        label: 'Manchester United (2003–09 & 2021–22)',
        description: 'Both Old Trafford spells',
        answers: [
          ['Wayne Rooney', 14, 'Man Utd (2004–2009)', ['rooney']],
          ['Rio Ferdinand', 28, 'Man Utd (2003–2009)', ['ferdinand']],
          ['Paul Scholes', 26, 'Man Utd (2003–2009)', ['scholes']],
          ['Ryan Giggs', 26, 'Man Utd (2003–2009)', ['giggs']],
          ['Bruno Fernandes', 18, 'Man Utd (2021–2022) & Portugal', ['bruno']],
          ['David de Gea', 30, 'Man Utd (2021–2022)', ['de gea']],
          ['Marcus Rashford', 24, 'Man Utd (2021–2022)', ['rashford']],
          ['Casemiro', 22, 'Real Madrid & Man Utd (2022)', ['casemiro']],
        ],
      },
      {
        label: 'Real Madrid (2009–2018)',
        description: 'Four Champions League titles in Madrid',
        answers: [
          ['Karim Benzema', 10, 'Real Madrid (2009–2018)', ['benzema']],
          ['Sergio Ramos', 12, 'Real Madrid (2009–2018)', ['ramos']],
          ['Luka Modrić', 14, 'Real Madrid (2012–2018)', ['modric', 'luka modric']],
          ['Toni Kroos', 18, 'Real Madrid (2014–2018)', ['kroos']],
          ['Gareth Bale', 16, 'Real Madrid (2013–2018)', ['bale']],
          ['Marcelo', 18, 'Real Madrid (2009–2018)', ['marcelo']],
          ['Pepe', 24, 'Real Madrid (2009–2017) & Portugal', ['pepe']],
        ],
      },
      {
        label: 'Juventus (2018–2021)',
        description: 'Three seasons in Turin',
        answers: [
          ['Paulo Dybala', 22, 'Juventus (2018–2021)', ['dybala']],
          ['Giorgio Chiellini', 34, 'Juventus (2018–2021)', ['chiellini']],
          ['Gianluigi Buffon', 30, 'Juventus (2019–2021)', ['buffon']],
          ['Matthijs de Ligt', 32, 'Juventus (2019–2021)', ['de ligt']],
          ['Federico Chiesa', 36, 'Juventus (2020–2021)', ['chiesa']],
        ],
      },
      {
        label: 'Al-Nassr (2023–)',
        description: 'Saudi Pro League squadmates',
        answers: [
          ['Sadio Mané', 24, 'Al-Nassr (2023–)', ['mane', 'sadio mane']],
          ['Marcelo Brozović', 42, 'Al-Nassr (2023–)', ['brozovic']],
          ['Aymeric Laporte', 40, 'Al-Nassr (2023–2025)', ['laporte']],
          ['Otávio', 50, 'Al-Nassr & Portugal', ['otavio']],
          ['Anderson Talisca', 58, 'Al-Nassr (2023–2025)', ['talisca']],
        ],
      },
      {
        label: 'Portugal (2003–)',
        description: 'Euro 2016 & Nations League generations',
        answers: [
          ['Bernardo Silva', 20, 'Portugal (2015–)', ['bernardo']],
          ['Rafael Leão', 24, 'Portugal (2021–)', ['leao', 'rafael leao']],
          ['Diogo Jota', 28, 'Portugal (2019–2025)', ['jota']],
          ['Luís Figo', 38, 'Portugal (2003–2006)', ['figo']],
          ['Deco', 42, 'Portugal (2003–2010)', ['deco']],
          ['Rui Costa', 46, 'Portugal (2003–2004)', ['rui costa']],
        ],
      },
    ],
  },

  // #2 — Played with Lionel Messi
  {
    id: 'cur-rare-133',
    topic: 'Played with Lionel Messi',
    prompt:
      'Name a player who played alongside Lionel Messi at club or international level.',
    criteria:
      'Shared a senior squad with Lionel Messi at Barcelona, Paris Saint-Germain, Inter Miami, or Argentina (excluding Messi himself).',
    hint: 'Think Xavi, Iniesta, Neymar, Suárez, Mbappé, Ramos, Di María, Julían Álvarez, or Inter Miami cuts like Benjamin Cremaschi and Robert Taylor.',
    difficulty: 1,
    note: 'Validated via Barcelona / PSG / Inter Miami / Argentina roster overlap + historical registry.',
    explanation:
      'From Pep’s tiki-taka Barcelona and the MSN trio to PSG’s star-studded frontline, World Cup champions Argentina, and Inter Miami, Messi’s teammate tree spans three continents.',
    validationRule: {
      id: 'teammate_lionel_messi',
      label: 'Roster Overlap: Barcelona · PSG · Inter Miami · Argentina',
      tags: ['teammate', 'played-with', 'lionel-messi'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Barcelona (2004–2021)',
        description: '17 senior seasons at Camp Nou',
        answers: [
          ['Xavi Hernández', 14, 'Barcelona (2004–2015)', ['xavi', 'xavi hernandez']],
          ['Andrés Iniesta', 14, 'Barcelona (2004–2018)', ['iniesta']],
          ['Luis Suárez', 12, 'Barcelona (2014–2020) & Inter Miami (2024–)', ['suarez']],
          ['Neymar', 10, 'Barcelona (2013–2017) & PSG (2021–2023)', ['neymar jr']],
          ['Ronaldinho', 18, 'Barcelona (2004–2008)', ['ronaldinho gaucho']],
          ['Sergio Busquets', 16, 'Barcelona (2008–2021) & Inter Miami (2023–)', ['busquets']],
          ['Jordi Alba', 20, 'Barcelona (2012–2021) & Inter Miami (2023–)', ['alba']],
          ['Pedri', 22, 'Barcelona (2020–2021)', ['pedri']],
        ],
      },
      {
        label: 'Paris Saint-Germain (2021–2023)',
        description: 'Two Ligue 1 title campaigns in Paris',
        answers: [
          ['Kylian Mbappé', 12, 'PSG (2021–2023)', ['mbappe', 'kylian mbappe']],
          ['Sergio Ramos', 18, 'PSG (2021–2023)', ['ramos']],
          ['Achraf Hakimi', 28, 'PSG (2021–2023)', ['hakimi']],
          ['Gianluigi Donnarumma', 30, 'PSG (2021–2023)', ['donnarumma']],
          ['Marquinhos', 32, 'PSG (2021–2023)', ['marquinhos']],
          ['Vitinha', 34, 'PSG (2022–2023)', ['vitinha']],
        ],
      },
      {
        label: 'Inter Miami (2023–)',
        description: 'MLS & Leagues Cup era in South Florida',
        answers: [
          ['Rodrigo De Paul', 26, 'Argentina & Inter Miami', ['de paul']],
          ['Drake Callender', 72, 'Inter Miami (2023–2025)', ['callender']],
          ['Benjamin Cremaschi', 68, 'Inter Miami (2023–)', ['cremaschi']],
          ['Leonardo Campana', 74, 'Inter Miami (2023–2024)', ['campana']],
          ['Robert Taylor', 78, 'Inter Miami (2023–)', ['robert taylor']],
          ['Diego Gómez', 100, 'Inter Miami (2023–2024)', ['diego gomez']],
        ],
      },
      {
        label: 'Argentina (2005–)',
        description: 'World Cup & Copa América squads',
        answers: [
          ['Ángel Di María', 16, 'PSG (2021–2022) & Argentina', ['di maria']],
          ['Emiliano Martínez', 22, 'Argentina (2021–)', ['dibu', 'martinez']],
          ['Julián Álvarez', 24, 'Argentina (2021–)', ['alvarez', 'julian alvarez']],
          ['Lautaro Martínez', 26, 'Argentina (2018–)', ['lautaro']],
          ['Alexis Mac Allister', 28, 'Argentina (2019–)', ['mac allister']],
          ['Enzo Fernández', 28, 'Argentina (2022–)', ['enzo fernandez']],
          ['Sergio Agüero', 22, 'Argentina (2006–2021)', ['aguero', 'kun aguero']],
        ],
      },
    ],
  },

  // #3 — Played with Luka Modrić
  {
    id: 'cur-rare-134',
    topic: 'Played with Luka Modrić',
    prompt:
      'Name a player who played alongside Luka Modrić at club or international level.',
    criteria:
      'Shared a senior squad with Luka Modrić at Dinamo Zagreb, Tottenham Hotspur, Real Madrid, AC Milan, or Croatia (excluding Modrić himself).',
    hint: 'From KCM at Real Madrid (Kroos, Casemiro) and Spurs stars (Bale, Kane, Crouch, van der Vaart) to Croatia’s 2018 finalists and Dinamo Zagreb teammates.',
    difficulty: 2,
    note: 'Validated via Dinamo Zagreb / Tottenham / Real Madrid / AC Milan / Croatia roster overlap + historical registry.',
    explanation:
      'Modrić’s career links Dinamo Zagreb cult figures and White Hart Lane favorites to six Champions League crowns in Madrid and Croatia’s golden generation.',
    validationRule: {
      id: 'teammate_luka_modric',
      label: 'Roster Overlap: Dinamo Zagreb · Tottenham · Real Madrid · AC Milan · Croatia',
      tags: ['teammate', 'played-with', 'luka-modric'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Dinamo Zagreb (2003–2008)',
        description: 'Early Croatian league dominance',
        answers: [
          ['Eduardo da Silva', 62, 'Dinamo Zagreb (2003–2007) & Croatia', ['eduardo']],
          ['Vedran Ćorluka', 60, 'Dinamo Zagreb, Tottenham & Croatia', ['corluka']],
          ['Niko Kranjčar', 64, 'Dinamo Zagreb, Tottenham & Croatia', ['kranjcar']],
          ['Ognjen Vukojević', 82, 'Dinamo Zagreb & Croatia', ['vukojevic']],
          ['Sammir', 88, 'Dinamo Zagreb (2007–2008)'],
          ['Mihael Mikić', 94, 'Dinamo Zagreb (2004–2008)', ['mikic']],
          ['Zoran Mamić', 100, 'Dinamo Zagreb (2005–2007)', ['mamic']],
        ],
      },
      {
        label: 'Tottenham Hotspur (2008–2012)',
        description: 'Harry Redknapp era & UCL run at White Hart Lane',
        answers: [
          ['Gareth Bale', 18, 'Tottenham (2008–2012) & Real Madrid (2013–2022)', ['bale']],
          ['Harry Kane', 32, 'Tottenham Hotspur (2011–2012)', ['kane']],
          ['Rafael van der Vaart', 48, 'Tottenham Hotspur (2010–2012)', ['van der vaart']],
          ['Peter Crouch', 52, 'Tottenham Hotspur (2009–2011)', ['crouch']],
          ['Jermain Defoe', 50, 'Tottenham Hotspur (2009–2012)', ['defoe']],
          ['Robbie Keane', 56, 'Tottenham Hotspur (2009–2011)', ['robbie keane']],
        ],
      },
      {
        label: 'Real Madrid (2012–2025)',
        description: 'Six-time Champions League midfield icon',
        answers: [
          ['Cristiano Ronaldo', 10, 'Real Madrid (2012–2018)', ['cr7', 'ronaldo']],
          ['Toni Kroos', 12, 'Real Madrid (2014–2024)', ['kroos']],
          ['Casemiro', 16, 'Real Madrid (2013–2022)', ['casemiro']],
          ['Karim Benzema', 16, 'Real Madrid (2012–2023)', ['benzema']],
          ['Sergio Ramos', 18, 'Real Madrid (2012–2021)', ['ramos']],
          ['Kylian Mbappé', 20, 'Real Madrid (2024–2025)', ['mbappe', 'kylian mbappe']],
          ['Jude Bellingham', 22, 'Real Madrid (2023–2025)', ['bellingham']],
          ['Vinícius Jr', 22, 'Real Madrid (2018–2025)', ['vinicius', 'vini jr']],
        ],
      },
      {
        label: 'Croatia (2006–)',
        description: '2018 World Cup finalists & 2022 bronze medallists',
        answers: [
          ['Ivan Rakitić', 26, 'Croatia (2007–2019)', ['rakitic']],
          ['Mateo Kovačić', 24, 'Real Madrid & Croatia', ['kovacic']],
          ['Mario Mandžukić', 32, 'Dinamo Zagreb (2007–2008) & Croatia', ['mandzukic']],
          ['Ivan Perišić', 30, 'Croatia (2011–)', ['perisic']],
          ['Joško Gvardiol', 34, 'Croatia (2021–)', ['gvardiol']],
          ['Marcelo Brozović', 36, 'Croatia (2014–2024)', ['brozovic']],
        ],
      },
    ],
  },

  // #4 — Played with Kevin De Bruyne
  {
    id: 'cur-rare-135',
    topic: 'Played with Kevin De Bruyne',
    prompt:
      'Name a player who played alongside Kevin De Bruyne at club or international level.',
    criteria:
      'Shared a senior squad with Kevin De Bruyne at Genk, Chelsea, Werder Bremen, VfL Wolfsburg, Manchester City, Napoli, or Belgium (excluding De Bruyne himself).',
    hint: 'From Haaland, Agüero, Foden, and Salah (briefly at Chelsea!) to Wolfsburg’s Bas Dost & Perišić, Werder Bremen’s Arnautović, and Genk’s Jelle Vossen.',
    difficulty: 2,
    note: 'Validated via Genk / Chelsea / Werder Bremen / Wolfsburg / Man City / Napoli / Belgium roster overlap + historical registry.',
    explanation:
      'De Bruyne’s path through Belgium, Germany, England, and Italy overlaps with surprising teammates like Mohamed Salah at Chelsea, Marko Arnautović at Werder Bremen, and Bas Dost at Wolfsburg.',
    validationRule: {
      id: 'teammate_kevin_de_bruyne',
      label: 'Roster Overlap: Genk · Chelsea · Werder Bremen · Wolfsburg · Man City · Napoli · Belgium',
      tags: ['teammate', 'played-with', 'kevin-de-bruyne'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Genk (2008–2012)',
        description: 'Breakthrough title in Belgium',
        answers: [
          ['Thibaut Courtois', 24, 'Genk (2009–2011) & Belgium', ['courtois']],
          ['Christian Benteke', 54, 'Genk & Belgium (2010–2022)', ['benteke']],
          ['Jelle Vossen', 86, 'Genk (2009–2012) & Belgium', ['vossen']],
          ['Elyaniv Barda', 100, 'Genk (2008–2012)', ['barda']],
        ],
      },
      {
        label: 'Chelsea (2012–2014)',
        description: 'Brief Stamford Bridge spell',
        answers: [
          ['Eden Hazard', 16, 'Chelsea (2013) & Belgium', ['hazard']],
          ['Mohamed Salah', 34, 'Chelsea (Jan 2014 overlap)', ['salah', 'mo salah']],
          ['Frank Lampard', 36, 'Chelsea (2013–2014)', ['lampard']],
          ['John Terry', 36, 'Chelsea (2013–2014)', ['terry']],
          ['Juan Mata', 42, 'Chelsea (2013–2014)', ['mata']],
          ['Petr Čech', 40, 'Chelsea (2013–2014)', ['cech']],
        ],
      },
      {
        label: 'Werder Bremen & Wolfsburg (2012–15)',
        description: 'Bundesliga breakout & Player of the Year season',
        answers: [
          ['Ivan Perišić', 40, 'VfL Wolfsburg (2014–2015)', ['perisic']],
          ['Bas Dost', 62, 'VfL Wolfsburg (2014–2015)', ['dost']],
          ['Naldo', 64, 'VfL Wolfsburg (2014–2015)'],
          ['André Schürrle', 52, 'Chelsea (2013) & Wolfsburg (2015)', ['schurrle']],
          ['Marko Arnautović', 58, 'Werder Bremen (2012–2013)', ['arnautovic']],
          ['Sokratis Papastathopoulos', 66, 'Werder Bremen (2012–2013)', ['sokratis']],
        ],
      },
      {
        label: 'Manchester City (2015–2025)',
        description: 'Six Premier League titles & the 2023 treble',
        answers: [
          ['Erling Haaland', 12, 'Man City (2022–2025)', ['haaland']],
          ['Sergio Agüero', 16, 'Man City (2015–2021)', ['aguero', 'kun aguero']],
          ['David Silva', 22, 'Man City (2015–2020)', ['david silva']],
          ['Phil Foden', 18, 'Man City (2017–2025)', ['foden']],
          ['Rodri', 20, 'Man City (2019–2025)', ['rodri']],
          ['Bernardo Silva', 22, 'Man City (2017–2025)', ['bernardo']],
          ['Vincent Kompany', 24, 'Man City (2015–2019) & Belgium', ['kompany']],
        ],
      },
      {
        label: 'Belgium (2010–)',
        description: 'Red Devils Golden Generation',
        answers: [
          ['Romelu Lukaku', 20, 'Chelsea & Belgium', ['lukaku']],
          ['Jérémy Doku', 26, 'Man City (2023–2025) & Belgium', ['doku']],
          ['Leandro Trossard', 38, 'Belgium (2020–)', ['trossard']],
          ['Jan Vertonghen', 44, 'Belgium (2010–2024)', ['vertonghen']],
          ['Toby Alderweireld', 44, 'Belgium (2010–2022)', ['alderweireld']],
          ['Axel Witsel', 46, 'Belgium (2010–2024)', ['witsel']],
        ],
      },
    ],
  },

  // #5 — Played with Kylian Mbappé
  {
    id: 'cur-rare-136',
    topic: 'Played with Kylian Mbappé',
    prompt:
      'Name a player who played alongside Kylian Mbappé at club or international level.',
    criteria:
      'Shared a senior squad with Kylian Mbappé at AS Monaco, Paris Saint-Germain, Real Madrid, or France (excluding Mbappé himself).',
    hint: 'Obvious picks are Messi, Neymar, Bellingham, Vinícius, and Griezmann—deeper picks live in Monaco 2016–17 (Falcao, Fabinho, Glik, Toulalan, Valère Germain).',
    difficulty: 1,
    note: 'Validated via AS Monaco / PSG / Real Madrid / France roster overlap + historical registry.',
    explanation:
      'Before turning 28, Mbappé already played alongside Messi, Neymar, Ramos, Modrić, Bellingham, Vinícius Jr, Benzema, and Monaco’s 2016–17 title heroes.',
    validationRule: {
      id: 'teammate_kylian_mbappe',
      label: 'Roster Overlap: AS Monaco · PSG · Real Madrid · France',
      tags: ['teammate', 'played-with', 'kylian-mbappe'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'AS Monaco (2015–2017)',
        description: '2016–17 Ligue 1 champions & UCL semi-finalists',
        answers: [
          ['Bernardo Silva', 30, 'AS Monaco (2015–2017)', ['bernardo']],
          ['Radamel Falcao', 38, 'AS Monaco (2016–2017)', ['falcao']],
          ['Fabinho', 40, 'AS Monaco (2015–2017)', ['fabinho']],
          ['João Moutinho', 48, 'AS Monaco (2015–2017)', ['moutinho']],
          ['Kamil Glik', 68, 'AS Monaco (2016–2017)', ['glik']],
          ['Valère Germain', 74, 'AS Monaco (2016–2017)', ['germain']],
          ['Jérémy Toulalan', 100, 'AS Monaco (2015–2016)', ['toulalan']],
        ],
      },
      {
        label: 'Paris Saint-Germain (2017–2024)',
        description: 'Club all-time top scorer era in Paris',
        answers: [
          ['Lionel Messi', 10, 'PSG (2021–2023)', ['messi']],
          ['Neymar', 12, 'PSG (2017–2023)', ['neymar jr']],
          ['Sergio Ramos', 22, 'PSG (2021–2023)', ['ramos']],
          ['Edinson Cavani', 28, 'PSG (2017–2020)', ['cavani']],
          ['Ángel Di María', 26, 'PSG (2017–2022)', ['di maria']],
          ['Achraf Hakimi', 24, 'PSG (2021–2024)', ['hakimi']],
          ['Gianluigi Buffon', 30, 'PSG (2018–2019)', ['buffon']],
          ['Ousmane Dembélé', 20, 'PSG (2023–2024) & France', ['dembele']],
        ],
      },
      {
        label: 'Real Madrid (2024–)',
        description: 'Santiago Bernabéu Galáctico chapter',
        answers: [
          ['Vinícius Jr', 14, 'Real Madrid (2024–)', ['vinicius', 'vini jr']],
          ['Jude Bellingham', 16, 'Real Madrid (2024–)', ['bellingham']],
          ['Luka Modrić', 20, 'Real Madrid (2024–2025)', ['modric']],
          ['Rodrygo', 22, 'Real Madrid (2024–)'],
          ['Federico Valverde', 24, 'Real Madrid (2024–)', ['valverde']],
          ['Thibaut Courtois', 26, 'Real Madrid (2024–)', ['courtois']],
          ['Arda Güler', 28, 'Real Madrid (2024–)', ['guler', 'arda guler']],
        ],
      },
      {
        label: 'France (2017–)',
        description: '2018 World Cup winners & 2022 finalists',
        answers: [
          ['Antoine Griezmann', 18, 'France (2017–2024)', ['griezmann']],
          ['Karim Benzema', 20, 'France (2021–2022)', ['benzema']],
          ['Paul Pogba', 22, 'France (2017–2022)', ['pogba']],
          ['N’Golo Kanté', 26, 'France (2017–)', ['kante']],
          ['Olivier Giroud', 28, 'France (2017–2024)', ['giroud']],
          ['Hugo Lloris', 30, 'France (2017–2022)', ['lloris']],
        ],
      },
    ],
  },

  // #6 — Played with Neymar
  {
    id: 'cur-rare-137',
    topic: 'Played with Neymar',
    prompt:
      'Name a player who played alongside Neymar at club or international level.',
    criteria:
      'Shared a senior squad with Neymar at Santos, Barcelona, Paris Saint-Germain, Al-Hilal, or Brazil (excluding Neymar himself).',
    hint: 'From Messi, Suárez, and Mbappé to Al-Hilal signings (Mitrović, Koulibaly, Bounou) and Santos 2009–13 stars like Ganso, Elano, Edu Dracena, and Arouca.',
    difficulty: 1,
    note: 'Validated via Santos / Barcelona / PSG / Al-Hilal / Brazil roster overlap + historical registry.',
    explanation:
      'Neymar bridged the MSN era at Barcelona, Paris’s superstar project, Saudi Pro League’s Al-Hilal, two spells at Santos, and over a decade as Brazil’s talisman.',
    validationRule: {
      id: 'teammate_neymar',
      label: 'Roster Overlap: Santos · Barcelona · PSG · Al-Hilal · Brazil',
      tags: ['teammate', 'played-with', 'neymar'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Santos (2009–13 & 2025–)',
        description: 'Vila Belmiro breakout & Libertadores triumph',
        answers: [
          ['Paulo Henrique Ganso', 44, 'Santos (2009–2012) & Brazil', ['ganso']],
          ['Alex Sandro', 42, 'Santos (2010–2011) & Brazil', ['alex sandro']],
          ['Danilo', 38, 'Santos (2011) & Brazil', ['danilo']],
          ['Elano', 56, 'Santos (2011–2012) & Brazil'],
          ['Robinho', 48, 'Santos (2010) & Brazil'],
          ['Edu Dracena', 74, 'Santos (2009–2013)'],
          ['Arouca', 78, 'Santos (2010–2013)'],
          ['Rafael Cabral', 100, 'Santos (2010–2013)', ['rafael cabral']],
        ],
      },
      {
        label: 'Barcelona (2013–2017)',
        description: 'The MSN treble years',
        answers: [
          ['Lionel Messi', 10, 'Barcelona (2013–2017) & PSG (2021–2023)', ['messi']],
          ['Luis Suárez', 14, 'Barcelona (2014–2017)', ['suarez']],
          ['Andrés Iniesta', 20, 'Barcelona (2013–2017)', ['iniesta']],
          ['Xavi Hernández', 22, 'Barcelona (2013–2015)', ['xavi']],
          ['Sergio Busquets', 24, 'Barcelona (2013–2017)', ['busquets']],
          ['Ivan Rakitić', 32, 'Barcelona (2014–2017)', ['rakitic']],
          ['Jordi Alba', 28, 'Barcelona (2013–2017)', ['alba']],
        ],
      },
      {
        label: 'Paris Saint-Germain (2017–2023)',
        description: 'World-record €222m Paris chapter',
        answers: [
          ['Kylian Mbappé', 12, 'PSG (2017–2023)', ['mbappe', 'kylian mbappe']],
          ['Sergio Ramos', 26, 'PSG (2021–2023)', ['ramos']],
          ['Edinson Cavani', 30, 'PSG (2017–2020)', ['cavani']],
          ['Marco Verratti', 32, 'PSG (2017–2023)', ['verratti']],
          ['Thiago Silva', 26, 'PSG (2017–2020) & Brazil', ['thiago silva']],
          ['Marquinhos', 28, 'PSG (2017–2023) & Brazil', ['marquinhos']],
        ],
      },
      {
        label: 'Al-Hilal (2023–2025)',
        description: 'Riyadh spell alongside European imports',
        answers: [
          ['Kalidou Koulibaly', 44, 'Al-Hilal (2023–2025)', ['koulibaly']],
          ['Aleksandar Mitrović', 46, 'Al-Hilal (2023–2025)', ['mitrovic']],
          ['Yassine Bounou', 48, 'Al-Hilal (2023–2025)', ['bono', 'bounou']],
          ['Rúben Neves', 46, 'Al-Hilal (2023–2025)', ['ruben neves']],
          ['Malcom', 50, 'Al-Hilal (2023–2025)'],
          ['Salem Al-Dawsari', 64, 'Al-Hilal (2023–2025)', ['al dawsari']],
        ],
      },
      {
        label: 'Brazil (2010–)',
        description: 'Seleção all-time top scorer era',
        answers: [
          ['Vinícius Jr', 20, 'Brazil (2019–)', ['vinicius', 'vini jr']],
          ['Rodrygo', 26, 'Brazil (2019–)'],
          ['Alisson', 28, 'Brazil (2015–)', ['alisson becker']],
          ['Casemiro', 26, 'Brazil (2011–)'],
          ['Philippe Coutinho', 28, 'Brazil (2010–2022)', ['coutinho']],
          ['Richarlison', 36, 'Brazil (2018–)'],
        ],
      },
    ],
  },

  // #7 — Played with Zinédine Zidane
  {
    id: 'cur-rare-138',
    topic: 'Played with Zinédine Zidane',
    prompt:
      'Name a player who played alongside Zinédine Zidane at club or international level.',
    criteria:
      'Shared a senior squad with Zinédine Zidane at AS Cannes, Bordeaux, Juventus, Real Madrid, or France (excluding Zidane himself).',
    hint: 'Think Galácticos (R9, Beckham, Figo, Ramos), Juventus icons (Del Piero, Davids, Inzaghi), France ’98/’06 stars, or AS Cannes deep cuts like Franck Durix.',
    difficulty: 2,
    note: 'Validated via Cannes / Bordeaux / Juventus / Real Madrid / France roster overlap + historical registry.',
    explanation:
      'Zidane’s playing timeline connects late-80s French Riviera club AS Cannes to Bordeaux’s UEFA Cup finalists, Lippi’s Juventus, Real Madrid’s Galácticos, and France’s golden era.',
    validationRule: {
      id: 'teammate_zinedine_zidane',
      label: 'Roster Overlap: Cannes · Bordeaux · Juventus · Real Madrid · France',
      tags: ['teammate', 'played-with', 'zinedine-zidane'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'AS Cannes (1989–1992)',
        description: 'Zidane’s first senior club on the Côte d’Azur',
        answers: [
          ['Luis Fernández', 74, 'AS Cannes (1989–1992)', ['luis fernandez']],
          ['Aljoša Asanović', 90, 'AS Cannes (1991–1992)', ['asanovic']],
          ['Franck Durix', 96, 'AS Cannes (1989–1992)', ['durix']],
          ['Jean-Luc Sassus', 100, 'AS Cannes (1989–1992)', ['sassus']],
        ],
      },
      {
        label: 'Bordeaux (1992–1996)',
        description: 'Run to the 1996 UEFA Cup Final',
        answers: [
          ['Bixente Lizarazu', 42, 'Bordeaux (1992–1996) & France', ['lizarazu']],
          ['Christophe Dugarry', 48, 'Bordeaux (1992–1996) & France', ['dugarry']],
          ['Sylvain Wiltord', 52, 'Bordeaux & France (1999–2006)', ['wiltord']],
          ['Richard Witschge', 80, 'Bordeaux (1993–1996)', ['witschge']],
          ['Gaëtan Huard', 86, 'Bordeaux (1992–1996)', ['huard']],
        ],
      },
      {
        label: 'Juventus (1996–2001)',
        description: 'Two Serie A titles & two UCL finals in Turin',
        answers: [
          ['Alessandro Del Piero', 26, 'Juventus (1996–2001)', ['del piero']],
          ['Edgar Davids', 34, 'Juventus (1997–2001)', ['davids']],
          ['Filippo Inzaghi', 36, 'Juventus (1997–2001)', ['inzaghi']],
          ['Didier Deschamps', 34, 'Juventus (1996–1999) & France', ['deschamps']],
          ['David Trezeguet', 32, 'Juventus (2000–2001) & France', ['trezeguet']],
          ['Edwin van der Sar', 38, 'Juventus (1999–2001)', ['van der sar']],
          ['Antonio Conte', 42, 'Juventus (1996–2001)', ['conte']],
        ],
      },
      {
        label: 'Real Madrid (2001–2006)',
        description: 'The original Galácticos era',
        answers: [
          ['Ronaldo Nazário', 14, 'Real Madrid (2002–2006)', ['r9', 'ronaldo nazario']],
          ['David Beckham', 18, 'Real Madrid (2003–2006)', ['beckham']],
          ['Luís Figo', 20, 'Real Madrid (2001–2005)', ['figo']],
          ['Roberto Carlos', 22, 'Real Madrid (2001–2006)', ['roberto carlos']],
          ['Raúl', 24, 'Real Madrid (2001–2006)', ['raul']],
          ['Iker Casillas', 24, 'Real Madrid (2001–2006)', ['casillas']],
          ['Sergio Ramos', 26, 'Real Madrid (2005–2006)', ['ramos']],
        ],
      },
      {
        label: 'France (1994–2006)',
        description: '1998 World Cup, Euro 2000 & 2006 Final',
        answers: [
          ['Thierry Henry', 16, 'France (1997–2006)', ['henry']],
          ['Patrick Vieira', 28, 'France (1997–2006)', ['vieira']],
          ['Lilian Thuram', 30, 'France (1994–2006)', ['thuram']],
          ['Franck Ribéry', 32, 'France (2006)', ['ribery']],
          ['Fabien Barthez', 36, 'France (1994–2006)', ['barthez']],
          ['Claude Makélélé', 34, 'Real Madrid & France', ['makelele']],
        ],
      },
    ],
  },

  // #8 — Played with Zlatan Ibrahimović
  {
    id: 'cur-rare-139',
    topic: 'Played with Zlatan Ibrahimović',
    prompt:
      'Name a player who played alongside Zlatan Ibrahimović at club or international level.',
    criteria:
      'Shared a senior squad with Zlatan Ibrahimović at Malmö FF, Ajax, Juventus, Inter Milan, Barcelona, AC Milan, PSG, Man Utd, LA Galaxy, or Sweden (excluding Zlatan himself).',
    hint: 'One of the widest teammate webs in football history—from Messi, Beckham, Rooney, and Buffon to Maxwell (4 clubs together!), Ashley Cole at LA Galaxy, and Malmö 1999–2001 veterans.',
    difficulty: 1,
    note: 'Validated via Malmö / Ajax / Juventus / Inter / Barcelona / AC Milan / PSG / Man Utd / LA Galaxy / Sweden overlap + historical registry.',
    explanation:
      'Ten teams across seven countries means Zlatan played with icons in virtually every major league—including sharing four separate clubs with Brazilian full-back Maxwell.',
    validationRule: {
      id: 'teammate_zlatan_ibrahimovic',
      label: 'Roster Overlap: Malmö · Ajax · Juventus · Inter · Barça · Milan · PSG · Man Utd · LA Galaxy · Sweden',
      tags: ['teammate', 'played-with', 'zlatan-ibrahimovic'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Malmö FF & Ajax (1999–2004)',
        description: 'Early breakout in Sweden and Amsterdam',
        answers: [
          ['Jonnie Fedel', 100, 'Malmö FF (1999–2001)', ['fedel']],
          ['Daniel Majstorović', 86, 'Malmö FF (2000–2001) & Sweden', ['majstorovic']],
          ['Niklas Skoog', 90, 'Malmö FF (2001)', ['skoog']],
          ['Wesley Sneijder', 36, 'Ajax (2002–2004)', ['sneijder']],
          ['Rafael van der Vaart', 42, 'Ajax (2001–2004)', ['van der vaart']],
          ['Jari Litmanen', 56, 'Ajax (2002–2004)', ['litmanen']],
        ],
      },
      {
        label: 'Juventus & Inter Milan (2004–2009)',
        description: 'Five dominant Serie A years',
        answers: [
          ['Gianluigi Buffon', 28, 'Juventus (2004–2006)', ['buffon']],
          ['Alessandro Del Piero', 28, 'Juventus (2004–2006)', ['del piero']],
          ['Fabio Cannavaro', 34, 'Juventus (2004–2006)', ['cannavaro']],
          ['Javier Zanetti', 34, 'Inter Milan (2006–2009)', ['zanetti']],
          ['Luís Figo', 34, 'Inter Milan (2006–2009)', ['figo']],
          ['Mario Balotelli', 34, 'Inter Milan (2007–2009)', ['balotelli']],
          ['Maxwell', 42, 'Ajax, Inter, Barcelona & PSG', ['maxwell']],
        ],
      },
      {
        label: 'Barcelona (2009–2010)',
        description: 'Single La Liga-winning season at Camp Nou',
        answers: [
          ['Lionel Messi', 10, 'Barcelona (2009–2010)', ['messi']],
          ['Xavi Hernández', 20, 'Barcelona (2009–2010)', ['xavi']],
          ['Andrés Iniesta', 20, 'Barcelona (2009–2010)', ['iniesta']],
          ['Thierry Henry', 22, 'Barcelona (2009–2010)', ['henry']],
          ['Sergio Busquets', 24, 'Barcelona (2009–2010)', ['busquets']],
        ],
      },
      {
        label: 'AC Milan (2010–12 & 2020–23)',
        description: 'Two Scudetto-winning spells with the Rossoneri',
        answers: [
          ['Ronaldinho', 22, 'AC Milan (2010)', ['ronaldinho gaucho']],
          ['Andrea Pirlo', 26, 'AC Milan (2010–2011)', ['pirlo']],
          ['Olivier Giroud', 28, 'AC Milan (2021–2023)', ['giroud']],
          ['Rafael Leão', 24, 'AC Milan (2020–2023)', ['leao', 'rafael leao']],
          ['Theo Hernández', 30, 'AC Milan (2020–2023)', ['theo']],
          ['Sandro Tonali', 36, 'AC Milan (2020–2023)', ['tonali']],
        ],
      },
      {
        label: 'PSG (2012–2016)',
        description: 'Four consecutive Ligue 1 crowns',
        answers: [
          ['Thiago Silva', 24, 'AC Milan (2010–2012) & PSG (2012–2016)', ['thiago silva']],
          ['David Beckham', 24, 'PSG (2013)', ['beckham']],
          ['Edinson Cavani', 26, 'PSG (2013–2016)', ['cavani']],
          ['Ángel Di María', 26, 'PSG (2015–2016)', ['di maria']],
          ['Marco Verratti', 30, 'PSG (2012–2016)', ['verratti']],
        ],
      },
      {
        label: 'Man Utd (2016–18), LA Galaxy (2018–19) & Sweden',
        description: 'Old Trafford, MLS & international legend',
        answers: [
          ['Paul Pogba', 20, 'Man Utd (2016–2018)', ['pogba']],
          ['Wayne Rooney', 22, 'Man Utd (2016–2017)', ['rooney']],
          ['Marcus Rashford', 28, 'Man Utd (2016–2018)', ['rashford']],
          ['Ashley Cole', 42, 'LA Galaxy (2018)', ['ashley cole']],
          ['Giovani dos Santos', 54, 'LA Galaxy (2018)', ['dos santos']],
          ['Romain Alessandrini', 74, 'LA Galaxy (2018–2019)', ['alessandrini']],
          ['Henrik Larsson', 44, 'Sweden (2001–2009)', ['larsson']],
          ['Freddie Ljungberg', 46, 'Sweden (2001–2008)', ['ljungberg']],
        ],
      },
    ],
  },

  // #9 — Played with Sergio Ramos
  {
    id: 'cur-rare-140',
    topic: 'Played with Sergio Ramos',
    prompt:
      'Name a player who played alongside Sergio Ramos at club or international level.',
    criteria:
      'Shared a senior squad with Sergio Ramos at Sevilla, Real Madrid, Paris Saint-Germain, or Spain (excluding Ramos himself).',
    hint: 'Unique perk: Ramos played with Ronaldo, Messi, Zidane, Neymar, AND Mbappé! Dig deep with Sevilla 2004–05 teammates like Pablo Alfaro, Javi Navarro, or Renato.',
    difficulty: 2,
    note: 'Validated via Sevilla / Real Madrid / PSG / Spain roster overlap + historical registry.',
    explanation:
      'Few defenders ever share a pitch with Cristiano Ronaldo, Lionel Messi, Zinédine Zidane, Neymar, Kylian Mbappé, Xavi, and Iniesta—plus two separate spells at boyhood club Sevilla.',
    validationRule: {
      id: 'teammate_sergio_ramos',
      label: 'Roster Overlap: Sevilla · Real Madrid · PSG · Spain',
      tags: ['teammate', 'played-with', 'sergio-ramos'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'Sevilla (2004–05 & 2023–24)',
        description: 'Boyhood breakthrough & emotional return',
        answers: [
          ['Jesús Navas', 40, 'Sevilla (2004–05, 2023–24) & Spain', ['jesus navas']],
          ['Dani Alves', 36, 'Sevilla (2004–2005)', ['alves']],
          ['Ivan Rakitić', 44, 'Sevilla (2023–2024)', ['rakitic']],
          ['Julio Baptista', 58, 'Sevilla (2004–2005) & Real Madrid', ['baptista']],
          ['Renato', 84, 'Sevilla (2004–2005)'],
          ['Javi Navarro', 88, 'Sevilla (2004–2005)', ['javi navarro']],
          ['Pablo Alfaro', 100, 'Sevilla (2004–2005)', ['alfaro']],
        ],
      },
      {
        label: 'Real Madrid (2005–2021)',
        description: '16 seasons & 4 Champions League trophies',
        answers: [
          ['Cristiano Ronaldo', 10, 'Real Madrid (2009–2018)', ['cr7', 'ronaldo']],
          ['Karim Benzema', 16, 'Real Madrid (2009–2021)', ['benzema']],
          ['Luka Modrić', 18, 'Real Madrid (2012–2021)', ['modric']],
          ['Toni Kroos', 20, 'Real Madrid (2014–2021)', ['kroos']],
          ['Zinédine Zidane', 22, 'Real Madrid (2005–2006)', ['zidane']],
          ['Marcelo', 22, 'Real Madrid (2007–2021)', ['marcelo']],
          ['Iker Casillas', 20, 'Real Madrid (2005–2015) & Spain', ['casillas']],
          ['David Beckham', 28, 'Real Madrid (2005–2007)', ['beckham']],
        ],
      },
      {
        label: 'Paris Saint-Germain (2021–2023)',
        description: 'Two Ligue 1 titles alongside MNM',
        answers: [
          ['Lionel Messi', 12, 'PSG (2021–2023)', ['messi']],
          ['Neymar', 16, 'PSG (2021–2023)', ['neymar jr']],
          ['Kylian Mbappé', 18, 'PSG (2021–2023)', ['mbappe']],
          ['Achraf Hakimi', 28, 'PSG (2021–2023)', ['hakimi']],
          ['Gianluigi Donnarumma', 30, 'PSG (2021–2023)', ['donnarumma']],
        ],
      },
      {
        label: 'Spain (2005–2021)',
        description: '2010 World Cup & back-to-back Euro winners',
        answers: [
          ['Xavi Hernández', 20, 'Spain (2005–2014)', ['xavi']],
          ['Andrés Iniesta', 20, 'Spain (2006–2018)', ['iniesta']],
          ['Gerard Piqué', 20, 'Spain (2009–2018)', ['pique']],
          ['Sergio Busquets', 24, 'Spain (2009–2021)', ['busquets']],
          ['Fernando Torres', 28, 'Spain (2005–2014)', ['torres']],
          ['David Villa', 30, 'Spain (2005–2017)', ['villa']],
        ],
      },
    ],
  },

  // #10 — Played with Virgil van Dijk
  {
    id: 'cur-rare-141',
    topic: 'Played with Virgil van Dijk',
    prompt:
      'Name a player who played alongside Virgil van Dijk at club or international level.',
    criteria:
      'Shared a senior squad with Virgil van Dijk at FC Groningen, Celtic, Southampton, Liverpool, or the Netherlands (excluding van Dijk himself).',
    hint: 'From Salah, Mané, Alisson, and Robben to Southampton (Ward-Prowse, Pellè, Tadić), Celtic (Scott Brown, Samaras, Wanyama), and Groningen (Tadić, Kostić, Luciano).',
    difficulty: 2,
    note: 'Validated via Groningen / Celtic / Southampton / Liverpool / Netherlands roster overlap + historical registry.',
    explanation:
      'Van Dijk’s steady climb from Eredivisie side Groningen through Celtic and Southampton to Anfield captaincy connects cult favorites in Scotland and the south coast with Premier League champions.',
    validationRule: {
      id: 'teammate_virgil_van_dijk',
      label: 'Roster Overlap: Groningen · Celtic · Southampton · Liverpool · Netherlands',
      tags: ['teammate', 'played-with', 'virgil-van-dijk'],
    },
    acceptedAnswers: [],
    groups: [
      {
        label: 'FC Groningen (2011–2013)',
        description: 'Early Eredivisie years in the north',
        answers: [
          ['Dušan Tadić', 46, 'Groningen (2011–2012) & Southampton (2015–2018)', ['tadic', 'dusan tadic']],
          ['Filip Kostić', 68, 'Groningen (2012–2013)', ['kostic']],
          ['Leandro Bacuna', 82, 'Groningen (2011–2013)', ['bacuna']],
          ['Tim Matavž', 88, 'Groningen (2011)', ['matavz']],
          ['Luciano', 100, 'Groningen (2011–2013)'],
        ],
      },
      {
        label: 'Celtic (2013–2015)',
        description: 'Two Scottish Premiership titles at Parkhead',
        answers: [
          ['Scott Brown', 58, 'Celtic (2013–2015)'],
          ['Georgios Samaras', 68, 'Celtic (2013–2014)', ['samaras']],
          ['Leigh Griffiths', 72, 'Celtic (2014–2015)', ['griffiths']],
          ['Kris Commons', 74, 'Celtic (2013–2015)', ['commons']],
          ['Jason Denayer', 74, 'Celtic (2014–2015)', ['denayer']],
          ['Fraser Forster', 62, 'Celtic (2013–2014) & Southampton', ['forster']],
        ],
      },
      {
        label: 'Southampton (2015–2018)',
        description: 'Breakout Premier League years on the south coast',
        answers: [
          ['Sadio Mané', 16, 'Southampton (2015–2016) & Liverpool (2018–2022)', ['mane']],
          ['James Ward-Prowse', 48, 'Southampton (2015–2018)', ['ward prowse', 'jwp']],
          ['Pierre-Emile Højbjerg', 52, 'Southampton (2016–2018)', ['hojbjerg']],
          ['José Fonte', 54, 'Southampton (2015–2017)', ['fonte']],
          ['Victor Wanyama', 56, 'Celtic & Southampton (2015–2016)', ['wanyama']],
          ['Graziano Pellè', 62, 'Southampton (2015–2016)', ['pelle']],
        ],
      },
      {
        label: 'Liverpool (2018–)',
        description: 'Champions League & Premier League captaincy',
        answers: [
          ['Mohamed Salah', 10, 'Liverpool (2018–)', ['salah', 'mo salah']],
          ['Alisson', 18, 'Liverpool (2018–)', ['alisson becker']],
          ['Trent Alexander-Arnold', 16, 'Liverpool (2018–2025)', ['trent', 'taa']],
          ['Roberto Firmino', 22, 'Liverpool (2018–2023)', ['firmino']],
          ['Jordan Henderson', 26, 'Liverpool (2018–2023)', ['henderson']],
          ['Andrew Robertson', 24, 'Liverpool (2018–)', ['robertson', 'robbo']],
          ['Alexis Mac Allister', 26, 'Liverpool (2023–)', ['mac allister']],
        ],
      },
      {
        label: 'Netherlands (2015–)',
        description: 'Oranje captain across Euros & World Cups',
        answers: [
          ['Frenkie de Jong', 24, 'Netherlands (2018–)', ['de jong']],
          ['Memphis Depay', 28, 'Netherlands (2015–)', ['depay', 'memphis']],
          ['Cody Gakpo', 22, 'Liverpool (2023–) & Netherlands', ['gakpo']],
          ['Arjen Robben', 32, 'Netherlands (2015–2017)', ['robben']],
          ['Wesley Sneijder', 34, 'Netherlands (2015–2018)', ['sneijder']],
          ['Robin van Persie', 36, 'Netherlands (2015)', ['van persie', 'rvp']],
        ],
      },
    ],
  },
];
