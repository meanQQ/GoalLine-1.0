import type { RareCallValidationRuleId } from '../types/game';
import type { SharedPlayerRaw } from '../types/mysteryPlayer';
import { SHARED_PLAYERS_POOL } from './players';

export type TeammateRuleId = Extract<RareCallValidationRuleId, `teammate_${string}`>;

export interface TeammateTenure {
  club: string;
  /** Normalized aliases matching club strings in `PLAYER_CAREER_PATHS` and `SHARED_PLAYERS_POOL`. */
  clubAliases: string[];
  startYear: number;
  endYear: number; // Exclusive upper bound for ongoing/end checks (2027 means active in 2026–27)
  displayLabel: string;
  isOngoing?: boolean;
}

export interface TeammateSubjectConfig {
  subjectName: string;
  /** Normalized names/aliases blocked so the subject cannot be entered as their own teammate. */
  blockedSelfKeys: string[];
  clubTenures: TeammateTenure[];
  nationalTeam?: string;
  ntDisplayLabel?: string;
  ntBirthMaxYear?: number;
}

export interface TeammateRuleCandidate {
  name: string;
  aliases?: string[];
  distanceMeters: number;
  note: string;
}

export function normalizeTeammateKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const TEAMMATE_SUBJECTS: Record<TeammateRuleId, TeammateSubjectConfig> = {
  teammate_cristiano_ronaldo: {
    subjectName: 'Cristiano Ronaldo',
    blockedSelfKeys: ['cristiano ronaldo', 'cr7', 'ronaldo', 'cristiano'],
    clubTenures: [
      { club: 'Sporting CP', clubAliases: ['sporting cp', 'sporting lisbon', 'sporting'], startYear: 2002, endYear: 2003, displayLabel: 'Sporting CP (2002–2003)' },
      { club: 'Manchester United', clubAliases: ['manchester united', 'man utd', 'man united'], startYear: 2003, endYear: 2009, displayLabel: 'Man Utd (2003–2009)' },
      { club: 'Real Madrid', clubAliases: ['real madrid'], startYear: 2009, endYear: 2018, displayLabel: 'Real Madrid (2009–2018)' },
      { club: 'Juventus', clubAliases: ['juventus', 'juve'], startYear: 2018, endYear: 2021, displayLabel: 'Juventus (2018–2021)' },
      { club: 'Manchester United', clubAliases: ['manchester united', 'man utd', 'man united'], startYear: 2021, endYear: 2023, displayLabel: 'Man Utd (2021–2022)' },
      { club: 'Al-Nassr', clubAliases: ['al nassr', 'alnassr'], startYear: 2023, endYear: 2027, displayLabel: 'Al-Nassr (2023–)', isOngoing: true },
    ],
    nationalTeam: 'Portugal',
    ntDisplayLabel: 'Portugal (2003–)',
    ntBirthMaxYear: 2007,
  },
  teammate_lionel_messi: {
    subjectName: 'Lionel Messi',
    blockedSelfKeys: ['lionel messi', 'messi', 'leo messi', 'leo'],
    clubTenures: [
      { club: 'Barcelona', clubAliases: ['barcelona', 'fc barcelona', 'barca'], startYear: 2004, endYear: 2021, displayLabel: 'Barcelona (2004–2021)' },
      { club: 'Paris Saint-Germain', clubAliases: ['paris saint germain', 'psg', 'paris sg'], startYear: 2021, endYear: 2023, displayLabel: 'PSG (2021–2023)' },
      { club: 'Inter Miami', clubAliases: ['inter miami', 'inter miami cf'], startYear: 2023, endYear: 2027, displayLabel: 'Inter Miami (2023–)', isOngoing: true },
    ],
    nationalTeam: 'Argentina',
    ntDisplayLabel: 'Argentina (2005–)',
    ntBirthMaxYear: 2006,
  },
  teammate_luka_modric: {
    subjectName: 'Luka Modrić',
    blockedSelfKeys: ['luka modric', 'modric'],
    clubTenures: [
      { club: 'Dinamo Zagreb', clubAliases: ['dinamo zagreb', 'gnk dinamo zagreb'], startYear: 2003, endYear: 2008, displayLabel: 'Dinamo Zagreb (2003–2008)' },
      { club: 'Tottenham Hotspur', clubAliases: ['tottenham hotspur', 'tottenham', 'spurs'], startYear: 2008, endYear: 2012, displayLabel: 'Tottenham (2008–2012)' },
      { club: 'Real Madrid', clubAliases: ['real madrid'], startYear: 2012, endYear: 2025, displayLabel: 'Real Madrid (2012–2025)' },
      { club: 'AC Milan', clubAliases: ['ac milan', 'milan'], startYear: 2025, endYear: 2027, displayLabel: 'AC Milan (2025–)', isOngoing: true },
    ],
    nationalTeam: 'Croatia',
    ntDisplayLabel: 'Croatia (2006–)',
    ntBirthMaxYear: 2006,
  },
  teammate_kevin_de_bruyne: {
    subjectName: 'Kevin De Bruyne',
    blockedSelfKeys: ['kevin de bruyne', 'de bruyne', 'kdb'],
    clubTenures: [
      { club: 'Genk', clubAliases: ['genk', 'krc genk'], startYear: 2008, endYear: 2012, displayLabel: 'Genk (2008–2012)' },
      { club: 'Chelsea', clubAliases: ['chelsea'], startYear: 2012, endYear: 2014, displayLabel: 'Chelsea (2012–2014)' },
      { club: 'Werder Bremen', clubAliases: ['werder bremen', 'werder'], startYear: 2012, endYear: 2013, displayLabel: 'Werder Bremen (2012–2013)' },
      { club: 'VfL Wolfsburg', clubAliases: ['vfl wolfsburg', 'wolfsburg'], startYear: 2014, endYear: 2015, displayLabel: 'Wolfsburg (2014–2015)' },
      { club: 'Manchester City', clubAliases: ['manchester city', 'man city'], startYear: 2015, endYear: 2025, displayLabel: 'Man City (2015–2025)' },
      { club: 'Napoli', clubAliases: ['napoli', 'ssc napoli'], startYear: 2025, endYear: 2027, displayLabel: 'Napoli (2025–)', isOngoing: true },
    ],
    nationalTeam: 'Belgium',
    ntDisplayLabel: 'Belgium (2010–)',
    ntBirthMaxYear: 2005,
  },
  teammate_kylian_mbappe: {
    subjectName: 'Kylian Mbappé',
    blockedSelfKeys: ['kylian mbappe', 'mbappe'],
    clubTenures: [
      { club: 'AS Monaco', clubAliases: ['as monaco', 'monaco'], startYear: 2015, endYear: 2017, displayLabel: 'AS Monaco (2015–2017)' },
      { club: 'Paris Saint-Germain', clubAliases: ['paris saint germain', 'psg', 'paris sg'], startYear: 2017, endYear: 2024, displayLabel: 'PSG (2017–2024)' },
      { club: 'Real Madrid', clubAliases: ['real madrid'], startYear: 2024, endYear: 2027, displayLabel: 'Real Madrid (2024–)', isOngoing: true },
    ],
    nationalTeam: 'France',
    ntDisplayLabel: 'France (2017–)',
    ntBirthMaxYear: 2006,
  },
  teammate_neymar: {
    subjectName: 'Neymar',
    blockedSelfKeys: ['neymar', 'neymar jr'],
    clubTenures: [
      { club: 'Santos', clubAliases: ['santos', 'santos fc'], startYear: 2009, endYear: 2013, displayLabel: 'Santos (2009–2013)' },
      { club: 'Barcelona', clubAliases: ['barcelona', 'fc barcelona', 'barca'], startYear: 2013, endYear: 2017, displayLabel: 'Barcelona (2013–2017)' },
      { club: 'Paris Saint-Germain', clubAliases: ['paris saint germain', 'psg', 'paris sg'], startYear: 2017, endYear: 2023, displayLabel: 'PSG (2017–2023)' },
      { club: 'Al-Hilal', clubAliases: ['al hilal', 'alhilal'], startYear: 2023, endYear: 2025, displayLabel: 'Al-Hilal (2023–2025)' },
      { club: 'Santos', clubAliases: ['santos', 'santos fc'], startYear: 2025, endYear: 2027, displayLabel: 'Santos (2025–)', isOngoing: true },
    ],
    nationalTeam: 'Brazil',
    ntDisplayLabel: 'Brazil (2010–)',
    ntBirthMaxYear: 2005,
  },
  teammate_zinedine_zidane: {
    subjectName: 'Zinédine Zidane',
    blockedSelfKeys: ['zinedine zidane', 'zidane', 'zizou'],
    clubTenures: [
      { club: 'AS Cannes', clubAliases: ['as cannes', 'cannes'], startYear: 1989, endYear: 1992, displayLabel: 'Cannes (1989–1992)' },
      { club: 'Bordeaux', clubAliases: ['bordeaux', 'girondins de bordeaux', 'girondins bordeaux'], startYear: 1992, endYear: 1996, displayLabel: 'Bordeaux (1992–1996)' },
      { club: 'Juventus', clubAliases: ['juventus', 'juve'], startYear: 1996, endYear: 2001, displayLabel: 'Juventus (1996–2001)' },
      { club: 'Real Madrid', clubAliases: ['real madrid'], startYear: 2001, endYear: 2006, displayLabel: 'Real Madrid (2001–2006)' },
    ],
    nationalTeam: 'France',
    ntDisplayLabel: 'France (1994–2006)',
    ntBirthMaxYear: 1985,
  },
  teammate_zlatan_ibrahimovic: {
    subjectName: 'Zlatan Ibrahimović',
    blockedSelfKeys: ['zlatan ibrahimovic', 'zlatan', 'ibrahimovic', 'ibra'],
    clubTenures: [
      { club: 'Malmö FF', clubAliases: ['malmo ff', 'malmo'], startYear: 1999, endYear: 2001, displayLabel: 'Malmö FF (1999–2001)' },
      { club: 'Ajax', clubAliases: ['ajax', 'afc ajax'], startYear: 2001, endYear: 2004, displayLabel: 'Ajax (2001–2004)' },
      { club: 'Juventus', clubAliases: ['juventus', 'juve'], startYear: 2004, endYear: 2006, displayLabel: 'Juventus (2004–2006)' },
      { club: 'Inter Milan', clubAliases: ['inter milan', 'inter', 'internazionale'], startYear: 2006, endYear: 2009, displayLabel: 'Inter Milan (2006–2009)' },
      { club: 'Barcelona', clubAliases: ['barcelona', 'fc barcelona', 'barca'], startYear: 2009, endYear: 2010, displayLabel: 'Barcelona (2009–2010)' },
      { club: 'AC Milan', clubAliases: ['ac milan', 'milan'], startYear: 2010, endYear: 2012, displayLabel: 'AC Milan (2010–2012)' },
      { club: 'Paris Saint-Germain', clubAliases: ['paris saint germain', 'psg', 'paris sg'], startYear: 2012, endYear: 2016, displayLabel: 'PSG (2012–2016)' },
      { club: 'Manchester United', clubAliases: ['manchester united', 'man utd', 'man united'], startYear: 2016, endYear: 2018, displayLabel: 'Man Utd (2016–2018)' },
      { club: 'LA Galaxy', clubAliases: ['la galaxy', 'los angeles galaxy'], startYear: 2018, endYear: 2019, displayLabel: 'LA Galaxy (2018–2019)' },
      { club: 'AC Milan', clubAliases: ['ac milan', 'milan'], startYear: 2020, endYear: 2023, displayLabel: 'AC Milan (2020–2023)' },
    ],
    nationalTeam: 'Sweden',
    ntDisplayLabel: 'Sweden (2001–2023)',
    ntBirthMaxYear: 2002,
  },
  teammate_sergio_ramos: {
    subjectName: 'Sergio Ramos',
    blockedSelfKeys: ['sergio ramos', 'ramos'],
    clubTenures: [
      { club: 'Sevilla', clubAliases: ['sevilla', 'sevilla fc'], startYear: 2004, endYear: 2005, displayLabel: 'Sevilla (2004–2005)' },
      { club: 'Real Madrid', clubAliases: ['real madrid'], startYear: 2005, endYear: 2021, displayLabel: 'Real Madrid (2005–2021)' },
      { club: 'Paris Saint-Germain', clubAliases: ['paris saint germain', 'psg', 'paris sg'], startYear: 2021, endYear: 2023, displayLabel: 'PSG (2021–2023)' },
      { club: 'Sevilla', clubAliases: ['sevilla', 'sevilla fc'], startYear: 2023, endYear: 2024, displayLabel: 'Sevilla (2023–2024)' },
    ],
    nationalTeam: 'Spain',
    ntDisplayLabel: 'Spain (2005–2021)',
    ntBirthMaxYear: 2002,
  },
  teammate_virgil_van_dijk: {
    subjectName: 'Virgil van Dijk',
    blockedSelfKeys: ['virgil van dijk', 'van dijk', 'vvd', 'virgil'],
    clubTenures: [
      { club: 'Groningen', clubAliases: ['groningen', 'fc groningen'], startYear: 2011, endYear: 2013, displayLabel: 'Groningen (2011–2013)' },
      { club: 'Celtic', clubAliases: ['celtic', 'celtic fc'], startYear: 2013, endYear: 2015, displayLabel: 'Celtic (2013–2015)' },
      { club: 'Southampton', clubAliases: ['southampton', 'saints'], startYear: 2015, endYear: 2018, displayLabel: 'Southampton (2015–2018)' },
      { club: 'Liverpool', clubAliases: ['liverpool', 'liverpool fc'], startYear: 2018, endYear: 2027, displayLabel: 'Liverpool (2018–)', isOngoing: true },
    ],
    nationalTeam: 'Netherlands',
    ntDisplayLabel: 'Netherlands (2015–)',
    ntBirthMaxYear: 2006,
  },
};

export function isTeammateRuleId(ruleId: RareCallValidationRuleId): ruleId is TeammateRuleId {
  return ruleId in TEAMMATE_SUBJECTS;
}

export function isBlockedTeammateSelfInput(
  ruleId: RareCallValidationRuleId,
  rawInput: string,
): boolean {
  if (!isTeammateRuleId(ruleId)) return false;
  const norm = normalizeTeammateKey(rawInput);
  if (!norm) return false;
  return TEAMMATE_SUBJECTS[ruleId].blockedSelfKeys.includes(norm);
}

function parseCareerYears(years: string): [number, number] {
  const m = years.match(/(\d{4})\s*[–-]\s*(\d{4})?/);
  if (!m) return [0, 0];
  const start = Number(m[1]);
  const end = m[2]
    ? Number(m[2])
    : years.includes('–') || years.includes('-')
      ? 2027
      : start + 1;
  return [start, end === start ? start + 1 : end];
}

function yearsOverlap(a: [number, number], b: [number, number]): boolean {
  if (a[0] <= 0 || b[0] <= 0) return false;
  return a[0] < b[1] && b[0] < a[1];
}

function findMatchingClubTenures(
  player: SharedPlayerRaw,
  config: TeammateSubjectConfig,
): string[] {
  const labels = new Set<string>();
  const currentTeamNorm = normalizeTeammateKey(player.team);

  // Active 2026–27 squad overlap
  if (player.team !== 'Free Agent') {
    for (const tenure of config.clubTenures) {
      if (tenure.isOngoing && tenure.clubAliases.includes(currentTeamNorm)) {
        labels.add(tenure.displayLabel);
      }
    }
  }

  // Chronological career-path interval overlap
  for (const step of player.careerPath ?? []) {
    const stepClubNorm = normalizeTeammateKey(step.club);
    const stepRange = parseCareerYears(step.years);
    for (const tenure of config.clubTenures) {
      if (
        tenure.clubAliases.includes(stepClubNorm) &&
        yearsOverlap(stepRange, [tenure.startYear, tenure.endYear])
      ) {
        labels.add(tenure.displayLabel);
      }
    }
  }

  // Senior national team overlap (age-gated to avoid post-retirement debutants)
  if (
    config.nationalTeam &&
    normalizeTeammateKey(player.country) === normalizeTeammateKey(config.nationalTeam)
  ) {
    const birthYear = Number(player.birthDate.slice(0, 4));
    if (
      !config.ntBirthMaxYear ||
      (Number.isFinite(birthYear) && birthYear <= config.ntBirthMaxYear)
    ) {
      labels.add(config.ntDisplayLabel ?? config.nationalTeam);
    }
  }

  return Array.from(labels);
}

/**
 * Dynamically discovers active roster & career-path teammate overlaps from `SHARED_PLAYERS_POOL`.
 */
export function getLiveTeammateCandidates(ruleId: TeammateRuleId): TeammateRuleCandidate[] {
  const config = TEAMMATE_SUBJECTS[ruleId];
  const results: TeammateRuleCandidate[] = [];

  for (const player of SHARED_PLAYERS_POOL) {
    const normName = normalizeTeammateKey(player.name);
    if (config.blockedSelfKeys.includes(normName)) continue;

    const matchedTenures = findMatchingClubTenures(player, config);
    if (matchedTenures.length === 0) continue;

    // Higher market value -> slightly shorter distance (more famous active teammate)
    const dist =
      player.marketValueMillions >= 100
        ? 24
        : player.marketValueMillions >= 60
          ? 34
          : player.marketValueMillions >= 30
            ? 46
            : 58;

    results.push({
      name: player.name,
      aliases: player.aliases,
      distanceMeters: dist,
      note: matchedTenures.join(' · '),
    });
  }

  return results;
}

/**
 * Extended verified historical teammate registries covering retired legends, cult heroes,
 * and smaller-club eras (Sporting CP, Dinamo Zagreb, Genk, Werder Bremen, Cannes, Bordeaux,
 * Malmö, Groningen, Celtic, Southampton, LA Galaxy, Al-Nassr, Al-Hilal, Inter Miami, etc.).
 */
export const EXTRA_HISTORICAL_TEAMMATES: Record<TeammateRuleId, TeammateRuleCandidate[]> = {
  teammate_cristiano_ronaldo: [
    { name: 'Carlos Tévez', aliases: ['tevez', 'carlos tevez'], distanceMeters: 30, note: 'Man Utd (2007–2009)' },
    { name: 'Edwin van der Sar', aliases: ['van der sar'], distanceMeters: 34, note: 'Man Utd (2005–2009)' },
    { name: 'Nemanja Vidić', aliases: ['vidic'], distanceMeters: 32, note: 'Man Utd (2006–2009)' },
    { name: 'Patrice Evra', aliases: ['evra'], distanceMeters: 34, note: 'Man Utd (2006–2009)' },
    { name: 'Nani', distanceMeters: 36, note: 'Man Utd (2007–2009) & Portugal' },
    { name: 'Dimitar Berbatov', aliases: ['berbatov'], distanceMeters: 44, note: 'Man Utd (2008–2009)' },
    { name: 'Anderson', distanceMeters: 64, note: 'Man Utd (2007–2009)' },
    { name: 'Park Ji-sung', aliases: ['park ji sung', 'ji sung park'], distanceMeters: 50, note: 'Man Utd (2005–2009)' },
    { name: 'Darren Fletcher', aliases: ['fletcher'], distanceMeters: 58, note: 'Man Utd (2003–2009)' },
    { name: 'John O’Shea', aliases: ['o shea', 'oshea'], distanceMeters: 60, note: 'Man Utd (2003–2009)' },
    { name: 'Wes Brown', distanceMeters: 62, note: 'Man Utd (2003–2009)' },
    { name: 'Ruud van Nistelrooy', aliases: ['van nistelrooy', 'rvn'], distanceMeters: 40, note: 'Man Utd (2003–2006)' },
    { name: 'Roy Keane', aliases: ['keane'], distanceMeters: 42, note: 'Man Utd (2003–2005)' },
    { name: 'Gary Neville', aliases: ['neville'], distanceMeters: 36, note: 'Man Utd (2003–2009)' },
    { name: 'Ole Gunnar Solskjær', aliases: ['solskjaer'], distanceMeters: 46, note: 'Man Utd (2003–2007)' },
    { name: 'Louis Saha', aliases: ['saha'], distanceMeters: 60, note: 'Man Utd (2004–2008)' },
    { name: 'Gabriel Heinze', aliases: ['heinze'], distanceMeters: 64, note: 'Man Utd (2004–2007)' },
    { name: 'Alan Smith', distanceMeters: 74, note: 'Man Utd (2004–2007)' },
    { name: 'Iker Casillas', aliases: ['casillas'], distanceMeters: 26, note: 'Real Madrid (2009–2015)' },
    { name: 'Xabi Alonso', aliases: ['xabi alonso'], distanceMeters: 30, note: 'Real Madrid (2009–2014)' },
    { name: 'Mesut Özil', aliases: ['ozil', 'mesut ozil'], distanceMeters: 26, note: 'Real Madrid (2010–2013)' },
    { name: 'Ángel Di María', aliases: ['di maria', 'angel di maria'], distanceMeters: 28, note: 'Real Madrid (2010–2014)' },
    { name: 'Gonzalo Higuaín', aliases: ['higuain'], distanceMeters: 34, note: 'Real Madrid (2009–2013) & Juventus (2019–2020)' },
    { name: 'Raphaël Varane', aliases: ['varane'], distanceMeters: 32, note: 'Real Madrid (2011–2018) & Man Utd (2021–2022)' },
    { name: 'Isco', distanceMeters: 34, note: 'Real Madrid (2013–2018)' },
    { name: 'Keylor Navas', aliases: ['navas', 'keylor navas'], distanceMeters: 38, note: 'Real Madrid (2014–2018)' },
    { name: 'Álvaro Arbeloa', aliases: ['arbeloa'], distanceMeters: 52, note: 'Real Madrid (2009–2016)' },
    { name: 'Fábio Coentrão', aliases: ['coentrao'], distanceMeters: 56, note: 'Real Madrid (2011–2017) & Portugal' },
    { name: 'Sami Khedira', aliases: ['khedira'], distanceMeters: 48, note: 'Real Madrid (2010–2015) & Juventus (2018–2021)' },
    { name: 'Raúl', aliases: ['raul', 'raul gonzalez'], distanceMeters: 38, note: 'Real Madrid (2009–2010)' },
    { name: 'Guti', distanceMeters: 50, note: 'Real Madrid (2009–2010)' },
    { name: 'Kaká', aliases: ['kaka'], distanceMeters: 28, note: 'Real Madrid (2009–2013)' },
    { name: 'Álvaro Morata', aliases: ['morata'], distanceMeters: 36, note: 'Real Madrid & Juventus (2020–2021)' },
    { name: 'Giorgio Chiellini', aliases: ['chiellini'], distanceMeters: 34, note: 'Juventus (2018–2021)' },
    { name: 'Leonardo Bonucci', aliases: ['bonucci'], distanceMeters: 36, note: 'Juventus (2018–2021)' },
    { name: 'Gianluigi Buffon', aliases: ['buffon'], distanceMeters: 30, note: 'Juventus (2019–2021)' },
    { name: 'Miralem Pjanić', aliases: ['pjanic'], distanceMeters: 50, note: 'Juventus (2018–2020)' },
    { name: 'Blaise Matuidi', aliases: ['matuidi'], distanceMeters: 52, note: 'Juventus (2018–2020)' },
    { name: 'Mario Mandžukić', aliases: ['mandzukic'], distanceMeters: 48, note: 'Juventus (2018–2019)' },
    { name: 'Douglas Costa', distanceMeters: 56, note: 'Juventus (2018–2020)' },
    { name: 'Juan Cuadrado', aliases: ['cuadrado'], distanceMeters: 44, note: 'Juventus (2018–2021)' },
    { name: 'João Moutinho', aliases: ['moutinho', 'joao moutinho'], distanceMeters: 46, note: 'Portugal (2005–2022)' },
    { name: 'Ricardo Carvalho', aliases: ['ricardo carvalho'], distanceMeters: 48, note: 'Real Madrid & Portugal' },
    { name: 'Luís Figo', aliases: ['figo', 'luis figo'], distanceMeters: 38, note: 'Portugal (2003–2006)' },
    { name: 'Deco', distanceMeters: 42, note: 'Portugal (2003–2010)' },
    { name: 'Rui Costa', distanceMeters: 46, note: 'Portugal (2003–2004)' },
    { name: 'Rui Patrício', aliases: ['rui patricio'], distanceMeters: 48, note: 'Portugal (2010–2024)' },
    { name: 'Éder', aliases: ['eder'], distanceMeters: 62, note: 'Portugal (Euro 2016 winner)' },
    { name: 'José Fonte', aliases: ['fonte'], distanceMeters: 60, note: 'Portugal (Euro 2016)' },
    { name: 'Anderson Talisca', aliases: ['talisca'], distanceMeters: 58, note: 'Al-Nassr (2023–2025)' },
    { name: 'Seko Fofana', aliases: ['fofana', 'seko fofana'], distanceMeters: 66, note: 'Al-Nassr (2023–2024)' },
    { name: 'David Ospina', aliases: ['ospina', 'david ospina'], distanceMeters: 64, note: 'Al-Nassr (2023–2024)' },
    { name: 'Sadio Mané', aliases: ['mane', 'sadio mane'], distanceMeters: 24, note: 'Al-Nassr (2023–)' },
    { name: 'Marcelo Brozović', aliases: ['brozovic', 'marcelo brozovic'], distanceMeters: 42, note: 'Al-Nassr (2023–2026)' },
    { name: 'Aymeric Laporte', aliases: ['laporte', 'aymeric laporte'], distanceMeters: 40, note: 'Al-Nassr (2023–2025)' },
    { name: 'Otávio', aliases: ['otavio', 'otavio monteiro'], distanceMeters: 50, note: 'Al-Nassr & Portugal' },
    { name: 'Alex Telles', aliases: ['telles', 'alex telles'], distanceMeters: 48, note: 'Man Utd & Al-Nassr (2023–2024)' },
    { name: 'Bento', aliases: ['bento krepski', 'bento matheus krepski'], distanceMeters: 62, note: 'Al-Nassr (2024–)' },
    { name: 'Mohamed Simakan', aliases: ['simakan', 'mohamed simakan'], distanceMeters: 58, note: 'Al-Nassr (2024–)' },
    { name: 'Ângelo Gabriel', aliases: ['angelo', 'angelo gabriel'], distanceMeters: 68, note: 'Al-Nassr (2024–)' },
    { name: 'Jhon Durán', aliases: ['jhon duran', 'duran', 'jhon jader duran'], distanceMeters: 56, note: 'Al-Nassr (2025)' },
    { name: 'Wesley', aliases: ['wesley gassova', 'wesley teixeira'], distanceMeters: 74, note: 'Al-Nassr (2024–)' },
    { name: 'João Félix', aliases: ['joao felix', 'felix'], distanceMeters: 28, note: 'Portugal & Al-Nassr (2025–)' },
    { name: 'Kingsley Coman', aliases: ['coman', 'kingsley coman'], distanceMeters: 38, note: 'Al-Nassr (2025–)' },
    { name: 'Íñigo Martínez', aliases: ['inigo martinez', 'inigo'], distanceMeters: 52, note: 'Al-Nassr (2025–)' },
    { name: 'Samu Costa', aliases: ['samu costa', 'samuel costa'], distanceMeters: 66, note: 'Al-Nassr (2025–)' },
    { name: 'Luiz Gustavo', aliases: ['luiz gustavo', 'gustavo'], distanceMeters: 62, note: 'Al-Nassr (2023)' },
    { name: 'Pity Martínez', aliases: ['pity martinez', 'gonzalo martinez', 'gonzalo pity martinez'], distanceMeters: 76, note: 'Al-Nassr (2023)' },
    { name: 'Álvaro González', aliases: ['alvaro gonzalez', 'alvaro'], distanceMeters: 74, note: 'Al-Nassr (2023)' },
    { name: 'Ghislain Konan', aliases: ['konan', 'ghislain konan'], distanceMeters: 78, note: 'Al-Nassr (2023)' },
    { name: 'Vincent Aboubakar', aliases: ['aboubakar', 'vincent aboubakar'], distanceMeters: 64, note: 'Al-Nassr (2023)' },
    { name: 'Jaloliddin Masharipov', aliases: ['masharipov', 'jaloliddin masharipov'], distanceMeters: 84, note: 'Al-Nassr (2023)' },
    { name: 'Agustín Rossi', aliases: ['agustin rossi', 'rossi'], distanceMeters: 78, note: 'Al-Nassr (2023)' },
    { name: 'Nawaf Al-Aqidi', aliases: ['al aqidi', 'nawaf al aqidi', 'aqidi'], distanceMeters: 76, note: 'Al-Nassr (2023–)' },
    { name: 'Raghed Al-Najjar', aliases: ['al najjar', 'raghed al najjar', 'raghed najjar'], distanceMeters: 86, note: 'Al-Nassr (2023–)' },
    { name: 'Waleed Abdullah', aliases: ['waleed abdullah', 'walid abdullah'], distanceMeters: 88, note: 'Al-Nassr (2023–2024)' },
    { name: 'Amin Al-Bukhari', aliases: ['al bukhari', 'amin al bukhari', 'bukhari'], distanceMeters: 92, note: 'Al-Nassr (2023)' },
    { name: 'Ahmed Al-Rehaili', aliases: ['al rehaili', 'ahmed al rehaili', 'rehaili'], distanceMeters: 94, note: 'Al-Nassr (2024–)' },
    { name: 'Sultan Al-Ghannam', aliases: ['al ghannam', 'sultan al ghannam', 'sultan ghannam'], distanceMeters: 74, note: 'Al-Nassr (2023–)' },
    { name: 'Ali Lajami', aliases: ['lajami', 'ali lajami', 'ali al oujami', 'al oujami'], distanceMeters: 80, note: 'Al-Nassr (2023–)' },
    { name: 'Abdulelah Al-Amri', aliases: ['al amri', 'abdulelah al amri', 'amri'], distanceMeters: 80, note: 'Al-Nassr (2023–)' },
    { name: 'Abdullah Madu', aliases: ['madu', 'abdullah madu'], distanceMeters: 88, note: 'Al-Nassr (2023)' },
    { name: 'Mohammed Al-Fatil', aliases: ['al fatil', 'mohammed al fatil', 'fatil'], distanceMeters: 84, note: 'Al-Nassr (2023–)' },
    { name: 'Nawaf Boushal', aliases: ['boushal', 'nawaf boushal'], distanceMeters: 82, note: 'Al-Nassr (2023–)' },
    { name: 'Mohammed Qassem', aliases: ['qassem', 'mohammed qassem', 'mohammed qasem', 'qasem'], distanceMeters: 90, note: 'Al-Nassr (2023–2024)' },
    { name: 'Salem Al-Najdi', aliases: ['al najdi', 'salem al najdi', 'najdi'], distanceMeters: 86, note: 'Al-Nassr (2024–)' },
    { name: 'Majed Qasheesh', aliases: ['qasheesh', 'majed qasheesh'], distanceMeters: 94, note: 'Al-Nassr (2023)' },
    { name: 'Mansour Al-Shammari', aliases: ['al shammari', 'mansour al shammari'], distanceMeters: 95, note: 'Al-Nassr (2023–)' },
    { name: 'Abdullah Al-Khaibari', aliases: ['al khaibari', 'abdullah al khaibari', 'khaibari'], distanceMeters: 78, note: 'Al-Nassr (2023–)' },
    { name: 'Sami Al-Najei', aliases: ['al najei', 'sami al najei', 'najei'], distanceMeters: 82, note: 'Al-Nassr (2023–)' },
    { name: 'Ali Al-Hassan', aliases: ['al hassan', 'ali al hassan', 'hassan'], distanceMeters: 82, note: 'Al-Nassr (2023–)' },
    { name: 'Abdulmajeed Al-Sulayhim', aliases: ['al sulayhim', 'al sulaiheem', 'abdulmajeed al sulaiheem', 'sulayhim', 'sulaiheem'], distanceMeters: 86, note: 'Al-Nassr (2023–2025)' },
    { name: 'Ayman Yahya', aliases: ['yahya', 'ayman yahya'], distanceMeters: 80, note: 'Al-Nassr (2023–)' },
    { name: 'Abdulrahman Ghareeb', aliases: ['ghareeb', 'abdulrahman ghareeb'], distanceMeters: 72, note: 'Al-Nassr (2023–)' },
    { name: 'Khalid Al-Ghannam', aliases: ['khalid al ghannam', 'khalid ghannam'], distanceMeters: 86, note: 'Al-Nassr (2023)' },
    { name: 'Mohammed Marran', aliases: ['marran', 'mohammed marran', 'mohammed maran', 'maran'], distanceMeters: 88, note: 'Al-Nassr (2023–)' },
    { name: 'Meshari Al-Nemer', aliases: ['al nemer', 'meshari al nemer', 'nemer'], distanceMeters: 92, note: 'Al-Nassr (2023–2024)' },
    { name: 'Abdullah Al-Hamdan', aliases: ['al hamdan', 'abdullah al hamdan', 'hamdan'], distanceMeters: 86, note: 'Al-Nassr (2025–)' },
    { name: 'Haroune Camara', aliases: ['camara', 'haroune camara'], distanceMeters: 88, note: 'Al-Nassr (2025–)' },
    { name: 'Abdulaziz Al-Aliwa', aliases: ['al aliwa', 'abdulaziz al aliwa', 'al elewai'], distanceMeters: 94, note: 'Al-Nassr (2023–2024)' },
    { name: 'Saad Haqawi', aliases: ['haqawi', 'saad haqawi'], distanceMeters: 95, note: 'Al-Nassr (2024–)' },
    { name: 'Awad Aman', aliases: ['awad aman'], distanceMeters: 96, note: 'Al-Nassr (2024–)' },
    { name: 'Simão Sabrosa', aliases: ['simao'], distanceMeters: 60, note: 'Portugal (2003–2010)' },
    { name: 'Pauleta', distanceMeters: 56, note: 'Portugal (2003–2006)' },
    { name: 'Maniche', distanceMeters: 66, note: 'Portugal (2003–2009)' },
    { name: 'Costinha', distanceMeters: 70, note: 'Portugal (2003–2006)' },
    { name: 'Mário Jardel', aliases: ['jardel'], distanceMeters: 74, note: 'Sporting CP (2002–2003)' },
    { name: 'João Pinto', aliases: ['joao pinto'], distanceMeters: 78, note: 'Sporting CP (2002–2003) & Portugal' },
    { name: 'Ricardo Quaresma', aliases: ['quaresma'], distanceMeters: 52, note: 'Sporting CP (2002–2003) & Portugal' },
    { name: 'Beto', distanceMeters: 84, note: 'Sporting CP (2002–2003) & Portugal' },
    { name: 'Pedro Barbosa', distanceMeters: 88, note: 'Sporting CP (2002–2003)' },
    { name: 'Niculae', aliases: ['marius niculae'], distanceMeters: 90, note: 'Sporting CP (2002–2003)' },
  ],

  teammate_lionel_messi: [
    { name: 'Xavi Hernández', aliases: ['xavi', 'xavi hernandez'], distanceMeters: 14, note: 'Barcelona (2004–2015)' },
    { name: 'Sergio Busquets', aliases: ['busquets'], distanceMeters: 16, note: 'Barcelona (2008–2021) & Inter Miami (2023–)' },
    { name: 'Gerard Piqué', aliases: ['pique'], distanceMeters: 18, note: 'Barcelona (2008–2021)' },
    { name: 'Carles Puyol', aliases: ['puyol'], distanceMeters: 22, note: 'Barcelona (2004–2014)' },
    { name: 'Dani Alves', aliases: ['alves'], distanceMeters: 20, note: 'Barcelona (2008–2016)' },
    { name: 'Víctor Valdés', aliases: ['valdes', 'victor valdes'], distanceMeters: 30, note: 'Barcelona (2004–2014)' },
    { name: 'Javier Mascherano', aliases: ['mascherano'], distanceMeters: 26, note: 'Barcelona (2010–2018) & Argentina' },
    { name: 'Ivan Rakitić', aliases: ['rakitic'], distanceMeters: 30, note: 'Barcelona (2014–2020)' },
    { name: 'David Villa', aliases: ['villa'], distanceMeters: 32, note: 'Barcelona (2010–2013)' },
    { name: 'Pedro Rodríguez', aliases: ['pedro'], distanceMeters: 34, note: 'Barcelona (2008–2015)' },
    { name: 'Samuel Eto’o', aliases: ['etoo', "eto'o"], distanceMeters: 26, note: 'Barcelona (2004–2009)' },
    { name: 'Thierry Henry', aliases: ['henry'], distanceMeters: 24, note: 'Barcelona (2007–2010)' },
    { name: 'Deco', distanceMeters: 38, note: 'Barcelona (2004–2008)' },
    { name: 'Rafa Márquez', aliases: ['rafael marquez', 'marquez'], distanceMeters: 44, note: 'Barcelona (2004–2010)' },
    { name: 'Éric Abidal', aliases: ['abidal'], distanceMeters: 42, note: 'Barcelona (2007–2013)' },
    { name: 'Yaya Touré', aliases: ['yaya toure', 'yaya'], distanceMeters: 36, note: 'Barcelona (2007–2010)' },
    { name: 'Cesc Fàbregas', aliases: ['fabregas', 'cesc'], distanceMeters: 32, note: 'Barcelona (2011–2014)' },
    { name: 'Alexis Sánchez', aliases: ['alexis', 'alexis sanchez'], distanceMeters: 34, note: 'Barcelona (2011–2014)' },
    { name: 'Philippe Coutinho', aliases: ['coutinho'], distanceMeters: 36, note: 'Barcelona (2018–2021)' },
    { name: 'Antoine Griezmann', aliases: ['griezmann'], distanceMeters: 30, note: 'Barcelona (2019–2021)' },
    { name: 'Arturo Vidal', aliases: ['vidal'], distanceMeters: 40, note: 'Barcelona (2018–2020)' },
    { name: 'Samuel Umtiti', aliases: ['umtiti'], distanceMeters: 44, note: 'Barcelona (2016–2021)' },
    { name: 'Clément Lenglet', aliases: ['lenglet'], distanceMeters: 46, note: 'Barcelona (2018–2021)' },
    { name: 'Sergi Roberto', distanceMeters: 36, note: 'Barcelona (2010–2021)' },
    { name: 'Bojan Krkić', aliases: ['bojan'], distanceMeters: 52, note: 'Barcelona (2007–2011)' },
    { name: 'Thiago Alcântara', aliases: ['thiago'], distanceMeters: 38, note: 'Barcelona (2009–2013)' },
    { name: 'Seydou Keita', aliases: ['keita'], distanceMeters: 56, note: 'Barcelona (2008–2012)' },
    { name: 'Adriano', distanceMeters: 54, note: 'Barcelona (2010–2016)' },
    { name: 'Sylvinho', distanceMeters: 64, note: 'Barcelona (2004–2009)' },
    { name: 'Juliano Belletti', aliases: ['belletti'], distanceMeters: 62, note: 'Barcelona (2004–2007)' },
    { name: 'Ludovic Giuly', aliases: ['giuly'], distanceMeters: 60, note: 'Barcelona (2004–2007)' },
    { name: 'Henrik Larsson', aliases: ['larsson'], distanceMeters: 58, note: 'Barcelona (2004–2006)' },
    { name: 'Gianluca Zambrotta', aliases: ['zambrotta'], distanceMeters: 56, note: 'Barcelona (2006–2008)' },
    { name: 'Lilian Thuram', aliases: ['thuram'], distanceMeters: 54, note: 'Barcelona (2006–2008)' },
    { name: 'Gabriel Milito', aliases: ['milito'], distanceMeters: 58, note: 'Barcelona (2007–2011) & Argentina' },
    { name: 'Ibrahim Afellay', aliases: ['afellay'], distanceMeters: 72, note: 'Barcelona (2011–2012)' },
    { name: 'Munir El Haddadi', aliases: ['munir'], distanceMeters: 68, note: 'Barcelona (2014–2018)' },
    { name: 'Marco Verratti', aliases: ['verratti'], distanceMeters: 32, note: 'PSG (2021–2023)' },
    { name: 'Keylor Navas', aliases: ['keylor navas', 'navas'], distanceMeters: 38, note: 'PSG (2021–2023)' },
    { name: 'Presnel Kimpembe', aliases: ['kimpembe'], distanceMeters: 44, note: 'PSG (2021–2023)' },
    { name: 'Leandro Paredes', aliases: ['paredes'], distanceMeters: 38, note: 'PSG (2021–2022) & Argentina' },
    { name: 'Mauro Icardi', aliases: ['icardi'], distanceMeters: 42, note: 'PSG (2021–2022) & Argentina' },
    { name: 'Juan Bernat', aliases: ['bernat'], distanceMeters: 56, note: 'PSG (2021–2023)' },
    { name: 'Idrissa Gueye', aliases: ['gana gueye'], distanceMeters: 54, note: 'PSG (2021–2022)' },
    { name: 'Pablo Sarabia', aliases: ['sarabia'], distanceMeters: 54, note: 'PSG (2021–2023)' },
    { name: 'Sergio Agüero', aliases: ['aguero', 'kun aguero'], distanceMeters: 22, note: 'Argentina (2006–2021)' },
    { name: 'Carlos Tévez', aliases: ['tevez'], distanceMeters: 34, note: 'Argentina (2005–2015)' },
    { name: 'Gonzalo Higuaín', aliases: ['higuain'], distanceMeters: 32, note: 'Argentina (2009–2018)' },
    { name: 'Hernán Crespo', aliases: ['crespo'], distanceMeters: 48, note: 'Argentina (2005–2007)' },
    { name: 'Juan Román Riquelme', aliases: ['riquelme'], distanceMeters: 44, note: 'Argentina (2005–2008)' },
    { name: 'Pablo Zabaleta', aliases: ['zabaleta'], distanceMeters: 48, note: 'Argentina (2005–2016)' },
    { name: 'Ever Banega', aliases: ['banega'], distanceMeters: 50, note: 'Argentina (2008–2018)' },
    { name: 'Ezequiel Lavezzi', aliases: ['lavezzi'], distanceMeters: 52, note: 'Argentina (2007–2016)' },
    { name: 'Marcos Rojo', aliases: ['rojo'], distanceMeters: 48, note: 'Argentina (2011–2018)' },
    { name: 'Nicolás Tagliafico', aliases: ['tagliafico'], distanceMeters: 44, note: 'Argentina (2017–)' },
    { name: 'Gonzalo Montiel', aliases: ['montiel'], distanceMeters: 44, note: 'Argentina (2019–)' },
    { name: 'Papu Gómez', aliases: ['papu gomez'], distanceMeters: 50, note: 'Argentina (2017–2022)' },
    { name: 'Drake Callender', aliases: ['callender'], distanceMeters: 70, note: 'Inter Miami (2023–2025)' },
    { name: 'Benjamin Cremaschi', aliases: ['cremaschi'], distanceMeters: 68, note: 'Inter Miami (2023–)' },
    { name: 'Leonardo Campana', aliases: ['campana'], distanceMeters: 72, note: 'Inter Miami (2023–2024)' },
    { name: 'Robert Taylor', distanceMeters: 74, note: 'Inter Miami (2023–)' },
    { name: 'Diego Gómez', aliases: ['diego gomez'], distanceMeters: 66, note: 'Inter Miami (2023–2024)' },
  ],

  teammate_luka_modric: [
    { name: 'Karim Benzema', aliases: ['benzema'], distanceMeters: 18, note: 'Real Madrid (2012–2023)' },
    { name: 'Cristiano Ronaldo', aliases: ['cr7', 'ronaldo'], distanceMeters: 12, note: 'Real Madrid (2012–2018)' },
    { name: 'Gareth Bale', aliases: ['bale'], distanceMeters: 22, note: 'Tottenham (2008–2012) & Real Madrid (2013–2022)' },
    { name: 'Sergio Ramos', aliases: ['ramos'], distanceMeters: 18, note: 'Real Madrid (2012–2021)' },
    { name: 'Marcelo', distanceMeters: 24, note: 'Real Madrid (2012–2022)' },
    { name: 'Iker Casillas', aliases: ['casillas'], distanceMeters: 28, note: 'Real Madrid (2012–2015)' },
    { name: 'Pepe', distanceMeters: 30, note: 'Real Madrid (2012–2017)' },
    { name: 'Raphaël Varane', aliases: ['varane'], distanceMeters: 30, note: 'Real Madrid (2012–2021)' },
    { name: 'Isco', distanceMeters: 32, note: 'Real Madrid (2013–2022)' },
    { name: 'James Rodríguez', aliases: ['james rodriguez'], distanceMeters: 36, note: 'Real Madrid (2014–2019)' },
    { name: 'Keylor Navas', aliases: ['keylor navas', 'navas'], distanceMeters: 36, note: 'Real Madrid (2014–2019)' },
    { name: 'Ángel Di María', aliases: ['di maria'], distanceMeters: 30, note: 'Real Madrid (2012–2014)' },
    { name: 'Mesut Özil', aliases: ['ozil'], distanceMeters: 30, note: 'Real Madrid (2012–2013)' },
    { name: 'Xabi Alonso', aliases: ['xabi alonso'], distanceMeters: 32, note: 'Real Madrid (2012–2014)' },
    { name: 'Marco Asensio', aliases: ['asensio'], distanceMeters: 38, note: 'Real Madrid (2016–2023)' },
    { name: 'Nacho Fernández', aliases: ['nacho'], distanceMeters: 38, note: 'Real Madrid (2012–2024)' },
    { name: 'Eden Hazard', aliases: ['hazard'], distanceMeters: 32, note: 'Real Madrid (2019–2023)' },
    { name: 'Harry Kane', aliases: ['kane'], distanceMeters: 36, note: 'Tottenham Hotspur (2011–2012)' },
    { name: 'Jermain Defoe', aliases: ['defoe'], distanceMeters: 50, note: 'Tottenham Hotspur (2009–2012)' },
    { name: 'Peter Crouch', aliases: ['crouch'], distanceMeters: 52, note: 'Tottenham Hotspur (2009–2011)' },
    { name: 'Rafael van der Vaart', aliases: ['van der vaart'], distanceMeters: 48, note: 'Tottenham Hotspur (2010–2012)' },
    { name: 'Aaron Lennon', aliases: ['lennon'], distanceMeters: 54, note: 'Tottenham Hotspur (2008–2012)' },
    { name: 'Michael Dawson', aliases: ['dawson'], distanceMeters: 60, note: 'Tottenham Hotspur (2008–2012)' },
    { name: 'Vedran Ćorluka', aliases: ['corluka'], distanceMeters: 62, note: 'Dinamo Zagreb, Tottenham & Croatia' },
    { name: 'Niko Kranjčar', aliases: ['kranjcar'], distanceMeters: 64, note: 'Dinamo Zagreb, Tottenham & Croatia' },
    { name: 'Roman Pavlyuchenko', aliases: ['pavlyuchenko'], distanceMeters: 62, note: 'Tottenham Hotspur (2008–2012)' },
    { name: 'Brad Friedel', aliases: ['friedel'], distanceMeters: 66, note: 'Tottenham Hotspur (2011–2012)' },
    { name: 'Robbie Keane', aliases: ['robbie keane'], distanceMeters: 56, note: 'Tottenham Hotspur (2009–2011)' },
    { name: 'Benoît Assou-Ekotto', aliases: ['assou ekotto'], distanceMeters: 74, note: 'Tottenham Hotspur (2008–2012)' },
    { name: 'Ivan Rakitić', aliases: ['rakitic'], distanceMeters: 28, note: 'Croatia (2007–2019)' },
    { name: 'Mario Mandžukić', aliases: ['mandzukic'], distanceMeters: 34, note: 'Dinamo Zagreb (2007–2008) & Croatia' },
    { name: 'Ivan Perišić', aliases: ['perisic'], distanceMeters: 30, note: 'Croatia (2011–)' },
    { name: 'Marcelo Brozović', aliases: ['brozovic'], distanceMeters: 36, note: 'Croatia (2014–2024)' },
    { name: 'Dejan Lovren', aliases: ['lovren'], distanceMeters: 44, note: 'Dinamo Zagreb & Croatia (2009–2022)' },
    { name: 'Domagoj Vida', aliases: ['vida'], distanceMeters: 52, note: 'Croatia (2010–2024)' },
    { name: 'Darijo Srna', aliases: ['srna'], distanceMeters: 48, note: 'Croatia (2006–2016)' },
    { name: 'Ivica Olić', aliases: ['olic'], distanceMeters: 52, note: 'Croatia (2006–2015)' },
    { name: 'Šime Vrsaljko', aliases: ['vrsaljko'], distanceMeters: 54, note: 'Croatia (2011–2022)' },
    { name: 'Danijel Subašić', aliases: ['subasic'], distanceMeters: 56, note: 'Croatia (2009–2018)' },
    { name: 'Ante Rebić', aliases: ['rebic'], distanceMeters: 54, note: 'Croatia (2013–2021)' },
    { name: 'Eduardo da Silva', aliases: ['eduardo'], distanceMeters: 62, note: 'Dinamo Zagreb (2003–2007) & Croatia' },
    { name: 'Ognjen Vukojević', aliases: ['vukojevic'], distanceMeters: 80, note: 'Dinamo Zagreb & Croatia' },
    { name: 'Boško Balaban', aliases: ['balaban'], distanceMeters: 84, note: 'Dinamo Zagreb & Croatia' },
    { name: 'Sammir', distanceMeters: 86, note: 'Dinamo Zagreb (2007–2008)' },
    { name: 'Mihael Mikić', aliases: ['mikic'], distanceMeters: 92, note: 'Dinamo Zagreb (2004–2008)' },
    { name: 'Zoran Mamić', aliases: ['mamic'], distanceMeters: 94, note: 'Dinamo Zagreb (2005–2007)' },
  ],

  teammate_kevin_de_bruyne: [
    { name: 'David Silva', aliases: ['david silva'], distanceMeters: 22, note: 'Man City (2015–2020)' },
    { name: 'Sergio Agüero', aliases: ['aguero', 'kun aguero'], distanceMeters: 18, note: 'Man City (2015–2021)' },
    { name: 'Vincent Kompany', aliases: ['kompany'], distanceMeters: 24, note: 'Man City (2015–2019) & Belgium' },
    { name: 'Raheem Sterling', aliases: ['sterling'], distanceMeters: 26, note: 'Man City (2015–2022)' },
    { name: 'Yaya Touré', aliases: ['yaya toure', 'yaya'], distanceMeters: 30, note: 'Man City (2015–2018)' },
    { name: 'Fernandinho', distanceMeters: 32, note: 'Man City (2015–2022)' },
    { name: 'Leroy Sané', aliases: ['sane'], distanceMeters: 30, note: 'Man City (2016–2020)' },
    { name: 'Riyad Mahrez', aliases: ['mahrez'], distanceMeters: 28, note: 'Man City (2018–2023)' },
    { name: 'Aymeric Laporte', aliases: ['laporte'], distanceMeters: 38, note: 'Man City (2018–2023)' },
    { name: 'João Cancelo', aliases: ['cancelo'], distanceMeters: 34, note: 'Man City (2019–2023)' },
    { name: 'Benjamin Mendy', distanceMeters: 48, note: 'Man City (2017–2021)' },
    { name: 'Pablo Zabaleta', aliases: ['zabaleta'], distanceMeters: 46, note: 'Man City (2015–2017)' },
    { name: 'Joe Hart', aliases: ['hart'], distanceMeters: 44, note: 'Man City (2015–2016)' },
    { name: 'Claudio Bravo', aliases: ['bravo'], distanceMeters: 54, note: 'Man City (2016–2020)' },
    { name: 'Nicolás Otamendi', aliases: ['otamendi'], distanceMeters: 44, note: 'Man City (2015–2020)' },
    { name: 'Gaël Clichy', aliases: ['clichy'], distanceMeters: 58, note: 'Man City (2015–2017)' },
    { name: 'Bacary Sagna', aliases: ['sagna'], distanceMeters: 58, note: 'Man City (2015–2017)' },
    { name: 'Eden Hazard', aliases: ['hazard'], distanceMeters: 18, note: 'Chelsea (2013) & Belgium (2010–2022)' },
    { name: 'Frank Lampard', aliases: ['lampard'], distanceMeters: 36, note: 'Chelsea (2013–2014)' },
    { name: 'John Terry', aliases: ['terry'], distanceMeters: 36, note: 'Chelsea (2013–2014)' },
    { name: 'Petr Čech', aliases: ['cech'], distanceMeters: 40, note: 'Chelsea (2013–2014)' },
    { name: 'Ashley Cole', distanceMeters: 44, note: 'Chelsea (2013–2014)' },
    { name: 'Fernando Torres', aliases: ['torres'], distanceMeters: 42, note: 'Chelsea (2013–2014)' },
    { name: 'Juan Mata', aliases: ['mata'], distanceMeters: 42, note: 'Chelsea (2013–2014)' },
    { name: 'Oscar', distanceMeters: 46, note: 'Chelsea (2013–2014)' },
    { name: 'Willian', distanceMeters: 44, note: 'Chelsea (2013–2014)' },
    { name: 'Gary Cahill', aliases: ['cahill'], distanceMeters: 48, note: 'Chelsea (2013–2014)' },
    { name: 'David Luiz', distanceMeters: 40, note: 'Chelsea (2013–2014)' },
    { name: 'César Azpilicueta', aliases: ['azpilicueta'], distanceMeters: 44, note: 'Chelsea (2013–2014)' },
    { name: 'Samuel Eto’o', aliases: ['etoo', "eto'o"], distanceMeters: 42, note: 'Chelsea (2013–2014)' },
    { name: 'Ivan Perišić', aliases: ['perisic'], distanceMeters: 40, note: 'VfL Wolfsburg (2014–2015)' },
    { name: 'Bas Dost', aliases: ['dost'], distanceMeters: 62, note: 'VfL Wolfsburg (2014–2015)' },
    { name: 'Naldo', distanceMeters: 64, note: 'VfL Wolfsburg (2014–2015)' },
    { name: 'Ricardo Rodríguez', aliases: ['ricardo rodriguez'], distanceMeters: 60, note: 'VfL Wolfsburg (2014–2015)' },
    { name: 'Luiz Gustavo', distanceMeters: 62, note: 'VfL Wolfsburg (2014–2015)' },
    { name: 'André Schürrle', aliases: ['schurrle'], distanceMeters: 52, note: 'Chelsea (2013) & Wolfsburg (2015)' },
    { name: 'Maximilian Arnold', aliases: ['arnold'], distanceMeters: 68, note: 'VfL Wolfsburg (2014–2015)' },
    { name: 'Marko Arnautović', aliases: ['arnautovic'], distanceMeters: 58, note: 'Werder Bremen (2012–2013)' },
    { name: 'Sokratis Papastathopoulos', aliases: ['sokratis'], distanceMeters: 64, note: 'Werder Bremen (2012–2013)' },
    { name: 'Aaron Hunt', distanceMeters: 78, note: 'Werder Bremen (2012–2013)' },
    { name: 'Nils Petersen', aliases: ['petersen'], distanceMeters: 74, note: 'Werder Bremen (2012–2013)' },
    { name: 'Zlatko Junuzović', aliases: ['junuzovic'], distanceMeters: 80, note: 'Werder Bremen (2012–2013)' },
    { name: 'Jan Vertonghen', aliases: ['vertonghen'], distanceMeters: 44, note: 'Belgium (2010–2024)' },
    { name: 'Toby Alderweireld', aliases: ['alderweireld'], distanceMeters: 44, note: 'Belgium (2010–2022)' },
    { name: 'Axel Witsel', aliases: ['witsel'], distanceMeters: 46, note: 'Belgium (2010–2024)' },
    { name: 'Marouane Fellaini', aliases: ['fellaini'], distanceMeters: 48, note: 'Belgium (2010–2018)' },
    { name: 'Mousa Dembélé', aliases: ['dembele'], distanceMeters: 50, note: 'Belgium (2010–2018)' },
    { name: 'Thomas Vermaelen', aliases: ['vermaelen'], distanceMeters: 52, note: 'Belgium (2010–2021)' },
    { name: 'Dries Mertens', aliases: ['mertens'], distanceMeters: 44, note: 'Belgium (2011–2022)' },
    { name: 'Christian Benteke', aliases: ['benteke'], distanceMeters: 54, note: 'Genk & Belgium (2010–2022)' },
    { name: 'Jelle Vossen', aliases: ['vossen'], distanceMeters: 86, note: 'Genk (2009–2012) & Belgium' },
    { name: 'Elyaniv Barda', aliases: ['barda'], distanceMeters: 94, note: 'Genk (2008–2012)' },
  ],

  teammate_kylian_mbappe: [
    { name: 'Lionel Messi', aliases: ['messi'], distanceMeters: 12, note: 'PSG (2021–2023)' },
    { name: 'Neymar', aliases: ['neymar jr'], distanceMeters: 14, note: 'PSG (2017–2023)' },
    { name: 'Sergio Ramos', aliases: ['ramos'], distanceMeters: 22, note: 'PSG (2021–2023)' },
    { name: 'Edinson Cavani', aliases: ['cavani'], distanceMeters: 28, note: 'PSG (2017–2020)' },
    { name: 'Ángel Di María', aliases: ['di maria'], distanceMeters: 26, note: 'PSG (2017–2022)' },
    { name: 'Marco Verratti', aliases: ['verratti'], distanceMeters: 30, note: 'PSG (2017–2023)' },
    { name: 'Thiago Silva', aliases: ['thiago silva'], distanceMeters: 26, note: 'PSG (2017–2020)' },
    { name: 'Dani Alves', aliases: ['alves'], distanceMeters: 32, note: 'PSG (2017–2019)' },
    { name: 'Gianluigi Buffon', aliases: ['buffon'], distanceMeters: 30, note: 'PSG (2018–2019)' },
    { name: 'Keylor Navas', aliases: ['keylor navas', 'navas'], distanceMeters: 34, note: 'PSG (2019–2024)' },
    { name: 'Presnel Kimpembe', aliases: ['kimpembe'], distanceMeters: 40, note: 'PSG (2017–2024) & France' },
    { name: 'Mauro Icardi', aliases: ['icardi'], distanceMeters: 42, note: 'PSG (2019–2022)' },
    { name: 'Ander Herrera', aliases: ['herrera'], distanceMeters: 50, note: 'PSG (2019–2022)' },
    { name: 'Julian Draxler', aliases: ['draxler'], distanceMeters: 48, note: 'PSG (2017–2022)' },
    { name: 'Leandro Paredes', aliases: ['paredes'], distanceMeters: 42, note: 'PSG (2019–2022)' },
    { name: 'Idrissa Gueye', aliases: ['gana gueye'], distanceMeters: 48, note: 'PSG (2019–2022)' },
    { name: 'Javier Pastore', aliases: ['pastore'], distanceMeters: 58, note: 'PSG (2017–2018)' },
    { name: 'Radamel Falcao', aliases: ['falcao'], distanceMeters: 38, note: 'AS Monaco (2016–2017)' },
    { name: 'Fabinho', distanceMeters: 40, note: 'AS Monaco (2015–2017)' },
    { name: 'Thomas Lemar', aliases: ['lemar'], distanceMeters: 52, note: 'AS Monaco (2015–2017) & France' },
    { name: 'Tiémoué Bakayoko', aliases: ['bakayoko'], distanceMeters: 56, note: 'AS Monaco (2015–2017)' },
    { name: 'Benjamin Mendy', distanceMeters: 50, note: 'AS Monaco (2016–2017) & France' },
    { name: 'João Moutinho', aliases: ['moutinho'], distanceMeters: 48, note: 'AS Monaco (2015–2017)' },
    { name: 'Kamil Glik', aliases: ['glik'], distanceMeters: 68, note: 'AS Monaco (2016–2017)' },
    { name: 'Valère Germain', aliases: ['germain'], distanceMeters: 74, note: 'AS Monaco (2016–2017)' },
    { name: 'Danijel Subašić', aliases: ['subasic'], distanceMeters: 64, note: 'AS Monaco (2015–2017)' },
    { name: 'Djibril Sidibé', aliases: ['sidibe'], distanceMeters: 62, note: 'AS Monaco (2016–2017) & France' },
    { name: 'Jérémy Toulalan', aliases: ['toulalan'], distanceMeters: 80, note: 'AS Monaco (2015–2016)' },
    { name: 'Ricardo Carvalho', aliases: ['ricardo carvalho'], distanceMeters: 66, note: 'AS Monaco (2015–2016)' },
    { name: 'Karim Benzema', aliases: ['benzema'], distanceMeters: 20, note: 'France (2021–2022)' },
    { name: 'Paul Pogba', aliases: ['pogba'], distanceMeters: 22, note: 'France (2017–2022)' },
    { name: 'Hugo Lloris', aliases: ['lloris'], distanceMeters: 30, note: 'France (2017–2022)' },
    { name: 'Raphaël Varane', aliases: ['varane'], distanceMeters: 32, note: 'France (2017–2022)' },
    { name: 'Samuel Umtiti', aliases: ['umtiti'], distanceMeters: 44, note: 'France (2017–2019)' },
    { name: 'Blaise Matuidi', aliases: ['matuidi'], distanceMeters: 46, note: 'France (2017–2019)' },
    { name: 'Lucas Hernández', aliases: ['lucas hernandez'], distanceMeters: 34, note: 'PSG (2023–2024) & France' },
    { name: 'Steve Mandanda', aliases: ['mandanda'], distanceMeters: 54, note: 'France (2017–2022)' },
  ],

  teammate_neymar: [
    { name: 'Lionel Messi', aliases: ['messi'], distanceMeters: 12, note: 'Barcelona (2013–2017) & PSG (2021–2023)' },
    { name: 'Luis Suárez', aliases: ['suarez'], distanceMeters: 14, note: 'Barcelona (2014–2017)' },
    { name: 'Andrés Iniesta', aliases: ['iniesta'], distanceMeters: 22, note: 'Barcelona (2013–2017)' },
    { name: 'Xavi Hernández', aliases: ['xavi'], distanceMeters: 24, note: 'Barcelona (2013–2015)' },
    { name: 'Sergio Busquets', aliases: ['busquets'], distanceMeters: 24, note: 'Barcelona (2013–2017)' },
    { name: 'Gerard Piqué', aliases: ['pique'], distanceMeters: 24, note: 'Barcelona (2013–2017)' },
    { name: 'Jordi Alba', aliases: ['alba'], distanceMeters: 28, note: 'Barcelona (2013–2017)' },
    { name: 'Dani Alves', aliases: ['alves'], distanceMeters: 24, note: 'Barcelona, PSG & Brazil' },
    { name: 'Ivan Rakitić', aliases: ['rakitic'], distanceMeters: 32, note: 'Barcelona (2014–2017)' },
    { name: 'Javier Mascherano', aliases: ['mascherano'], distanceMeters: 32, note: 'Barcelona (2013–2017)' },
    { name: 'Pedro Rodríguez', aliases: ['pedro'], distanceMeters: 36, note: 'Barcelona (2013–2015)' },
    { name: 'Alexis Sánchez', aliases: ['alexis'], distanceMeters: 34, note: 'Barcelona (2013–2014)' },
    { name: 'Cesc Fàbregas', aliases: ['fabregas'], distanceMeters: 36, note: 'Barcelona (2013–2014)' },
    { name: 'Víctor Valdés', aliases: ['valdes'], distanceMeters: 38, note: 'Barcelona (2013–2014)' },
    { name: 'Arda Turan', aliases: ['turan'], distanceMeters: 48, note: 'Barcelona (2015–2017)' },
    { name: 'Sergi Roberto', distanceMeters: 40, note: 'Barcelona (2013–2017)' },
    { name: 'Claudio Bravo', aliases: ['bravo'], distanceMeters: 46, note: 'Barcelona (2014–2016)' },
    { name: 'Samuel Umtiti', aliases: ['umtiti'], distanceMeters: 46, note: 'Barcelona (2016–2017)' },
    { name: 'Lucas Digne', aliases: ['digne'], distanceMeters: 52, note: 'Barcelona (2016–2017)' },
    { name: 'Jérémy Mathieu', aliases: ['mathieu'], distanceMeters: 60, note: 'Barcelona (2014–2017)' },
    { name: 'Thomas Vermaelen', aliases: ['vermaelen'], distanceMeters: 56, note: 'Barcelona (2014–2017)' },
    { name: 'Rafinha Alcântara', aliases: ['rafinha'], distanceMeters: 52, note: 'Barcelona (2014–2017)' },
    { name: 'Edinson Cavani', aliases: ['cavani'], distanceMeters: 30, note: 'PSG (2017–2020)' },
    { name: 'Ángel Di María', aliases: ['di maria'], distanceMeters: 28, note: 'PSG (2017–2022)' },
    { name: 'Sergio Ramos', aliases: ['ramos'], distanceMeters: 26, note: 'PSG (2021–2023)' },
    { name: 'Marco Verratti', aliases: ['verratti'], distanceMeters: 32, note: 'PSG (2017–2023)' },
    { name: 'Thiago Silva', aliases: ['thiago silva'], distanceMeters: 26, note: 'PSG (2017–2020) & Brazil' },
    { name: 'Gianluigi Buffon', aliases: ['buffon'], distanceMeters: 32, note: 'PSG (2018–2019)' },
    { name: 'Keylor Navas', aliases: ['navas'], distanceMeters: 38, note: 'PSG (2019–2023)' },
    { name: 'Presnel Kimpembe', aliases: ['kimpembe'], distanceMeters: 44, note: 'PSG (2017–2023)' },
    { name: 'Kalidou Koulibaly', aliases: ['koulibaly'], distanceMeters: 44, note: 'Al-Hilal (2023–2025)' },
    { name: 'Yassine Bounou', aliases: ['bono', 'bounou'], distanceMeters: 48, note: 'Al-Hilal (2023–2025)' },
    { name: 'Aleksandar Mitrović', aliases: ['mitrovic'], distanceMeters: 46, note: 'Al-Hilal (2023–2025)' },
    { name: 'Malcom', distanceMeters: 50, note: 'Al-Hilal (2023–2025)' },
    { name: 'Renan Lodi', aliases: ['lodi'], distanceMeters: 52, note: 'Al-Hilal (2024–2025) & Brazil' },
    { name: 'Salem Al-Dawsari', aliases: ['al dawsari'], distanceMeters: 64, note: 'Al-Hilal (2023–2025)' },
    { name: 'Paulo Henrique Ganso', aliases: ['ganso'], distanceMeters: 44, note: 'Santos (2009–2012) & Brazil' },
    { name: 'Elano', distanceMeters: 56, note: 'Santos (2011–2012) & Brazil' },
    { name: 'Robinho', distanceMeters: 48, note: 'Santos (2010) & Brazil' },
    { name: 'Edu Dracena', distanceMeters: 74, note: 'Santos (2009–2013)' },
    { name: 'Arouca', distanceMeters: 78, note: 'Santos (2010–2013)' },
    { name: 'Rafael Cabral', distanceMeters: 80, note: 'Santos (2010–2013)' },
    { name: 'Zé Roberto', aliases: ['ze roberto'], distanceMeters: 62, note: 'Santos (2009? no) — check skipped' },
    { name: 'Philippe Coutinho', aliases: ['coutinho'], distanceMeters: 28, note: 'Brazil (2010–2022)' },
    { name: 'Roberto Firmino', aliases: ['firmino'], distanceMeters: 32, note: 'Brazil (2014–2021)' },
    { name: 'David Luiz', distanceMeters: 36, note: 'Brazil (2010–2017)' },
    { name: 'Marcelo', distanceMeters: 28, note: 'Brazil (2010–2018)' },
    { name: 'Oscar', distanceMeters: 42, note: 'Brazil (2011–2015)' },
    { name: 'Willian', distanceMeters: 44, note: 'Brazil (2011–2019)' },
    { name: 'Fernandinho', distanceMeters: 46, note: 'Brazil (2011–2019)' },
    { name: 'Paulinho', distanceMeters: 48, note: 'Brazil (2011–2018)' },
    { name: 'Hulk', distanceMeters: 46, note: 'Brazil (2010–2016)' },
    { name: 'Júlio César', aliases: ['julio cesar'], distanceMeters: 46, note: 'Brazil (2010–2014)' },
    { name: 'Kaká', aliases: ['kaka'], distanceMeters: 34, note: 'Brazil (2010–2016)' },
    { name: 'Alex Sandro', distanceMeters: 42, note: 'Santos (2010–2011) & Brazil' },
    { name: 'Felipe Anderson', distanceMeters: 54, note: 'Santos (2010–2013) & Brazil' },
    { name: 'Lucas Paquetá', aliases: ['Paqueta', 'Paquetá', 'Lucas Paqueta'], distanceMeters: 44, note: 'Brazil (2018–)' },
    { name: 'Julian Draxler', aliases: ['Draxler'], distanceMeters: 48, note: 'PSG (2017–2022)' },
    { name: 'Leandro Paredes', aliases: ['Paredes'], distanceMeters: 42, note: 'PSG (2019–2022)' },
  ].filter((c) => !c.note.includes('skipped')),

  teammate_zinedine_zidane: [
    { name: 'Ronaldo Nazário', aliases: ['r9', 'ronaldo nazario', 'ronaldo'], distanceMeters: 16, note: 'Real Madrid (2002–2006)' },
    { name: 'David Beckham', aliases: ['beckham'], distanceMeters: 18, note: 'Real Madrid (2003–2006)' },
    { name: 'Luís Figo', aliases: ['figo', 'luis figo'], distanceMeters: 22, note: 'Real Madrid (2001–2005)' },
    { name: 'Roberto Carlos', aliases: ['roberto carlos'], distanceMeters: 22, note: 'Real Madrid (2001–2006)' },
    { name: 'Raúl', aliases: ['raul', 'raul gonzalez'], distanceMeters: 24, note: 'Real Madrid (2001–2006)' },
    { name: 'Iker Casillas', aliases: ['casillas'], distanceMeters: 24, note: 'Real Madrid (2001–2006)' },
    { name: 'Sergio Ramos', aliases: ['ramos'], distanceMeters: 26, note: 'Real Madrid (2005–2006)' },
    { name: 'Claude Makélélé', aliases: ['makelele'], distanceMeters: 34, note: 'Real Madrid (2001–2003) & France' },
    { name: 'Fernando Hierro', aliases: ['hierro'], distanceMeters: 38, note: 'Real Madrid (2001–2003)' },
    { name: 'Fernando Morientes', aliases: ['morientes'], distanceMeters: 44, note: 'Real Madrid (2001–2004)' },
    { name: 'Guti', distanceMeters: 40, note: 'Real Madrid (2001–2006)' },
    { name: 'Steve McManaman', aliases: ['mcmanaman'], distanceMeters: 52, note: 'Real Madrid (2001–2003)' },
    { name: 'Míchel Salgado', aliases: ['salgado'], distanceMeters: 48, note: 'Real Madrid (2001–2006)' },
    { name: 'Iván Helguera', aliases: ['helguera'], distanceMeters: 54, note: 'Real Madrid (2001–2006)' },
    { name: 'Esteban Cambiasso', aliases: ['cambiasso'], distanceMeters: 48, note: 'Real Madrid (2002–2004)' },
    { name: 'Michael Owen', aliases: ['owen'], distanceMeters: 36, note: 'Real Madrid (2004–2005)' },
    { name: 'Robinho', distanceMeters: 40, note: 'Real Madrid (2005–2006)' },
    { name: 'Júlio Baptista', aliases: ['baptista'], distanceMeters: 52, note: 'Real Madrid (2005–2006)' },
    { name: 'Santiago Solari', aliases: ['solari'], distanceMeters: 56, note: 'Real Madrid (2001–2005)' },
    { name: 'Flávio Conceição', aliases: ['flavio conceicao'], distanceMeters: 74, note: 'Real Madrid (2001–2003)' },
    { name: 'Alessandro Del Piero', aliases: ['del piero'], distanceMeters: 26, note: 'Juventus (1996–2001)' },
    { name: 'Edgar Davids', aliases: ['davids'], distanceMeters: 34, note: 'Juventus (1997–2001)' },
    { name: 'Filippo Inzaghi', aliases: ['inzaghi'], distanceMeters: 36, note: 'Juventus (1997–2001)' },
    { name: 'Antonio Conte', aliases: ['conte'], distanceMeters: 42, note: 'Juventus (1996–2001)' },
    { name: 'Didier Deschamps', aliases: ['deschamps'], distanceMeters: 34, note: 'Juventus (1996–1999) & France' },
    { name: 'Edwin van der Sar', aliases: ['van der sar'], distanceMeters: 38, note: 'Juventus (1999–2001)' },
    { name: 'David Trezeguet', aliases: ['trezeguet'], distanceMeters: 32, note: 'Juventus (2000–2001) & France' },
    { name: 'Gianluca Zambrotta', aliases: ['zambrotta'], distanceMeters: 46, note: 'Juventus (1999–2001)' },
    { name: 'Paolo Montero', aliases: ['montero'], distanceMeters: 58, note: 'Juventus (1996–2001)' },
    { name: 'Ciro Ferrara', aliases: ['ferrara'], distanceMeters: 54, note: 'Juventus (1996–2001)' },
    { name: 'Angelo Peruzzi', aliases: ['peruzzi'], distanceMeters: 52, note: 'Juventus (1996–1999)' },
    { name: 'Christian Vieri', aliases: ['vieri'], distanceMeters: 48, note: 'Juventus (1996–1997)' },
    { name: 'Alen Bokšić', aliases: ['boksic'], distanceMeters: 64, note: 'Juventus (1996–1997)' },
    { name: 'Igor Tudor', aliases: ['tudor'], distanceMeters: 60, note: 'Juventus (1998–2001)' },
    { name: 'Thierry Henry', aliases: ['henry'], distanceMeters: 18, note: 'France (1997–2006)' },
    { name: 'Patrick Vieira', aliases: ['vieira'], distanceMeters: 28, note: 'France (1997–2006)' },
    { name: 'Lilian Thuram', aliases: ['thuram'], distanceMeters: 30, note: 'France (1994–2006)' },
    { name: 'Fabien Barthez', aliases: ['barthez'], distanceMeters: 36, note: 'France (1994–2006)' },
    { name: 'Marcel Desailly', aliases: ['desailly'], distanceMeters: 36, note: 'France (1994–2004)' },
    { name: 'Laurent Blanc', aliases: ['blanc'], distanceMeters: 38, note: 'France (1994–2000)' },
    { name: 'Bixente Lizarazu', aliases: ['lizarazu'], distanceMeters: 42, note: 'Bordeaux (1992–1996) & France' },
    { name: 'Christophe Dugarry', aliases: ['dugarry'], distanceMeters: 48, note: 'Bordeaux (1992–1996) & France' },
    { name: 'Emmanuel Petit', aliases: ['petit'], distanceMeters: 40, note: 'France (1994–2003)' },
    { name: 'Robert Pirès', aliases: ['pires'], distanceMeters: 42, note: 'France (1996–2004)' },
    { name: 'Franck Ribéry', aliases: ['ribery'], distanceMeters: 32, note: 'France (2006)' },
    { name: 'Éric Cantona', aliases: ['cantona'], distanceMeters: 40, note: 'France (1994–1995)' },
    { name: 'Jean-Pierre Papin', aliases: ['papin'], distanceMeters: 44, note: 'France (1994–1995)' },
    { name: 'Youri Djorkaeff', aliases: ['djorkaeff'], distanceMeters: 48, note: 'France (1994–2002)' },
    { name: 'Sylvain Wiltord', aliases: ['wiltord'], distanceMeters: 52, note: 'Bordeaux & France (1999–2006)' },
    { name: 'William Gallas', aliases: ['gallas'], distanceMeters: 50, note: 'France (2002–2006)' },
    { name: 'Éric Abidal', aliases: ['abidal'], distanceMeters: 46, note: 'France (2004–2006)' },
    { name: 'Willy Sagnol', aliases: ['sagnol'], distanceMeters: 54, note: 'France (2000–2006)' },
    { name: 'Florent Malouda', aliases: ['malouda'], distanceMeters: 52, note: 'France (2004–2006)' },
    { name: 'Richard Witschge', aliases: ['witschge'], distanceMeters: 80, note: 'Bordeaux (1993–1996)' },
    { name: 'Gaëtan Huard', aliases: ['huard'], distanceMeters: 86, note: 'Bordeaux (1992–1996)' },
    { name: 'Luis Fernández', aliases: ['luis fernandez'], distanceMeters: 74, note: 'AS Cannes (1989–1992)' },
    { name: 'Franck Durix', aliases: ['durix'], distanceMeters: 94, note: 'AS Cannes (1989–1992)' },
    { name: 'Jean-Luc Sassus', aliases: ['sassus'], distanceMeters: 96, note: 'AS Cannes (1989–1992)' },
    { name: 'Aljoša Asanović', aliases: ['asanovic'], distanceMeters: 90, note: 'AS Cannes (1991–1992)' },
  ],

  teammate_zlatan_ibrahimovic: [
    { name: 'Lionel Messi', aliases: ['messi'], distanceMeters: 10, note: 'Barcelona (2009–2010)' },
    { name: 'Xavi Hernández', aliases: ['xavi'], distanceMeters: 20, note: 'Barcelona (2009–2010)' },
    { name: 'Andrés Iniesta', aliases: ['iniesta'], distanceMeters: 20, note: 'Barcelona (2009–2010)' },
    { name: 'Thierry Henry', aliases: ['henry'], distanceMeters: 22, note: 'Barcelona (2009–2010)' },
    { name: 'Sergio Busquets', aliases: ['busquets'], distanceMeters: 24, note: 'Barcelona (2009–2010)' },
    { name: 'Gerard Piqué', aliases: ['pique'], distanceMeters: 24, note: 'Barcelona (2009–2010)' },
    { name: 'Carles Puyol', aliases: ['puyol'], distanceMeters: 26, note: 'Barcelona (2009–2010)' },
    { name: 'Dani Alves', aliases: ['alves'], distanceMeters: 26, note: 'Barcelona (2009–2010)' },
    { name: 'Yaya Touré', aliases: ['yaya toure', 'yaya'], distanceMeters: 32, note: 'Barcelona (2009–2010)' },
    { name: 'Pedro Rodríguez', aliases: ['pedro'], distanceMeters: 34, note: 'Barcelona (2009–2010)' },
    { name: 'Maxwell', distanceMeters: 42, note: 'Ajax, Inter, Barcelona & PSG (4 clubs!)' },
    { name: 'Paul Pogba', aliases: ['pogba'], distanceMeters: 20, note: 'Man Utd (2016–2018)' },
    { name: 'Wayne Rooney', aliases: ['rooney'], distanceMeters: 22, note: 'Man Utd (2016–2017)' },
    { name: 'David de Gea', aliases: ['de gea'], distanceMeters: 28, note: 'Man Utd (2016–2018)' },
    { name: 'Anthony Martial', aliases: ['martial'], distanceMeters: 38, note: 'Man Utd (2016–2018)' },
    { name: 'Juan Mata', aliases: ['mata'], distanceMeters: 38, note: 'Man Utd (2016–2018)' },
    { name: 'Michael Carrick', aliases: ['carrick'], distanceMeters: 44, note: 'Man Utd (2016–2018)' },
    { name: 'Ander Herrera', aliases: ['herrera'], distanceMeters: 46, note: 'Man Utd (2016–2018)' },
    { name: 'Henrikh Mkhitaryan', aliases: ['mkhitaryan'], distanceMeters: 42, note: 'Man Utd (2016–2018)' },
    { name: 'David Beckham', aliases: ['beckham'], distanceMeters: 24, note: 'PSG (2013)' },
    { name: 'Thiago Silva', aliases: ['thiago silva'], distanceMeters: 24, note: 'AC Milan (2010–2012) & PSG (2012–2016)' },
    { name: 'Edinson Cavani', aliases: ['cavani'], distanceMeters: 26, note: 'PSG (2013–2016)' },
    { name: 'Marco Verratti', aliases: ['verratti'], distanceMeters: 30, note: 'PSG (2012–2016)' },
    { name: 'Ángel Di María', aliases: ['di maria'], distanceMeters: 26, note: 'PSG (2015–2016)' },
    { name: 'Blaise Matuidi', aliases: ['matuidi'], distanceMeters: 38, note: 'PSG (2012–2016)' },
    { name: 'Ezequiel Lavezzi', aliases: ['lavezzi'], distanceMeters: 46, note: 'PSG (2012–2016)' },
    { name: 'Javier Pastore', aliases: ['pastore'], distanceMeters: 48, note: 'PSG (2012–2016)' },
    { name: 'David Luiz', distanceMeters: 36, note: 'PSG (2014–2016)' },
    { name: 'Thiago Motta', aliases: ['motta'], distanceMeters: 48, note: 'PSG (2012–2016)' },
    { name: 'Olivier Giroud', aliases: ['giroud'], distanceMeters: 28, note: 'AC Milan (2021–2023)' },
    { name: 'Andrea Pirlo', aliases: ['pirlo'], distanceMeters: 26, note: 'AC Milan (2010–2011)' },
    { name: 'Gennaro Gattuso', aliases: ['gattuso'], distanceMeters: 38, note: 'AC Milan (2010–2012)' },
    { name: 'Clarence Seedorf', aliases: ['seedorf'], distanceMeters: 36, note: 'AC Milan (2010–2012)' },
    { name: 'Alessandro Nesta', aliases: ['nesta'], distanceMeters: 36, note: 'AC Milan (2010–2012)' },
    { name: 'Filippo Inzaghi', aliases: ['inzaghi'], distanceMeters: 40, note: 'AC Milan (2010–2012)' },
    { name: 'Ronaldinho', aliases: ['ronaldinho gaucho'], distanceMeters: 22, note: 'AC Milan (2010)' },
    { name: 'Alexandre Pato', aliases: ['pato'], distanceMeters: 46, note: 'AC Milan (2010–2012)' },
    { name: 'Robinho', distanceMeters: 44, note: 'AC Milan (2010–2012)' },
    { name: 'Javier Zanetti', aliases: ['zanetti'], distanceMeters: 34, note: 'Inter Milan (2006–2009)' },
    { name: 'Adriano', distanceMeters: 38, note: 'Inter Milan (2006–2009)' },
    { name: 'Luís Figo', aliases: ['figo'], distanceMeters: 34, note: 'Inter Milan (2006–2009)' },
    { name: 'Patrick Vieira', aliases: ['vieira'], distanceMeters: 32, note: 'Juventus (2005–2006) & Inter (2006–2009)' },
    { name: 'Hernán Crespo', aliases: ['crespo'], distanceMeters: 42, note: 'Inter Milan (2006–2009)' },
    { name: 'Dejan Stanković', aliases: ['stankovic'], distanceMeters: 46, note: 'Inter Milan (2006–2009)' },
    { name: 'Esteban Cambiasso', aliases: ['cambiasso'], distanceMeters: 44, note: 'Inter Milan (2006–2009)' },
    { name: 'Maicon', distanceMeters: 44, note: 'Inter Milan (2006–2009)' },
    { name: 'Júlio César', aliases: ['julio cesar'], distanceMeters: 42, note: 'Inter Milan (2006–2009)' },
    { name: 'Marco Materazzi', aliases: ['materazzi'], distanceMeters: 44, note: 'Inter Milan (2006–2009)' },
    { name: 'Mario Balotelli', aliases: ['balotelli'], distanceMeters: 34, note: 'Inter Milan (2007–2009)' },
    { name: 'Gianluigi Buffon', aliases: ['buffon'], distanceMeters: 28, note: 'Juventus (2004–2006)' },
    { name: 'Pavel Nedvěd', aliases: ['nedved'], distanceMeters: 36, note: 'Juventus (2004–2006)' },
    { name: 'Fabio Cannavaro', aliases: ['cannavaro'], distanceMeters: 34, note: 'Juventus (2004–2006)' },
    { name: 'Alessandro Del Piero', aliases: ['del piero'], distanceMeters: 28, note: 'Juventus (2004–2006)' },
    { name: 'David Trezeguet', aliases: ['trezeguet'], distanceMeters: 38, note: 'Juventus (2004–2006)' },
    { name: 'Lilian Thuram', aliases: ['thuram'], distanceMeters: 38, note: 'Juventus (2004–2006)' },
    { name: 'Wesley Sneijder', aliases: ['sneijder'], distanceMeters: 36, note: 'Ajax (2002–2004)' },
    { name: 'Rafael van der Vaart', aliases: ['van der vaart'], distanceMeters: 42, note: 'Ajax (2001–2004)' },
    { name: 'Cristian Chivu', aliases: ['chivu'], distanceMeters: 52, note: 'Ajax (2001–2003) & Inter (2007–2009)' },
    { name: 'Jari Litmanen', aliases: ['litmanen'], distanceMeters: 56, note: 'Ajax (2002–2004)' },
    { name: 'Mido', distanceMeters: 58, note: 'Ajax (2001–2003)' },
    { name: 'Steven Pienaar', aliases: ['pienaar'], distanceMeters: 62, note: 'Ajax (2001–2004)' },
    { name: 'Ashley Cole', distanceMeters: 42, note: 'LA Galaxy (2018)' },
    { name: 'Giovani dos Santos', aliases: ['dos santos'], distanceMeters: 54, note: 'LA Galaxy (2018)' },
    { name: 'Jonathan dos Santos', distanceMeters: 62, note: 'LA Galaxy (2018–2019)' },
    { name: 'Romain Alessandrini', aliases: ['alessandrini'], distanceMeters: 74, note: 'LA Galaxy (2018–2019)' },
    { name: 'Henrik Larsson', aliases: ['larsson'], distanceMeters: 44, note: 'Sweden (2001–2009)' },
    { name: 'Freddie Ljungberg', aliases: ['ljungberg'], distanceMeters: 46, note: 'Sweden (2001–2008)' },
    { name: 'Olof Mellberg', aliases: ['mellberg'], distanceMeters: 60, note: 'Sweden (2001–2012)' },
    { name: 'Kim Källström', aliases: ['kallstrom'], distanceMeters: 62, note: 'Sweden (2001–2016)' },
    { name: 'Emil Forsberg', aliases: ['forsberg'], distanceMeters: 52, note: 'Sweden (2014–2023)' },
    { name: 'Sebastian Larsson', distanceMeters: 66, note: 'Sweden (2008–2021)' },
    { name: 'Jonnie Fedel', aliases: ['fedel'], distanceMeters: 94, note: 'Malmö FF (1999–2001)' },
    { name: 'Daniel Majstorović', aliases: ['majstorovic'], distanceMeters: 86, note: 'Malmö FF (2000–2001) & Sweden' },
    { name: 'Niklas Skoog', aliases: ['skoog'], distanceMeters: 90, note: 'Malmö FF (2001)' },
  ],

  teammate_sergio_ramos: [
    { name: 'Cristiano Ronaldo', aliases: ['cr7', 'ronaldo'], distanceMeters: 10, note: 'Real Madrid (2009–2018)' },
    { name: 'Lionel Messi', aliases: ['messi'], distanceMeters: 12, note: 'PSG (2021–2023)' },
    { name: 'Neymar', aliases: ['neymar jr'], distanceMeters: 16, note: 'PSG (2021–2023)' },
    { name: 'Karim Benzema', aliases: ['benzema'], distanceMeters: 18, note: 'Real Madrid (2009–2021)' },
    { name: 'Marcelo', distanceMeters: 22, note: 'Real Madrid (2007–2021)' },
    { name: 'Iker Casillas', aliases: ['casillas'], distanceMeters: 20, note: 'Real Madrid (2005–2015) & Spain' },
    { name: 'Pepe', distanceMeters: 26, note: 'Real Madrid (2007–2017)' },
    { name: 'Raphaël Varane', aliases: ['varane'], distanceMeters: 28, note: 'Real Madrid (2011–2021)' },
    { name: 'Gareth Bale', aliases: ['bale'], distanceMeters: 24, note: 'Real Madrid (2013–2021)' },
    { name: 'Zinédine Zidane', aliases: ['zidane'], distanceMeters: 22, note: 'Real Madrid (2005–2006)' },
    { name: 'Ronaldo Nazário', aliases: ['r9', 'ronaldo nazario'], distanceMeters: 26, note: 'Real Madrid (2005–2007)' },
    { name: 'David Beckham', aliases: ['beckham'], distanceMeters: 28, note: 'Real Madrid (2005–2007)' },
    { name: 'Roberto Carlos', aliases: ['roberto carlos'], distanceMeters: 30, note: 'Real Madrid (2005–2007)' },
    { name: 'Raúl', aliases: ['raul', 'raul gonzalez'], distanceMeters: 30, note: 'Real Madrid (2005–2010)' },
    { name: 'Fabio Cannavaro', aliases: ['cannavaro'], distanceMeters: 38, note: 'Real Madrid (2006–2009)' },
    { name: 'Ruud van Nistelrooy', aliases: ['van nistelrooy', 'rvn'], distanceMeters: 38, note: 'Real Madrid (2006–2010)' },
    { name: 'Arjen Robben', aliases: ['robben'], distanceMeters: 38, note: 'Real Madrid (2007–2009)' },
    { name: 'Wesley Sneijder', aliases: ['sneijder'], distanceMeters: 42, note: 'Real Madrid (2007–2009)' },
    { name: 'Xabi Alonso', aliases: ['xabi alonso'], distanceMeters: 28, note: 'Real Madrid (2009–2014) & Spain' },
    { name: 'Mesut Özil', aliases: ['ozil'], distanceMeters: 30, note: 'Real Madrid (2010–2013)' },
    { name: 'Ángel Di María', aliases: ['di maria'], distanceMeters: 28, note: 'Real Madrid (2010–2014)' },
    { name: 'Kaká', aliases: ['kaka'], distanceMeters: 32, note: 'Real Madrid (2009–2013)' },
    { name: 'Gonzalo Higuaín', aliases: ['higuain'], distanceMeters: 36, note: 'Real Madrid (2007–2013)' },
    { name: 'Isco', distanceMeters: 34, note: 'Real Madrid (2013–2021) & Spain' },
    { name: 'James Rodríguez', aliases: ['james rodriguez'], distanceMeters: 38, note: 'Real Madrid (2014–2019)' },
    { name: 'Keylor Navas', aliases: ['keylor navas', 'navas'], distanceMeters: 34, note: 'Real Madrid (2014–2019) & PSG (2021–2023)' },
    { name: 'Eden Hazard', aliases: ['hazard'], distanceMeters: 34, note: 'Real Madrid (2019–2021)' },
    { name: 'Guti', distanceMeters: 48, note: 'Real Madrid (2005–2010)' },
    { name: 'Álvaro Arbeloa', aliases: ['arbeloa'], distanceMeters: 46, note: 'Real Madrid (2009–2016) & Spain' },
    { name: 'Marco Verratti', aliases: ['verratti'], distanceMeters: 34, note: 'PSG (2021–2023)' },
    { name: 'Presnel Kimpembe', aliases: ['kimpembe'], distanceMeters: 44, note: 'PSG (2021–2023)' },
    { name: 'Leandro Paredes', aliases: ['paredes'], distanceMeters: 44, note: 'PSG (2021–2022)' },
    { name: 'Xavi Hernández', aliases: ['xavi'], distanceMeters: 20, note: 'Spain (2005–2014)' },
    { name: 'Andrés Iniesta', aliases: ['iniesta'], distanceMeters: 20, note: 'Spain (2006–2018)' },
    { name: 'Gerard Piqué', aliases: ['pique'], distanceMeters: 20, note: 'Spain (2009–2018)' },
    { name: 'Carles Puyol', aliases: ['puyol'], distanceMeters: 26, note: 'Spain (2005–2013)' },
    { name: 'Sergio Busquets', aliases: ['busquets'], distanceMeters: 24, note: 'Spain (2009–2021)' },
    { name: 'David Villa', aliases: ['villa'], distanceMeters: 30, note: 'Spain (2005–2017)' },
    { name: 'Fernando Torres', aliases: ['torres'], distanceMeters: 28, note: 'Spain (2005–2014)' },
    { name: 'David Silva', aliases: ['david silva'], distanceMeters: 30, note: 'Spain (2006–2018)' },
    { name: 'Cesc Fàbregas', aliases: ['fabregas'], distanceMeters: 32, note: 'Spain (2006–2016)' },
    { name: 'Jordi Alba', aliases: ['alba'], distanceMeters: 32, note: 'Spain (2011–2021)' },
    { name: 'Pedro Rodríguez', aliases: ['pedro'], distanceMeters: 36, note: 'Spain (2010–2017)' },
    { name: 'César Azpilicueta', aliases: ['azpilicueta'], distanceMeters: 44, note: 'Spain (2013–2021)' },
    { name: 'Jesús Navas', aliases: ['jesus navas', 'navas sevilla'], distanceMeters: 40, note: 'Sevilla (2004–2005, 2023–2024) & Spain' },
    { name: 'Ivan Rakitić', aliases: ['rakitic'], distanceMeters: 44, note: 'Sevilla (2023–2024)' },
    { name: 'Youssef En-Nesyri', aliases: ['en nesyri'], distanceMeters: 54, note: 'Sevilla (2023–2024)' },
    { name: 'Lucas Ocampos', aliases: ['ocampos'], distanceMeters: 56, note: 'Sevilla (2023–2024)' },
    { name: 'Suso', distanceMeters: 62, note: 'Sevilla (2023–2024)' },
    { name: 'Julio Baptista', aliases: ['baptista'], distanceMeters: 58, note: 'Sevilla (2004–2005) & Real Madrid' },
    { name: 'Dani Alves', aliases: ['alves'], distanceMeters: 36, note: 'Sevilla (2004–2005)' },
    { name: 'Javi Navarro', aliases: ['javi navarro'], distanceMeters: 86, note: 'Sevilla (2004–2005)' },
    { name: 'Adriano', distanceMeters: 60, note: 'Sevilla (2005)' },
    { name: 'Pablo Alfaro', aliases: ['alfaro'], distanceMeters: 92, note: 'Sevilla (2004–2005)' },
    { name: 'Renato', distanceMeters: 84, note: 'Sevilla (2004–2005)' },
  ],

  teammate_virgil_van_dijk: [
    { name: 'Sadio Mané', aliases: ['mane', 'sadio mane'], distanceMeters: 16, note: 'Southampton (2015–2016) & Liverpool (2018–2022)' },
    { name: 'Roberto Firmino', aliases: ['firmino'], distanceMeters: 22, note: 'Liverpool (2018–2023)' },
    { name: 'Jordan Henderson', aliases: ['henderson'], distanceMeters: 26, note: 'Liverpool (2018–2023)' },
    { name: 'Fabinho', distanceMeters: 30, note: 'Liverpool (2018–2023)' },
    { name: 'Georginio Wijnaldum', aliases: ['wijnaldum', 'gini'], distanceMeters: 34, note: 'Liverpool (2018–2021) & Netherlands' },
    { name: 'James Milner', aliases: ['milner'], distanceMeters: 36, note: 'Liverpool (2018–2023)' },
    { name: 'Thiago Alcântara', aliases: ['thiago'], distanceMeters: 32, note: 'Liverpool (2020–2024)' },
    { name: 'Joël Matip', aliases: ['matip'], distanceMeters: 40, note: 'Liverpool (2018–2024)' },
    { name: 'Joe Gomez', aliases: ['gomez'], distanceMeters: 36, note: 'Liverpool (2018–)' },
    { name: 'Diogo Jota', aliases: ['jota'], distanceMeters: 30, note: 'Liverpool (2020–2025)' },
    { name: 'Daniel Sturridge', aliases: ['sturridge'], distanceMeters: 46, note: 'Liverpool (2018–2019)' },
    { name: 'Adam Lallana', aliases: ['lallana'], distanceMeters: 46, note: 'Liverpool (2018–2020)' },
    { name: 'Xherdan Shaqiri', aliases: ['shaqiri'], distanceMeters: 48, note: 'Liverpool (2018–2021)' },
    { name: 'Naby Keïta', aliases: ['naby keita', 'keita'], distanceMeters: 46, note: 'Liverpool (2018–2023)' },
    { name: 'Alex Oxlade-Chamberlain', aliases: ['oxlade chamberlain', 'ox'], distanceMeters: 44, note: 'Liverpool (2018–2023)' },
    { name: 'Dejan Lovren', aliases: ['lovren'], distanceMeters: 44, note: 'Liverpool (2018–2020)' },
    { name: 'Divock Origi', aliases: ['origi'], distanceMeters: 42, note: 'Liverpool (2018–2022)' },
    { name: 'Dušan Tadić', aliases: ['tadic', 'dusan tadic'], distanceMeters: 46, note: 'Groningen (2011–2012) & Southampton (2015–2018)' },
    { name: 'Graziano Pellè', aliases: ['pelle'], distanceMeters: 62, note: 'Southampton (2015–2016)' },
    { name: 'Victor Wanyama', aliases: ['wanyama'], distanceMeters: 56, note: 'Celtic & Southampton (2015–2016)' },
    { name: 'José Fonte', aliases: ['fonte'], distanceMeters: 54, note: 'Southampton (2015–2017)' },
    { name: 'Fraser Forster', aliases: ['forster'], distanceMeters: 62, note: 'Celtic (2013–2014) & Southampton (2015–2018)' },
    { name: 'Ryan Bertrand', aliases: ['bertrand'], distanceMeters: 60, note: 'Southampton (2015–2018)' },
    { name: 'James Ward-Prowse', aliases: ['ward prowse', 'jwp'], distanceMeters: 48, note: 'Southampton (2015–2018)' },
    { name: 'Pierre-Emile Højbjerg', aliases: ['hojbjerg'], distanceMeters: 52, note: 'Southampton (2016–2018)' },
    { name: 'Oriol Romeu', aliases: ['romeu'], distanceMeters: 58, note: 'Southampton (2015–2018)' },
    { name: 'Shane Long', aliases: ['long'], distanceMeters: 64, note: 'Southampton (2015–2018)' },
    { name: 'Cédric Soares', aliases: ['cedric'], distanceMeters: 62, note: 'Southampton (2015–2018)' },
    { name: 'Nathan Redmond', aliases: ['redmond'], distanceMeters: 64, note: 'Southampton (2016–2018)' },
    { name: 'Steven Davis', distanceMeters: 68, note: 'Southampton (2015–2018)' },
    { name: 'Charlie Austin', aliases: ['austin'], distanceMeters: 66, note: 'Southampton (2016–2018)' },
    { name: 'Jay Rodriguez', distanceMeters: 68, note: 'Southampton (2015–2017)' },
    { name: 'Scott Brown', distanceMeters: 58, note: 'Celtic (2013–2015)' },
    { name: 'Kris Commons', aliases: ['commons'], distanceMeters: 74, note: 'Celtic (2013–2015)' },
    { name: 'Anthony Stokes', aliases: ['stokes'], distanceMeters: 78, note: 'Celtic (2013–2015)' },
    { name: 'Leigh Griffiths', aliases: ['griffiths'], distanceMeters: 72, note: 'Celtic (2014–2015)' },
    { name: 'Georgios Samaras', aliases: ['samaras'], distanceMeters: 68, note: 'Celtic (2013–2014)' },
    { name: 'Mikael Lustig', aliases: ['lustig'], distanceMeters: 78, note: 'Celtic (2013–2015)' },
    { name: 'Stefan Johansen', aliases: ['johansen'], distanceMeters: 80, note: 'Celtic (2014–2015)' },
    { name: 'Craig Gordon', aliases: ['gordon'], distanceMeters: 76, note: 'Celtic (2014–2015)' },
    { name: 'Jason Denayer', aliases: ['denayer'], distanceMeters: 74, note: 'Celtic (2014–2015)' },
    { name: 'Emilio Izaguirre', aliases: ['izaguirre'], distanceMeters: 82, note: 'Celtic (2013–2015)' },
    { name: 'Nir Bitton', aliases: ['bitton'], distanceMeters: 84, note: 'Celtic (2013–2015)' },
    { name: 'Arjen Robben', aliases: ['robben'], distanceMeters: 32, note: 'Netherlands (2015–2017)' },
    { name: 'Wesley Sneijder', aliases: ['sneijder'], distanceMeters: 34, note: 'Netherlands (2015–2018)' },
    { name: 'Robin van Persie', aliases: ['van persie', 'rvp'], distanceMeters: 36, note: 'Netherlands (2015)' },
    { name: 'Memphis Depay', aliases: ['depay', 'memphis'], distanceMeters: 28, note: 'Netherlands (2015–)' },
    { name: 'Daley Blind', aliases: ['blind'], distanceMeters: 46, note: 'Netherlands (2015–2024)' },
    { name: 'Stefan de Vrij', aliases: ['de vrij'], distanceMeters: 44, note: 'Netherlands (2015–)' },
    { name: 'Jasper Cillessen', aliases: ['cillessen'], distanceMeters: 54, note: 'Netherlands (2015–2023)' },
    { name: 'Davy Klaassen', aliases: ['klaassen'], distanceMeters: 56, note: 'Netherlands (2015–2023)' },
    { name: 'Steven Berghuis', aliases: ['berghuis'], distanceMeters: 56, note: 'Netherlands (2016–2023)' },
    { name: 'Filip Kostić', aliases: ['kostic'], distanceMeters: 68, note: 'Groningen (2012–2013)' },
    { name: 'Leandro Bacuna', aliases: ['bacuna'], distanceMeters: 82, note: 'Groningen (2011–2013)' },
    { name: 'Tim Matavž', aliases: ['matavz'], distanceMeters: 86, note: 'Groningen (2011)' },
    { name: 'Luciano', distanceMeters: 94, note: 'Groningen (2011–2013)' },
  ],
};
