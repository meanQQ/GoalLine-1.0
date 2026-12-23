import { SHARED_PLAYERS_POOL, getPlayerCareerGA } from './players';
import { EXTRA_FOOTBALL_IQ_BANK } from './footballIqBank';
import type {
  FootballIqQuestion,
  StatComparisonMetric,
  StatComparisonQuestion,
  StatComparisonSide,
} from '../types/game';
import type { SharedPlayerRaw } from '../types/mysteryPlayer';

const CORE_DAILY_QUIZ_KNOWLEDGE_BANK: FootballIqQuestion[] = [
  {
    id: 'fiq-1',
    type: 'football_iq',
    topic: 'Premier League Records',
    prompt: 'Who scored the fastest hat-trick in Premier League history (2m 56s) against Aston Villa in 2015?',
    options: ['Sadio Mané', 'Robbie Fowler', 'Sergio Agüero', 'Alan Shearer'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Sadio Mané struck three times in 2 minutes 56 seconds for Southampton against Aston Villa in May 2015.',
  },
  {
    id: 'fiq-2',
    type: 'football_iq',
    topic: 'Champions League Origin',
    prompt: 'Which club won the inaugural rebranded UEFA Champions League final in 1993?',
    options: ['Marseille', 'AC Milan', 'Ajax', 'Barcelona'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Olympique de Marseille defeated AC Milan 1–0 in Munich via Basile Boli’s header to claim the 1992–93 Champions League.',
  },
  {
    id: 'fiq-3',
    type: 'football_iq',
    topic: 'World Cup History',
    prompt: 'Which nation became the first to win a men’s FIFA World Cup outside its own home continent?',
    options: ['Brazil', 'Italy', 'Argentina', 'West Germany'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Brazil lifted the 1958 World Cup in Sweden—the first time a South American side won the tournament in Europe.',
  },
  {
    id: 'fiq-4',
    type: 'football_iq',
    topic: 'Manager Milestones',
    prompt: 'Who became the first manager to win the UEFA Champions League with two different clubs?',
    options: ['Ottmar Hitzfeld', 'Carlo Ancelotti', 'José Mourinho', 'Jupp Heynckes'],
    correctIndex: 0,
    difficulty: 3,
    explanation: 'Ottmar Hitzfeld won the Champions League with Borussia Dortmund in 1997 and Bayern Munich in 2001.',
  },
  {
    id: 'fiq-5',
    type: 'football_iq',
    topic: 'World Cup Scoring',
    prompt: 'Who holds the all-time men’s FIFA World Cup goalscoring record with 16 tournament goals?',
    options: ['Miroslav Klose', 'Ronaldo Nazário', 'Gerd Müller', 'Just Fontaine'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Miroslav Klose scored 16 goals across four World Cups (2002–2014), passing Ronaldo’s tally of 15 in 2014.',
  },
  {
    id: 'fiq-6',
    type: 'football_iq',
    topic: 'Champions League Nights',
    prompt: 'Against which German club did Lionel Messi score five goals in a single Champions League knockout match in 2012?',
    options: ['Bayer Leverkusen', 'Bayern Munich', 'Schalke 04', 'Werder Bremen'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Messi netted five times in Barcelona’s 7–1 Round of 16 victory over Bayer Leverkusen at Camp Nou in March 2012.',
  },
  {
    id: 'fiq-7',
    type: 'football_iq',
    topic: 'UEFA Champions League Heritage',
    prompt: 'Which English club won back-to-back UEFA Champions League titles in 1979 and 1980 under Brian Clough?',
    options: ['Nottingham Forest', 'Aston Villa', 'Leeds United', 'Derby County'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Nottingham Forest beat Malmö in 1979 and Hamburg in 1980 to win consecutive UEFA Champions League titles.',
  },
  {
    id: 'fiq-8',
    type: 'football_iq',
    topic: 'Ballon d’Or History',
    prompt: 'Who remains the only goalkeeper ever to win the Ballon d’Or, claiming the prize in 1963?',
    options: ['Lev Yashin', 'Dino Zoff', 'Gianluigi Buffon', 'Manuel Neuer'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Soviet icon Lev Yashin won the 1963 Ballon d’Or and remains the sole goalkeeper to lift the award.',
  },
  {
    id: 'fiq-9',
    type: 'football_iq',
    topic: 'Champions League Finals',
    prompt: 'Which AC Milan defender scored after 52 seconds in the 2005 Champions League final in Istanbul?',
    options: ['Paolo Maldini', 'Alessandro Nesta', 'Cafu', 'Jaap Stam'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Paolo Maldini volleyed Milan ahead in the opening minute before Liverpool famously fought back from 3–0 down.',
  },
  {
    id: 'fiq-10',
    type: 'football_iq',
    topic: 'European Championship Shocks',
    prompt: 'Which country stunned hosts Portugal 1–0 in the UEFA Euro 2004 final?',
    options: ['Greece', 'Czech Republic', 'Denmark', 'Croatia'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Angelos Charisteas headed home in Lisbon as Greece completed one of international football’s biggest shocks.',
  },
  {
    id: 'fiq-11',
    type: 'football_iq',
    topic: 'Serie A Invincibles',
    prompt: 'Which Italian club went the entire 38-match 2011–12 Serie A season unbeaten under Antonio Conte?',
    options: ['Juventus', 'AC Milan', 'Inter Milan', 'Napoli'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Juventus finished 2011–12 with 23 wins, 15 draws, and 0 defeats to reclaim the Scudetto.',
  },
  {
    id: 'fiq-12',
    type: 'football_iq',
    topic: 'World Cup Breakthroughs',
    prompt: 'Which African nation became the first to reach a men’s FIFA World Cup semi-final in 2022?',
    options: ['Morocco', 'Senegal', 'Ghana', 'Cameroon'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Morocco knocked out Spain and Portugal in Qatar 2022 to become Africa’s first men’s World Cup semi-finalists.',
  },
  {
    id: 'fiq-13',
    type: 'football_iq',
    topic: 'World Record Transfers',
    prompt: 'Which club signed Zinedine Zidane from Juventus for a then world-record fee in 2001?',
    options: ['Real Madrid', 'Barcelona', 'Manchester United', 'Inter Milan'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Real Madrid signed Zinedine Zidane for around €77.5M in July 2001 during their Galácticos era.',
  },
  {
    id: 'fiq-14',
    type: 'football_iq',
    topic: 'Premier League Golden Boot',
    prompt: 'How many Premier League goals did Erling Haaland score to break the single-season record in 2022–23?',
    options: ['36 goals', '34 goals', '32 goals', '38 goals'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Haaland scored 36 goals in his debut Premier League campaign, passing Alan Shearer and Andy Cole’s 34-goal mark.',
  },
  {
    id: 'fiq-15',
    type: 'football_iq',
    topic: 'World Cup Origins',
    prompt: 'Which nation hosted and won the very first FIFA World Cup tournament in 1930?',
    options: ['Uruguay', 'Argentina', 'Brazil', 'Italy'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Uruguay defeated neighbours Argentina 4–2 in Montevideo to win the inaugural 1930 World Cup.',
  },
  {
    id: 'fiq-16',
    type: 'football_iq',
    topic: 'Champions League Contenders',
    prompt: 'Which French club did Didier Deschamps guide to the 2004 UEFA Champions League final?',
    options: ['AS Monaco', 'Lyon', 'Paris Saint-Germain', 'Bordeaux'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'AS Monaco eliminated Real Madrid and Chelsea before falling 3–0 to José Mourinho’s Porto in Gelsenkirchen.',
  },
  {
    id: 'fiq-17',
    type: 'football_iq',
    topic: 'World Cup Finals',
    prompt: 'Who scored the 116th-minute extra-time winner for Spain in the 2010 FIFA World Cup final?',
    options: ['Andrés Iniesta', 'David Villa', 'Xavi Hernández', 'Fernando Torres'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Andrés Iniesta struck late in extra time at Soccer City to hand Spain their first World Cup crown.',
  },
  {
    id: 'fiq-18',
    type: 'football_iq',
    topic: 'European Trophy Classics',
    prompt: 'Which Scottish club did Alex Ferguson lead to the 1983 European Cup Winners’ Cup title by beating Real Madrid?',
    options: ['Aberdeen', 'Celtic', 'Rangers', 'Dundee United'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Aberdeen upset Real Madrid 2–1 after extra time in Gothenburg in May 1983.',
  },
  {
    id: 'fiq-19',
    type: 'football_iq',
    topic: 'European Finals',
    prompt: 'Which Italian club won the inaugural UEFA Europa Conference League in 2022 under José Mourinho?',
    options: ['AS Roma', 'Fiorentina', 'Lazio', 'Atalanta'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'AS Roma defeated Feyenoord 1–0 in Tirana via Nicolò Zaniolo’s first-half finish.',
  },
  {
    id: 'fiq-20',
    type: 'football_iq',
    topic: 'Euro Final Classics',
    prompt: 'Which Dutch striker scored an iconic acute-angle volley in the Euro 1988 final against the Soviet Union?',
    options: ['Marco van Basten', 'Ruud Gullit', 'Dennis Bergkamp', 'Ronald Koeman'],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Marco van Basten’s back-post volley sealed the Netherlands’ 2–0 victory in Munich.',
  },
  {
    id: 'fiq-21',
    type: 'football_iq',
    topic: 'Premier League History',
    prompt: 'Which manager steered Leicester City to their famous 2015–16 Premier League title triumph?',
    options: ['Claudio Ranieri', 'Brendan Rodgers', 'Nigel Pearson', 'Roberto Mancini'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Claudio Ranieri’s Foxes stunned football by winning the 2015–16 Premier League by ten clear points.',
  },
  {
    id: 'fiq-22',
    type: 'football_iq',
    topic: 'Bundesliga Champions',
    prompt: 'Which club ended Bayern Munich’s 11-year Bundesliga title streak by going unbeaten in 2023–24?',
    options: ['Bayer Leverkusen', 'Borussia Dortmund', 'RB Leipzig', 'VfB Stuttgart'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Xabi Alonso’s Bayer Leverkusen won the 2023–24 Bundesliga without losing a single league game.',
  },
  {
    id: 'fiq-23',
    type: 'football_iq',
    topic: 'South American Finals',
    prompt: 'Which Argentine forward scored the "Goal of the Century" against England in the 1986 World Cup quarter-final?',
    options: ['Diego Maradona', 'Mario Kempes', 'Gabriel Batistuta', 'Jorge Valdano'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Minutes after his famous first goal, Diego Maradona dribbled from inside his own half to score in Mexico City.',
  },
  {
    id: 'fiq-24',
    type: 'football_iq',
    topic: 'World Cup Winners',
    prompt: 'Who controlled André Schürrle’s cross and volleyed Germany’s 113th-minute winner in the 2014 World Cup final?',
    options: ['Mario Götze', 'Thomas Müller', 'Mesut Özil', 'Toni Kroos'],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Substitute Mario Götze scored in extra time at the Maracanã to defeat Argentina 1–0.',
  },
];

export const DAILY_QUIZ_KNOWLEDGE_BANK: FootballIqQuestion[] = [
  ...CORE_DAILY_QUIZ_KNOWLEDGE_BANK,
  ...EXTRA_FOOTBALL_IQ_BANK,
];

interface StatMetricConfig {
  metric: StatComparisonMetric;
  label: string;
  prompt: string;
  extract: (player: SharedPlayerRaw) => number;
  format: (val: number) => string;
  eligible: (player: SharedPlayerRaw) => boolean;
}

function isGoalkeeperPlayer(p: SharedPlayerRaw): boolean {
  const pos = String(p.position ?? '').trim().toUpperCase();
  const group = String(p.positionGroup ?? '').trim().toUpperCase();
  return group === 'GK' || pos === 'GK' || pos === 'GOALKEEPER';
}

const STAT_METRIC_CONFIGS: StatMetricConfig[] = [
  {
    metric: 'goals',
    label: 'Career Goals',
    prompt: 'Which active player has scored more official senior career goals?',
    extract: (p) => p.careerGoals,
    format: (v) => `${v.toLocaleString('en-US')} goals`,
    eligible: (p) => !isGoalkeeperPlayer(p) && p.careerGoals >= 40,
  },
  {
    metric: 'assists',
    label: 'Career Assists',
    prompt: 'Which active player has recorded more official senior career assists?',
    extract: (p) => p.careerAssists,
    format: (v) => `${v.toLocaleString('en-US')} assists`,
    eligible: (p) => !isGoalkeeperPlayer(p) && p.careerAssists >= 30,
  },
  {
    metric: 'ga',
    label: 'Total Career G+A',
    prompt: 'Which active player has a higher combined senior Goals + Assists (G+A) total?',
    extract: (p) => getPlayerCareerGA(p),
    format: (v) => `${v.toLocaleString('en-US')} G+A`,
    eligible: (p) => !isGoalkeeperPlayer(p) && getPlayerCareerGA(p) >= 75,
  },
  {
    metric: 'trophies',
    label: 'Senior Trophies',
    prompt: 'Which active player has won more official senior club & international team trophies?',
    extract: (p) => p.trophies,
    format: (v) => `${v} ${v === 1 ? 'trophy' : 'trophies'}`,
    eligible: (p) => p.trophies >= 5,
  },
  {
    metric: 'market_value',
    label: 'Market Value (€M)',
    prompt: 'Which player holds the higher 2026/27 transfer market valuation (€M)?',
    extract: (p) => p.marketValueMillions,
    format: (v) => `€${Number.isInteger(v) ? v : v.toFixed(1)}M`,
    eligible: (p) => p.marketValueMillions >= 25,
  },
];

function toSide(player: SharedPlayerRaw, cfg: StatMetricConfig): StatComparisonSide {
  const statValue = cfg.extract(player);
  return {
    id: player.id,
    name: player.name,
    team: player.team,
    country: player.country,
    position: player.position,
    statValue,
    displayValue: cfg.format(statValue),
  };
}

export function buildDailyStatComparisonQuestion(
  dateKey: string,
  rand: () => number,
): StatComparisonQuestion {
  const cfg = STAT_METRIC_CONFIGS[Math.floor(rand() * STAT_METRIC_CONFIGS.length)];
  const pool = [...SHARED_PLAYERS_POOL]
    .filter(cfg.eligible)
    .sort((a, b) => a.id.localeCompare(b.id));

  const isAttackingMetric = cfg.metric === 'goals' || cfg.metric === 'assists' || cfg.metric === 'ga';
  const fallbackPool = [...SHARED_PLAYERS_POOL]
    .filter((p) => (isAttackingMetric ? !isGoalkeeperPlayer(p) : true))
    .sort((a, b) => a.id.localeCompare(b.id));
  const activePool = pool.length >= 10 ? pool : fallbackPool;

  let chosenA: SharedPlayerRaw = activePool[0];
  let chosenB: SharedPlayerRaw = activePool[1];

  for (let attempt = 0; attempt < 80; attempt++) {
    const idxA = Math.floor(rand() * activePool.length);
    const idxB = Math.floor(rand() * activePool.length);
    if (idxA === idxB) continue;

    const candA = activePool[idxA];
    const candB = activePool[idxB];
    const valA = cfg.extract(candA);
    const valB = cfg.extract(candB);

    if (valA === valB) continue;

    // Prefer engaging, non-blowout comparisons (within 4x ratio and clear distinction)
    const high = Math.max(valA, valB);
    const low = Math.max(1, Math.min(valA, valB));
    if (attempt < 50 && high / low > 3.2) continue;

    chosenA = candA;
    chosenB = candB;
    break;
  }

  // Fallback guarantee: ensure distinct values
  if (cfg.extract(chosenA) === cfg.extract(chosenB)) {
    const distinct = activePool.find(
      (p) => p.id !== chosenA.id && cfg.extract(p) !== cfg.extract(chosenA),
    );
    if (distinct) chosenB = distinct;
  }

  const sideA = toSide(chosenA, cfg);
  const sideB = toSide(chosenB, cfg);
  const winnerSide: 'a' | 'b' = sideA.statValue >= sideB.statValue ? 'a' : 'b';
  const winner = winnerSide === 'a' ? sideA : sideB;
  const runnerUp = winnerSide === 'a' ? sideB : sideA;

  return {
    id: `daily-${dateKey}-3`,
    type: 'stat_comparison',
    topic: cfg.label,
    prompt: cfg.prompt,
    metric: cfg.metric,
    metricLabel: cfg.label,
    playerA: sideA,
    playerB: sideB,
    winnerSide,
    explanation: `${winner.name} (${winner.team}) leads with ${winner.displayValue}, ahead of ${runnerUp.name} (${runnerUp.team}) on ${runnerUp.displayValue}.`,
  };
}
