import { RARE_CALL_ENTRIES_PART_1 } from '../src/data/rareCallBankPart1';
import { RARE_CALL_ENTRIES_PART_2 } from '../src/data/rareCallBankPart2';
import { RARE_CALL_ENTRIES_PART_3 } from '../src/data/rareCallBankPart3';
import { RARE_CALL_RULE_ENTRIES } from '../src/data/rareCallRuleBank';
import { RARE_CALL_TEAMMATE_ENTRIES } from '../src/data/rareCallTeammateBank';
import type { CompactRarePromptInput } from '../src/data/rareCallTypes';
import { SHARED_PLAYERS_POOL } from '../src/data/players';

const ALL_RARE_PROMPTS: CompactRarePromptInput[] = [
  ...RARE_CALL_ENTRIES_PART_1,
  ...RARE_CALL_ENTRIES_PART_2,
  ...RARE_CALL_ENTRIES_PART_3,
  ...RARE_CALL_RULE_ENTRIES,
  ...RARE_CALL_TEAMMATE_ENTRIES,
];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

interface Issue {
  severity: 'error' | 'warn';
  scope: string;
  message: string;
}

const issues: Issue[] = [];
const seenIds = new Set<string>();
const range2025_2026Pools: Array<{
  id: string;
  topic: string;
  count: number;
  range: string;
  has2025InAnswers: boolean;
  has2026InAnswers: boolean;
  hasRecentInMeta: boolean;
}> = [];

for (const prompt of ALL_RARE_PROMPTS) {
  if (seenIds.has(prompt.id)) {
    issues.push({
      severity: 'error',
      scope: prompt.id,
      message: `Duplicate prompt ID "${prompt.id}" (${prompt.topic}).`,
    });
  }
  seenIds.add(prompt.id);

  const seenNames = new Map<string, string>();
  const seenAliases = new Map<string, string>();

  let has2025InAnswers = false;
  let has2026InAnswers = false;

  const allEntries = [
    ...prompt.acceptedAnswers,
    ...(prompt.groups?.flatMap((g) => g.answers) ?? []),
  ];

  for (const entry of allEntries) {
    const [name, distance, note, aliases] = entry;
    const normName = normalize(name);

    if (!normName) {
      issues.push({
        severity: 'error',
        scope: `${prompt.id} (${prompt.topic})`,
        message: 'Accepted answer has an empty name.',
      });
      continue;
    }

    if (seenNames.has(normName)) {
      issues.push({
        severity: 'error',
        scope: `${prompt.id} (${prompt.topic})`,
        message: `Duplicate answer name "${name}" (matches "${seenNames.get(normName)}").`,
      });
    } else {
      seenNames.set(normName, name);
    }

    if (typeof distance !== 'number' || Number.isNaN(distance) || distance < 0 || distance > 100) {
      issues.push({
        severity: 'error',
        scope: `${prompt.id} (${prompt.topic})`,
        message: `Invalid distance (${String(distance)}) for "${name}".`,
      });
    }

    if (!note || note.trim().length === 0) {
      issues.push({
        severity: 'warn',
        scope: `${prompt.id} (${prompt.topic})`,
        message: `Missing club/year note metadata for "${name}".`,
      });
    } else {
      if (/\b2025\b/.test(note)) has2025InAnswers = true;
      if (/\b2026\b/.test(note)) has2026InAnswers = true;
    }

    if (aliases) {
      for (const alias of aliases) {
        const normAlias = normalize(alias);
        if (!normAlias) continue;
        if (seenNames.has(normAlias) && seenNames.get(normAlias) !== name) {
          issues.push({
            severity: 'warn',
            scope: `${prompt.id} (${prompt.topic})`,
            message: `Alias "${alias}" for "${name}" collides with answer "${seenNames.get(normAlias)}".`,
          });
        }
        if (seenAliases.has(normAlias) && seenAliases.get(normAlias) !== name) {
          issues.push({
            severity: 'warn',
            scope: `${prompt.id} (${prompt.topic})`,
            message: `Alias "${alias}" shared by "${name}" and "${seenAliases.get(normAlias)}".`,
          });
        }
        seenAliases.set(normAlias, name);
      }
    }
  }

  const combinedText = `${prompt.prompt} ${prompt.criteria}`;
  const rangeMatch = combinedText.match(/\b(19\d{2}|20\d{2})\s*[–-]\s*(2025|2026)\b/);
  if (rangeMatch) {
    const metaText = `${prompt.hint ?? ''} ${prompt.note ?? ''} ${prompt.explanation ?? ''}`;
    range2025_2026Pools.push({
      id: prompt.id,
      topic: prompt.topic,
      count: allEntries.length,
      range: rangeMatch[0],
      has2025InAnswers,
      has2026InAnswers,
      hasRecentInMeta: /\b(2025|2026)\b/.test(metaText),
    });
  }
}

// Specific UCL Keepers (1993–2026) verification
const uclKeepers = ALL_RARE_PROMPTS.find((p) => p.id === 'cur-rare-35');
if (!uclKeepers) {
  issues.push({
    severity: 'error',
    scope: 'cur-rare-35',
    message: 'Champions League Keepers pool (cur-rare-35) is missing.',
  });
} else {
  const donnarumma = uclKeepers.acceptedAnswers.find(
    (a) => normalize(a[0]) === 'gianluigi donnarumma',
  );
  const safonov = uclKeepers.acceptedAnswers.find(
    (a) => normalize(a[0]) === 'matvey safonov',
  );

  if (!donnarumma) {
    issues.push({
      severity: 'error',
      scope: 'cur-rare-35 (Champions League Keepers)',
      message: 'Gianluigi Donnarumma (2025, PSG) is missing from acceptedAnswers.',
    });
  } else if (/\b2026\b/.test(donnarumma[2] ?? '')) {
    issues.push({
      severity: 'error',
      scope: 'cur-rare-35 (Champions League Keepers)',
      message: `Gianluigi Donnarumma note incorrectly credits 2026: "${donnarumma[2]}".`,
    });
  }

  if (!safonov) {
    issues.push({
      severity: 'error',
      scope: 'cur-rare-35 (Champions League Keepers)',
      message: 'Matvey Safonov (2026 UCL final starter & winner, PSG) is missing from acceptedAnswers.',
    });
  }
}

// Stale club regression checks against SHARED_PLAYERS_POOL
const EXPECTED_CURRENT_CLUBS: Array<{
  name: string;
  forbiddenClubSubstrings: string[];
  expectedClubSubstring: string;
}> = [
  {
    name: 'Ademola Lookman',
    forbiddenClubSubstrings: ['atalanta'],
    expectedClubSubstring: 'atletico',
  },
  {
    name: 'Gianluigi Donnarumma',
    forbiddenClubSubstrings: ['paris saint-germain', 'psg'],
    expectedClubSubstring: 'manchester city',
  },
  {
    name: 'Sandro Tonali',
    forbiddenClubSubstrings: ['newcastle'],
    expectedClubSubstring: 'tottenham',
  },
  {
    name: 'Matvey Safonov',
    forbiddenClubSubstrings: ['krasnodar'],
    expectedClubSubstring: 'paris saint-germain',
  },
];

for (const rule of EXPECTED_CURRENT_CLUBS) {
  const player = SHARED_PLAYERS_POOL.find((p) => normalize(p.name) === normalize(rule.name));
  if (!player) {
    issues.push({
      severity: 'warn',
      scope: 'roster',
      message: `Player "${rule.name}" not found in SHARED_PLAYERS_POOL.`,
    });
    continue;
  }
  const teamNorm = normalize(player.team);
  for (const forbidden of rule.forbiddenClubSubstrings) {
    if (teamNorm.includes(normalize(forbidden))) {
      issues.push({
        severity: 'error',
        scope: 'roster',
        message: `Stale club for "${rule.name}": "${player.team}" (expected "${rule.expectedClubSubstring}").`,
      });
    }
  }
  if (!teamNorm.includes(normalize(rule.expectedClubSubstring))) {
    issues.push({
      severity: 'warn',
      scope: 'roster',
      message: `Unexpected club for "${rule.name}": "${player.team}" (expected match for "${rule.expectedClubSubstring}").`,
    });
  }
}

console.log(`Audited ${ALL_RARE_PROMPTS.length} Rare Call pools and ${SHARED_PLAYERS_POOL.length} roster players.`);
console.log(`\nPools referencing ranges ending in 2025/2026 (${range2025_2026Pools.length}):`);
for (const p of range2025_2026Pools) {
  const missingBoth = !p.has2025InAnswers && !p.has2026InAnswers;
  const flag = missingBoth ? ' [CHECK 2025/2026]' : '';
  console.log(
    `  - ${p.id} · ${p.topic} (${p.range}) · ${p.count} answers · ans2025=${p.has2025InAnswers} ans2026=${p.has2026InAnswers} meta=${p.hasRecentInMeta}${flag}`,
  );
}

const errors = issues.filter((i) => i.severity === 'error');
const warnings = issues.filter((i) => i.severity === 'warn');

console.log(`\nSummary: ${errors.length} error(s), ${warnings.length} warning(s).`);
for (const item of issues) {
  const tag = item.severity === 'error' ? 'ERROR' : 'WARN ';
  console.log(`  [${tag}] ${item.scope}: ${item.message}`);
}

if (errors.length > 0) {
  process.exit(1);
}
