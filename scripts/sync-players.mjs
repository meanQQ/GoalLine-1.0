import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !API_FOOTBALL_KEY) {
  throw new Error('Missing required env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, API_FOOTBALL_KEY');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const BATCH_SIZE = 45; // safely under 100 req/day free tier
const CURRENT_SEASON = new Date().getFullYear();
const SEASONS = [CURRENT_SEASON, CURRENT_SEASON - 1];

let debugPrinted = false;

async function fetchApiFootball(path) {
  const res = await fetch(`https://v3.football.api-sports.io${path}`, {
    headers: { 'x-apisports-key': API_FOOTBALL_KEY },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`API-Football ${res.status}: ${text}`);
  const data = JSON.parse(text);

  if (!debugPrinted) {
    debugPrinted = true;
    console.log('API_DEBUG:', res.status, path, JSON.stringify({
      results: data.results,
      errors: data.errors,
      paging: data.paging,
    }));
  }
  return data;
}

async function fetchPlayerBySeasons(buildPath) {
  for (const season of SEASONS) {
    const data = await fetchApiFootball(buildPath(season));
    const list = data.response || [];
    if (list.length) return { season, item: list[0], candidates: list };
  }
  return { season: CURRENT_SEASON, item: null, candidates: [] };
}

async function main() {
  const { data: players, error } = await supabase
    .from('players')
    .select('id, slug, name, birth_date, api_football_id, current_club')
    .order('last_synced_at', { ascending: true, nullsFirst: true })
    .limit(BATCH_SIZE);

  if (error) throw error;
  if (!players?.length) return console.log('No players to sync.');

  let updated = 0;

  for (const p of players) {
    try {
      let apiId = p.api_football_id;
      let item = null;
      let usedSeason = CURRENT_SEASON;

      if (!apiId) {
        const searchName = p.name.split(' ').slice(-1)[0];
        const found = await fetchPlayerBySeasons(
          (season) => `/players?search=${encodeURIComponent(searchName)}&season=${season}`
        );
        const candidates = found.candidates;
        const match =
          candidates.find((c) => c.player.birth?.date === p.birth_date) ||
          candidates.find((c) =>
            c.player.name.toLowerCase().includes(p.name.toLowerCase())
          ) ||
          candidates[0];

        if (!match) {
          console.log(`[SKIP] Not found: ${p.name}`);
          await supabase
            .from('players')
            .update({ last_synced_at: new Date().toISOString() })
            .eq('id', p.id);
          continue;
        }
        apiId = match.player.id;
        item = match;
        usedSeason = found.season;
      } else {
        const found = await fetchPlayerBySeasons(
          (season) => `/players?id=${apiId}&season=${season}`
        );
        item = found.item;
        usedSeason = found.season;
      }

      const stats = item?.statistics?.[0];
      const patch = {
        api_football_id: apiId,
        last_synced_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (stats?.team?.name) patch.current_club = stats.team.name;
      if (stats?.games?.number != null) patch.shirt_number = stats.games.number;

      const { error: upErr } = await supabase
        .from('players')
        .update(patch)
        .eq('id', p.id);

      if (upErr) {
        console.error(`[ERR] ${p.slug}:`, upErr.message);
      } else {
        updated++;
        console.log(`[OK] ${p.name} (${usedSeason}) -> ${patch.current_club || p.current_club}`);
      }

      await new Promise((r) => setTimeout(r, 1200));
    } catch (e) {
      console.error(`[FAIL] ${p.slug}:`, e.message);
    }
  }

  console.log(`Done. Updated ${updated}/${players.length} players.`);
}

main().catch((err) => {
  console.error('FATAL:', err?.message || err, 'CAUSE:', err?.cause || '');
  process.exit(1);
});
