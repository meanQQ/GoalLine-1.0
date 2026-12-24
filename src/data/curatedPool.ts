import type {
  CareerTrailQuestion,
  ChronologyQuestion,
  ClubTrailQuestion,
  GameMode,
  MatchQuestion,
  RareCallQuestion,
  TrueFalseQuestion,
} from '../types/game';
import { CURATED_CAREER_TRAIL } from './careerTrailBank';
import { CHRONOLOGY_BANK } from './chronologyBank';
import { EXTRA_CLUB_TRAIL_BANK } from './clubTrailBank';
import {
  buildSharedPoolRareCallQuestions,
  syncRareCallWithSharedPlayers,
} from './players/playerModeSync';
import { dedupeRareCallByIdAndPrompt, RARE_CALL_BANK } from './rareCallBank';
import { getTierHintForWeight } from './rareCallTypes';
import { EXTRA_TRUE_FALSE_BANK } from './trueFalseBank';
import {
  pickBatchFromCycle,
} from '../utils/dailyArchive';
import { getCurrentCetDateKey } from '../utils/dailyQuiz';
import { fisherYatesShuffle, pickUnseenWithCycle } from '../utils/storage';

export { CURATED_CAREER_TRAIL };

const LEGACY_CURATED_CHRONOLOGY: ChronologyQuestion[] = [
  {
    id: 'cur-chron-1',
    type: 'chronology',
    topic: 'Premier League Era',
    prompt: 'Order these landmark Premier League moments from earliest to latest.',
    difficulty: 1,
    note: 'Modern Premier League milestones from 2004 to 2020.',
    items: [
      { id: 'c1-a', label: 'Arsenal finish unbeaten', year: 2004, detail: '26 wins, 12 draws, 0 defeats' },
      { id: 'c1-b', label: 'Aguero scores 93:20 title winner', year: 2012, detail: 'Man City beat QPR 3-2' },
      { id: 'c1-c', label: 'Leicester win the Premier League', year: 2016, detail: '5000-1 outsiders under Ranieri' },
      { id: 'c1-d', label: 'Liverpool end 30-year title wait', year: 2020, detail: 'Klopp clinches title with 99 pts' },
    ],
    explanation: 'Arsenal went unbeaten in 2003-04, City struck at 93:20 in 2012, Leicester shocked England in 2016, and Liverpool won in 2020.',
  },
  {
    id: 'cur-chron-2',
    type: 'chronology',
    topic: 'World Record Transfers',
    prompt: 'Order these world-record football transfer fees from earliest to latest.',
    difficulty: 2,
    note: 'World-record transfer sequence from Zidane (2001) to Neymar (2017).',
    items: [
      { id: 'c2-a', label: 'Zidane joins Real Madrid', year: 2001, detail: 'From Juventus for €77.5m' },
      { id: 'c2-b', label: 'Ronaldo joins Real Madrid', year: 2009, detail: 'From Manchester United for £80m' },
      { id: 'c2-c', label: 'Bale joins Real Madrid', year: 2013, detail: 'From Tottenham for €100.8m' },
      { id: 'c2-d', label: 'Neymar joins PSG', year: 2017, detail: '€222m release clause from Barcelona' },
    ],
    explanation: 'Real Madrid broke the world record in 2001, 2009, and 2013 before PSG triggered Neymar’s €222m clause in 2017.',
  },
  {
    id: 'cur-chron-3',
    type: 'chronology',
    topic: 'Champions League Finals',
    prompt: 'Order these iconic Champions League final triumphs from earliest to latest.',
    difficulty: 2,
    note: 'Classic UCL finals from 1999 Camp Nou to 2014 Lisbon.',
    items: [
      { id: 'c3-a', label: 'Man Utd win treble in Barcelona', year: 1999, detail: 'Sheringham and Solskjaer vs Bayern' },
      { id: 'c3-b', label: 'Liverpool Miracle of Istanbul', year: 2005, detail: '3-3 after 0-3 down vs AC Milan' },
      { id: 'c3-c', label: 'Chelsea win first UCL in Munich', year: 2012, detail: 'Drogba equaliser and winning spot-kick' },
      { id: 'c3-d', label: 'Real Madrid win La Decima', year: 2014, detail: 'Ramos 92:48 header vs Atletico' },
    ],
    explanation: 'Camp Nou (1999) came first, followed by Istanbul (2005), Munich (2012), and Real Madrid’s 10th crown in Lisbon (2014).',
  },
  {
    id: 'cur-chron-4',
    type: 'chronology',
    topic: 'World Cup History',
    prompt: 'Order these FIFA World Cup finals from earliest to latest.',
    difficulty: 1,
    note: 'Four modern World Cup finals from 1998 to 2014.',
    items: [
      { id: 'c4-a', label: 'France win home World Cup', year: 1998, detail: '3-0 vs Brazil in Saint-Denis' },
      { id: 'c4-b', label: 'Ronaldo nets twice in Yokohama', year: 2002, detail: 'Brazil beat Germany 2-0' },
      { id: 'c4-c', label: 'Iniesta wins World Cup for Spain', year: 2010, detail: 'Spain beat Netherlands 1-0 AET' },
      { id: 'c4-d', label: 'Gotze seals Germany triumph in Rio', year: 2014, detail: 'Germany beat Argentina 1-0 AET' },
    ],
    explanation: 'France triumphed in 1998, Brazil won their fifth in 2002, Spain claimed their first in 2010, and Germany won in Rio in 2014.',
  },
  {
    id: 'cur-chron-5',
    type: 'chronology',
    topic: 'European Championship Glory',
    prompt: 'Order these UEFA European Championship winners from earliest to latest.',
    difficulty: 2,
    note: 'Euro breakthroughs from Denmark (1992) to Italy (2021).',
    items: [
      { id: 'c5-a', label: 'Denmark stun Europe as late entrants', year: 1992, detail: 'Beat Germany 2-0 in Gothenburg' },
      { id: 'c5-b', label: 'Greece stun hosts Portugal in Lisbon', year: 2004, detail: 'Charisteas header seals 1-0 final' },
      { id: 'c5-c', label: 'Portugal lift first Euros in Paris', year: 2016, detail: 'Eder strikes in extra time' },
      { id: 'c5-d', label: 'Italy triumph on penalties at Wembley', year: 2021, detail: 'Donnarumma saves against England' },
    ],
    explanation: 'Denmark shocked Europe in 1992, Greece in 2004, Portugal in 2016, and Italy won the delayed Euro 2020 tournament in 2021.',
  },
  {
    id: 'cur-chron-6',
    type: 'chronology',
    topic: 'Ballon d’Or Milestones',
    prompt: 'Order these Ballon d’Or wins from earliest to latest.',
    difficulty: 3,
    note: 'Selected Ballon d’Or milestones from George Weah (1995) to Luka Modric (2018).',
    items: [
      { id: 'c6-a', label: 'George Weah wins Ballon d’Or', year: 1995, detail: 'First African winner' },
      { id: 'c6-b', label: 'Michael Owen wins Ballon d’Or', year: 2001, detail: 'Cup treble & Germany hat-trick' },
      { id: 'c6-c', label: 'Kaka wins Ballon d’Or', year: 2007, detail: 'Last winner before Messi-Ronaldo era' },
      { id: 'c6-d', label: 'Luka Modric wins Ballon d’Or', year: 2018, detail: 'UCL three-peat & World Cup Golden Ball' },
    ],
    explanation: 'Weah won in 1995, Owen in 2001, Kaka in 2007, and Modric snapped the 10-year duopoly in 2018.',
  },
  {
    id: 'cur-chron-7',
    type: 'chronology',
    topic: 'Coaching Milestones',
    prompt: 'Order these managerial appointments/departures from earliest to latest.',
    difficulty: 2,
    note: 'Era-defining managerial shifts from Wenger (1996) to Ferguson’s retirement (2013).',
    items: [
      { id: 'c7-a', label: 'Wenger joins Arsenal', year: 1996, detail: 'Joined from Nagoya Grampus Eight' },
      { id: 'c7-b', label: 'Mourinho takes charge at Chelsea', year: 2004, detail: 'Proclaims himself the "Special One"' },
      { id: 'c7-c', label: 'Guardiola appointed Barcelona boss', year: 2008, detail: 'Won the sextuple in his debut cycle' },
      { id: 'c7-d', label: 'Alex Ferguson retires at Man Utd', year: 2013, detail: 'Ended 26-year reign with 13th PL title' },
    ],
    explanation: 'Wenger arrived in 1996, Mourinho landed at Chelsea in 2004, Guardiola stepped up in 2008, and Ferguson retired in 2013.',
  },
  {
    id: 'cur-chron-8',
    type: 'chronology',
    topic: 'European Giants',
    prompt: 'Order these landmark European club breakthroughs from earliest to latest.',
    difficulty: 2,
    note: 'UEFA Champions League club milestones from Ajax (1995) to Man City (2023).',
    items: [
      { id: 'c8-a', label: 'Ajax win UCL in Vienna', year: 1995, detail: 'Kluivert scores winner vs AC Milan' },
      { id: 'c8-b', label: 'Mourinho’s Porto win UCL', year: 2004, detail: 'Beat Monaco 3-0 in Gelsenkirchen' },
      { id: 'c8-c', label: 'Inter Milan complete Italian treble', year: 2010, detail: 'Milito brace sinks Bayern in Madrid' },
      { id: 'c8-d', label: 'Man City win first Champions League', year: 2023, detail: 'Rodri strike vs Inter in Istanbul' },
    ],
    explanation: 'Ajax triumphed in 1995, Porto shocked Europe in 2004, Inter sealed the treble in 2010, and Man City won in 2023.',
  },
];

export const CURATED_CHRONOLOGY: ChronologyQuestion[] = [
  ...LEGACY_CURATED_CHRONOLOGY,
  ...CHRONOLOGY_BANK,
];

const LEGACY_CURATED_RARE_CALL: RareCallQuestion[] = [
  {
    id: 'cur-rare-1',
    type: 'rare_call',
    topic: 'Cross-Border Elite',
    prompt: 'Name a player who won the UEFA Champions League with at least two different clubs.',
    criteria: 'Must have won the UEFA Champions League with 2+ different teams.',
    hint: 'Think of versatile midfielders, defenders, or squad players across Real Madrid, Milan, Chelsea, Bayern, or Ajax.',
    difficulty: 2,
    note: 'Includes PSG 2025/2026 repeat winners Achraf Hakimi and Lucas Hernandez.',
    validAnswers: [
      { name: 'Cristiano Ronaldo', aliases: ['ronaldo', 'cr7'], rarityScore: 14, distanceMeters: 16, note: 'Man Utd (2008), Real Madrid (4x)' },
      { name: 'Toni Kroos', aliases: ['kroos'], rarityScore: 22, distanceMeters: 24, note: 'Bayern Munich, Real Madrid' },
      { name: 'Clarence Seedorf', aliases: ['seedorf'], rarityScore: 26, distanceMeters: 28, note: 'Ajax, Real Madrid, AC Milan' },
      { name: 'Xabi Alonso', aliases: ['alonso'], rarityScore: 34, distanceMeters: 36, note: 'Liverpool, Real Madrid' },
      { name: 'Gerard Pique', aliases: ['pique'], rarityScore: 38, distanceMeters: 40, note: 'Man Utd, Barcelona' },
      { name: 'Samuel Eto’o', aliases: ['etoo', "eto'o", 'samuel etoo'], rarityScore: 42, distanceMeters: 44, note: 'Barcelona, Inter Milan' },
      { name: 'David Alaba', aliases: ['alaba'], rarityScore: 45, distanceMeters: 47, note: 'Bayern Munich, Real Madrid' },
      { name: 'Thiago Alcantara', aliases: ['thiago'], rarityScore: 52, distanceMeters: 54, note: 'Barcelona, Bayern Munich' },
      { name: 'Mateo Kovacic', aliases: ['kovacic'], rarityScore: 56, distanceMeters: 58, note: 'Real Madrid, Chelsea' },
      { name: 'Edwin van der Sar', aliases: ['van der sar'], rarityScore: 58, distanceMeters: 60, note: 'Ajax, Man Utd' },
      { name: 'Antonio Rudiger', aliases: ['rudiger'], rarityScore: 60, distanceMeters: 62, note: 'Chelsea, Real Madrid' },
      { name: 'Deco', rarityScore: 64, distanceMeters: 66, note: 'Porto, Barcelona' },
      { name: 'Marcel Desailly', aliases: ['desailly'], rarityScore: 68, distanceMeters: 70, note: 'Marseille, AC Milan' },
      { name: 'Didier Deschamps', aliases: ['deschamps'], rarityScore: 71, distanceMeters: 73, note: 'Marseille, Juventus' },
      { name: 'Xherdan Shaqiri', aliases: ['shaqiri'], rarityScore: 76, distanceMeters: 78, note: 'Bayern Munich, Liverpool' },
      { name: 'Frank Rijkaard', aliases: ['rijkaard'], rarityScore: 78, distanceMeters: 80, note: 'AC Milan, Ajax' },
      { name: 'Ronald Koeman', aliases: ['koeman'], rarityScore: 81, distanceMeters: 83, note: 'PSV, Barcelona' },
      { name: 'Owen Hargreaves', aliases: ['hargreaves'], rarityScore: 84, distanceMeters: 86, note: 'Bayern Munich, Man Utd' },
      { name: 'Paulo Sousa', aliases: ['sousa'], rarityScore: 88, distanceMeters: 90, note: 'Juventus (1996), Dortmund (1997)' },
      { name: 'Christian Panucci', aliases: ['panucci'], rarityScore: 91, distanceMeters: 93, note: 'AC Milan (1994), Real Madrid (1998)' },
      { name: 'Scott Carson', aliases: ['carson'], rarityScore: 93, distanceMeters: 95, note: 'Liverpool (2005), Man City (2023)' },
      { name: 'Daniel Sturridge', aliases: ['sturridge'], rarityScore: 92, distanceMeters: 94, note: 'Chelsea (2012), Liverpool (2019)' },
      { name: 'Achraf Hakimi', aliases: ['hakimi'], rarityScore: 36, distanceMeters: 38, note: 'Real Madrid (2018), PSG (2025, 2026)' },
      { name: 'Lucas Hernandez', aliases: ['hernandez', 'lucas hernandez'], rarityScore: 66, distanceMeters: 68, note: 'Bayern Munich (2020), PSG (2025, 2026)' },
      { name: 'Miodrag Belodedici', aliases: ['belodedici'], rarityScore: 100, distanceMeters: 100, note: 'Steaua Bucharest (1986), Red Star (1991)' },
    ],
    explanation: 'Cristiano Ronaldo and Clarence Seedorf are iconic multi-club winners, while Paulo Sousa, Christian Panucci, and Miodrag Belodedici (the lone player to win it with two Eastern European clubs) are elite deep picks.',
  },
  {
    id: 'cur-rare-2',
    type: 'rare_call',
    topic: 'Premier League 100 Club',
    prompt: 'Name a player who scored 100+ Premier League goals without ever winning the Premier League title.',
    criteria: '100+ Premier League goals (since 1992) and zero Premier League winners’ medals.',
    hint: 'Lethal forwards and midfielders from Spurs, Liverpool, Newcastle, Everton, or Southampton.',
    difficulty: 2,
    note: 'Updated through 2025–26; Arsenal won 2025–26 and Liverpool won 2024–25.',
    validAnswers: [
      { name: 'Harry Kane', aliases: ['kane'], rarityScore: 12, distanceMeters: 14, note: '213 PL goals' },
      { name: 'Steven Gerrard', aliases: ['gerrard'], rarityScore: 18, distanceMeters: 20, note: '120 PL goals' },
      { name: 'Son Heung-min', aliases: ['son', 'heung-min son', 'heung min son', 'sonny'], rarityScore: 26, distanceMeters: 28, note: '127 PL goals' },
      { name: 'Michael Owen', aliases: ['owen'], rarityScore: 30, distanceMeters: 32, note: '150 PL goals' },
      { name: 'Robbie Fowler', aliases: ['fowler'], rarityScore: 34, distanceMeters: 36, note: '163 PL goals' },
      { name: 'Romelu Lukaku', aliases: ['lukaku'], rarityScore: 44, distanceMeters: 46, note: '121 PL goals' },
      { name: 'Jermain Defoe', aliases: ['defoe'], rarityScore: 48, distanceMeters: 50, note: '162 PL goals' },
      { name: 'Peter Crouch', aliases: ['crouch'], rarityScore: 62, distanceMeters: 64, note: '108 PL goals' },
      { name: 'Jimmy Floyd Hasselbaink', aliases: ['hasselbaink'], rarityScore: 68, distanceMeters: 70, note: '127 PL goals' },
      { name: 'Matt Le Tissier', aliases: ['le tissier', 'matthew le tissier'], rarityScore: 74, distanceMeters: 76, note: '100 PL goals' },
      { name: 'Les Ferdinand', aliases: ['ferdinand'], rarityScore: 78, distanceMeters: 80, note: '149 PL goals' },
      { name: 'Emile Heskey', aliases: ['heskey'], rarityScore: 81, distanceMeters: 83, note: '110 PL goals' },
      { name: 'Darren Bent', aliases: ['bent'], rarityScore: 88, distanceMeters: 90, note: '106 PL goals' },
      { name: 'Dion Dublin', aliases: ['dublin'], rarityScore: 100, distanceMeters: 100, note: '111 PL goals' },
    ],
    explanation: 'Harry Kane and Steven Gerrard headline the non-winners in the 100-goal club, while deep picks include Jimmy Floyd Hasselbaink, Matt Le Tissier, Darren Bent, and Dion Dublin.',
  },
  {
    id: 'cur-rare-3',
    type: 'rare_call',
    topic: 'World Cup Golden Boot',
    prompt: 'Name a player who finished as top scorer (Golden Boot) at any men’s FIFA World Cup from 1978 onward.',
    criteria: 'Official World Cup top scorer / Golden Boot winner since Argentina 1978.',
    hint: 'Includes tournament icons from Argentina, Italy, England, Bulgaria, Russia, Germany, Colombia, and France.',
    difficulty: 3,
    note: 'Includes Kylian Mbappe’s 2026 Golden Boot (10 goals) and 2022 win (8 goals).',
    validAnswers: [
      { name: 'Kylian Mbappe', aliases: ['mbappe'], rarityScore: 14, distanceMeters: 16, note: '2022 (8 goals), 2026 (10 goals)' },
      { name: 'Harry Kane', aliases: ['kane'], rarityScore: 22, distanceMeters: 24, note: '2018 (6 goals)' },
      { name: 'Ronaldo Nazario', aliases: ['ronaldo', 'r9'], rarityScore: 18, distanceMeters: 20, note: '2002 (8 goals)' },
      { name: 'Miroslav Klose', aliases: ['klose'], rarityScore: 28, distanceMeters: 30, note: '2006 (5 goals)' },
      { name: 'James Rodriguez', aliases: ['james', 'rodriguez'], rarityScore: 36, distanceMeters: 38, note: '2014 (6 goals)' },
      { name: 'Thomas Muller', aliases: ['muller'], rarityScore: 44, distanceMeters: 46, note: '2010 (5 goals)' },
      { name: 'Gary Lineker', aliases: ['lineker'], rarityScore: 54, distanceMeters: 56, note: '1986 (6 goals)' },
      { name: 'Paolo Rossi', aliases: ['rossi'], rarityScore: 66, distanceMeters: 68, note: '1982 (6 goals)' },
      { name: 'Davor Suker', aliases: ['suker'], rarityScore: 74, distanceMeters: 76, note: '1998 (6 goals)' },
      { name: 'Mario Kempes', aliases: ['kempes'], rarityScore: 80, distanceMeters: 82, note: '1978 (6 goals)' },
      { name: 'Hristo Stoichkov', aliases: ['stoichkov'], rarityScore: 84, distanceMeters: 86, note: '1994 co-winner (6 goals)' },
      { name: 'Salvatore Schillaci', aliases: ['schillaci', 'toto schillaci'], rarityScore: 88, distanceMeters: 90, note: '1990 (6 goals)' },
      { name: 'Oleg Salenko', aliases: ['salenko'], rarityScore: 100, distanceMeters: 100, note: '1994 co-winner (6 goals)' },
    ],
    explanation: 'Kylian Mbappe and Ronaldo are top-of-mind picks, while Salvatore Schillaci (1990) and Russia’s Oleg Salenko (1994) soar into the top rarity tiers.',
  },
  {
    id: 'cur-rare-4',
    type: 'rare_call',
    topic: 'London Divide',
    prompt: 'Name a player who made senior competitive appearances for BOTH Arsenal and Chelsea.',
    criteria: 'Played first-team competitive football for both Arsenal FC and Chelsea FC.',
    hint: 'Dozens of defenders, keepers, wingers, and strikers crossed North and West London.',
    difficulty: 2,
    note: 'Includes Noni Madueke and Kepa Arrizabalaga (2025 moves to Arsenal).',
    validAnswers: [
      { name: 'Ashley Cole', aliases: ['cole'], rarityScore: 14, distanceMeters: 16, note: 'Arsenal 1999-06, Chelsea 2006-14' },
      { name: 'Cesc Fabregas', aliases: ['fabregas'], rarityScore: 18, distanceMeters: 20, note: 'Arsenal 2003-11, Chelsea 2014-19' },
      { name: 'Olivier Giroud', aliases: ['giroud'], rarityScore: 22, distanceMeters: 24, note: 'Arsenal 2012-18, Chelsea 2018-21' },
      { name: 'Petr Cech', aliases: ['cech'], rarityScore: 28, distanceMeters: 30, note: 'Chelsea 2004-15, Arsenal 2015-19' },
      { name: 'Kai Havertz', aliases: ['havertz'], rarityScore: 24, distanceMeters: 26, note: 'Chelsea 2020-23, Arsenal 2023-' },
      { name: 'Jorginho', rarityScore: 32, distanceMeters: 34, note: 'Chelsea 2018-23, Arsenal 2023-25' },
      { name: 'Noni Madueke', aliases: ['madueke'], rarityScore: 26, distanceMeters: 28, note: 'Chelsea 2023-25, Arsenal 2025-' },
      { name: 'David Luiz', aliases: ['luiz'], rarityScore: 36, distanceMeters: 38, note: 'Chelsea, Arsenal' },
      { name: 'Willian', rarityScore: 40, distanceMeters: 42, note: 'Chelsea 2013-20, Arsenal 2020-21' },
      { name: 'Raheem Sterling', aliases: ['sterling'], rarityScore: 38, distanceMeters: 40, note: 'Chelsea, Arsenal (2024-25 loan)' },
      { name: 'Nicolas Anelka', aliases: ['anelka'], rarityScore: 50, distanceMeters: 52, note: 'Arsenal 1997-99, Chelsea 2008-12' },
      { name: 'William Gallas', aliases: ['gallas'], rarityScore: 54, distanceMeters: 56, note: 'Chelsea 2001-06, Arsenal 2006-10' },
      { name: 'Pierre-Emerick Aubameyang', aliases: ['aubameyang'], rarityScore: 48, distanceMeters: 50, note: 'Arsenal, Chelsea' },
      { name: 'Emmanuel Petit', aliases: ['petit'], rarityScore: 68, distanceMeters: 70, note: 'Arsenal 1997-00, Chelsea 2001-04' },
      { name: 'Yossi Benayoun', aliases: ['benayoun'], rarityScore: 80, distanceMeters: 82, note: 'Chelsea 2010-13, Arsenal loan' },
      { name: 'Lassana Diarra', aliases: ['diarra', 'lass'], rarityScore: 86, distanceMeters: 88, note: 'Chelsea 2005-07, Arsenal 2007-08' },
      { name: 'Kepa Arrizabalaga', aliases: ['kepa'], rarityScore: 58, distanceMeters: 60, note: 'Chelsea 2018-25, Arsenal 2025-' },
      { name: 'Graham Rix', aliases: ['rix'], rarityScore: 90, distanceMeters: 90, note: 'Arsenal 1975-88, Chelsea 1995' },
      { name: 'George Graham', aliases: ['graham'], rarityScore: 88, distanceMeters: 88, note: 'Chelsea 1964-66, Arsenal 1966-72' },
      { name: 'John Hollins', aliases: ['hollins'], rarityScore: 91, distanceMeters: 91, note: 'Chelsea 1963-75 & 1983-84, Arsenal 1979-83' },
      { name: 'David Rocastle', aliases: ['rocastle', 'rocky rocastle'], rarityScore: 84, distanceMeters: 84, note: 'Arsenal 1985-92, Chelsea 1994-98' },
      { name: 'Tommy Baldwin', aliases: ['baldwin'], rarityScore: 94, distanceMeters: 94, note: 'Arsenal 1964-66, Chelsea 1966-74' },
      { name: 'Colin Pates', aliases: ['pates'], rarityScore: 95, distanceMeters: 95, note: 'Chelsea 1979-88, Arsenal 1990-93' },
      { name: 'Bill Dickson', aliases: ['dickson'], rarityScore: 97, distanceMeters: 97, note: 'Chelsea 1947-53, Arsenal 1953-56' },
      { name: 'Sandy MacFarlane', aliases: ['macfarlane'], rarityScore: 98, distanceMeters: 98, note: 'Chelsea 1909-11, Arsenal 1911-13' },
      { name: 'Alan Hudson', aliases: ['hudson'], rarityScore: 100, distanceMeters: 100, note: 'Chelsea 1969-74, Arsenal 1976-78' },
    ],
    explanation: 'Ashley Cole and Cesc Fabregas are textbook answers, whereas Yossi Benayoun, Lassana Diarra, David Rocastle, Colin Pates, and Alan Hudson stretch the distance all the way.',
  },
  {
    id: 'cur-rare-5',
    type: 'rare_call',
    topic: 'Clasico Double Agents',
    prompt: 'Name a player who played senior competitive football for BOTH FC Barcelona and Real Madrid.',
    criteria: 'Must have featured in official first-team matches for both Barcelona and Real Madrid.',
    hint: 'Includes Ballon d’Or winners, 1990s midfield maestros, and current/former managers.',
    difficulty: 3,
    note: 'Senior competitive appearances only; excludes youth-only crossovers.',
    validAnswers: [
      { name: 'Luis Figo', aliases: ['figo'], rarityScore: 14, distanceMeters: 16, note: 'Barca 1995-00, Madrid 2000-05' },
      { name: 'Ronaldo Nazario', aliases: ['ronaldo', 'r9'], rarityScore: 18, distanceMeters: 20, note: 'Barca 1996-97, Madrid 2002-07' },
      { name: 'Luis Enrique', aliases: ['enrique'], rarityScore: 30, distanceMeters: 32, note: 'Madrid 1991-96, Barca 1996-04' },
      { name: 'Samuel Eto’o', aliases: ['etoo', "eto'o"], rarityScore: 42, distanceMeters: 44, note: 'Madrid 1997-00, Barca 2004-09' },
      { name: 'Michael Laudrup', aliases: ['laudrup'], rarityScore: 56, distanceMeters: 58, note: 'Barca 1989-94, Madrid 1994-96' },
      { name: 'Javier Saviola', aliases: ['saviola'], rarityScore: 66, distanceMeters: 68, note: 'Barca 2001-07, Madrid 2007-09' },
      { name: 'Bernd Schuster', aliases: ['schuster'], rarityScore: 76, distanceMeters: 78, note: 'Barca 1980-88, Madrid 1988-90' },
      { name: 'Gheorghe Hagi', aliases: ['hagi'], rarityScore: 81, distanceMeters: 83, note: 'Madrid 1990-92, Barca 1994-96' },
      { name: 'Robert Prosinecki', aliases: ['prosinecki'], rarityScore: 85, distanceMeters: 87, note: 'Madrid 1991-94, Barca 1995-96' },
      { name: 'Julen Lopetegui', aliases: ['lopetegui'], rarityScore: 88, distanceMeters: 90, note: 'Madrid 1988-91, Barca 1994-97' },
      { name: 'Albert Celades', aliases: ['celades'], rarityScore: 91, distanceMeters: 93, note: 'Barca 1995-99, Madrid 2000-05' },
      { name: 'Alfonso Perez', aliases: ['alfonso'], rarityScore: 94, distanceMeters: 96, note: 'Madrid 1990-95, Barca 2000-02' },
      { name: 'Ricardo Zamora', aliases: ['zamora'], rarityScore: 100, distanceMeters: 100, note: 'Barca 1919-22, Madrid 1930-36' },
    ],
    explanation: 'Figo and Ronaldo are famous switches; Gheorghe Hagi, Robert Prosinecki, Albert Celades, and goalkeeping legend Ricardo Zamora are true archivist picks.',
  },
  {
    id: 'cur-rare-6',
    type: 'rare_call',
    topic: 'San Siro Switchers',
    prompt: 'Name a player who appeared in senior competition for BOTH AC Milan and Inter Milan.',
    criteria: 'Played official senior football for both AC Milan and Inter Milan.',
    hint: 'Derby della Madonnina icons from Italy, Brazil, the Netherlands, Sweden, and Turkey.',
    difficulty: 2,
    note: 'Derby della Madonnina senior crossovers across Serie A and Europe.',
    validAnswers: [
      { name: 'Zlatan Ibrahimovic', aliases: ['zlatan', 'ibrahimovic'], rarityScore: 14, distanceMeters: 16, note: 'Inter 2006-09, Milan 2010-12 & 2020-23' },
      { name: 'Andrea Pirlo', aliases: ['pirlo'], rarityScore: 22, distanceMeters: 24, note: 'Inter 1998-01, Milan 2001-11' },
      { name: 'Ronaldo Nazario', aliases: ['ronaldo', 'r9'], rarityScore: 25, distanceMeters: 27, note: 'Inter 1997-02, Milan 2007-08' },
      { name: 'Clarence Seedorf', aliases: ['seedorf'], rarityScore: 30, distanceMeters: 32, note: 'Inter 2000-02, Milan 2002-12' },
      { name: 'Hakan Calhanoglu', aliases: ['calhanoglu'], rarityScore: 35, distanceMeters: 37, note: 'Milan 2017-21, Inter 2021-' },
      { name: 'Roberto Baggio', aliases: ['baggio'], rarityScore: 46, distanceMeters: 48, note: 'Milan 1995-97, Inter 1998-00' },
      { name: 'Mario Balotelli', aliases: ['balotelli'], rarityScore: 42, distanceMeters: 44, note: 'Inter, Milan' },
      { name: 'Hernan Crespo', aliases: ['crespo'], rarityScore: 58, distanceMeters: 60, note: 'Inter, Milan (loan)' },
      { name: 'Christian Vieri', aliases: ['vieri'], rarityScore: 64, distanceMeters: 66, note: 'Inter 1999-05, Milan 2005-06' },
      { name: 'Edgar Davids', aliases: ['davids'], rarityScore: 73, distanceMeters: 75, note: 'Milan 1996-97, Inter 2004-05' },
      { name: 'Leonardo Bonucci', aliases: ['bonucci'], rarityScore: 70, distanceMeters: 72, note: 'Inter 2005-07, Milan 2017-18' },
      { name: 'Patrick Vieira', aliases: ['vieira'], rarityScore: 78, distanceMeters: 80, note: 'Milan 1995-96, Inter 2006-10' },
      { name: 'Sulley Muntari', aliases: ['muntari'], rarityScore: 84, distanceMeters: 86, note: 'Inter 2008-12, Milan 2012-15' },
      { name: 'Antonio Cassano', aliases: ['cassano'], rarityScore: 80, distanceMeters: 82, note: 'Milan 2011-12, Inter 2012-13' },
      { name: 'Matteo Darmian', aliases: ['darmian'], rarityScore: 86, distanceMeters: 88, note: 'Milan 2006-09, Inter 2020-' },
      { name: 'Taribo West', aliases: ['west'], rarityScore: 93, distanceMeters: 95, note: 'Inter 1997-99, Milan 1999-00' },
      { name: 'Giuseppe Meazza', aliases: ['meazza'], rarityScore: 100, distanceMeters: 100, note: 'Inter legend & Milan 1940-42' },
    ],
    explanation: 'Ibrahimovic, Pirlo, and Seedorf are famous San Siro crossovers; Taribo West, Sulley Muntari, and stadium namesake Giuseppe Meazza fly into the top tiers.',
  },
  {
    id: 'cur-rare-7',
    type: 'rare_call',
    topic: 'Premier League Managers',
    prompt: 'Name any manager who has won the English Premier League title (1992–93 onward).',
    criteria: 'Head coach / manager of a Premier League champion side.',
    hint: 'Only 13 managers in history have lifted the Premier League trophy.',
    difficulty: 2,
    note: 'Includes Arne Slot (2024–25 Liverpool) and Mikel Arteta (2025–26 Arsenal).',
    validAnswers: [
      { name: 'Alex Ferguson', aliases: ['sir alex ferguson', 'ferguson'], rarityScore: 12, distanceMeters: 14, note: '13 titles with Man Utd' },
      { name: 'Pep Guardiola', aliases: ['guardiola'], rarityScore: 14, distanceMeters: 16, note: '6 titles with Man City' },
      { name: 'Jurgen Klopp', aliases: ['klopp'], rarityScore: 18, distanceMeters: 20, note: '2019-20 with Liverpool' },
      { name: 'Mikel Arteta', aliases: ['arteta'], rarityScore: 20, distanceMeters: 22, note: '2025-26 with Arsenal' },
      { name: 'Arsene Wenger', aliases: ['wenger'], rarityScore: 22, distanceMeters: 24, note: '3 titles with Arsenal' },
      { name: 'Jose Mourinho', aliases: ['mourinho'], rarityScore: 24, distanceMeters: 26, note: '3 titles with Chelsea' },
      { name: 'Claudio Ranieri', aliases: ['ranieri'], rarityScore: 42, distanceMeters: 44, note: '2015-16 with Leicester' },
      { name: 'Antonio Conte', aliases: ['conte'], rarityScore: 48, distanceMeters: 50, note: '2016-17 with Chelsea' },
      { name: 'Carlo Ancelotti', aliases: ['ancelotti'], rarityScore: 54, distanceMeters: 56, note: '2009-10 with Chelsea' },
      { name: 'Arne Slot', aliases: ['slot'], rarityScore: 45, distanceMeters: 47, note: '2024-25 with Liverpool' },
      { name: 'Roberto Mancini', aliases: ['mancini'], rarityScore: 62, distanceMeters: 64, note: '2011-12 with Man City' },
      { name: 'Manuel Pellegrini', aliases: ['pellegrini'], rarityScore: 78, distanceMeters: 80, note: '2013-14 with Man City' },
      { name: 'Kenny Dalglish', aliases: ['dalglish', 'sir kenny dalglish'], rarityScore: 100, distanceMeters: 100, note: '1994-95 with Blackburn' },
    ],
    explanation: 'With only 13 winning managers since 1992, Manuel Pellegrini (2014) and Kenny Dalglish (1995 with Blackburn) are the prized long-range strikes.',
  },
  {
    id: 'cur-rare-8',
    type: 'rare_call',
    topic: 'World Cup Last Eight',
    prompt: 'Name any national team that reached the men’s FIFA World Cup quarter-finals (or better) between 1990 and 2026.',
    criteria: 'Must have qualified for at least the quarter-finals (Last 8) in any World Cup from Italia 90 through 2026.',
    hint: 'Think of the traditional heavyweights alongside memorable 1990s–2020s runs by Cameroon, Ireland, Bulgaria, Romania, Senegal, Turkey, Ghana, Costa Rica, and Morocco.',
    difficulty: 2,
    note: 'Includes all 31 verified quarter-finalist nations from 1990–2022 plus 2026 finalists Spain and Argentina.',
    validAnswers: [
      { name: 'Brazil', rarityScore: 10, distanceMeters: 12, note: '1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022' },
      { name: 'Argentina', rarityScore: 12, distanceMeters: 14, note: '1990, 1998, 2006, 2010, 2014, 2022, 2026' },
      { name: 'France', rarityScore: 14, distanceMeters: 16, note: '1998, 2006, 2014, 2018, 2022' },
      { name: 'Spain', rarityScore: 16, distanceMeters: 18, note: '1994, 2002, 2010, 2026' },
      { name: 'England', rarityScore: 18, distanceMeters: 20, note: '1990, 2002, 2006, 2018, 2022' },
      { name: 'Germany', aliases: ['west germany'], rarityScore: 20, distanceMeters: 22, note: '1990, 1994, 1998, 2002, 2006, 2010, 2014' },
      { name: 'Italy', rarityScore: 22, distanceMeters: 24, note: '1990, 1994, 1998, 2006' },
      { name: 'Netherlands', aliases: ['holland'], rarityScore: 24, distanceMeters: 26, note: '1994, 1998, 2010, 2014, 2022' },
      { name: 'Portugal', rarityScore: 26, distanceMeters: 28, note: '2006, 2022' },
      { name: 'Croatia', rarityScore: 28, distanceMeters: 30, note: '1998, 2018, 2022' },
      { name: 'Belgium', rarityScore: 32, distanceMeters: 34, note: '2014, 2018' },
      { name: 'Morocco', rarityScore: 36, distanceMeters: 38, note: '2022 semi-finals' },
      { name: 'Uruguay', rarityScore: 40, distanceMeters: 42, note: '2010, 2018' },
      { name: 'Colombia', rarityScore: 44, distanceMeters: 46, note: '2014' },
      { name: 'South Korea', aliases: ['korea republic'], rarityScore: 48, distanceMeters: 50, note: '2002 semi-finals' },
      { name: 'Sweden', rarityScore: 52, distanceMeters: 54, note: '1994, 2018' },
      { name: 'USA', aliases: ['united states', 'america'], rarityScore: 56, distanceMeters: 58, note: '2002' },
      { name: 'Senegal', rarityScore: 60, distanceMeters: 62, note: '2002' },
      { name: 'Ghana', rarityScore: 62, distanceMeters: 64, note: '2010' },
      { name: 'Cameroon', rarityScore: 66, distanceMeters: 68, note: '1990' },
      { name: 'Turkey', rarityScore: 70, distanceMeters: 72, note: '2002 semi-finals' },
      { name: 'Denmark', rarityScore: 72, distanceMeters: 74, note: '1998' },
      { name: 'Russia', rarityScore: 76, distanceMeters: 78, note: '2018 hosts' },
      { name: 'Costa Rica', rarityScore: 78, distanceMeters: 80, note: '2014' },
      { name: 'Republic of Ireland', aliases: ['ireland'], rarityScore: 82, distanceMeters: 84, note: '1990' },
      { name: 'Paraguay', rarityScore: 84, distanceMeters: 86, note: '2010' },
      { name: 'Romania', rarityScore: 86, distanceMeters: 88, note: '1994' },
      { name: 'Bulgaria', rarityScore: 90, distanceMeters: 92, note: '1994 semi-finals' },
      { name: 'Ukraine', rarityScore: 93, distanceMeters: 95, note: '2006' },
      { name: 'Yugoslavia', rarityScore: 96, distanceMeters: 97, note: '1990' },
      { name: 'Czechoslovakia', aliases: ['czech republic'], rarityScore: 100, distanceMeters: 100, note: '1990' },
    ],
    explanation: 'Powerhouses like Brazil, Argentina, and France sit inside 20m, while 1990s/2000s runs by Bulgaria, Romania, Ukraine, and Czechoslovakia soar past 85m.',
  },
  {
    id: 'cur-rare-9',
    type: 'rare_call',
    topic: 'Golden Ball Legends',
    prompt: 'Name any player who has won the men’s Ballon d’Or at least once since 1990.',
    criteria: 'Official Ballon d’Or winner from 1990 through 2026.',
    hint: 'Outside Messi and Ronaldo, think of modern stars like Dembele, Rodri, and Kane alongside 1990s-2000s icons.',
    difficulty: 2,
    note: 'Includes Rodri (2024), Ousmane Dembele (2025), and Harry Kane (2026).',
    validAnswers: [
      { name: 'Lionel Messi', aliases: ['messi'], rarityScore: 10, distanceMeters: 12, note: '8x winner' },
      { name: 'Cristiano Ronaldo', aliases: ['ronaldo', 'cr7'], rarityScore: 12, distanceMeters: 14, note: '5x winner' },
      { name: 'Harry Kane', aliases: ['kane'], rarityScore: 20, distanceMeters: 22, note: '2026' },
      { name: 'Ousmane Dembele', aliases: ['dembele'], rarityScore: 22, distanceMeters: 24, note: '2025' },
      { name: 'Karim Benzema', aliases: ['benzema'], rarityScore: 24, distanceMeters: 26, note: '2022' },
      { name: 'Luka Modric', aliases: ['modric'], rarityScore: 26, distanceMeters: 28, note: '2018' },
      { name: 'Rodri', rarityScore: 28, distanceMeters: 30, note: '2024' },
      { name: 'Zinedine Zidane', aliases: ['zidane'], rarityScore: 30, distanceMeters: 32, note: '1998' },
      { name: 'Ronaldinho', rarityScore: 34, distanceMeters: 36, note: '2005' },
      { name: 'Kaka', rarityScore: 38, distanceMeters: 40, note: '2007' },
      { name: 'Ronaldo Nazario', aliases: ['r9'], rarityScore: 36, distanceMeters: 38, note: '1997, 2002' },
      { name: 'Fabio Cannavaro', aliases: ['cannavaro'], rarityScore: 54, distanceMeters: 56, note: '2006' },
      { name: 'Luis Figo', aliases: ['figo'], rarityScore: 58, distanceMeters: 60, note: '2000' },
      { name: 'Michael Owen', aliases: ['owen'], rarityScore: 62, distanceMeters: 64, note: '2001' },
      { name: 'Rivaldo', rarityScore: 66, distanceMeters: 68, note: '1999' },
      { name: 'Pavel Nedved', aliases: ['nedved'], rarityScore: 74, distanceMeters: 76, note: '2003' },
      { name: 'Andriy Shevchenko', aliases: ['shevchenko'], rarityScore: 76, distanceMeters: 78, note: '2004' },
      { name: 'Roberto Baggio', aliases: ['baggio'], rarityScore: 78, distanceMeters: 80, note: '1993' },
      { name: 'George Weah', aliases: ['weah'], rarityScore: 82, distanceMeters: 84, note: '1995' },
      { name: 'Hristo Stoichkov', aliases: ['stoichkov'], rarityScore: 85, distanceMeters: 87, note: '1994' },
      { name: 'Marco van Basten', aliases: ['van basten'], rarityScore: 84, distanceMeters: 86, note: '1992' },
      { name: 'Lothar Matthaus', aliases: ['matthaus'], rarityScore: 88, distanceMeters: 90, note: '1990' },
      { name: 'Jean-Pierre Papin', aliases: ['papin'], rarityScore: 93, distanceMeters: 95, note: '1991' },
      { name: 'Matthias Sammer', aliases: ['sammer'], rarityScore: 100, distanceMeters: 100, note: '1996' },
    ],
    explanation: 'Messi and Ronaldo sit inside the 15m box, whereas 1990s winners like George Weah, Jean-Pierre Papin (1991), and Matthias Sammer (1996) soar to the top.',
  },
  {
    id: 'cur-rare-10',
    type: 'rare_call',
    topic: 'European Royalty',
    prompt: 'Name any club that has won the UEFA Champions League at least once.',
    criteria: 'Must have lifted the UEFA Champions League trophy.',
    hint: '24 clubs have won it—look beyond the biggest superclubs to England, France, Portugal, Scotland, Romania, Serbia, and the Netherlands.',
    difficulty: 1,
    note: 'Complete list of 24 winning clubs including Paris Saint-Germain (2025, 2026).',
    validAnswers: [
      { name: 'Real Madrid', rarityScore: 10, distanceMeters: 12, note: '15 titles' },
      { name: 'Barcelona', aliases: ['fc barcelona', 'barca'], rarityScore: 14, distanceMeters: 16, note: '5 titles' },
      { name: 'Bayern Munich', aliases: ['bayern', 'fc bayern'], rarityScore: 16, distanceMeters: 18, note: '6 titles' },
      { name: 'Liverpool', rarityScore: 18, distanceMeters: 20, note: '6 titles' },
      { name: 'AC Milan', aliases: ['milan'], rarityScore: 20, distanceMeters: 22, note: '7 titles' },
      { name: 'Manchester United', aliases: ['man utd', 'manchester utd', 'man united'], rarityScore: 22, distanceMeters: 24, note: '3 titles' },
      { name: 'Paris Saint-Germain', aliases: ['psg', 'paris sg', 'paris'], rarityScore: 22, distanceMeters: 24, note: '2025, 2026' },
      { name: 'Chelsea', rarityScore: 24, distanceMeters: 26, note: '2 titles' },
      { name: 'Manchester City', aliases: ['man city'], rarityScore: 26, distanceMeters: 28, note: '2023' },
      { name: 'Inter Milan', aliases: ['inter', 'internazionale'], rarityScore: 30, distanceMeters: 32, note: '3 titles' },
      { name: 'Juventus', aliases: ['juve'], rarityScore: 34, distanceMeters: 36, note: '2 titles' },
      { name: 'Ajax', rarityScore: 42, distanceMeters: 44, note: '4 titles' },
      { name: 'Borussia Dortmund', aliases: ['dortmund', 'bvb'], rarityScore: 46, distanceMeters: 48, note: '1997' },
      { name: 'Porto', aliases: ['fc porto'], rarityScore: 54, distanceMeters: 56, note: '1987, 2004' },
      { name: 'Benfica', rarityScore: 60, distanceMeters: 62, note: '1961, 1962' },
      { name: 'Nottingham Forest', aliases: ['forest', 'notts forest'], rarityScore: 68, distanceMeters: 70, note: '1979, 1980' },
      { name: 'Celtic', rarityScore: 72, distanceMeters: 74, note: '1967 Lisbon Lions' },
      { name: 'Aston Villa', aliases: ['villa'], rarityScore: 78, distanceMeters: 80, note: '1982' },
      { name: 'Marseille', aliases: ['om', 'olympique marseille'], rarityScore: 80, distanceMeters: 82, note: '1993' },
      { name: 'PSV Eindhoven', aliases: ['psv'], rarityScore: 84, distanceMeters: 86, note: '1988' },
      { name: 'Feyenoord', rarityScore: 88, distanceMeters: 90, note: '1970' },
      { name: 'Hamburger SV', aliases: ['hamburger', 'hsv', 'hamburg'], rarityScore: 91, distanceMeters: 93, note: '1983' },
      { name: 'Steaua Bucharest', aliases: ['steaua', 'fcsb'], rarityScore: 95, distanceMeters: 97, note: '1986' },
      { name: 'Red Star Belgrade', aliases: ['red star', 'crvena zvezda'], rarityScore: 100, distanceMeters: 100, note: '1991' },
    ],
    explanation: 'Real Madrid and Liverpool are tap-ins, while Feyenoord (1970), Hamburger SV (1983), Steaua Bucharest (1986), and Red Star Belgrade (1991) are elite deep shouts.',
  },
];

export const CURATED_RARE_CALL: RareCallQuestion[] = dedupeRareCallByIdAndPrompt([
  ...LEGACY_CURATED_RARE_CALL.map((q) => ({
    ...q,
    validAnswers: q.validAnswers.map((ans) => ({
      ...ans,
      rarityWeight: ans.rarityWeight ?? ans.distanceMeters,
      tierHint: ans.tierHint ?? getTierHintForWeight(ans.distanceMeters),
    })),
  })),
  ...RARE_CALL_BANK,
  ...buildSharedPoolRareCallQuestions(),
]).map(syncRareCallWithSharedPlayers);

const LEGACY_CURATED_TRUE_FALSE: TrueFalseQuestion[] = [
  {
    id: 'cur-tf-1',
    type: 'true_false',
    topic: 'Champions League Lore',
    statement: 'Nottingham Forest have won more UEFA Champions League titles than English top-flight league titles.',
    isTrue: true,
    explanation: 'True! Under Brian Clough, Forest won 1 First Division title (1977-78) and then won back-to-back UEFA Champions League titles in 1979 and 1980.',
  },
  {
    id: 'cur-tf-2',
    type: 'true_false',
    topic: 'World Cup Records',
    statement: 'Just Fontaine scored 13 goals in a single World Cup tournament in 1958, a record that still stands today.',
    isTrue: true,
    explanation: 'True! French striker Just Fontaine netted 13 times in six matches at Sweden 1958, an all-time single-tournament World Cup record.',
  },
  {
    id: 'cur-tf-3',
    type: 'true_false',
    topic: 'Premier League Numbers',
    statement: 'Cristiano Ronaldo won the Premier League Golden Boot in each of his final three seasons of his first Manchester United spell.',
    isTrue: false,
    explanation: 'Myth! Ronaldo won the Premier League Golden Boot once in 2007-08 (31 goals); Didier Drogba (2006-07) and Nicolas Anelka (2008-09) won the others.',
  },
  {
    id: 'cur-tf-4',
    type: 'true_false',
    topic: 'International Football',
    statement: 'New Zealand finished the 2010 FIFA World Cup as the only undefeated team in the entire tournament.',
    isTrue: true,
    explanation: 'True! Despite exiting in the group stage, New Zealand drew all three matches (1-1 vs Slovakia, 1-1 vs Italy, 0-0 vs Paraguay) while champions Spain lost 1-0 to Switzerland.',
  },
  {
    id: 'cur-tf-5',
    type: 'true_false',
    topic: 'Club Pedigree',
    statement: 'Bayern Munich have never been relegated from the Bundesliga since its formation in 1963.',
    isTrue: true,
    explanation: 'True! Although Bayern were not among the founding 16 Bundesliga clubs in 1963, since winning promotion in 1965 they have stayed in the top flight continuously.',
  },
  {
    id: 'cur-tf-6',
    type: 'true_false',
    topic: 'Ballon d’Or History',
    statement: 'Paolo Maldini won the Ballon d’Or once during AC Milan’s 1994 Champions League-winning year.',
    isTrue: false,
    explanation: 'Myth! Maldini never won the Ballon d’Or—Hristo Stoichkov won in 1994, while Maldini finished third in both 1994 and 2003.',
  },
  {
    id: 'cur-tf-7',
    type: 'true_false',
    topic: 'World Cup Finals',
    statement: 'No player has ever scored a hat-trick in a men’s FIFA World Cup final and ended up on the losing side.',
    isTrue: false,
    explanation: 'Myth! Kylian Mbappe scored a hat-trick for France in the 2022 final against Argentina, yet France lost on penalties after a 3-3 draw.',
  },
  {
    id: 'cur-tf-8',
    type: 'true_false',
    topic: 'Tactical & Rules History',
    statement: 'Goalkeepers were permitted to pick up deliberate back-passes from teammates with their hands until 1992.',
    isTrue: true,
    explanation: 'True! IFAB introduced the back-pass rule in 1992 following slow, defensive matches at Italia 90, transforming modern buildup play.',
  },
  {
    id: 'cur-tf-9',
    type: 'true_false',
    topic: 'Spanish Football',
    statement: 'Athletic Club (Bilbao) and Real Madrid are two of the three clubs never to have been relegated from La Liga.',
    isTrue: true,
    explanation: 'True! Real Madrid, Barcelona, and Athletic Club have featured in every single Primera Division season since La Liga launched in 1929.',
  },
  {
    id: 'cur-tf-10',
    type: 'true_false',
    topic: 'Champions League Trivia',
    statement: 'Zlatan Ibrahimovic lifted the UEFA Champions League trophy once during his spell at Inter Milan.',
    isTrue: false,
    explanation: 'Myth! Ibrahimovic left Inter for Barcelona in 2009—the summer before Inter won the 2010 Champions League—and never won the trophy as a player.',
  },
  {
    id: 'cur-tf-11',
    type: 'true_false',
    topic: 'Premier League History',
    statement: 'Alan Shearer won the Premier League Golden Boot with two different clubs.',
    isTrue: true,
    explanation: 'True! Shearer won consecutive Golden Boots with Blackburn Rovers (1994-95, 1995-96) and added a third with Newcastle United in 1996-97.',
  },
  {
    id: 'cur-tf-12',
    type: 'true_false',
    topic: 'World Cup Records',
    statement: 'Germany have appeared in more men’s FIFA World Cup finals than Brazil.',
    isTrue: true,
    explanation: 'True! Germany (including West Germany) have reached eight men’s World Cup finals compared to Brazil’s seven.',
  },
  {
    id: 'cur-tf-13',
    type: 'true_false',
    topic: 'Goalkeeping Feats',
    statement: 'Rogerio Ceni scored over 100 official senior goals for Sao Paulo during his career as a goalkeeper.',
    isTrue: true,
    explanation: 'True! Brazilian keeper Rogerio Ceni scored 131 official goals from free-kicks and penalties for Sao Paulo.',
  },
  {
    id: 'cur-tf-14',
    type: 'true_false',
    topic: 'Champions League Finals',
    statement: 'Every Champions League final since 2000 has featured at least one club from Spain, England, or Germany.',
    isTrue: false,
    explanation: 'Myth! The 2004 final in Gelsenkirchen was contested between Portugal’s Porto and France’s Monaco.',
  },
  {
    id: 'cur-tf-15',
    type: 'true_false',
    topic: 'Copa America',
    statement: 'Uruguay have won as many Copa America titles as Argentina.',
    isTrue: false,
    explanation: 'Myth! Argentina moved ahead to a record 16 Copa America titles by winning the 2024 tournament, passing Uruguay’s 15.',
  },
  {
    id: 'cur-tf-16',
    type: 'true_false',
    topic: 'Premier League Invincibles',
    statement: 'Arsenal’s 2003-04 Invincibles team drew more than ten league matches during their unbeaten season.',
    isTrue: true,
    explanation: 'True! Arsenal finished 2003-04 with 26 wins, 12 draws, and 0 defeats for 90 points.',
  },
];

export const CURATED_TRUE_FALSE: TrueFalseQuestion[] = [
  ...LEGACY_CURATED_TRUE_FALSE,
  ...EXTRA_TRUE_FALSE_BANK,
];

const LEGACY_CURATED_CLUB_TRAIL: ClubTrailQuestion[] = [
  {
    id: 'cur-trail-1',
    type: 'club_trail',
    topic: 'Bundesliga Powerhouse',
    category: 'Club',
    answer: 'Borussia Dortmund',
    acceptedAliases: ['borussia dortmund', 'dortmund', 'bvb'],
    clues: [
      'Originally wore blue-and-white striped shirts before adopting their iconic colour scheme after a 1913 club merger.',
      'Became the first German club to lift a European trophy by winning the 1966 Cup Winners’ Cup.',
      'Won back-to-back Bundesliga titles under Jurgen Klopp in 2011 and 2012, plus reached the 2024 UCL final.',
      'Plays in black-and-yellow kits (Die Schwarzgelben) in front of the 25,000-capacity Yellow Wall at Westfalenstadion.',
    ],
    explanation: 'Borussia Dortmund (BVB) won the Champions League in 1997 and captured consecutive Bundesliga crowns under Jurgen Klopp.',
  },
  {
    id: 'cur-trail-2',
    type: 'club_trail',
    topic: 'Southern Italian Giants',
    category: 'Club',
    answer: 'Napoli',
    acceptedAliases: ['napoli', 'ssc napoli'],
    clues: [
      'Adopted a prancing horse—and later a donkey—as early club emblems before winning their first domestic cup in 1962 while in the second tier.',
      'Won two Serie A titles and the 1989 UEFA Cup with an iconic Argentine number 10.',
      'Reclaimed the Scudetto in 2023 and added a fourth league title under Antonio Conte in 2025.',
      'Nicknamed the Partenopei, wears sky-blue shirts, and plays at the Stadio Diego Armando Maradona.',
    ],
    explanation: 'SSC Napoli won Scudetti in the Maradona era (1987, 1990) before triumphing again in 2023 and 2025.',
  },
  {
    id: 'cur-trail-3',
    type: 'club_trail',
    topic: 'North London Tradition',
    category: 'Club',
    answer: 'Arsenal',
    acceptedAliases: ['arsenal', 'the gunners', 'gunners'],
    clues: [
      'Originally named Dial Square by factory workers who first played in maroon shirts donated by Nottingham Forest.',
      'Completed an entire 38-game Premier League campaign unbeaten in 2003–04.',
      'Won the 2025–26 Premier League title under Mikel Arteta to end a 22-year league wait.',
      'Plays in red-and-white at the 60,000-seat Emirates Stadium in North London.',
    ],
    explanation: 'Arsenal boast the 2003–04 Invincibles campaign, a record 14 FA Cups, and the 2025–26 Premier League crown.',
  },
  {
    id: 'cur-trail-4',
    type: 'club_trail',
    topic: 'Rhineland Invincibles',
    category: 'Club',
    answer: 'Bayer Leverkusen',
    acceptedAliases: ['bayer leverkusen', 'leverkusen', 'bayer 04 leverkusen', 'bayer 04'],
    clues: [
      'Began as an industrial sports society after 170 factory workers petitioned management to form a gymnastics and football club.',
      'Endured a bittersweet 2001–02 season finishing runners-up in the Bundesliga, DFB-Pokal, and UCL final.',
      'Shattered Bayern Munich’s 11-year title streak by going unbeaten to win the 2023–24 Bundesliga.',
      'Nicknamed Die Werkself and plays at the BayArena under Xabi Alonso’s historic 2024 reign.',
    ],
    explanation: 'Bayer 04 Leverkusen shed their "Neverkusen" tag with an unbeaten 2023–24 German domestic double.',
  },
  {
    id: 'cur-trail-5',
    type: 'club_trail',
    topic: 'Dutch Total Football',
    category: 'Club',
    answer: 'Ajax',
    acceptedAliases: ['ajax', 'afc ajax', 'ajax amsterdam'],
    clues: [
      'Took their name from a figure in Homer’s Iliad and switched from an all-red shirt to a single broad vertical stripe in 1911.',
      'Won three consecutive UEFA Champions League titles from 1971 to 1973 led by Johan Cruyff.',
      'Lifted the 1995 Champions League in Vienna with a golden generation including Clarence Seedorf and Patrick Kluivert.',
      'Record 36-time Dutch Eredivisie champions famous for De Toekomst academy and the Johan Cruyff Arena.',
    ],
    explanation: 'AFC Ajax pioneered Total Football and remains Europe’s benchmark for academy development with four UEFA Champions League titles.',
  },
  {
    id: 'cur-trail-6',
    type: 'club_trail',
    topic: 'Nerazzurri Heritage',
    category: 'Club',
    answer: 'Inter Milan',
    acceptedAliases: ['inter milan', 'inter', 'internazionale', 'fc internazionale'],
    clues: [
      'Formed at L’Orologio restaurant by rebel club members, with Futurist painter Giorgio Muggiani designing their gold-and-blue crest.',
      'Only Serie A club never to have been relegated from Italy’s top flight.',
      'Won Italy’s first continental treble in 2010 and later reclaimed the Scudetto and Coppa Italia double in 2026.',
      'Wears black-and-blue stripes (Nerazzurri) and shares the San Siro with its city rival.',
    ],
    explanation: 'FC Internazionale Milano has won 21 Scudetti and three UEFA Champions League trophies.',
  },
  {
    id: 'cur-trail-7',
    type: 'club_trail',
    topic: 'Spanish Capital Challengers',
    category: 'Club',
    answer: 'Atletico Madrid',
    acceptedAliases: ['atletico madrid', 'atletico', 'atleti'],
    clues: [
      'Initially played in blue-and-white halved shirts supplied from Bilbao before switching to red-and-white stripes in 1911.',
      'Won a famous La Liga and Copa del Rey Doblete in 1996 before reaching two UCL finals in 2014 and 2016.',
      'Guided since 2011 by Diego Simeone, winning La Liga titles in 2014 and 2021.',
      'Nicknamed Los Colchoneros ("The Mattress Makers") and plays at the Metropolitano Stadium.',
    ],
    explanation: 'Atletico Madrid have won 11 La Liga titles and three Europa Leagues while thriving under Diego Simeone.',
  },
  {
    id: 'cur-trail-8',
    type: 'club_trail',
    topic: 'Parisian Champions',
    category: 'Club',
    answer: 'Paris Saint-Germain',
    acceptedAliases: ['paris saint germain', 'paris saint-germain', 'psg', 'paris sg'],
    clues: [
      'Rose from a 1970 supporter subscription drive of 20,000 backers and had early shirts designed by fashion figure Daniel Hechter.',
      'Signed Neymar and Kylian Mbappe in the same 2017 transfer window for over €400m combined.',
      'Captured back-to-back UEFA Champions League titles in 2025 (Munich) and 2026 (Budapest) under Luis Enrique.',
      'Plays in navy-and-red at the Parc des Princes in the French capital.',
    ],
    explanation: 'Paris Saint-Germain dominate Ligue 1 and broke through in Europe with back-to-back Champions League crowns in 2025 and 2026.',
  },
  {
    id: 'cur-trail-9',
    type: 'club_trail',
    topic: 'Merseyside Royalty',
    category: 'Club',
    answer: 'Liverpool',
    acceptedAliases: ['liverpool', 'liverpool fc', 'lfc', 'the reds'],
    clues: [
      'First wore blue-and-white quartered shirts at a ground built for an existing rival before adopting all-red kits in the 1960s.',
      'Won four UEFA Champions League titles between 1977 and 1984 before staging the 2005 Miracle of Istanbul.',
      'Lifted a record-equalling 20th English top-flight title in 2024–25 under Arne Slot.',
      'Famous for "You’ll Never Walk Alone" and the Kop stand at Anfield.',
    ],
    explanation: 'Liverpool hold six UEFA Champions League titles and 20 English league titles, matching Manchester United’s all-time mark in 2025.',
  },
  {
    id: 'cur-trail-10',
    type: 'club_trail',
    topic: 'Portuguese Dragons',
    category: 'Club',
    answer: 'Porto',
    acceptedAliases: ['porto', 'fc porto'],
    clues: [
      'Adopted the royal house colours of their nation’s former monarchy flag for their crest rather than the later republican palette.',
      'Won the 1987 UEFA Champions League in Vienna thanks to Rabah Madjer’s famous backheel.',
      'Shocked Europe by winning the 2003 UEFA Cup and 2004 Champions League in consecutive years under Jose Mourinho.',
      'Nicknamed Os Dragoes ("The Dragons") and plays at the Estadio do Dragao.',
    ],
    explanation: 'FC Porto are two-time European champions and one of Portugal’s historic Big Three.',
  },
  {
    id: 'cur-trail-11',
    type: 'club_trail',
    topic: 'Rossoneri Dynasty',
    category: 'Club',
    answer: 'AC Milan',
    acceptedAliases: ['ac milan', 'milan', 'rossoneri'],
    clues: [
      'Co-founder Herbert Kilpin chose the club’s famous kit colours to symbolize players’ fiery passion and opponents’ fear.',
      'Built an all-time great pressing dynasty under Arrigo Sacchi with Van Basten, Gullit, and Rijkaard.',
      'Won its seventh UEFA Champions League in 2007 and later signed veteran Luka Modric in 2025.',
      'Has the second-most Champions League titles in history (7) and shares the San Siro.',
    ],
    explanation: 'AC Milan have lifted seven UEFA Champions League titles and 19 Serie A titles in their red-and-black stripes.',
  },
  {
    id: 'cur-trail-12',
    type: 'club_trail',
    topic: 'Scottish Pioneers',
    category: 'Club',
    answer: 'Celtic',
    acceptedAliases: ['celtic', 'celtic fc'],
    clues: [
      'Initially wore white shirts with a red cross and black shorts before adopting their iconic horizontal striped shirts in 1903.',
      'Became the first British club to win the UEFA Champions League in 1967 with a squad born within 30 miles of the ground.',
      'Completed a domestic treble in 2001 under Martin O’Neill and have won 50+ Scottish league titles.',
      'Known as the Bhoys, wearing green-and-white hoops at Parkhead in Glasgow.',
    ],
    explanation: 'Celtic’s Lisbon Lions conquered Europe in 1967, anchoring one of world football’s fiercest rivalries.',
  },
  {
    id: 'cur-trail-13',
    type: 'club_trail',
    topic: 'Midlands Heritage',
    category: 'Club',
    answer: 'Aston Villa',
    acceptedAliases: ['aston villa', 'villa', 'avfc'],
    clues: [
      'Originally formed by members of a Wesleyan chapel cricket team who adopted a lion crest inspired by Scotland.',
      'Won the 1982 UEFA Champions League in Rotterdam with a 1–0 final victory over Bayern Munich.',
      'Returned to the Champions League under Unai Emery and reached the 2026 UEFA Europa League winners’ podium.',
      'Plays in claret-and-blue in front of the famous Holte End in Birmingham.',
    ],
    explanation: 'Aston Villa are seven-time English champions, 1982 UEFA Champions League winners, and 2026 Europa League champions.',
  },
  {
    id: 'cur-trail-14',
    type: 'club_trail',
    topic: 'Andalusian Cup Kings',
    category: 'Club',
    answer: 'Sevilla',
    acceptedAliases: ['sevilla', 'sevilla fc'],
    clues: [
      'Founded during a Burns Night celebration by British and local merchants, with Scot Edward Farquharson Johnston as first president.',
      'Won back-to-back UEFA Cups in 2006 and 2007 under Juande Ramos with Dani Alves.',
      'Achieved an unprecedented Europa League three-peat from 2014 to 2016 under Unai Emery.',
      'Holds the all-time record of seven UEFA Cup/Europa League titles and plays at the Ramon Sanchez-Pizjuan.',
    ],
    explanation: 'Sevilla FC are the undisputed kings of the UEFA Europa League with seven triumphs from seven finals.',
  },
  {
    id: 'cur-trail-15',
    type: 'club_trail',
    topic: 'Lisbon Eagles',
    category: 'Club',
    answer: 'Benfica',
    acceptedAliases: ['benfica', 'sl benfica'],
    clues: [
      'Emerged from a meeting in the back room of a Belém pharmacy and merged with a cycling club whose spoked wheel still sits on its badge.',
      'Ended Real Madrid’s five-year stranglehold to win consecutive UEFA Champions League titles in 1961 and 1962 with Eusebio.',
      'Infamously lost eight straight major European finals after Bela Guttmann’s 1962 departure.',
      'Nicknamed As Aguias ("The Eagles") and plays at the Estadio da Luz.',
    ],
    explanation: 'SL Benfica have won a record 38 Portuguese Primeira Liga titles and two UEFA Champions League titles.',
  },
  {
    id: 'cur-trail-16',
    type: 'club_trail',
    topic: 'Miracle Champions',
    category: 'Club',
    answer: 'Leicester City',
    acceptedAliases: ['leicester city', 'leicester', 'lcfc', 'the foxes'],
    clues: [
      'Began on a pitch beside a Roman road and lost four FA Cup finals before finally lifting the trophy in the modern era.',
      'Escaped Premier League relegation with seven wins from their final nine games in 2014–15.',
      'Stunned world sport as 5,000–1 outsiders by winning the 2015–16 Premier League under Claudio Ranieri.',
      'Nicknamed the Foxes, won their first FA Cup in 2021, and plays at the King Power Stadium.',
    ],
    explanation: 'Leicester City’s 2015–16 Premier League triumph with Jamie Vardy, Riyad Mahrez, and N’Golo Kante remains sport’s greatest upset.',
  },
  {
    id: 'cur-trail-17',
    type: 'club_trail',
    topic: 'Mediterranean Icons',
    category: 'Club',
    answer: 'Marseille',
    acceptedAliases: ['marseille', 'olympique de marseille', 'om'],
    clues: [
      'Took their motto “Droit au But” from a rugby-and-athletics heritage shaped by founder René Dufaure de Montmirail.',
      'Reached the 1991 UEFA Champions League final before Basile Boli headed home the winner in Munich in 1993.',
      'Remained the only French club to win the Champions League for 32 years until 2025.',
      'Nicknamed Les Phoceens (OM) and plays in front of raucous crowds at the Stade Velodrome.',
    ],
    explanation: 'Olympique de Marseille lifted the inaugural rebranded UEFA Champions League in 1993.',
  },
  {
    id: 'cur-trail-18',
    type: 'club_trail',
    topic: 'South London Eagles',
    category: 'Club',
    answer: 'Crystal Palace',
    acceptedAliases: ['crystal palace', 'palace', 'cpfc'],
    clues: [
      'Started out wearing claret-and-blue kits donated by Aston Villa and played early home matches inside an exhibition park bowl.',
      'Reached two FA Cup finals in 1990 and 2016 before enduring decades without major silverware.',
      'Broke their 120-year trophy wait by beating Man City in the 2025 FA Cup final and winning the 2026 Conference League.',
      'Nicknamed the Eagles and plays at historic Selhurst Park in South London.',
    ],
    explanation: 'Crystal Palace followed their maiden major trophy in the 2025 FA Cup with the 2026 UEFA Conference League.',
  },
];

export const CURATED_CLUB_TRAIL: ClubTrailQuestion[] = [
  ...LEGACY_CURATED_CLUB_TRAIL,
  ...EXTRA_CLUB_TRAIL_BANK,
];

export function shuffleChronologyItems(q: ChronologyQuestion): ChronologyQuestion {
  const sorted = [...q.items].sort((a, b) => a.year - b.year);
  const shuffled = fisherYatesShuffle(q.items);
  if (shuffled.every((item, idx) => item.id === sorted[idx].id) && shuffled.length > 1) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return { ...q, items: shuffled };
}

export function buildCuratedMatch(mode: GameMode, recentPrompts: string[] = []): MatchQuestion[] {
  const recentSet = new Set(recentPrompts.map((p) => p.toLowerCase()));

  const getPromptKey = (q: MatchQuestion): string =>
    q.type === 'true_false'
      ? q.statement
      : q.type === 'club_trail' || q.type === 'career_trail'
        ? q.answer
        : q.prompt;

  const pickFresh = <T extends MatchQuestion>(
    pool: T[],
    count: number,
    modeKey: string,
  ): T[] => {
    const promptFiltered =
      recentSet.size > 0
        ? pool.filter((q) => !recentSet.has(getPromptKey(q).toLowerCase()))
        : pool;
    const candidatePool = promptFiltered.length >= count ? promptFiltered : pool;
    return pickUnseenWithCycle({
      items: candidatePool,
      count,
      modeKey,
      getId: (q) => q.id,
    });
  };

  if (mode === 'chronology') {
    return pickFresh(CURATED_CHRONOLOGY, 5, 'chronology').map(shuffleChronologyItems);
  }
  if (mode === 'rare_call') {
    return buildDailyRareCallMatch();
  }
  if (mode === 'true_false') {
    return pickFresh(CURATED_TRUE_FALSE, 10, 'true_false');
  }
  if (mode === 'club_trail') {
    return buildDailyClubTrailMatch();
  }
  if (mode === 'career_trail') {
    return buildDailyCareerTrailMatch();
  }

  return buildDailyRareCallMatch();
}

/**
 * Deterministically builds a 7-round daily Rare Call challenge for a YYYY-MM-DD CET date.
 * Preserves canonical IDs, prompts (including "Лига чемпионов"), and teammate rule allowlists.
 */
export function buildDailyRareCallMatch(
  dateKey: string = getCurrentCetDateKey(),
): RareCallQuestion[] {
  const sortedPool = [...CURATED_RARE_CALL].sort((a, b) => a.id.localeCompare(b.id));
  return pickBatchFromCycle(sortedPool, 7, 'rare-call', dateKey, (q) => q.id);
}

/**
 * Deterministically builds a 5-round Club Trail challenge for a YYYY-MM-DD CET date.
 */
export function buildDailyClubTrailMatch(
  dateKey: string = getCurrentCetDateKey(),
): ClubTrailQuestion[] {
  const sortedPool = [...CURATED_CLUB_TRAIL].sort((a, b) => a.id.localeCompare(b.id));
  return pickBatchFromCycle(sortedPool, 5, 'club-trail', dateKey, (q) => q.id).map(
    (q, idx) => ({
      ...q,
      id: `daily-club-${dateKey}-${idx + 1}`,
    }),
  );
}

/**
 * Deterministically builds a 5-round Career Trail challenge for a YYYY-MM-DD CET date.
 */
export function buildDailyCareerTrailMatch(
  dateKey: string = getCurrentCetDateKey(),
): CareerTrailQuestion[] {
  const sortedPool = [...CURATED_CAREER_TRAIL].sort((a, b) => a.id.localeCompare(b.id));
  return pickBatchFromCycle(sortedPool, 5, 'career-trail', dateKey, (q) => q.id).map(
    (q, idx) => ({
      ...q,
      id: `daily-career-${dateKey}-${idx + 1}`,
    }),
  );
}
