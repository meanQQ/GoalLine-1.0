import {
  CURATED_CAREER_TRAIL,
  CURATED_CLUB_TRAIL,
  CURATED_RARE_CALL,
} from './curatedPool';
import { SHARED_PLAYERS_POOL } from './players';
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
