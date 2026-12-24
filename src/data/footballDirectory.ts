import {
  CURATED_CAREER_TRAIL,
  CURATED_CLUB_TRAIL,
  CURATED_RARE_CALL,
} from './curatedPool';
import { SHARED_PLAYERS_POOL } from './players';
import {
  getCombinedSearchablePlayersPool,
  normalizePlayerSearchText,
} from '../services/playersData';
import type {
  CareerTrailQuestion,
  ClubTrailQuestion,
  RareCallQuestion,
} from '../types/game';
import type { AnswerCandidateEntity } from '../utils/instantGrader';

const BASE_PLAYER_NAMES = [
  'Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappe', 'Erling Haaland', 'Neymar',
  'Kevin De Bruyne', 'Mohamed Salah', 'Virgil van Dijk', 'Bukayo Saka', 'Jude Bellingham',
  'Vinicius Junior', 'Lamine Yamal', 'Harry Kane', 'Robert Lewandowski', 'Antoine Griezmann',
  'Sergio Ramos', 'Sergio Busquets', 'Andres Iniesta', 'Xavi Hernandez', 'Carles Puyol',
  'Iker Casillas', 'Gianluigi Buffon', 'Manuel Neuer', 'Thibaut Courtois', 'Alisson Becker',
  'Ederson', 'Jan Oblak', 'David de Gea', 'Oliver Kahn', 'Peter Schmeichel',
  'Wayne Rooney', 'Frank Lampard', 'Paul Scholes', 'Ryan Giggs', 'Rio Ferdinand',
  'John Terry', 'Alan Shearer', 'Eric Cantona', 'David Beckham', 'Dennis Bergkamp',
  'Patrick Vieira', 'Thierry Henry', 'Robert Pires', 'Sol Campbell', 'Roy Keane',
  'Didier Drogba', 'Eden Hazard', "N'Golo Kante", 'Sergio Aguero', 'David Silva',
  'Yaya Toure', 'Vincent Kompany', 'Gareth Bale', 'Marcelo', 'Dani Carvajal',
  'Casemiro', 'Federico Valverde', 'Bruno Fernandes', 'Bernardo Silva', 'Ruben Dias',
  'Declan Rice', 'Martin Odegaard', 'Phil Foden', 'Cole Palmer', 'Marcus Rashford',
  'Jamie Vardy', 'Riyad Mahrez', 'Sadio Mane', 'Roberto Firmino', 'Trent Alexander-Arnold',
  'Andy Robertson', 'Alexis Sanchez', 'Mesut Ozil', 'Robin van Persie', 'Arjen Robben',
  'Franck Ribery', 'Philipp Lahm', 'Bastian Schweinsteiger', 'Miroslav Klose',
  'Thomas Muller', 'Toni Kroos', 'Joshua Kimmich', 'Marco Reus', 'Mats Hummels',
  'Ilkay Gundogan', 'Ruud van Nistelrooy', 'Wesley Sneijder', 'Rafael van der Vaart',
  'Alessandro Del Piero', 'Francesco Totti', 'Paolo Maldini', 'Alessandro Nesta',
  'Franco Baresi', 'Andrea Pirlo', 'Gennaro Gattuso', 'Filippo Inzaghi', 'Gianluigi Donnarumma',
  'Giorgio Chiellini', 'Ciro Immobile', 'Lautaro Martinez', 'Julian Alvarez', 'Angel Di Maria',
  'Diego Maradona', 'Pele', 'Johan Cruyff', 'Franz Beckenbauer', 'Michel Platini',
  'Eusebio', 'Ferenc Puskas', 'Lev Yashin', 'Cafu', 'Roberto Carlos',
  'Rivaldo', 'Romario', 'Zico', 'Socrates', 'Marcelo Salas',
  'Gabriel Batistuta', 'Juan Roman Riquelme', 'Carlos Tevez', 'Gonzalo Higuain',
  'Luis Suarez', 'Edinson Cavani', 'Diego Forlan', 'Radamel Falcao', 'James Rodriguez',
  'Alexis Mac Allister', 'Enzo Fernandez', 'Pedri', 'Gavi', 'Rodri',
  'Dani Olmo', 'Nico Williams', 'Rafael Leao', 'Victor Osimhen', 'Khvicha Kvaratskhelia',
  'Ousmane Dembele', 'Son Heung-min', 'Luka Modric', 'Xabi Alonso', 'Cesc Fabregas',
  "Samuel Eto'o", 'Clarence Seedorf', 'Zinedine Zidane', 'Ronaldinho', 'Kaka',
  'Nemanja Vidic', 'Ashley Cole', 'Javier Zanetti', 'Gerard Pique', 'Fabio Cannavaro',
  'Dani Alves', 'Petr Cech', 'Edwin van der Sar', 'Karim Benzema', 'Raul Gonzalez',
  'David Villa', 'Fernando Torres', 'Pavel Nedved', 'Hristo Stoichkov', 'George Weah',
  'Marco van Basten', 'Roberto Baggio', 'Jay-Jay Okocha', 'Gheorghe Hagi', 'Davor Suker',
  'Gaizka Mendieta', 'Claude Makelele', 'Lilian Thuram', 'Henrik Larsson', 'Ademola Lookman',
];

const BASE_CLUB_ENTRIES: AnswerCandidateEntity[] = [
  { name: 'Arsenal', aliases: ['arsenal fc', 'the gunners'] },
  { name: 'Aston Villa', aliases: ['villa'] },
  { name: 'Atletico Madrid', aliases: ['atletico', 'atleti'] },
  { name: 'Bayern Munich', aliases: ['bayern', 'fc bayern'] },
  { name: 'Benfica', aliases: ['sl benfica'] },
  { name: 'Borussia Dortmund', aliases: ['dortmund', 'bvb'] },
  { name: 'Celtic', aliases: ['celtic fc'] },
  { name: 'Chelsea', aliases: ['chelsea fc'] },
  { name: 'Crystal Palace', aliases: ['palace'] },
  { name: 'Everton', aliases: ['everton fc'] },
  { name: 'FC Porto', aliases: ['porto'] },
  { name: 'Feyenoord' },
  { name: 'Fiorentina' },
  { name: 'Inter Milan', aliases: ['inter', 'internazionale'] },
  { name: 'Juventus', aliases: ['juve'] },
  { name: 'Lazio' },
  { name: 'Leeds United', aliases: ['leeds'] },
  { name: 'Leicester City', aliases: ['leicester'] },
  { name: 'Liverpool', aliases: ['liverpool fc', 'lfc'] },
  { name: 'Manchester City', aliases: ['man city'] },
  { name: 'Manchester United', aliases: ['man utd', 'man united'] },
  { name: 'Marseille', aliases: ['olympique marseille', 'om'] },
  { name: 'AC Milan', aliases: ['milan'] },
  { name: 'Monaco', aliases: ['as monaco'] },
  { name: 'Napoli', aliases: ['ssc napoli'] },
  { name: 'Newcastle United', aliases: ['newcastle'] },
  { name: 'Nottingham Forest', aliases: ['forest'] },
  { name: 'Paris Saint-Germain', aliases: ['psg', 'paris sg'] },
  { name: 'PSV Eindhoven', aliases: ['psv'] },
  { name: 'Rangers' },
  { name: 'Real Madrid', aliases: ['real'] },
  { name: 'Real Sociedad', aliases: ['sociedad'] },
  { name: 'Roma', aliases: ['as roma'] },
  { name: 'Sevilla', aliases: ['sevilla fc'] },
  { name: 'Sporting CP', aliases: ['sporting lisbon'] },
  { name: 'Tottenham Hotspur', aliases: ['tottenham', 'spurs'] },
  { name: 'Valencia' },
  { name: 'West Ham United', aliases: ['west ham'] },
  { name: 'Ajax', aliases: ['afc ajax'] },
  { name: 'Barcelona', aliases: ['barca', 'fc barcelona'] },
  { name: 'Bayer Leverkusen', aliases: ['leverkusen'] },
  { name: 'RB Leipzig', aliases: ['leipzig'] },
  { name: 'Athletic Club', aliases: ['athletic bilbao'] },
  { name: 'Villarreal' },
  { name: 'Lyon', aliases: ['olympique lyonnais'] },
  { name: 'Brighton', aliases: ['brighton and hove albion'] },
  { name: 'Wolverhampton Wanderers', aliases: ['wolves'] },
  { name: 'Galatasaray' },
  { name: 'Fenerbahce' },
  { name: 'Boca Juniors' },
  { name: 'River Plate' },
  { name: 'Flamengo' },
  { name: 'Santos' },
  { name: 'Sao Paulo' },
  { name: 'Inter Miami' },
];

const BASE_NATION_NAMES = [
  'Argentina', 'Belgium', 'Brazil', 'Colombia', 'Croatia',
  'Denmark', 'England', 'France', 'Germany', 'Italy',
  'Netherlands', 'Portugal', 'Spain', 'Uruguay', 'Scotland',
];

function mergeCandidateEntities(
  sources: AnswerCandidateEntity[],
): AnswerCandidateEntity[] {
  const map = new Map<string, AnswerCandidateEntity>();
  for (const src of sources) {
    const trimmed = src.name.trim();
    const key = trimmed.toLowerCase();
    if (!key) continue;
    const existing = map.get(key);
    if (existing) {
      const merged = new Set([...(existing.aliases ?? []), ...(src.aliases ?? [])]);
      existing.aliases = Array.from(merged);
    } else {
      map.set(key, {
        name: trimmed,
        aliases: src.aliases ? [...src.aliases] : [],
      });
    }
  }
  return Array.from(map.values());
}

/**
 * Full club entity dictionary across Club Trail bank + global club directory
 * (ensures Club Trail typo suggestions never leak whether a suggested club is the target).
 */
export function getClubEntityDictionary(
  activeQuestion?: ClubTrailQuestion,
): AnswerCandidateEntity[] {
  const sharedClubs: AnswerCandidateEntity[] = Array.from(
    new Set(
      SHARED_PLAYERS_POOL.map((p) => p.team).filter(
        (team) => Boolean(team) && team !== 'Free Agent',
      ),
    ),
  ).map((name) => ({ name }));

  const sources: AnswerCandidateEntity[] = [
    ...CURATED_CLUB_TRAIL.map((q) => ({
      name: q.answer,
      aliases: q.acceptedAliases,
    })),
    ...BASE_CLUB_ENTRIES,
    ...sharedClubs,
  ];
  if (activeQuestion) {
    sources.unshift({
      name: activeQuestion.answer,
      aliases: activeQuestion.acceptedAliases,
    });
  }
  return mergeCandidateEntities(sources);
}

/**
 * Full player entity dictionary across Career Trail bank + shared 2026-27 player pool
 * + global player directory (ensures Career Trail typo suggestions never spoil targets).
 */
export function getPlayerEntityDictionary(
  activeQuestion?: CareerTrailQuestion,
): AnswerCandidateEntity[] {
  const sources: AnswerCandidateEntity[] = [
    ...CURATED_CAREER_TRAIL.map((q) => ({
      name: q.answer,
      aliases: q.acceptedAliases,
    })),
    ...SHARED_PLAYERS_POOL.map((p) => ({
      name: p.name,
      aliases: p.aliases,
    })),
    ...BASE_PLAYER_NAMES.map((name) => ({ name })),
  ];
  if (activeQuestion) {
    sources.unshift({
      name: activeQuestion.answer,
      aliases: activeQuestion.acceptedAliases,
    });
  }
  return mergeCandidateEntities(sources);
}

export function buildAutocompleteDirectory(activeQuestion?: RareCallQuestion): string[] {
  const seen = new Set<string>();
  const combined: string[] = [];

  const add = (name: string) => {
    const key = name.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    combined.push(name.trim());
  };

  if (activeQuestion) {
    for (const ans of activeQuestion.validAnswers) {
      add(ans.name);
    }
  }
  for (const q of CURATED_RARE_CALL) {
    for (const ans of q.validAnswers) {
      add(ans.name);
    }
  }
  for (const player of SHARED_PLAYERS_POOL) {
    add(player.name);
    if (player.team && player.team !== 'Free Agent') {
      add(player.team);
    }
    if (player.country) {
      add(player.country);
    }
  }
  for (const name of BASE_PLAYER_NAMES) {
    add(name);
  }
  for (const club of BASE_CLUB_ENTRIES) {
    add(club.name);
  }
  for (const nation of BASE_NATION_NAMES) {
    add(nation);
  }

  return combined.sort((a, b) => a.localeCompare(b));
}

export interface RareCallAutocompleteOption {
  id: string;
  name: string;
  kind: 'player' | 'club' | 'country';
  meta?: string;
}

interface RareCallSearchIndexEntry extends RareCallAutocompleteOption {
  identityTerms: string[];
  clubTerms: string[];
}

let cachedStaticDirectoryEntries: RareCallSearchIndexEntry[] | null = null;

function buildStaticRareCallEntries(): RareCallSearchIndexEntry[] {
  if (cachedStaticDirectoryEntries) return cachedStaticDirectoryEntries;

  const entries: RareCallSearchIndexEntry[] = [];
  const seenKeys = new Set<string>();

  const pushEntry = (
    name: string,
    kind: 'player' | 'club' | 'country',
    aliases: string[] = [],
    meta?: string,
  ) => {
    const cleanName = name.trim();
    const norm = normalizePlayerSearchText(cleanName);
    if (!norm || seenKeys.has(norm)) return;
    seenKeys.add(norm);
    const terms = new Set<string>([norm, norm.replace(/[-_]+/g, ' ').trim()]);
    for (const alias of aliases) {
      const a = normalizePlayerSearchText(alias);
      if (a) {
        terms.add(a);
        const spaced = a.replace(/[-_]+/g, ' ').trim();
        if (spaced) terms.add(spaced);
      }
    }
    entries.push({
      id: `${kind}:${norm}`,
      name: cleanName,
      kind,
      meta,
      identityTerms: Array.from(terms).filter(Boolean),
      clubTerms: [],
    });
  };

  for (const name of BASE_PLAYER_NAMES) {
    pushEntry(name, 'player');
  }
  for (const club of BASE_CLUB_ENTRIES) {
    pushEntry(club.name, 'club', club.aliases ?? [], 'Club');
  }
  for (const nation of BASE_NATION_NAMES) {
    pushEntry(nation, 'country', [], 'Country');
  }

  // Global bank across ALL prompts (never scoped to activeQuestion, so valid answers are never spoiled).
  for (const q of CURATED_RARE_CALL) {
    const fallbackKind: 'player' | 'club' | 'country' =
      /club|team|stadium/i.test(q.topic) && !/player/i.test(q.topic)
        ? 'club'
        : /country|nation/i.test(q.topic) && !/player/i.test(q.topic)
          ? 'country'
          : 'player';
    for (const ans of q.validAnswers) {
      pushEntry(ans.name, fallbackKind, ans.aliases ?? []);
    }
  }

  cachedStaticDirectoryEntries = entries;
  return entries;
}

/**
 * Searches footballers from the live/cached Supabase `public.players` + `SHARED_PLAYERS_POOL`
 * union alongside classic players, clubs, and nations across the global directory.
 * Never biases toward the active round's answer list so valid picks are not leaked.
 */
export function searchRareCallEntities(
  rawQuery: string,
  options?: {
    limit?: number;
    allowlistCandidates?: Array<{ name: string; aliases?: string[]; note?: string }>;
  },
): RareCallAutocompleteOption[] {
  const normQuery = normalizePlayerSearchText(rawQuery);
  if (!normQuery) return [];

  const limit = Math.max(1, options?.limit ?? 8);
  const querySpaced = normQuery.replace(/[-_]+/g, ' ').trim();
  const tokens = querySpaced.split(/\s+/).filter(Boolean);

  const byKey = new Map<string, RareCallSearchIndexEntry>();

  // 1) Prefer rich Supabase public.players + SHARED_PLAYERS_POOL entries first
  const activePool = getCombinedSearchablePlayersPool();
  for (const player of activePool) {
    const cleanName = player.name.trim();
    const norm = normalizePlayerSearchText(cleanName);
    if (!norm) continue;
    const identitySet = new Set<string>();
    for (const rawTerm of [
      cleanName,
      player.slug ?? '',
      player.id,
      ...(Array.isArray(player.aliases) ? player.aliases : []),
    ]) {
      const cleaned = normalizePlayerSearchText(rawTerm);
      if (!cleaned) continue;
      identitySet.add(cleaned);
      const spaced = cleaned.replace(/[-_]+/g, ' ').trim();
      if (spaced) identitySet.add(spaced);
    }

    const clubTerms: string[] = [];
    if (player.team && player.team !== 'Free Agent') {
      const ct = normalizePlayerSearchText(player.team);
      if (ct) clubTerms.push(ct);
    }
    const metaParts = [player.team, player.country].filter(Boolean);
    byKey.set(norm, {
      id: `player:${player.id}`,
      name: cleanName,
      kind: 'player',
      meta: metaParts.length > 0 ? metaParts.join(' · ') : undefined,
      identityTerms: Array.from(identitySet),
      clubTerms,
    });
  }

  // 2) Merge client-side metadata allowlist entries (e.g. Dro / Ferran Torres on Barcelona & PSG prompts)
  // so they always appear in the dropdown with full aliases even if public.players only lists one club.
  for (const allow of options?.allowlistCandidates ?? []) {
    const cleanName = allow.name.trim();
    const norm = normalizePlayerSearchText(cleanName);
    if (!norm) continue;
    const extraTerms = new Set<string>();
    for (const rawTerm of [cleanName, ...(Array.isArray(allow.aliases) ? allow.aliases : [])]) {
      const cleaned = normalizePlayerSearchText(rawTerm);
      if (!cleaned) continue;
      extraTerms.add(cleaned);
      const spaced = cleaned.replace(/[-_]+/g, ' ').trim();
      if (spaced) extraTerms.add(spaced);
    }
    const existing = byKey.get(norm);
    if (existing) {
      existing.identityTerms = Array.from(new Set([...existing.identityTerms, ...extraTerms]));
      if (allow.note) {
        existing.meta = allow.note;
      }
    } else {
      byKey.set(norm, {
        id: `allowlist:${norm}`,
        name: cleanName,
        kind: 'player',
        meta: allow.note,
        identityTerms: Array.from(extraTerms),
        clubTerms: allow.note ? [normalizePlayerSearchText(allow.note)] : [],
      });
    }
  }

  // 3) Add static classic players, clubs, and nations (without overwriting richer pool entries)
  for (const entry of buildStaticRareCallEntries()) {
    const norm = normalizePlayerSearchText(entry.name);
    if (!byKey.has(norm)) {
      byKey.set(norm, entry);
    } else if (entry.identityTerms.length > 0) {
      const existing = byKey.get(norm)!;
      const merged = new Set([...existing.identityTerms, ...entry.identityTerms]);
      existing.identityTerms = Array.from(merged);
    }
  }

  const scored: Array<{ entry: RareCallSearchIndexEntry; score: number }> = [];

  for (const entry of byKey.values()) {
    const haystack = [...entry.identityTerms, ...entry.clubTerms].join(' ');
    if (!haystack) continue;
    if (tokens.length > 1 && !tokens.every((tok) => haystack.includes(tok))) {
      continue;
    }

    let bestScore = Infinity;

    for (const term of entry.identityTerms) {
      if (term === normQuery || term === querySpaced) {
        bestScore = Math.min(bestScore, 0);
      } else if (term.startsWith(normQuery) || term.startsWith(querySpaced)) {
        bestScore = Math.min(bestScore, 1);
      } else if (term.split(/[\s-_]+/).some((w) => w.startsWith(querySpaced))) {
        bestScore = Math.min(bestScore, 2);
      } else if (term.includes(normQuery) || term.includes(querySpaced)) {
        bestScore = Math.min(bestScore, 3);
      }
    }

    if (entry.kind === 'player') {
      for (const club of entry.clubTerms) {
        if (club === normQuery || club === querySpaced) {
          bestScore = Math.min(bestScore, 5);
        } else if (club.startsWith(querySpaced)) {
          bestScore = Math.min(bestScore, 6);
        } else if (club.includes(querySpaced)) {
          bestScore = Math.min(bestScore, 7);
        }
      }
    }

    if (!Number.isFinite(bestScore) && tokens.length > 1) {
      bestScore = 8;
    }

    if (Number.isFinite(bestScore)) {
      // Tie-break slightly in favor of players from the live pool when scores are equal
      const poolBonus = entry.kind === 'player' && entry.meta ? -0.1 : 0;
      scored.push({ entry, score: bestScore + poolBonus });
    }
  }

  return scored
    .sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map(({ entry }) => ({
      id: entry.id,
      name: entry.name,
      kind: entry.kind,
      meta: entry.meta,
    }));
}
