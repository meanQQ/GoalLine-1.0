import type { CareerPathStep } from '../../types/mysteryPlayer';

/**
 * Verified chronological senior club career paths for multi-club active players
 * in SHARED_PLAYERS_POOL.
 *
 * Rules:
 * - Strictly excludes one-club players (every entry has >= 2 distinct senior clubs).
 * - Ordered chronologically from first senior club to the player's current 2026/27 club.
 * - Youth-only academies without senior league appearances are omitted, except where
 *   marked as the player's senior breakthrough ("Academy").
 */
export const PLAYER_CAREER_PATHS: Record<string, CareerPathStep[]> = {
  // === CHELSEA ===
  'martinez-emiliano': [
    { club: 'Arsenal', logoKey: 'arsenal', years: '2012–2020', fee: 'Academy' },
    { club: 'Reading', logoKey: 'reading', years: '2019', fee: 'Loan', isLoan: true },
    { club: 'Aston Villa', logoKey: 'aston-villa', years: '2020–2025', fee: '€20M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2025–', fee: '€35M' },
  ],
  'fofana-wesley': [
    { club: 'Saint-Etienne', logoKey: 'saint-etienne', years: '2019–2020', fee: 'Academy' },
    { club: 'Leicester City', logoKey: 'leicester-city', years: '2020–2022', fee: '€35M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2022–', fee: '€80M' },
  ],
  palmer: [
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2020–2023', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2023–', fee: '€47M' },
  ],
  caicedo: [
    { club: 'Independiente del Valle', logoKey: 'independiente-del-valle', years: '2019–2021', fee: 'Academy' },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2021–2023', fee: '€5M' },
    { club: 'Beerschot', logoKey: 'beerschot', years: '2021–2022', fee: 'Loan', isLoan: true },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2023–', fee: '€116M' },
  ],
  'pedro-neto': [
    { club: 'Braga', logoKey: 'braga', years: '2017–2019', fee: 'Academy' },
    { club: 'Lazio', logoKey: 'lazio', years: '2017–2019', fee: 'Loan', isLoan: true },
    { club: 'Wolverhampton Wanderers', logoKey: 'wolves', years: '2019–2024', fee: '€18M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2024–', fee: '€60M' },
  ],
  'joao-pedro': [
    { club: 'Fluminense', logoKey: 'fluminense', years: '2019', fee: 'Academy' },
    { club: 'Watford', logoKey: 'watford', years: '2020–2023', fee: '€11.5M' },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2023–2025', fee: '€34M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2025–', fee: '€64M' },
  ],
  lavia: [
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2021–2022', fee: 'Academy' },
    { club: 'Southampton', logoKey: 'southampton', years: '2022–2023', fee: '€12.5M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2023–', fee: '€62M' },
  ],
  welbeck: [
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2008–2014', fee: 'Academy' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2014–2019', fee: '€20M' },
    { club: 'Watford', logoKey: 'watford', years: '2019–2020', fee: 'Free' },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2020–2025', fee: 'Free' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2025–', fee: 'Free' },
  ],
  henderson: [
    { club: 'Sunderland', logoKey: 'sunderland', years: '2008–2011', fee: 'Academy' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2011–2023', fee: '€18M' },
    { club: 'Al-Ettifaq', logoKey: 'al-ettifaq', years: '2023–2024', fee: '€14M' },
    { club: 'Ajax', logoKey: 'ajax', years: '2024–2025', fee: 'Free' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2025–', fee: 'Free' },
  ],
  gittens: [
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2022–2025', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2025–', fee: '€60M' },
  ],
  rogers: [
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2019–2023', fee: '€4.5M' },
    { club: 'Bournemouth', logoKey: 'bournemouth', years: '2021–2022', fee: 'Loan', isLoan: true },
    { club: 'Aston Villa', logoKey: 'aston-villa', years: '2024–2026', fee: '€9.5M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2026–', fee: '€75M' },
  ],

  // === ARSENAL ===
  raya: [
    { club: 'Blackburn Rovers', logoKey: 'blackburn-rovers', years: '2014–2019', fee: 'Academy' },
    { club: 'Brentford', logoKey: 'brentford', years: '2019–2024', fee: '€3.3M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2023–', fee: '€32M' },
  ],
  kepa: [
    { club: 'Athletic Club', logoKey: 'athletic-club', years: '2016–2018', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2018–2025', fee: '€80M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2023–2024', fee: 'Loan', isLoan: true },
    { club: 'Bournemouth', logoKey: 'bournemouth', years: '2024–2025', fee: 'Loan', isLoan: true },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2025–', fee: '€6M' },
  ],
  saliba: [
    { club: 'Saint-Etienne', logoKey: 'saint-etienne', years: '2018–2019', fee: 'Academy' },
    { club: 'Nice', logoKey: 'nice', years: '2021', fee: 'Loan', isLoan: true },
    { club: 'Marseille', logoKey: 'marseille', years: '2021–2022', fee: 'Loan', isLoan: true },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2019–', fee: '€30M' },
  ],
  'gabriel-magalhaes': [
    { club: 'Avai', logoKey: 'avai', years: '2016–2017', fee: 'Academy' },
    { club: 'Lille', logoKey: 'lille', years: '2017–2020', fee: '€3M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2020–', fee: '€26M' },
  ],
  timber: [
    { club: 'Ajax', logoKey: 'ajax', years: '2020–2023', fee: 'Academy' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2023–', fee: '€40M' },
  ],
  odegaard: [
    { club: 'Stromsgodset', logoKey: 'stromsgodset', years: '2014–2015', fee: 'Academy' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2015–2021', fee: '€2.8M' },
    { club: 'Heerenveen', logoKey: 'heerenveen', years: '2017–2018', fee: 'Loan', isLoan: true },
    { club: 'Vitesse', logoKey: 'vitesse', years: '2018–2019', fee: 'Loan', isLoan: true },
    { club: 'Real Sociedad', logoKey: 'real-sociedad', years: '2019–2020', fee: 'Loan', isLoan: true },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2021–', fee: '€35M' },
  ],
  eze: [
    { club: 'Queens Park Rangers', logoKey: 'qpr', years: '2016–2020', fee: 'Free' },
    { club: 'Crystal Palace', logoKey: 'crystal-palace', years: '2020–2025', fee: '€17.8M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2025–', fee: '€70M' },
  ],
  merino: [
    { club: 'Osasuna', logoKey: 'osasuna', years: '2014–2016', fee: 'Academy' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2016–2017', fee: '€3.8M' },
    { club: 'Newcastle United', logoKey: 'newcastle', years: '2017–2018', fee: '€7M' },
    { club: 'Real Sociedad', logoKey: 'real-sociedad', years: '2018–2024', fee: '€12M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2024–', fee: '€32M' },
  ],
  rice: [
    { club: 'West Ham United', logoKey: 'west-ham', years: '2017–2023', fee: 'Academy' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2023–', fee: '€116.6M' },
  ],
  gyokeres: [
    { club: 'Brommapojkarna', logoKey: 'brommapojkarna', years: '2015–2017', fee: 'Academy' },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2018–2021', fee: '€1M' },
    { club: 'Coventry City', logoKey: 'coventry-city', years: '2021–2023', fee: '€1.2M' },
    { club: 'Sporting CP', logoKey: 'sporting-cp', years: '2023–2025', fee: '€24M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2025–', fee: '€75M' },
  ],
  madueke: [
    { club: 'PSV Eindhoven', logoKey: 'psv', years: '2019–2023', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2023–2025', fee: '€35M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2025–', fee: '€58M' },
  ],
  havertz: [
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2016–2020', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2020–2023', fee: '€80M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2023–', fee: '€75M' },
  ],
  'bruno-guimaraes': [
    { club: 'Lyon', logoKey: 'lyon', years: '2020–2022', fee: '€20M' },
    { club: 'Newcastle United', logoKey: 'newcastle', years: '2022–2026', fee: '€42M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2026–', fee: '€85M' },
  ],

  // === LIVERPOOL ===
  alisson: [
    { club: 'Internacional', logoKey: 'internacional', years: '2013–2016', fee: 'Academy' },
    { club: 'AS Roma', logoKey: 'as-roma', years: '2016–2018', fee: '€8M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2018–', fee: '€62.5M' },
  ],
  'van-dijk': [
    { club: 'Groningen', logoKey: 'groningen', years: '2011–2013', fee: 'Academy' },
    { club: 'Celtic', logoKey: 'celtic', years: '2013–2015', fee: '€3M' },
    { club: 'Southampton', logoKey: 'southampton', years: '2015–2018', fee: '€15.7M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2018–', fee: '€84.6M' },
  ],
  frimpong: [
    { club: 'Celtic', logoKey: 'celtic', years: '2019–2021', fee: '€0.4M' },
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2021–2025', fee: '€11M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2025–', fee: '€35M' },
  ],
  araujo: [
    { club: 'Boston River', logoKey: 'boston-river', years: '2017–2018', fee: '€0.5M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2018–2026', fee: '€4.7M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2026–', fee: '€65M' },
  ],
  wirtz: [
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2020–2025', fee: 'Academy' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2025–', fee: '€125M' },
  ],
  szoboszlai: [
    { club: 'Red Bull Salzburg', logoKey: 'rb-salzburg', years: '2018–2021', fee: '€0.5M' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2021–2023', fee: '€36M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2023–', fee: '€70M' },
  ],
  'mac-allister': [
    { club: 'Argentinos Juniors', logoKey: 'argentinos-juniors', years: '2016–2019', fee: 'Academy' },
    { club: 'Boca Juniors', logoKey: 'boca-juniors', years: '2019–2020', fee: 'Loan', isLoan: true },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2019–2023', fee: '€8M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2023–', fee: '€42M' },
  ],
  gravenberch: [
    { club: 'Ajax', logoKey: 'ajax', years: '2018–2022', fee: 'Academy' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2022–2023', fee: '€18.5M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2023–', fee: '€40M' },
  ],
  isak: [
    { club: 'AIK', logoKey: 'aik', years: '2016–2017', fee: 'Academy' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2017–2019', fee: '€8.6M' },
    { club: 'Willem II', logoKey: 'willem-ii', years: '2019', fee: 'Loan', isLoan: true },
    { club: 'Real Sociedad', logoKey: 'real-sociedad', years: '2019–2022', fee: '€15M' },
    { club: 'Newcastle United', logoKey: 'newcastle', years: '2022–2025', fee: '€70M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2025–', fee: '€145M' },
  ],
  chiesa: [
    { club: 'Fiorentina', logoKey: 'fiorentina', years: '2016–2020', fee: 'Academy' },
    { club: 'Juventus', logoKey: 'juventus', years: '2020–2024', fee: '€44.6M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2024–', fee: '€12M' },
  ],
  gakpo: [
    { club: 'PSV Eindhoven', logoKey: 'psv', years: '2018–2023', fee: 'Academy' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2023–', fee: '€42M' },
  ],
  ekitike: [
    { club: 'Stade de Reims', logoKey: 'reims', years: '2020–2022', fee: 'Academy' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2022–2024', fee: '€28.5M' },
    { club: 'Eintracht Frankfurt', logoKey: 'eintracht-frankfurt', years: '2024–2025', fee: '€16.5M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2025–', fee: '€90M' },
  ],
  barcola: [
    { club: 'Lyon', logoKey: 'lyon', years: '2021–2023', fee: 'Academy' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2023–2026', fee: '€45M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2026–', fee: '€85M' },
  ],

  // === MANCHESTER CITY ===
  donnarumma: [
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2015–2021', fee: 'Academy' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2021–2025', fee: 'Free' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2025–', fee: '€35M' },
  ],
  'ruben-dias': [
    { club: 'Benfica', logoKey: 'benfica', years: '2017–2020', fee: 'Academy' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2020–', fee: '€71.6M' },
  ],
  guehi: [
    { club: 'Chelsea', logoKey: 'chelsea', years: '2019–2021', fee: 'Academy' },
    { club: 'Swansea City', logoKey: 'swansea-city', years: '2020–2021', fee: 'Loan', isLoan: true },
    { club: 'Crystal Palace', logoKey: 'crystal-palace', years: '2021–2026', fee: '€23.3M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2026–', fee: '€65M' },
  ],
  gvardiol: [
    { club: 'Dinamo Zagreb', logoKey: 'dinamo-zagreb', years: '2019–2021', fee: 'Academy' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2021–2023', fee: '€36.8M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2023–', fee: '€90M' },
  ],
  kovacic: [
    { club: 'Dinamo Zagreb', logoKey: 'dinamo-zagreb', years: '2010–2013', fee: 'Academy' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2013–2015', fee: '€11M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2015–2019', fee: '€38M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2018–2023', fee: '€45M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2023–', fee: '€29M' },
  ],
  'enzo-fernandez': [
    { club: 'River Plate', logoKey: 'river-plate', years: '2019–2022', fee: 'Academy' },
    { club: 'Defensa y Justicia', logoKey: 'defensa-y-justicia', years: '2020–2021', fee: 'Loan', isLoan: true },
    { club: 'Benfica', logoKey: 'benfica', years: '2022–2023', fee: '€44M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2023–2026', fee: '€121M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2026–', fee: '€110M' },
  ],
  cherki: [
    { club: 'Lyon', logoKey: 'lyon', years: '2019–2025', fee: 'Academy' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2025–', fee: '€40M' },
  ],
  haaland: [
    { club: 'Bryne FK', logoKey: 'bryne', years: '2016–2017', fee: 'Academy' },
    { club: 'Molde', logoKey: 'molde', years: '2017–2019', fee: '€0.1M' },
    { club: 'Red Bull Salzburg', logoKey: 'rb-salzburg', years: '2019–2020', fee: '€8M' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2020–2022', fee: '€20M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2022–', fee: '€60M' },
  ],
  doku: [
    { club: 'Anderlecht', logoKey: 'anderlecht', years: '2018–2020', fee: 'Academy' },
    { club: 'Rennes', logoKey: 'rennes', years: '2020–2023', fee: '€26M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2023–', fee: '€60M' },
  ],

  // === MANCHESTER UNITED ===
  'de-ligt': [
    { club: 'Ajax', logoKey: 'ajax', years: '2016–2019', fee: 'Academy' },
    { club: 'Juventus', logoKey: 'juventus', years: '2019–2022', fee: '€85.5M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2022–2024', fee: '€67M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2024–', fee: '€45M' },
  ],
  mazraoui: [
    { club: 'Ajax', logoKey: 'ajax', years: '2018–2022', fee: 'Academy' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2022–2024', fee: 'Free' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2024–', fee: '€15M' },
  ],
  maguire: [
    { club: 'Sheffield United', logoKey: 'sheffield-united', years: '2011–2014', fee: 'Academy' },
    { club: 'Hull City', logoKey: 'hull-city', years: '2014–2017', fee: '€3.1M' },
    { club: 'Leicester City', logoKey: 'leicester-city', years: '2017–2019', fee: '€13.7M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2019–', fee: '€87M' },
  ],
  'lisandro-martinez': [
    { club: "Newell's Old Boys", logoKey: 'newells', years: '2016–2018', fee: 'Academy' },
    { club: 'Defensa y Justicia', logoKey: 'defensa-y-justicia', years: '2017–2019', fee: '€0.7M' },
    { club: 'Ajax', logoKey: 'ajax', years: '2019–2022', fee: '€7M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2022–', fee: '€57.4M' },
  ],
  'bruno-fernandes': [
    { club: 'Novara', logoKey: 'novara', years: '2012–2013', fee: '€0.04M' },
    { club: 'Udinese', logoKey: 'udinese', years: '2013–2016', fee: '€2.5M' },
    { club: 'Sampdoria', logoKey: 'sampdoria', years: '2016–2017', fee: '€6M' },
    { club: 'Sporting CP', logoKey: 'sporting-cp', years: '2017–2020', fee: '€9.7M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2020–', fee: '€65M' },
  ],
  mount: [
    { club: 'Vitesse', logoKey: 'vitesse', years: '2017–2018', fee: 'Loan', isLoan: true },
    { club: 'Derby County', logoKey: 'derby-county', years: '2018–2019', fee: 'Loan', isLoan: true },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2019–2023', fee: 'Academy' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2023–', fee: '€64.2M' },
  ],
  tielemans: [
    { club: 'Anderlecht', logoKey: 'anderlecht', years: '2013–2017', fee: 'Academy' },
    { club: 'AS Monaco', logoKey: 'as-monaco', years: '2017–2019', fee: '€25M' },
    { club: 'Leicester City', logoKey: 'leicester-city', years: '2019–2023', fee: '€45M' },
    { club: 'Aston Villa', logoKey: 'aston-villa', years: '2023–2026', fee: 'Free' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2026–', fee: '€38M' },
  ],
  rashford: [
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2016–2025', fee: 'Academy' },
    { club: 'Aston Villa', logoKey: 'aston-villa', years: '2025', fee: 'Loan', isLoan: true },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2025–2026', fee: 'Loan', isLoan: true },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2026–', fee: 'Return' },
  ],
  cunha: [
    { club: 'Sion', logoKey: 'sion', years: '2017–2018', fee: '€0.5M' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2018–2020', fee: '€15M' },
    { club: 'Hertha BSC', logoKey: 'hertha-bsc', years: '2020–2021', fee: '€18M' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2021–2023', fee: '€35M' },
    { club: 'Wolverhampton Wanderers', logoKey: 'wolves', years: '2023–2025', fee: '€50M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2025–', fee: '€74M' },
  ],
  mbeumo: [
    { club: 'Troyes', logoKey: 'troyes', years: '2018–2019', fee: 'Academy' },
    { club: 'Brentford', logoKey: 'brentford', years: '2019–2025', fee: '€6.5M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2025–', fee: '€75M' },
  ],
  sesko: [
    { club: 'Red Bull Salzburg', logoKey: 'rb-salzburg', years: '2021–2023', fee: '€2.5M' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2023–2025', fee: '€24M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2025–', fee: '€80M' },
  ],

  // === OTHER PREMIER LEAGUE ===
  tonali: [
    { club: 'Brescia', logoKey: 'brescia', years: '2017–2020', fee: 'Academy' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2020–2023', fee: '€14.5M' },
    { club: 'Newcastle United', logoKey: 'newcastle', years: '2023–2026', fee: '€64M' },
    { club: 'Tottenham Hotspur', logoKey: 'tottenham', years: '2026–', fee: '€115M' },
  ],
  romero: [
    { club: 'Belgrano', logoKey: 'belgrano', years: '2016–2018', fee: 'Academy' },
    { club: 'Genoa', logoKey: 'genoa', years: '2018–2020', fee: '€4M' },
    { club: 'Atalanta', logoKey: 'atalanta', years: '2020–2021', fee: '€17M' },
    { club: 'Tottenham Hotspur', logoKey: 'tottenham', years: '2021–', fee: '€52M' },
  ],
  marmoush: [
    { club: 'Wadi Degla', logoKey: 'wadi-degla', years: '2016–2017', fee: 'Academy' },
    { club: 'VfL Wolfsburg', logoKey: 'wolfsburg', years: '2020–2023', fee: '€0.1M' },
    { club: 'Eintracht Frankfurt', logoKey: 'eintracht-frankfurt', years: '2023–2025', fee: 'Free' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2025–2026', fee: '€75M' },
    { club: 'Tottenham Hotspur', logoKey: 'tottenham', years: '2026–', fee: '€65M' },
  ],

  // === REAL MADRID ===
  courtois: [
    { club: 'Genk', logoKey: 'genk', years: '2009–2011', fee: 'Academy' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2011–2014', fee: 'Loan', isLoan: true },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2011–2018', fee: '€9M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2018–', fee: '€35M' },
  ],
  'alexander-arnold': [
    { club: 'Liverpool', logoKey: 'liverpool', years: '2016–2025', fee: 'Academy' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2025–', fee: 'Free' },
  ],
  konate: [
    { club: 'Sochaux', logoKey: 'sochaux', years: '2017', fee: 'Academy' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2017–2021', fee: 'Free' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2021–2026', fee: '€40M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2026–', fee: 'Free' },
  ],
  cucurella: [
    { club: 'Barcelona', logoKey: 'barcelona', years: '2017–2020', fee: 'Academy' },
    { club: 'Eibar', logoKey: 'eibar', years: '2018–2019', fee: 'Loan', isLoan: true },
    { club: 'Getafe', logoKey: 'getafe', years: '2019–2021', fee: '€11.8M' },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2021–2022', fee: '€18M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2022–2026', fee: '€65.3M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2026–', fee: '€60M' },
  ],
  rudiger: [
    { club: 'VfB Stuttgart', logoKey: 'vfb-stuttgart', years: '2012–2015', fee: 'Academy' },
    { club: 'AS Roma', logoKey: 'as-roma', years: '2015–2017', fee: '€9M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2017–2022', fee: '€35M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2022–', fee: 'Free' },
  ],
  bellingham: [
    { club: 'Birmingham City', logoKey: 'birmingham-city', years: '2019–2020', fee: 'Academy' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2020–2023', fee: '€30.2M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2023–', fee: '€103M' },
  ],
  camavinga: [
    { club: 'Rennes', logoKey: 'rennes', years: '2019–2021', fee: 'Academy' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2021–', fee: '€31M' },
  ],
  tchouameni: [
    { club: 'Bordeaux', logoKey: 'bordeaux', years: '2018–2020', fee: 'Academy' },
    { club: 'AS Monaco', logoKey: 'as-monaco', years: '2020–2022', fee: '€18M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2022–', fee: '€80M' },
  ],
  'arda-guler': [
    { club: 'Fenerbahce', logoKey: 'fenerbahce', years: '2021–2023', fee: 'Academy' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2023–', fee: '€20M' },
  ],
  'bernardo-silva': [
    { club: 'Benfica', logoKey: 'benfica', years: '2013–2015', fee: 'Academy' },
    { club: 'AS Monaco', logoKey: 'as-monaco', years: '2014–2017', fee: '€15.8M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2017–2026', fee: '€50M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2026–', fee: 'Free' },
  ],
  mbappe: [
    { club: 'AS Monaco', logoKey: 'as-monaco', years: '2015–2017', fee: 'Academy' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2017–2024', fee: '€180M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2024–', fee: 'Free' },
  ],
  'brahim-diaz': [
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2016–2019', fee: 'Academy' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2019–2020', fee: '€17M' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2020–2023', fee: 'Loan', isLoan: true },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2023–', fee: 'Return' },
  ],
  'yan-diomande': [
    { club: 'Leganes', logoKey: 'leganes', years: '2024–2025', fee: 'Academy' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2025–2026', fee: '€20M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2026–', fee: '€125M' },
  ],

  // === BARCELONA ===
  szczesny: [
    { club: 'Arsenal', logoKey: 'arsenal', years: '2009–2017', fee: 'Academy' },
    { club: 'AS Roma', logoKey: 'as-roma', years: '2015–2017', fee: 'Loan', isLoan: true },
    { club: 'Juventus', logoKey: 'juventus', years: '2017–2024', fee: '€18.4M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2024–', fee: 'Free' },
  ],
  cancelo: [
    { club: 'Benfica', logoKey: 'benfica', years: '2014–2015', fee: 'Academy' },
    { club: 'Valencia', logoKey: 'valencia', years: '2014–2018', fee: '€15M' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2017–2018', fee: 'Loan', isLoan: true },
    { club: 'Juventus', logoKey: 'juventus', years: '2018–2019', fee: '€40.4M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2019–2024', fee: '€65M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2023', fee: 'Loan', isLoan: true },
    { club: 'Al-Hilal', logoKey: 'al-hilal', years: '2024–2026', fee: '€25M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2026–', fee: 'Free' },
  ],
  kounde: [
    { club: 'Bordeaux', logoKey: 'bordeaux', years: '2017–2019', fee: 'Academy' },
    { club: 'Sevilla', logoKey: 'sevilla', years: '2019–2022', fee: '€25M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2022–', fee: '€50M' },
  ],
  pedri: [
    { club: 'Las Palmas', logoKey: 'las-palmas', years: '2019–2020', fee: 'Academy' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2020–', fee: '€23M' },
  ],
  rodri: [
    { club: 'Villarreal', logoKey: 'villarreal', years: '2015–2018', fee: 'Academy' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2018–2019', fee: '€20M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2019–2026', fee: '€70M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2026–', fee: '€95M' },
  ],
  'dani-olmo': [
    { club: 'Dinamo Zagreb', logoKey: 'dinamo-zagreb', years: '2015–2020', fee: 'Free' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2020–2024', fee: '€29M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2024–', fee: '€55M' },
  ],
  'de-jong': [
    { club: 'Willem II', logoKey: 'willem-ii', years: '2015', fee: 'Academy' },
    { club: 'Ajax', logoKey: 'ajax', years: '2016–2019', fee: '€0.3M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2019–', fee: '€86M' },
  ],
  raphinha: [
    { club: 'Vitoria Guimaraes', logoKey: 'vitoria-guimaraes', years: '2016–2018', fee: '€0.6M' },
    { club: 'Sporting CP', logoKey: 'sporting-cp', years: '2018–2019', fee: '€6.5M' },
    { club: 'Rennes', logoKey: 'rennes', years: '2019–2020', fee: '€21M' },
    { club: 'Leeds United', logoKey: 'leeds-united', years: '2020–2022', fee: '€18.6M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2022–', fee: '€58M' },
  ],
  'gabriel-jesus': [
    { club: 'Palmeiras', logoKey: 'palmeiras', years: '2015–2017', fee: 'Academy' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2017–2022', fee: '€32M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2022–2026', fee: '€52.2M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2026–', fee: '€45M' },
  ],

  // === ATLETICO MADRID ===
  'julian-alvarez': [
    { club: 'River Plate', logoKey: 'river-plate', years: '2018–2022', fee: 'Academy' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2022–2024', fee: '€21.4M' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2024–', fee: '€75M' },
  ],
  griezmann: [
    { club: 'Real Sociedad', logoKey: 'real-sociedad', years: '2009–2014', fee: 'Academy' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2014–2019', fee: '€30M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2019–2021', fee: '€120M' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2021–', fee: '€22M' },
  ],
  oblak: [
    { club: 'Olimpija Ljubljana', logoKey: 'olimpija-ljubljana', years: '2009–2010', fee: 'Academy' },
    { club: 'Benfica', logoKey: 'benfica', years: '2010–2014', fee: '€1.7M' },
    { club: 'Rio Ave', logoKey: 'rio-ave', years: '2012–2013', fee: 'Loan', isLoan: true },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2014–', fee: '€16M' },
  ],
  'conor-gallagher': [
    { club: 'Chelsea', logoKey: 'chelsea', years: '2019–2024', fee: 'Academy' },
    { club: 'Crystal Palace', logoKey: 'crystal-palace', years: '2021–2022', fee: 'Loan', isLoan: true },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2024–', fee: '€42M' },
  ],
  'alexander-sorloth': [
    { club: 'Rosenborg', logoKey: 'rosenborg', years: '2013–2015', fee: 'Academy' },
    { club: 'Crystal Palace', logoKey: 'crystal-palace', years: '2018–2020', fee: '€10M' },
    { club: 'Trabzonspor', logoKey: 'trabzonspor', years: '2019–2020', fee: 'Loan', isLoan: true },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2020–2023', fee: '€20M' },
    { club: 'Villarreal', logoKey: 'villarreal', years: '2023–2024', fee: '€10M' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2024–', fee: '€32M' },
  ],

  // === BAYERN MUNICH & BUNDESLIGA ===
  neuer: [
    { club: 'Schalke 04', logoKey: 'schalke-04', years: '2006–2011', fee: 'Academy' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2011–', fee: '€30M' },
  ],
  upamecano: [
    { club: 'Red Bull Salzburg', logoKey: 'rb-salzburg', years: '2015–2017', fee: '€2.2M' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2017–2021', fee: '€18.5M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2021–', fee: '€42.5M' },
  ],
  'kim-min-jae': [
    { club: 'Jeonbuk Hyundai', logoKey: 'jeonbuk-hyundai', years: '2017–2019', fee: 'Free' },
    { club: 'Beijing Guoan', logoKey: 'beijing-guoan', years: '2019–2021', fee: '€5.3M' },
    { club: 'Fenerbahce', logoKey: 'fenerbahce', years: '2021–2022', fee: '€3M' },
    { club: 'Napoli', logoKey: 'napoli', years: '2022–2023', fee: '€18M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2023–', fee: '€50M' },
  ],
  tah: [
    { club: 'Hamburger SV', logoKey: 'hamburger-sv', years: '2013–2015', fee: 'Academy' },
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2015–2025', fee: '€7.5M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2025–', fee: 'Free' },
  ],
  davies: [
    { club: 'Vancouver Whitecaps', logoKey: 'vancouver-whitecaps', years: '2016–2018', fee: 'Academy' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2019–', fee: '€14M' },
  ],
  kimmich: [
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2013–2015', fee: '€0.5M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2015–', fee: '€8.5M' },
  ],
  gnabry: [
    { club: 'Arsenal', logoKey: 'arsenal', years: '2012–2016', fee: 'Academy' },
    { club: 'Werder Bremen', logoKey: 'werder-bremen', years: '2016–2017', fee: '€5M' },
    { club: 'TSG Hoffenheim', logoKey: 'hoffenheim', years: '2017–2018', fee: 'Loan', isLoan: true },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2017–', fee: '€8M' },
  ],
  kane: [
    { club: 'Tottenham Hotspur', logoKey: 'tottenham', years: '2011–2023', fee: 'Academy' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2023–', fee: '€95M' },
  ],
  'luis-diaz': [
    { club: 'Junior', logoKey: 'junior', years: '2017–2019', fee: '€0.5M' },
    { club: 'Porto', logoKey: 'porto', years: '2019–2022', fee: '€7.2M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2022–2025', fee: '€54M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2025–', fee: '€75M' },
  ],
  olise: [
    { club: 'Reading', logoKey: 'reading', years: '2019–2021', fee: 'Academy' },
    { club: 'Crystal Palace', logoKey: 'crystal-palace', years: '2021–2024', fee: '€9.3M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2024–', fee: '€53M' },
  ],
  grimaldo: [
    { club: 'Benfica', logoKey: 'benfica', years: '2016–2023', fee: '€2.1M' },
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2023–', fee: 'Free' },
  ],
  guirassy: [
    { club: 'Lille', logoKey: 'lille', years: '2015–2016', fee: '€1M' },
    { club: '1. FC Koln', logoKey: 'koln', years: '2016–2019', fee: '€3.8M' },
    { club: 'Amiens', logoKey: 'amiens', years: '2019–2020', fee: '€6M' },
    { club: 'Rennes', logoKey: 'rennes', years: '2020–2022', fee: '€15M' },
    { club: 'VfB Stuttgart', logoKey: 'vfb-stuttgart', years: '2022–2024', fee: '€9M' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2024–', fee: '€18M' },
  ],

  // === SERIE A ===
  'lautaro-martinez': [
    { club: 'Racing Club', logoKey: 'racing-club', years: '2015–2018', fee: 'Academy' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2018–', fee: '€25M' },
  ],
  calhanoglu: [
    { club: 'Hamburger SV', logoKey: 'hamburger-sv', years: '2013–2014', fee: '€2.5M' },
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2014–2017', fee: '€15.2M' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2017–2021', fee: '€23.3M' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2021–', fee: 'Free' },
  ],
  'marcus-thuram': [
    { club: 'Sochaux', logoKey: 'sochaux', years: '2015–2017', fee: 'Academy' },
    { club: 'Guingamp', logoKey: 'guingamp', years: '2017–2019', fee: '€0.6M' },
    { club: 'Borussia Monchengladbach', logoKey: 'gladbach', years: '2019–2023', fee: '€9M' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2023–', fee: 'Free' },
  ],
  'yann-sommer': [
    { club: 'Basel', logoKey: 'basel', years: '2007–2014', fee: 'Academy' },
    { club: 'Borussia Monchengladbach', logoKey: 'gladbach', years: '2014–2023', fee: '€9M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2023', fee: '€9M' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2023–2026', fee: '€6.7M' },
    { club: 'Club Brugge', logoKey: 'club-brugge', years: '2026–', fee: 'Free' },
  ],
  'rafael-leao': [
    { club: 'Sporting CP', logoKey: 'sporting-cp', years: '2017–2018', fee: 'Academy' },
    { club: 'Lille', logoKey: 'lille', years: '2018–2019', fee: 'Free' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2019–', fee: '€49.5M' },
  ],
  pulisic: [
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2016–2019', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2019–2023', fee: '€64M' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2023–', fee: '€20.8M' },
  ],
  maignan: [
    { club: 'Lille', logoKey: 'lille', years: '2015–2021', fee: '€1M' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2021–', fee: '€16.4M' },
  ],
  modric: [
    { club: 'Dinamo Zagreb', logoKey: 'dinamo-zagreb', years: '2003–2008', fee: 'Academy' },
    { club: 'Tottenham Hotspur', logoKey: 'tottenham', years: '2008–2012', fee: '€22.5M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2012–2025', fee: '€35M' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2025–', fee: 'Free' },
  ],
  'fikayo-tomori': [
    { club: 'Chelsea', logoKey: 'chelsea', years: '2016–2021', fee: 'Academy' },
    { club: 'Derby County', logoKey: 'derby-county', years: '2018–2019', fee: 'Loan', isLoan: true },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2021–', fee: '€35.3M' },
  ],
  'de-bruyne': [
    { club: 'Genk', logoKey: 'genk', years: '2008–2012', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2012–2014', fee: '€8M' },
    { club: 'Werder Bremen', logoKey: 'werder-bremen', years: '2012–2013', fee: 'Loan', isLoan: true },
    { club: 'VfL Wolfsburg', logoKey: 'wolfsburg', years: '2014–2015', fee: '€22M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2015–2025', fee: '€76M' },
    { club: 'Napoli', logoKey: 'napoli', years: '2025–', fee: 'Free' },
  ],
  mctominay: [
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2017–2024', fee: 'Academy' },
    { club: 'Napoli', logoKey: 'napoli', years: '2024–', fee: '€30.5M' },
  ],
  lukaku: [
    { club: 'Anderlecht', logoKey: 'anderlecht', years: '2009–2011', fee: 'Academy' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2011–2014', fee: '€15M' },
    { club: 'Everton', logoKey: 'everton', years: '2013–2017', fee: '€35.4M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2017–2019', fee: '€84.7M' },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2019–2021', fee: '€74M' },
    { club: 'AS Roma', logoKey: 'as-roma', years: '2023–2024', fee: 'Loan', isLoan: true },
    { club: 'Napoli', logoKey: 'napoli', years: '2024–', fee: '€30M' },
  ],
  dybala: [
    { club: 'Instituto', logoKey: 'instituto', years: '2011–2012', fee: 'Academy' },
    { club: 'Palermo', logoKey: 'palermo', years: '2012–2015', fee: '€11.9M' },
    { club: 'Juventus', logoKey: 'juventus', years: '2015–2022', fee: '€41M' },
    { club: 'AS Roma', logoKey: 'as-roma', years: '2022–', fee: 'Free' },
  ],
  lookman: [
    { club: 'Charlton Athletic', logoKey: 'charlton-athletic', years: '2015–2017', fee: 'Academy' },
    { club: 'Everton', logoKey: 'everton', years: '2017–2019', fee: '€8.8M' },
    { club: 'RB Leipzig', logoKey: 'rb-leipzig', years: '2018–2022', fee: '€18M' },
    { club: 'Fulham', logoKey: 'fulham', years: '2020–2021', fee: 'Loan', isLoan: true },
    { club: 'Leicester City', logoKey: 'leicester-city', years: '2021–2022', fee: 'Loan', isLoan: true },
    { club: 'Atalanta', logoKey: 'atalanta', years: '2022–2026', fee: '€10.9M' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2026–', fee: '€35M' },
  ],

  // === LIGUE 1 ===
  hakimi: [
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2017–2020', fee: 'Academy' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2018–2020', fee: 'Loan', isLoan: true },
    { club: 'Inter Milan', logoKey: 'inter-milan', years: '2020–2021', fee: '€43M' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2021–', fee: '€68M' },
  ],
  'joao-neves': [
    { club: 'Benfica', logoKey: 'benfica', years: '2022–2024', fee: 'Academy' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2024–', fee: '€59.9M' },
  ],
  vitinha: [
    { club: 'Porto', logoKey: 'porto', years: '2020–2022', fee: 'Academy' },
    { club: 'Wolverhampton Wanderers', logoKey: 'wolves', years: '2020–2021', fee: 'Loan', isLoan: true },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2022–', fee: '€41.5M' },
  ],
  kvaratskhelia: [
    { club: 'Rubin Kazan', logoKey: 'rubin-kazan', years: '2019–2022', fee: '€0.6M' },
    { club: 'Dinamo Batumi', logoKey: 'dinamo-batumi', years: '2022', fee: 'Free' },
    { club: 'Napoli', logoKey: 'napoli', years: '2022–2025', fee: '€13.3M' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2025–', fee: '€70M' },
  ],
  'ferran-torres': [
    { club: 'Valencia', logoKey: 'valencia', years: '2017–2020', fee: 'Academy' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2020–2022', fee: '€33.5M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2022–2026', fee: '€55M' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2026–', fee: '€50M' },
  ],
  dembele: [
    { club: 'Rennes', logoKey: 'rennes', years: '2015–2016', fee: 'Academy' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2016–2017', fee: '€35M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2017–2023', fee: '€135M' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2023–', fee: '€50M' },
  ],
  giroud: [
    { club: 'Tours', logoKey: 'tours', years: '2008–2010', fee: 'Free' },
    { club: 'Montpellier', logoKey: 'montpellier', years: '2010–2012', fee: '€2M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2012–2018', fee: '€12M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2018–2021', fee: '€17M' },
    { club: 'AC Milan', logoKey: 'ac-milan', years: '2021–2024', fee: '€4.8M' },
    { club: 'Los Angeles FC', logoKey: 'lafc', years: '2024–2025', fee: 'Free' },
    { club: 'Lille', logoKey: 'lille', years: '2025–', fee: 'Free' },
  ],
  'paul-pogba': [
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2011–2012', fee: 'Academy' },
    { club: 'Juventus', logoKey: 'juventus', years: '2012–2016', fee: 'Free' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2016–2022', fee: '€105M' },
    { club: 'Juventus', logoKey: 'juventus', years: '2022–2024', fee: 'Free' },
    { club: 'AS Monaco', logoKey: 'as-monaco', years: '2025–', fee: 'Free' },
  ],

  // === TURKEY, SAUDI PRO LEAGUE, MLS, SOUTH AMERICA ===
  salah: [
    { club: 'Basel', logoKey: 'basel', years: '2012–2014', fee: '€2.5M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2014–2016', fee: '€16.5M' },
    { club: 'Fiorentina', logoKey: 'fiorentina', years: '2015', fee: 'Loan', isLoan: true },
    { club: 'AS Roma', logoKey: 'as-roma', years: '2015–2017', fee: '€15M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2017–2026', fee: '€42M' },
    { club: 'Trabzonspor', logoKey: 'trabzonspor', years: '2026–', fee: 'Free' },
  ],
  trossard: [
    { club: 'Genk', logoKey: 'genk', years: '2012–2019', fee: 'Academy' },
    { club: 'Brighton & Hove Albion', logoKey: 'brighton', years: '2019–2023', fee: '€20M' },
    { club: 'Arsenal', logoKey: 'arsenal', years: '2023–2026', fee: '€24M' },
    { club: 'Besiktas', logoKey: 'besiktas', years: '2026–', fee: '€15M' },
  ],
  osimhen: [
    { club: 'VfL Wolfsburg', logoKey: 'wolfsburg', years: '2017–2019', fee: '€3.5M' },
    { club: 'Charleroi', logoKey: 'charleroi', years: '2018–2019', fee: '€3.5M' },
    { club: 'Lille', logoKey: 'lille', years: '2019–2020', fee: '€22.4M' },
    { club: 'Napoli', logoKey: 'napoli', years: '2020–2025', fee: '€77.5M' },
    { club: 'Galatasaray', logoKey: 'galatasaray', years: '2024–', fee: '€75M' },
  ],
  sane: [
    { club: 'Schalke 04', logoKey: 'schalke-04', years: '2014–2016', fee: 'Academy' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2016–2020', fee: '€52M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2020–2025', fee: '€49M' },
    { club: 'Galatasaray', logoKey: 'galatasaray', years: '2025–', fee: 'Free' },
  ],
  gundogan: [
    { club: '1. FC Nurnberg', logoKey: 'nurnberg', years: '2009–2011', fee: '€0.8M' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2011–2016', fee: '€5.5M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2016–2023', fee: '€27M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2023–2024', fee: 'Free' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2024–2025', fee: 'Free' },
    { club: 'Galatasaray', logoKey: 'galatasaray', years: '2025–', fee: 'Free' },
  ],
  ederson: [
    { club: 'Rio Ave', logoKey: 'rio-ave', years: '2012–2015', fee: 'Free' },
    { club: 'Benfica', logoKey: 'benfica', years: '2015–2017', fee: '€0.5M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2017–2025', fee: '€40M' },
    { club: 'Fenerbahce', logoKey: 'fenerbahce', years: '2025–', fee: '€14M' },
  ],
  'cristiano-ronaldo': [
    { club: 'Sporting CP', logoKey: 'sporting-cp', years: '2002–2003', fee: 'Academy' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2003–2009', fee: '€19M' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2009–2018', fee: '€94M' },
    { club: 'Juventus', logoKey: 'juventus', years: '2018–2021', fee: '€117M' },
    { club: 'Manchester United', logoKey: 'manchester-united', years: '2021–2022', fee: '€17M' },
    { club: 'Al-Nassr', logoKey: 'al-nassr', years: '2023–', fee: 'Free' },
  ],
  benzema: [
    { club: 'Lyon', logoKey: 'lyon', years: '2004–2009', fee: 'Academy' },
    { club: 'Real Madrid', logoKey: 'real-madrid', years: '2009–2023', fee: '€35M' },
    { club: 'Al-Ittihad', logoKey: 'al-ittihad', years: '2023–', fee: 'Free' },
  ],
  mane: [
    { club: 'Metz', logoKey: 'metz', years: '2011–2012', fee: 'Academy' },
    { club: 'Red Bull Salzburg', logoKey: 'rb-salzburg', years: '2012–2014', fee: '€4M' },
    { club: 'Southampton', logoKey: 'southampton', years: '2014–2016', fee: '€23M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2016–2022', fee: '€41.2M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2022–2023', fee: '€32M' },
    { club: 'Al-Nassr', logoKey: 'al-nassr', years: '2023–', fee: '€30M' },
  ],
  kante: [
    { club: 'Caen', logoKey: 'caen', years: '2013–2015', fee: 'Free' },
    { club: 'Leicester City', logoKey: 'leicester-city', years: '2015–2016', fee: '€9M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2016–2023', fee: '€35.8M' },
    { club: 'Al-Ittihad', logoKey: 'al-ittihad', years: '2023–', fee: 'Free' },
  ],
  mahrez: [
    { club: 'Le Havre', logoKey: 'le-havre', years: '2011–2014', fee: 'Free' },
    { club: 'Leicester City', logoKey: 'leicester-city', years: '2014–2018', fee: '€0.5M' },
    { club: 'Manchester City', logoKey: 'manchester-city', years: '2018–2023', fee: '€67.8M' },
    { club: 'Al-Ahli', logoKey: 'al-ahli', years: '2023–', fee: '€35M' },
  ],
  'joao-felix': [
    { club: 'Benfica', logoKey: 'benfica', years: '2018–2019', fee: 'Academy' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2019–2024', fee: '€127.2M' },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2023', fee: 'Loan', isLoan: true },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2023–2024', fee: 'Loan', isLoan: true },
    { club: 'Chelsea', logoKey: 'chelsea', years: '2024–2025', fee: '€52M' },
    { club: 'Al-Nassr', logoKey: 'al-nassr', years: '2025–', fee: '€50M' },
  ],
  nunez: [
    { club: 'Penarol', logoKey: 'penarol', years: '2017–2019', fee: 'Academy' },
    { club: 'Benfica', logoKey: 'benfica', years: '2020–2022', fee: '€34M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2022–2025', fee: '€85M' },
    { club: 'Al-Hilal', logoKey: 'al-hilal', years: '2025–', fee: '€53M' },
  ],
  messi: [
    { club: 'Barcelona', logoKey: 'barcelona', years: '2004–2021', fee: 'Academy' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2021–2023', fee: 'Free' },
    { club: 'Inter Miami', logoKey: 'inter-miami', years: '2023–', fee: 'Free' },
  ],
  suarez: [
    { club: 'Nacional', logoKey: 'nacional', years: '2005–2006', fee: 'Academy' },
    { club: 'Groningen', logoKey: 'groningen', years: '2006–2007', fee: '€0.8M' },
    { club: 'Ajax', logoKey: 'ajax', years: '2007–2011', fee: '€7.5M' },
    { club: 'Liverpool', logoKey: 'liverpool', years: '2011–2014', fee: '€26.5M' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2014–2020', fee: '€81.7M' },
    { club: 'Atletico Madrid', logoKey: 'atletico-madrid', years: '2020–2022', fee: '€9M' },
    { club: 'Gremio', logoKey: 'gremio', years: '2023', fee: 'Free' },
    { club: 'Inter Miami', logoKey: 'inter-miami', years: '2024–', fee: 'Free' },
  ],
  lewandowski: [
    { club: 'Lech Poznan', logoKey: 'lech-poznan', years: '2008–2010', fee: '€0.4M' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2010–2014', fee: '€4.8M' },
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2014–2022', fee: 'Free' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2022–2026', fee: '€45M' },
    { club: 'Chicago Fire', logoKey: 'chicago-fire', years: '2026–', fee: 'Free' },
  ],
  son: [
    { club: 'Hamburger SV', logoKey: 'hamburger-sv', years: '2010–2013', fee: 'Academy' },
    { club: 'Bayer Leverkusen', logoKey: 'bayer-leverkusen', years: '2013–2015', fee: '€12.5M' },
    { club: 'Tottenham Hotspur', logoKey: 'tottenham', years: '2015–2025', fee: '€30M' },
    { club: 'Los Angeles FC', logoKey: 'lafc', years: '2025–', fee: '€22M' },
  ],
  muller: [
    { club: 'Bayern Munich', logoKey: 'bayern-munich', years: '2008–2025', fee: 'Academy' },
    { club: 'Vancouver Whitecaps', logoKey: 'vancouver-whitecaps', years: '2025–', fee: 'Free' },
  ],
  reus: [
    { club: 'Rot Weiss Ahlen', logoKey: 'rot-weiss-ahlen', years: '2007–2009', fee: 'Academy' },
    { club: 'Borussia Monchengladbach', logoKey: 'gladbach', years: '2009–2012', fee: '€1M' },
    { club: 'Borussia Dortmund', logoKey: 'borussia-dortmund', years: '2012–2024', fee: '€17.1M' },
    { club: 'LA Galaxy', logoKey: 'la-galaxy', years: '2024–', fee: 'Free' },
  ],
  neymar: [
    { club: 'Santos', logoKey: 'santos', years: '2009–2013', fee: 'Academy' },
    { club: 'Barcelona', logoKey: 'barcelona', years: '2013–2017', fee: '€88M' },
    { club: 'Paris Saint-Germain', logoKey: 'psg', years: '2017–2023', fee: '€222M' },
    { club: 'Al-Hilal', logoKey: 'al-hilal', years: '2023–2025', fee: '€90M' },
    { club: 'Santos', logoKey: 'santos', years: '2025–', fee: 'Free' },
  ],
  'de-arrascaeta': [
    { club: 'Defensor Sporting', logoKey: 'defensor', years: '2012–2015', fee: 'Academy' },
    { club: 'Cruzeiro', logoKey: 'cruzeiro', years: '2015–2019', fee: '€4M' },
    { club: 'Flamengo', logoKey: 'flamengo', years: '2019–', fee: '€15M' },
  ],
  'ousmane-diomande': [
    { club: 'FC Midtjylland', logoKey: 'midtjylland', years: '2022–2023', fee: 'Academy' },
    { club: 'Mafra', logoKey: 'mafra', years: '2022–2023', fee: 'Loan', isLoan: true },
    { club: 'Sporting CP', logoKey: 'sporting-cp', years: '2023–', fee: '€7.5M' },
  ],
};
