import type {
  RareCallAnswerOption,
  RareCallQuestion,
  RareCallValidationRuleId,
} from '../types/game';
import type { SharedPlayerRaw } from '../types/mysteryPlayer';
import { SHARED_PLAYERS_POOL } from './players';
import {
  EXTRA_HISTORICAL_TEAMMATES,
  getLiveTeammateCandidates,
  isBlockedTeammateSelfInput,
  isTeammateRuleId,
} from './rareCallTeammateEngine';
import { getTierHintForWeight } from './rareCallTypes';

export interface RuleRegistryCandidate {
  name: string;
  aliases?: string[];
  distanceMeters: number;
  note: string;
  positionGroup?: 'GK' | 'DEF' | 'MID' | 'FWD';
}

function normalizeRuleKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildOption(candidate: RuleRegistryCandidate): RareCallAnswerOption {
  const clamped = Math.min(97, Math.max(10, Math.round(candidate.distanceMeters)));
  return {
    name: candidate.name,
    aliases: candidate.aliases,
    rarityScore: clamped,
    rarityWeight: clamped,
    tierHint: getTierHintForWeight(clamped),
    distanceMeters: clamped,
    note: candidate.note,
  };
}

/**
 * Extended verified player registries for rule-based Rare Call questions (#51–#60).
 * These merge seamlessly with `question.validAnswers` (which holds the headline/grouped picks)
 * so hundreds of valid answers across leagues, eras, and continents are accepted instead of
 * only a small hardcoded display list.
 */
const RULE_EXTRA_CANDIDATES: Partial<Record<RareCallValidationRuleId, RuleRegistryCandidate[]>> = {
  // #51 — European Golden Shoe or Top-Division League Top Scorer since 1999–2000
  golden_shoe_since_2000: [
    // Premier League Golden Boots (since 1999–2000)
    { name: 'Jimmy Floyd Hasselbaink', aliases: ['hasselbaink'], distanceMeters: 62, note: '2000–01 Premier League (Chelsea)' },
    { name: 'Nicolas Anelka', aliases: ['anelka'], distanceMeters: 60, note: '2008–09 Premier League (Chelsea)' },
    { name: 'Dimitar Berbatov', aliases: ['berbatov'], distanceMeters: 56, note: '2010–11 Premier League (Man Utd, shared)' },
    { name: 'Carlos Tévez', aliases: ['tevez', 'carlos tevez'], distanceMeters: 44, note: '2010–11 Premier League (Man City, shared)' },
    { name: 'Robin van Persie', aliases: ['van persie', 'rvp'], distanceMeters: 36, note: '2011–12 & 2012–13 Premier League' },
    { name: 'Sergio Agüero', aliases: ['aguero', 'sergio aguero', 'kun aguero'], distanceMeters: 28, note: '2014–15 Premier League (Man City)' },
    { name: 'Pierre-Emerick Aubameyang', aliases: ['aubameyang'], distanceMeters: 34, note: '2016–17 Bundesliga & 2018–19 PL' },
    { name: 'Sadio Mané', aliases: ['mane', 'sadio mane'], distanceMeters: 34, note: '2018–19 Premier League (shared)' },
    // La Liga Pichichi
    { name: 'Raúl', aliases: ['raul', 'raul gonzalez'], distanceMeters: 44, note: '2000–01 La Liga Pichichi' },
    { name: 'Diego Tristán', aliases: ['tristan', 'diego tristan'], distanceMeters: 80, note: '2001–02 La Liga (Deportivo)' },
    { name: 'Ronaldo Nazário', aliases: ['r9', 'ronaldo nazario'], distanceMeters: 30, note: '2003–04 La Liga Pichichi' },
    { name: 'Samuel Eto’o', aliases: ['etoo', "eto'o", 'samuel etoo'], distanceMeters: 38, note: '2005–06 La Liga Pichichi' },
    { name: 'Karim Benzema', aliases: ['benzema'], distanceMeters: 22, note: '2021–22 La Liga Pichichi' },
    // Serie A Capocannoniere
    { name: 'Andriy Shevchenko', aliases: ['shevchenko'], distanceMeters: 48, note: '1999–2000 & 2003–04 Serie A' },
    { name: 'Hernán Crespo', aliases: ['crespo'], distanceMeters: 52, note: '2000–01 Serie A (Lazio)' },
    { name: 'Dario Hübner', aliases: ['hubner', 'dario hubner'], distanceMeters: 94, note: '2001–02 Serie A (Piacenza, shared)' },
    { name: 'David Trezeguet', aliases: ['trezeguet'], distanceMeters: 54, note: '2001–02 Serie A (Juventus, shared)' },
    { name: 'Christian Vieri', aliases: ['vieri'], distanceMeters: 50, note: '2002–03 Serie A (Inter Milan)' },
    { name: 'Alessandro Del Piero', aliases: ['del piero'], distanceMeters: 42, note: '2007–08 Serie A (Juventus)' },
    { name: 'Antonio Di Natale', aliases: ['di natale'], distanceMeters: 62, note: '2009–10 & 2010–11 Serie A (Udinese)' },
    { name: 'Edinson Cavani', aliases: ['cavani'], distanceMeters: 42, note: '2012–13 Serie A (Napoli)' },
    { name: 'Gonzalo Higuaín', aliases: ['higuain'], distanceMeters: 40, note: '2015–16 Serie A (36 goals, Napoli)' },
    { name: 'Edin Džeko', aliases: ['dzeko', 'edin dzeko'], distanceMeters: 46, note: '2009–10 Bundesliga & 2016–17 Serie A' },
    { name: 'Lautaro Martínez', aliases: ['lautaro', 'lautaro martinez'], distanceMeters: 26, note: '2023–24 & 2025–26 Serie A' },
    // Bundesliga Torjägerkanone
    { name: 'Martin Max', distanceMeters: 92, note: '1999–2000 & 2001–02 Bundesliga' },
    { name: 'Ebbe Sand', distanceMeters: 86, note: '2000–01 Bundesliga (Schalke, shared)' },
    { name: 'Sergej Barbarez', aliases: ['barbarez'], distanceMeters: 90, note: '2000–01 Bundesliga (HSV, shared)' },
    { name: 'Márcio Amoroso', aliases: ['amoroso'], distanceMeters: 84, note: '2001–02 Bundesliga (Dortmund, shared)' },
    { name: 'Thomas Christiansen', aliases: ['christiansen'], distanceMeters: 94, note: '2002–03 Bundesliga (Bochum, shared)' },
    { name: 'Giovane Élber', aliases: ['elber', 'giovane elber'], distanceMeters: 74, note: '2002–03 Bundesliga (Bayern, shared)' },
    { name: 'Aílton', aliases: ['ailton'], distanceMeters: 82, note: '2003–04 Bundesliga (Werder Bremen)' },
    { name: 'Miroslav Klose', aliases: ['klose'], distanceMeters: 46, note: '2005–06 Bundesliga (Werder Bremen)' },
    { name: 'Grafite', distanceMeters: 78, note: '2008–09 Bundesliga (Wolfsburg)' },
    { name: 'Mario Gómez', aliases: ['gomez', 'mario gomez'], distanceMeters: 52, note: '2010–11 Bundesliga (Bayern) & 2015–16 Süper Lig (Beşiktaş)' },
    { name: 'Stefan Kießling', aliases: ['kiessling'], distanceMeters: 76, note: '2012–13 Bundesliga (Leverkusen)' },
    { name: 'Christopher Nkunku', aliases: ['nkunku'], distanceMeters: 50, note: '2022–23 Bundesliga (RB Leipzig, shared)' },
    { name: 'Niclas Füllkrug', aliases: ['fullkrug'], distanceMeters: 56, note: '2022–23 Bundesliga (Werder Bremen, shared)' },
    // Ligue 1 Top Scorers
    { name: 'Sonny Anderson', distanceMeters: 76, note: '1999–2000 & 2000–01 Ligue 1 (Lyon)' },
    { name: 'Djibril Cissé', aliases: ['cisse', 'djibril cisse'], distanceMeters: 64, note: '2001–02 & 2003–04 Ligue 1 (Auxerre)' },
    { name: 'Shabani Nonda', aliases: ['nonda'], distanceMeters: 88, note: '2002–03 Ligue 1 (Monaco)' },
    { name: 'Pauleta', distanceMeters: 66, note: '2001–02, 2005–06 & 2006–07 Ligue 1' },
    { name: 'Mamadou Niang', aliases: ['niang'], distanceMeters: 78, note: '2009–10 Ligue 1 (Marseille)' },
    { name: 'Moussa Sow', aliases: ['sow'], distanceMeters: 82, note: '2010–11 Ligue 1 (Lille)' },
    { name: 'Alexandre Lacazette', aliases: ['lacazette'], distanceMeters: 48, note: '2014–15 Ligue 1 (Lyon)' },
    { name: 'Wissam Ben Yedder', aliases: ['ben yedder'], distanceMeters: 58, note: '2019–20 Ligue 1 (Monaco, shared)' },
    // Eredivisie / Portugal / Scotland / Turkey / Belgium / Austria
    { name: 'Mateja Kežman', aliases: ['kezman'], distanceMeters: 74, note: '2000–01, 2002–03 & 2003–04 Eredivisie (PSV)' },
    { name: 'Pierre van Hooijdonk', aliases: ['van hooijdonk'], distanceMeters: 78, note: '2001–02 Eredivisie (Feyenoord)' },
    { name: 'Dirk Kuyt', aliases: ['kuyt'], distanceMeters: 68, note: '2004–05 Eredivisie (Feyenoord)' },
    { name: 'Mounir El Hamdaoui', aliases: ['el hamdaoui'], distanceMeters: 88, note: '2008–09 Eredivisie (AZ)' },
    { name: 'Wilfried Bony', aliases: ['bony'], distanceMeters: 76, note: '2012–13 Eredivisie (Vitesse)' },
    { name: 'Alfreð Finnbogason', aliases: ['finnbogason'], distanceMeters: 86, note: '2013–14 Eredivisie (Heerenveen)' },
    { name: 'Memphis Depay', aliases: ['depay', 'memphis'], distanceMeters: 46, note: '2014–15 Eredivisie (PSV)' },
    { name: 'Vincent Janssen', aliases: ['janssen'], distanceMeters: 84, note: '2015–16 Eredivisie (AZ)' },
    { name: 'Nicolai Jørgensen', aliases: ['jorgensen'], distanceMeters: 86, note: '2016–17 Eredivisie (Feyenoord)' },
    { name: 'Alireza Jahanbakhsh', aliases: ['jahanbakhsh'], distanceMeters: 84, note: '2017–18 Eredivisie (AZ)' },
    { name: 'Steven Berghuis', aliases: ['berghuis'], distanceMeters: 76, note: '2019–20 Eredivisie (Feyenoord, shared)' },
    { name: 'Sébastien Haller', aliases: ['haller', 'sebastien haller'], distanceMeters: 52, note: '2021–22 Eredivisie (Ajax)' },
    { name: 'Vangelis Pavlidis', aliases: ['pavlidis'], distanceMeters: 68, note: '2023–24 Eredivisie (AZ, shared)' },
    { name: 'Sem Steijn', aliases: ['steijn'], distanceMeters: 82, note: '2024–25 Eredivisie (Twente)' },
    { name: 'Hulk', distanceMeters: 54, note: '2010–11 Liga Portugal (Porto) & 2014–15 Russia' },
    { name: 'Óscar Cardozo', aliases: ['cardozo'], distanceMeters: 74, note: '2009–10 & 2011–12 Liga Portugal (Benfica)' },
    { name: 'Jackson Martínez', aliases: ['jackson martinez'], distanceMeters: 72, note: '2012–13, 2013–14 & 2014–15 Liga Portugal' },
    { name: 'Darwin Núñez', aliases: ['darwin nunez', 'nunez'], distanceMeters: 36, note: '2021–22 Liga Portugal (Benfica)' },
    { name: 'Mehdi Taremi', aliases: ['taremi'], distanceMeters: 66, note: '2019–20 & 2022–23 Liga Portugal (Rio Ave/Porto)' },
    { name: 'Liédson', aliases: ['liedson'], distanceMeters: 84, note: '2004–05 & 2006–07 Liga Portugal (Sporting)' },
    { name: 'Carlos Vinícius', aliases: ['carlos vinicius'], distanceMeters: 80, note: '2019–20 Liga Portugal (Benfica, shared)' },
    { name: 'Haris Seferović', aliases: ['seferovic'], distanceMeters: 78, note: '2018–19 Liga Portugal (Benfica)' },
    { name: 'Kyogo Furuhashi', aliases: ['kyogo', 'furuhashi'], distanceMeters: 66, note: '2022–23 Scottish Premiership (Celtic)' },
    { name: 'Lawrence Shankland', aliases: ['shankland'], distanceMeters: 84, note: '2023–24 Scottish Premiership (Hearts)' },
    { name: 'Leigh Griffiths', aliases: ['griffiths'], distanceMeters: 82, note: '2015–16 Scottish Premiership (Celtic)' },
    { name: 'Alex de Souza', aliases: ['alex'], distanceMeters: 76, note: '2006–07 & 2010–11 Süper Lig (Fenerbahçe)' },
    { name: 'Burak Yılmaz', aliases: ['burak yilmaz'], distanceMeters: 74, note: '2011–12 & 2012–13 Süper Lig' },
    { name: 'Bafétimbi Gomis', aliases: ['gomis'], distanceMeters: 68, note: '2017–18 Süper Lig (Galatasaray)' },
    { name: 'Deniz Undav', aliases: ['undav'], distanceMeters: 58, note: '2021–22 Belgian Pro League (Union SG)' },
    { name: 'Paul Onuachu', aliases: ['onuachu'], distanceMeters: 72, note: '2020–21 Belgian Pro League (Genk)' },
    { name: 'Patson Daka', aliases: ['daka'], distanceMeters: 68, note: '2020–21 Austrian Bundesliga (Salzburg)' },
    { name: 'Karim Adeyemi', aliases: ['adeyemi'], distanceMeters: 54, note: '2021–22 Austrian Bundesliga (Salzburg)' },
    { name: 'Jonathan Soriano', aliases: ['soriano'], distanceMeters: 86, note: '2013–14, 2014–15 & 2015–16 Austrian Bundesliga' },
    { name: 'Artem Dzyuba', aliases: ['dzyuba'], distanceMeters: 74, note: '2019–20 & 2020–21 Russian Premier League' },
    { name: 'Roman Pavlyuchenko', aliases: ['pavlyuchenko'], distanceMeters: 76, note: '2006 & 2007 Russian Premier League' },
    { name: 'Quincy Promes', aliases: ['promes'], distanceMeters: 78, note: '2017–18 Russian Premier League' },
  ],

  // #52 — DEF with 50+ senior league goals in Europe's Top-5 leagues
  defender_50_top5_goals: [
    // Verified core resides in groups above; additional aliases handled cleanly by normalization.
  ],

  // #53 — Men's FIFA World Cup scorers before age 20
  teenage_world_cup_scorers: [
    { name: 'Endrick', distanceMeters: 28, note: 'Age 19 · 2026 World Cup squad (Brazil)', positionGroup: 'FWD' },
  ],

  // #54 — UCL KO hat-tricks (R16 to Final, 1992–2026)
  ucl_knockout_hat_tricks: [
    // Complete verified UCL knockout-era set sits in groups above.
  ],

  // #55 — Outfield 35+ scorers in Top-5 European league or UCL (EXCLUDE GK!)
  over_35_europe_scorers: [
    { name: 'Alan Shearer', aliases: ['shearer'], distanceMeters: 40, note: 'Newcastle United (PL aged 35)', positionGroup: 'FWD' },
    { name: 'Andrea Pirlo', aliases: ['pirlo'], distanceMeters: 38, note: 'Juventus (Serie A & UCL after 35)', positionGroup: 'MID' },
    { name: 'Giorgio Chiellini', aliases: ['chiellini'], distanceMeters: 48, note: 'Juventus (Serie A after 35)', positionGroup: 'DEF' },
    { name: 'Leonardo Bonucci', aliases: ['bonucci'], distanceMeters: 52, note: 'Juventus & Union Berlin (after 35)', positionGroup: 'DEF' },
    { name: 'Daniele De Rossi', aliases: ['de rossi'], distanceMeters: 54, note: 'AS Roma (Serie A after 35)', positionGroup: 'MID' },
    { name: 'Franck Ribéry', aliases: ['ribery'], distanceMeters: 44, note: 'Bayern Munich & Fiorentina (after 35)', positionGroup: 'FWD' },
    { name: 'Arjen Robben', aliases: ['robben'], distanceMeters: 42, note: 'Bayern Munich (Bundesliga & UCL aged 35)', positionGroup: 'FWD' },
    { name: 'Thomas Müller', aliases: ['muller', 'thomas muller'], distanceMeters: 32, note: 'Bayern Munich (Bundesliga & UCL aged 35)', positionGroup: 'MID' },
    { name: 'Mats Hummels', aliases: ['hummels'], distanceMeters: 48, note: 'Borussia Dortmund & AS Roma (35+)', positionGroup: 'DEF' },
    { name: 'Pedro Rodríguez', aliases: ['pedro'], distanceMeters: 50, note: 'Lazio (Serie A after 35)', positionGroup: 'FWD' },
    { name: 'Raúl Albiol', aliases: ['albiol'], distanceMeters: 64, note: 'Villarreal (La Liga after 35)', positionGroup: 'DEF' },
    { name: 'Rubén Castro', aliases: ['ruben castro'], distanceMeters: 78, note: 'Real Betis (La Liga after 35)', positionGroup: 'FWD' },
    { name: 'Cristhian Stuani', aliases: ['stuani'], distanceMeters: 68, note: 'Girona (La Liga & UCL after 35)', positionGroup: 'FWD' },
    { name: 'Dani Alves', aliases: ['alves'], distanceMeters: 42, note: 'PSG & Barcelona (Ligue 1 & La Liga after 35)', positionGroup: 'DEF' },
    { name: 'Alexis Sánchez', aliases: ['alexis', 'alexis sanchez'], distanceMeters: 46, note: 'Inter Milan & Udinese (Serie A after 35)', positionGroup: 'FWD' },
    { name: 'Henrikh Mkhitaryan', aliases: ['mkhitaryan'], distanceMeters: 48, note: 'Inter Milan (Serie A & UCL after 35)', positionGroup: 'MID' },
    { name: 'Francesco Acerbi', aliases: ['acerbi'], distanceMeters: 56, note: 'Inter Milan (Serie A & UCL SF aged 37)', positionGroup: 'DEF' },
    { name: 'Matteo Darmian', aliases: ['darmian'], distanceMeters: 60, note: 'Inter Milan (Serie A aged 35)', positionGroup: 'DEF' },
    { name: 'Juan Cuadrado', aliases: ['cuadrado'], distanceMeters: 58, note: 'Juventus/Inter/Atalanta (35+)', positionGroup: 'DEF' },
    { name: 'David Silva', aliases: ['david silva'], distanceMeters: 42, note: 'Real Sociedad (La Liga aged 37)', positionGroup: 'MID' },
    { name: 'Santi Cazorla', aliases: ['cazorla'], distanceMeters: 52, note: 'Villarreal (La Liga aged 35)', positionGroup: 'MID' },
    { name: 'Iago Aspas', aliases: ['aspas'], distanceMeters: 48, note: 'Celta Vigo (La Liga after 35)', positionGroup: 'FWD' },
    { name: 'Dani Parejo', aliases: ['parejo'], distanceMeters: 56, note: 'Villarreal (La Liga after 35)', positionGroup: 'MID' },
    { name: 'Jesús Navas', aliases: ['jesus navas', 'navas'], distanceMeters: 54, note: 'Sevilla (La Liga after 35)', positionGroup: 'DEF' },
    { name: 'James Milner', aliases: ['milner'], distanceMeters: 46, note: 'Liverpool & Brighton (PL after 35)', positionGroup: 'MID' },
    { name: 'Ashley Young', aliases: ['ashley young'], distanceMeters: 58, note: 'Everton (PL aged 39)', positionGroup: 'DEF' },
    { name: 'Dante', distanceMeters: 68, note: 'OGC Nice (Ligue 1 after 35)', positionGroup: 'DEF' },
    { name: 'José Fonte', aliases: ['fonte'], distanceMeters: 70, note: 'Lille (Ligue 1 after 35)', positionGroup: 'DEF' },
    { name: 'Dimitri Payet', aliases: ['payet'], distanceMeters: 58, note: 'Marseille (Ligue 1 after 35)', positionGroup: 'MID' },
    { name: 'Pierre-Emerick Aubameyang', aliases: ['aubameyang'], distanceMeters: 40, note: 'Marseille (Ligue 1 aged 35)', positionGroup: 'FWD' },
    { name: 'Lothar Matthäus', aliases: ['matthaus'], distanceMeters: 58, note: 'Bayern Munich (Bundesliga & UCL after 35)', positionGroup: 'MID' },
    { name: 'Klaus Fischer', distanceMeters: 86, note: 'Bochum (Bundesliga aged 38)', positionGroup: 'FWD' },
    { name: 'Roberto Baggio', aliases: ['baggio'], distanceMeters: 46, note: 'Brescia (Serie A aged 37)', positionGroup: 'FWD' },
    { name: 'Gianfranco Zola', aliases: ['zola'], distanceMeters: 52, note: 'Chelsea (PL aged 36)', positionGroup: 'FWD' },
    { name: 'Kevin Phillips', aliases: ['phillips'], distanceMeters: 66, note: 'Birmingham & Crystal Palace (PL after 35)', positionGroup: 'FWD' },
    { name: 'Marco Di Vaio', aliases: ['di vaio'], distanceMeters: 78, note: 'Bologna (Serie A aged 35)', positionGroup: 'FWD' },
    { name: 'Sergio Pellissier', aliases: ['pellissier'], distanceMeters: 86, note: 'Chievo Verona (Serie A aged 39)', positionGroup: 'FWD' },
    { name: 'Goran Pandev', aliases: ['pandev'], distanceMeters: 74, note: 'Genoa (Serie A after 35)', positionGroup: 'FWD' },
    { name: 'Diego Godín', aliases: ['godin'], distanceMeters: 58, note: 'Cagliari (Serie A aged 35)', positionGroup: 'DEF' },
    { name: 'Radamel Falcao', aliases: ['falcao'], distanceMeters: 48, note: 'Rayo Vallecano (La Liga after 35)', positionGroup: 'FWD' },
    { name: 'Fernandinho', distanceMeters: 50, note: 'Manchester City (PL aged 36)', positionGroup: 'MID' },
    { name: 'Eric Maxim Choupo-Moting', aliases: ['choupo moting'], distanceMeters: 60, note: 'Bayern Munich (Bundesliga & UCL aged 35)', positionGroup: 'FWD' },
    { name: 'Alfredo Di Stéfano', aliases: ['di stefano'], distanceMeters: 52, note: 'Real Madrid & Espanyol (La Liga aged 39)', positionGroup: 'FWD' },
    { name: 'Ferenc Puskás', aliases: ['puskas'], distanceMeters: 48, note: 'Real Madrid (La Liga & UEFA Champions League aged 39)', positionGroup: 'FWD' },
    { name: 'Stanley Matthews', aliases: ['matthews'], distanceMeters: 78, note: 'Blackpool & Stoke (English top flight aged 48)', positionGroup: 'FWD' },
  ],

  // #56 — AFCON or AFC Asian Cup winners
  afcon_or_asian_cup_winners: [
    // AFCON
    { name: 'Kolo Touré', aliases: ['kolo toure'], distanceMeters: 36, note: 'Ivory Coast (2015 AFCON)' },
    { name: 'Gervinho', distanceMeters: 56, note: 'Ivory Coast (2015 AFCON)' },
    { name: 'Wilfried Bony', aliases: ['bony'], distanceMeters: 58, note: 'Ivory Coast (2015 AFCON)' },
    { name: 'Serge Aurier', aliases: ['aurier'], distanceMeters: 54, note: 'Ivory Coast (2015 & 2023 AFCON)' },
    { name: 'Eric Bailly', aliases: ['bailly'], distanceMeters: 60, note: 'Ivory Coast (2015 AFCON)' },
    { name: 'Simon Adingra', aliases: ['adingra'], distanceMeters: 52, note: 'Ivory Coast (2023 AFCON)' },
    { name: 'Idrissa Gueye', aliases: ['gana gueye', 'idrissa gana gueye'], distanceMeters: 46, note: 'Senegal (2021 & 2025 AFCON)' },
    { name: 'Ismaïla Sarr', aliases: ['ismaila sarr', 'sarr'], distanceMeters: 48, note: 'Senegal (2021 & 2025 AFCON)' },
    { name: 'Pape Matar Sarr', distanceMeters: 50, note: 'Senegal (2021 & 2025 AFCON)' },
    { name: 'Nicolas Jackson', aliases: ['jackson'], distanceMeters: 42, note: 'Senegal (2025 AFCON)' },
    { name: 'Ismaël Bennacer', aliases: ['bennacer'], distanceMeters: 48, note: 'Algeria (2019 AFCON MVP)' },
    { name: 'Sofiane Feghouli', aliases: ['feghouli'], distanceMeters: 64, note: 'Algeria (2019 AFCON)' },
    { name: 'Islam Slimani', aliases: ['slimani'], distanceMeters: 60, note: 'Algeria (2019 AFCON)' },
    { name: 'Baghdad Bounedjah', aliases: ['bounedjah'], distanceMeters: 74, note: 'Algeria (2019 AFCON final winner)' },
    { name: 'Patrick M’Boma', aliases: ['mboma', "m'boma"], distanceMeters: 70, note: 'Cameroon (2000 & 2002 AFCON)' },
    { name: 'Geremi', distanceMeters: 66, note: 'Cameroon (2000 & 2002 AFCON)' },
    { name: 'Marc-Vivien Foé', aliases: ['foe', 'marc vivien foe'], distanceMeters: 72, note: 'Cameroon (2000 & 2002 AFCON)' },
    { name: 'Christian Bassogog', aliases: ['bassogog'], distanceMeters: 86, note: 'Cameroon (2017 AFCON MVP)' },
    { name: 'Emmanuel Emenike', aliases: ['emenike'], distanceMeters: 72, note: 'Nigeria (2013 AFCON)' },
    { name: 'Sunday Oliseh', aliases: ['oliseh'], distanceMeters: 74, note: 'Nigeria (1994 AFCON)' },
    { name: 'Rashidi Yekini', aliases: ['yekini'], distanceMeters: 76, note: 'Nigeria (1994 AFCON)' },
    { name: 'Stephen Keshi', aliases: ['keshi'], distanceMeters: 78, note: 'Nigeria (1994 AFCON captain)' },
    { name: 'Daniel Amokachi', aliases: ['amokachi'], distanceMeters: 72, note: 'Nigeria (1994 AFCON)' },
    { name: 'Hossam Hassan', distanceMeters: 70, note: 'Egypt (1986, 1998 & 2006 AFCON)' },
    { name: 'Wael Gomaa', aliases: ['gomaa'], distanceMeters: 82, note: 'Egypt (2006, 2008 & 2010 AFCON)' },
    { name: 'Mido', distanceMeters: 64, note: 'Egypt (2006 AFCON)' },
    { name: 'Amr Zaki', distanceMeters: 78, note: 'Egypt (2006 & 2008 AFCON)' },
    { name: 'Mark Fish', distanceMeters: 80, note: 'South Africa (1996 AFCON)' },
    { name: 'Doctor Khumalo', aliases: ['khumalo'], distanceMeters: 84, note: 'South Africa (1996 AFCON)' },
    { name: 'Shaun Bartlett', aliases: ['bartlett'], distanceMeters: 82, note: 'South Africa (1996 AFCON)' },
    { name: 'Kennedy Mweene', aliases: ['mweene'], distanceMeters: 92, note: 'Zambia (2012 AFCON)' },
    { name: 'Emmanuel Mayuka', aliases: ['mayuka'], distanceMeters: 90, note: 'Zambia (2012 AFCON)' },
    { name: 'Hatem Trabelsi', aliases: ['trabelsi'], distanceMeters: 78, note: 'Tunisia (2004 AFCON)' },
    { name: 'Karim Haggui', aliases: ['haggui'], distanceMeters: 88, note: 'Tunisia (2004 AFCON)' },
    { name: 'Thomas N’Kono', aliases: ['nkono', "n'kono"], distanceMeters: 80, note: 'Cameroon (1984 AFCON)' },
    // AFC Asian Cup
    { name: 'Shinji Okazaki', aliases: ['okazaki'], distanceMeters: 52, note: 'Japan (2011 Asian Cup)' },
    { name: 'Maya Yoshida', aliases: ['yoshida'], distanceMeters: 60, note: 'Japan (2011 Asian Cup)' },
    { name: 'Eiji Kawashima', aliases: ['kawashima'], distanceMeters: 70, note: 'Japan (2011 Asian Cup)' },
    { name: 'Atsuto Uchida', aliases: ['uchida'], distanceMeters: 72, note: 'Japan (2011 Asian Cup)' },
    { name: 'Makoto Hasebe', aliases: ['hasebe'], distanceMeters: 62, note: 'Japan (2011 Asian Cup captain)' },
    { name: 'Yasuhito Endō', aliases: ['endo', 'yasuhito endo'], distanceMeters: 68, note: 'Japan (2004 & 2011 Asian Cup)' },
    { name: 'Naohiro Takahara', aliases: ['takahara'], distanceMeters: 78, note: 'Japan (2000 Asian Cup)' },
    { name: 'Mathew Leckie', aliases: ['leckie'], distanceMeters: 68, note: 'Australia (2015 Asian Cup)' },
    { name: 'Massimo Luongo', aliases: ['luongo'], distanceMeters: 74, note: 'Australia (2015 Asian Cup MVP)' },
    { name: 'Robbie Kruse', aliases: ['kruse'], distanceMeters: 78, note: 'Australia (2015 Asian Cup)' },
    { name: 'Hassan Al-Haydos', aliases: ['al haydos'], distanceMeters: 74, note: 'Qatar (2019 & 2023 Asian Cup captain)' },
    { name: 'Saad Al-Sheeb', aliases: ['al sheeb'], distanceMeters: 84, note: 'Qatar (2019 Asian Cup)' },
    { name: 'Abdulaziz Hatem', aliases: ['hatem'], distanceMeters: 82, note: 'Qatar (2019 & 2023 Asian Cup)' },
    { name: 'Noor Sabri', distanceMeters: 92, note: 'Iraq (2007 Asian Cup)' },
    { name: 'Hawar Mulla Mohammed', distanceMeters: 94, note: 'Iraq (2007 Asian Cup)' },
    { name: 'Sami Al-Jaber', aliases: ['al jaber'], distanceMeters: 74, note: 'Saudi Arabia (1996 Asian Cup)' },
    { name: 'Mohamed Al-Deayea', aliases: ['al deayea'], distanceMeters: 78, note: 'Saudi Arabia (1996 Asian Cup)' },
    { name: 'Ruy Ramos', distanceMeters: 92, note: 'Japan (1992 Asian Cup)' },
    { name: 'Masami Ihara', aliases: ['ihara'], distanceMeters: 94, note: 'Japan (1992 Asian Cup)' },
  ],

  // #57 — Men's World Cup Final Scorers (1930–2026, excl. shootouts)
  world_cup_final_scorers: [
    { name: 'Pedro Cea', distanceMeters: 94, note: '1930 (Uruguay)' },
    { name: 'Santos Iriarte', distanceMeters: 96, note: '1930 (Uruguay)' },
    { name: 'Héctor Castro', aliases: ['hector castro'], distanceMeters: 95, note: '1930 (Uruguay)' },
    { name: 'Carlos Peucelle', distanceMeters: 96, note: '1930 (Argentina)' },
    { name: 'Raimundo Orsi', distanceMeters: 94, note: '1934 (Italy)' },
    { name: 'Gino Colaussi', distanceMeters: 94, note: '1938 brace (Italy)' },
    { name: 'Gyula Zsengellér', aliases: ['zsengeller'], distanceMeters: 94, note: '1938 (Hungary)' },
    { name: 'Pál Titkos', aliases: ['titkos'], distanceMeters: 96, note: '1938 (Hungary)' },
    { name: 'Friaça', aliases: ['friaca'], distanceMeters: 94, note: '1950 (Brazil)' },
    { name: 'Max Morlock', distanceMeters: 92, note: '1954 (West Germany)' },
    { name: 'Zoltán Czibor', aliases: ['czibor'], distanceMeters: 88, note: '1954 (Hungary)' },
    { name: 'Nils Liedholm', aliases: ['liedholm'], distanceMeters: 90, note: '1958 (Sweden)' },
    { name: 'Agne Simonsson', distanceMeters: 94, note: '1958 (Sweden)' },
    { name: 'Josef Masopust', aliases: ['masopust'], distanceMeters: 88, note: '1962 (Czechoslovakia)' },
    { name: 'Amarildo', distanceMeters: 86, note: '1962 (Brazil)' },
    { name: 'Zito', distanceMeters: 84, note: '1962 (Brazil)' },
    { name: 'Gérson', aliases: ['gerson'], distanceMeters: 78, note: '1970 (Brazil)' },
    { name: 'Roberto Boninsegna', aliases: ['boninsegna'], distanceMeters: 84, note: '1970 (Italy)' },
    { name: 'Dick Nanninga', aliases: ['nanninga'], distanceMeters: 94, note: '1978 (Netherlands)' },
    { name: 'Alessandro Altobelli', aliases: ['altobelli'], distanceMeters: 84, note: '1982 (Italy)' },
    { name: 'Karl-Heinz Rummenigge', aliases: ['rummenigge'], distanceMeters: 62, note: '1986 (West Germany)' },
    { name: 'José Luis Brown', aliases: ['jose luis brown', 'tata brown'], distanceMeters: 88, note: '1986 (Argentina)' },
  ],

  // #58 — One-Club Icons
  one_club_icons: [
    { name: 'Chendo', distanceMeters: 84, note: 'Real Madrid (1982–1998)' },
    { name: 'Carlos Gurpegui', aliases: ['gurpegui'], distanceMeters: 90, note: 'Athletic Club (2001–2016)' },
    { name: 'Txetxu Rojo', aliases: ['rojo'], distanceMeters: 92, note: 'Athletic Club (1965–1982)' },
    { name: 'Paul McStay', aliases: ['mcstay'], distanceMeters: 86, note: 'Celtic (1981–1997)' },
    { name: 'John Greig', aliases: ['greig'], distanceMeters: 88, note: 'Rangers (1961–1978)' },
    { name: 'Bill Foulkes', aliases: ['foulkes'], distanceMeters: 86, note: 'Manchester United (1952–1970)' },
    { name: 'Billy Liddell', aliases: ['liddell'], distanceMeters: 88, note: 'Liverpool (1946–1961)' },
    { name: 'Bob Paisley', aliases: ['paisley'], distanceMeters: 74, note: 'Liverpool (1939–1954)' },
    { name: 'John Trollope', aliases: ['trollope'], distanceMeters: 95, note: 'Swindon Town (1960–1980, 770 league apps)' },
    { name: 'Hans-Georg Schwarzenbeck', aliases: ['schwarzenbeck'], distanceMeters: 84, note: 'Bayern Munich (1966–1981)' },
    { name: 'Fritz Walter', aliases: ['fritz walter'], distanceMeters: 78, note: '1. FC Kaiserslautern (1937–1959)' },
    { name: 'Thomas Schaaf', aliases: ['schaaf'], distanceMeters: 88, note: 'Werder Bremen (1979–1995)' },
    { name: 'Lars Ricken', aliases: ['ricken'], distanceMeters: 76, note: 'Borussia Dortmund (1994–2008)' },
    { name: 'Igor Netto', distanceMeters: 94, note: 'Spartak Moscow (1949–1966)' },
    { name: 'Jean-Luc Ettori', aliases: ['ettori'], distanceMeters: 92, note: 'AS Monaco (1977–1994)' },
    { name: 'Valeri Voronin', aliases: ['voronin'], distanceMeters: 96, note: 'Torpedo Moscow (1958–1969)' },
    { name: 'Pepe (José Macia)', aliases: ['pepe santos', 'jose macia'], distanceMeters: 92, note: 'Santos (1954–1969)' },
    { name: 'Natalio Pescia', aliases: ['pescia'], distanceMeters: 96, note: 'Boca Juniors (1942–1956)' },
    { name: 'Koke', distanceMeters: 36, note: 'Atlético Madrid (active one-club captain)' },
    { name: 'Mikel Oyarzabal', aliases: ['oyarzabal'], distanceMeters: 42, note: 'Real Sociedad (active one-club captain)' },
    { name: 'José Gayà', aliases: ['Jose Gaya', 'Gaya', 'Gayà', 'José Gaya'], distanceMeters: 52, note: 'Valencia (active one-club captain)' },
  ],

  // #59 — World-Record Transfer Fee Players
  world_record_transfers: [
    { name: 'Angelo Sormani', aliases: ['sormani'], distanceMeters: 92, note: '1963 · Mantova → AS Roma (£250k)' },
    { name: 'Hans Jeppson', aliases: ['jeppson'], distanceMeters: 94, note: '1952 · Atalanta → Napoli (£52k)' },
    { name: 'Jackie Sewell', aliases: ['sewell'], distanceMeters: 94, note: '1951 · Notts County → Sheffield Wed (£34.5k)' },
    { name: 'Trevor Ford', distanceMeters: 92, note: '1950 · Aston Villa → Sunderland (£30k)' },
    { name: 'Eddie Quigley', aliases: ['quigley'], distanceMeters: 95, note: '1949 · Sheffield Wed → Preston (£26.5k)' },
    { name: 'Johnny Morris', distanceMeters: 95, note: '1949 · Man Utd → Derby (£24k)' },
    { name: 'Billy Steel', distanceMeters: 94, note: '1947 · Morton → Derby (£15.5k)' },
    { name: 'Tommy Lawton', aliases: ['lawton'], distanceMeters: 88, note: '1947 · Chelsea → Notts County (£20k)' },
    { name: 'Bob Kelly', distanceMeters: 94, note: '1925 · Burnley → Sunderland (£6.5k)' },
    { name: 'Warney Cresswell', aliases: ['cresswell'], distanceMeters: 96, note: '1922 · South Shields → Sunderland (£5.5k)' },
    { name: 'Syd Puddefoot', aliases: ['puddefoot'], distanceMeters: 96, note: '1922 · West Ham → Falkirk (£5k)' },
    { name: 'David McLean', distanceMeters: 96, note: '1920 · Bradford → Sheffield Wed (£3.5k)' },
    { name: 'Percy Dawson', distanceMeters: 96, note: '1914 · Hearts → Blackburn (£2.5k)' },
    { name: 'Tommy Barber', distanceMeters: 96, note: '1913 · Bolton → Aston Villa (£2k)' },
    { name: 'Daniel Shea', distanceMeters: 96, note: '1913 · West Ham → Blackburn (£2k)' },
    { name: 'Andy McCombie', aliases: ['mccombie'], distanceMeters: 96, note: '1904 · Sunderland → Newcastle (£700)' },
    { name: 'Ben Green', distanceMeters: 96, note: '1903 · Barnsley → Small Heath (£500)' },
  ],

  // #60 — Copa Libertadores Winners
  copa_libertadores_winners: [
    // Modern
    { name: 'Bruno Henrique', distanceMeters: 52, note: 'Flamengo (2019, 2022)' },
    { name: 'Everton Ribeiro', distanceMeters: 58, note: 'Flamengo (2019, 2022)' },
    { name: 'David Luiz', distanceMeters: 30, note: 'Flamengo (2022)' },
    { name: 'Rafinha', distanceMeters: 44, note: 'Flamengo (2019)' },
    { name: 'Gerson', distanceMeters: 48, note: 'Flamengo (2019)' },
    { name: 'Pedro', aliases: ['pedro guilherme'], distanceMeters: 46, note: 'Flamengo (2022)' },
    { name: 'Diego Alves', distanceMeters: 50, note: 'Flamengo (2019, 2022)' },
    { name: 'Rodrigo Caio', distanceMeters: 62, note: 'Flamengo (2019, 2022)' },
    { name: 'Franco Armani', aliases: ['armani'], distanceMeters: 50, note: 'Atlético Nacional (2016) & River Plate (2018)' },
    { name: 'Lucas Pratto', aliases: ['pratto'], distanceMeters: 60, note: 'River Plate (2018)' },
    { name: 'Gonzalo Martínez', aliases: ['pity martinez', 'pity'], distanceMeters: 66, note: 'River Plate (2018 final goal)' },
    { name: 'Nacho Fernández', aliases: ['nacho fernandez'], distanceMeters: 62, note: 'River Plate (2018)' },
    { name: 'Lucas Alario', aliases: ['alario'], distanceMeters: 58, note: 'River Plate (2015)' },
    { name: 'Ramiro Funes Mori', aliases: ['funes mori'], distanceMeters: 56, note: 'River Plate (2015)' },
    { name: 'Jonatan Maidana', aliases: ['maidana'], distanceMeters: 68, note: 'River Plate (2015, 2018)' },
    { name: 'Leonardo Ponzio', aliases: ['ponzio'], distanceMeters: 64, note: 'River Plate (2015, 2018)' },
    { name: 'Rony', distanceMeters: 60, note: 'Palmeiras (2020, 2021)' },
    { name: 'Dudu', distanceMeters: 58, note: 'Palmeiras (2020, 2021)' },
    { name: 'Weverton', distanceMeters: 54, note: 'Palmeiras (2020, 2021)' },
    { name: 'Gustavo Gómez', aliases: ['gustavo gomez'], distanceMeters: 56, note: 'Palmeiras (2020, 2021)' },
    { name: 'Gustavo Scarpa', aliases: ['scarpa'], distanceMeters: 58, note: 'Palmeiras (2020, 2021)' },
    { name: 'Marcos Rocha', distanceMeters: 64, note: 'Atlético Mineiro (2013) & Palmeiras (2020, 2021)' },
    { name: 'Deyverson', distanceMeters: 70, note: 'Palmeiras (2021 final winner)' },
    { name: 'Felipe Melo', distanceMeters: 42, note: 'Palmeiras (2020, 2021) & Fluminense (2023)' },
    { name: 'John Kennedy', distanceMeters: 66, note: 'Fluminense (2023 ET winner)' },
    { name: 'André', aliases: ['andre trindade'], distanceMeters: 52, note: 'Fluminense (2023)' },
    { name: 'Jhon Arias', aliases: ['arias'], distanceMeters: 60, note: 'Fluminense (2023)' },
    { name: 'Luiz Henrique', distanceMeters: 52, note: 'Botafogo (2024)' },
    { name: 'Igor Jesus', distanceMeters: 58, note: 'Botafogo (2024)' },
    { name: 'Jefferson Savarino', aliases: ['savarino'], distanceMeters: 70, note: 'Botafogo (2024)' },
    { name: 'Júnior Santos', aliases: ['junior santos'], distanceMeters: 72, note: 'Botafogo (2024 top scorer)' },
    { name: 'Pedro Geromel', aliases: ['geromel'], distanceMeters: 70, note: 'Grêmio (2017)' },
    { name: 'Luan', distanceMeters: 68, note: 'Grêmio (2017 MVP)' },
    { name: 'Miguel Borja', aliases: ['borja'], distanceMeters: 66, note: 'Atlético Nacional (2016)' },
    // 2000–2014
    { name: 'Guillermo Barros Schelotto', aliases: ['schellotto', 'schelotto'], distanceMeters: 66, note: 'Boca Juniors (2000, 2001, 2003, 2007)' },
    { name: 'Jorge Bermúdez', aliases: ['bermudez'], distanceMeters: 74, note: 'Boca Juniors (2000, 2001)' },
    { name: 'Mauricio Serna', aliases: ['serna', 'chicho serna'], distanceMeters: 76, note: 'Boca Juniors (2000, 2001)' },
    { name: 'Roberto Abbondanzieri', aliases: ['abbondanzieri', 'pato abbondanzieri'], distanceMeters: 70, note: 'Boca Juniors (2000, 2001, 2003)' },
    { name: 'Rodrigo Palacio', aliases: ['palacio'], distanceMeters: 56, note: 'Boca Juniors (2007)' },
    { name: 'Éver Banega', aliases: ['banega'], distanceMeters: 48, note: 'Boca Juniors (2007)' },
    { name: 'Elano', distanceMeters: 54, note: 'Santos (2011)' },
    { name: 'Jô', aliases: ['jo'], distanceMeters: 60, note: 'Atlético Mineiro (2013)' },
    { name: 'Diego Tardelli', aliases: ['tardelli'], distanceMeters: 68, note: 'Atlético Mineiro (2013)' },
    { name: 'Victor', distanceMeters: 66, note: 'Atlético Mineiro (2013)' },
    { name: 'Cássio', aliases: ['cassio'], distanceMeters: 58, note: 'Corinthians (2012)' },
    { name: 'Cicinho', distanceMeters: 62, note: 'São Paulo (2005)' },
    { name: 'Rafael Sóbis', aliases: ['sobis', 'rafael sobis'], distanceMeters: 74, note: 'Internacional (2006, 2010)' },
    { name: 'Fernandão', aliases: ['fernandao'], distanceMeters: 76, note: 'Internacional (2006 captain)' },
    { name: 'Mauro Boselli', aliases: ['boselli'], distanceMeters: 74, note: 'Estudiantes (2009)' },
    // Classic
    { name: 'Júnior', aliases: ['junior', 'leovegildo'], distanceMeters: 62, note: 'Flamengo (1981)' },
    { name: 'Toninho Cerezo', aliases: ['cerezo'], distanceMeters: 68, note: 'São Paulo (1992, 1993)' },
    { name: 'Müller', aliases: ['muller brazil'], distanceMeters: 70, note: 'São Paulo (1992, 1993)' },
    { name: 'Juan Pablo Sorín', aliases: ['sorin'], distanceMeters: 60, note: 'River Plate (1996)' },
    { name: 'Matías Almeyda', aliases: ['almeyda'], distanceMeters: 58, note: 'River Plate (1996)' },
    { name: 'Germán Burgos', aliases: ['burgos'], distanceMeters: 64, note: 'River Plate (1996)' },
    { name: 'Marcelo Gallardo', aliases: ['gallardo'], distanceMeters: 56, note: 'River Plate (1996 player, 2015 & 2018 coach)' },
    { name: 'Daniel Bertoni', aliases: ['bertoni'], distanceMeters: 76, note: 'Independiente (1973, 1974, 1975)' },
    { name: 'Jorge Burruchaga', aliases: ['burruchaga'], distanceMeters: 68, note: 'Independiente (1984)' },
    { name: 'Oscar Ruggeri', aliases: ['ruggeri'], distanceMeters: 68, note: 'River Plate (1986)' },
    { name: 'Nery Pumpido', aliases: ['pumpido'], distanceMeters: 74, note: 'River Plate (1986)' },
    { name: 'César Sampaio', aliases: ['cesar sampaio'], distanceMeters: 72, note: 'Palmeiras (1999)' },
    { name: 'Roque Júnior', aliases: ['roque junior'], distanceMeters: 68, note: 'Palmeiras (1999)' },
    { name: 'Alex', aliases: ['alex palmeiras', 'alex de souza'], distanceMeters: 66, note: 'Palmeiras (1999)' },
    { name: 'Renato Gaúcho', aliases: ['renato gaucho', 'renato portaluppi'], distanceMeters: 72, note: 'Grêmio (1983 player, 2017 coach)' },
    { name: 'Pepe', aliases: ['jose macia'], distanceMeters: 78, note: 'Santos (1962, 1963)' },
    { name: 'Coutinho', distanceMeters: 80, note: 'Santos (1962, 1963)' },
    { name: 'Gilmar', distanceMeters: 82, note: 'Santos (1962, 1963)' },
    { name: 'Pedro Rocha', distanceMeters: 88, note: 'Peñarol (1961, 1966)' },
    { name: 'Fernando Morena', distanceMeters: 92, note: 'Peñarol (1982)' },
  ],
};

const TOP5_COUNTRIES = new Set(['England', 'Spain', 'Italy', 'Germany', 'France']);

const REFERENCE_YEAR = 2026;
const REFERENCE_MONTH = 12;
const REFERENCE_DAY = 20;

function getPlayerAgeAtReference(birthDate: string): number {
  const [y, m, d] = birthDate.split('-').map(Number);
  if (!Number.isFinite(y)) return 0;
  let age = REFERENCE_YEAR - y;
  if (m > REFERENCE_MONTH || (m === REFERENCE_MONTH && d > REFERENCE_DAY)) {
    age -= 1;
  }
  return age;
}

const SHARED_PLAYER_BY_NORM = new Map<string, SharedPlayerRaw>();
for (const p of SHARED_PLAYERS_POOL) {
  const keys = [p.name, ...(p.aliases ?? [])];
  for (const k of keys) {
    const nk = normalizeRuleKey(k);
    if (nk && !SHARED_PLAYER_BY_NORM.has(nk)) {
      SHARED_PLAYER_BY_NORM.set(nk, p);
    }
  }
}

/**
 * Computes live dataset matches from `SHARED_PLAYERS_POOL` for rules where the
 * active player database provides trustworthy position/age/club metadata.
 */
function getLiveDatasetCandidates(ruleId: RareCallValidationRuleId): RuleRegistryCandidate[] {
  if (ruleId === 'over_35_europe_scorers') {
    return SHARED_PLAYERS_POOL.filter((p) => {
      if (p.positionGroup === 'GK') return false;
      if (p.team === 'Free Agent') return false;
      if (!TOP5_COUNTRIES.has(p.teamCountry)) return false;
      if (p.careerGoals <= 0) return false;
      return getPlayerAgeAtReference(p.birthDate) >= 35;
    }).map((p) => ({
      name: p.name,
      aliases: p.aliases,
      distanceMeters: p.marketValueMillions >= 20 ? 34 : 52,
      note: `${p.team} (${p.position}, age ${getPlayerAgeAtReference(p.birthDate)} · active Top-5)`,
      positionGroup: p.positionGroup,
    }));
  }

  return [];
}

/**
 * Returns whether a normalized player name is explicitly disallowed by a question's
 * position-based validation rule (e.g., excluding GKs on #55 or non-DEFs on #52).
 */
export function isDisallowedByRulePosition(
  question: RareCallQuestion,
  candidateName: string,
): boolean {
  const rule = question.validationRule;
  if (!rule) return false;

  if (isBlockedTeammateSelfInput(rule.id, candidateName)) {
    return true;
  }

  const norm = normalizeRuleKey(candidateName);
  const shared = SHARED_PLAYER_BY_NORM.get(norm);
  if (!shared) return false;

  if (rule.excludePositions?.includes(shared.positionGroup)) {
    return true;
  }
  if (rule.requirePositionGroups?.length && !rule.requirePositionGroups.includes(shared.positionGroup)) {
    return true;
  }
  return false;
}

interface ClubMetadataAllowlistEntry extends RuleRegistryCandidate {
  clubs: string[];
}

/**
 * Client-side metadata allowlist/alias fallback for known valid Barcelona answers
 * (including "Dro" / "Dro Fernandez" and "Ferran Torres") so they are recognized
 * and accepted even when `public.players` only lists a single club (e.g. PSG).
 * Never mutates `public.players` or `SHARED_PLAYERS_POOL`.
 */
const BARCELONA_RARE_CALL_ALLOWLIST: ClubMetadataAllowlistEntry[] = [
  {
    name: 'Dro Fernandez',
    aliases: [
      'dro',
      'dro fernandez',
      'dro fernández',
      'pedro fernandez',
      'pedro fernández',
      'dro fernandez sarmiento',
      'pedro fernandez sarmiento',
    ],
    clubs: ['barcelona', 'fc barcelona', 'barca', 'paris saint germain', 'psg', 'paris sg', 'paris'],
    distanceMeters: 92,
    note: 'Barcelona & Paris Saint-Germain',
    positionGroup: 'MID',
  },
  {
    name: 'Ferran Torres',
    aliases: ['ferran', 'ferran torres', 'ferran torres garcia'],
    clubs: [
      'barcelona',
      'fc barcelona',
      'barca',
      'paris saint germain',
      'psg',
      'paris sg',
      'paris',
      'manchester city',
      'man city',
      'valencia',
    ],
    distanceMeters: 42,
    note: 'Barcelona & Paris Saint-Germain',
    positionGroup: 'FWD',
  },
];

const KNOWN_CLUB_PATTERNS: Array<{ id: string; pattern: RegExp }> = [
  { id: 'barcelona', pattern: /\b(?:fc )?(?:barcelona|barca)\b/ },
  { id: 'paris saint germain', pattern: /\b(?:paris saint germain|paris sg|psg)\b/ },
  { id: 'manchester city', pattern: /\b(?:manchester city|man city)\b/ },
  { id: 'valencia', pattern: /\bvalencia\b/ },
  { id: 'atletico madrid', pattern: /\batletico(?: madrid)?\b/ },
  { id: 'real madrid', pattern: /\breal madrid\b/ },
  { id: 'liverpool', pattern: /\bliverpool\b/ },
  { id: 'manchester united', pattern: /\b(?:manchester united|man utd|man united)\b/ },
  { id: 'arsenal', pattern: /\barsenal\b/ },
  { id: 'ajax', pattern: /\bajax\b/ },
  { id: 'chelsea', pattern: /\bchelsea\b/ },
  { id: 'juventus', pattern: /\b(?:juventus|juve)\b/ },
  { id: 'inter milan', pattern: /\b(?:inter milan|internazionale)\b/ },
  { id: 'ac milan', pattern: /\bac milan\b/ },
  { id: 'bayern munich', pattern: /\bbayern(?: munich)?\b/ },
  { id: 'borussia dortmund', pattern: /\b(?:borussia dortmund|dortmund)\b/ },
  { id: 'tottenham', pattern: /\b(?:tottenham|spurs)\b/ },
  { id: 'marseille', pattern: /\bmarseille\b/ },
  { id: 'lyon', pattern: /\blyon\b/ },
  { id: 'roma', pattern: /\b(?:as )?roma\b/ },
  { id: 'napoli', pattern: /\bnapoli\b/ },
  { id: 'porto', pattern: /\bporto\b/ },
  { id: 'benfica', pattern: /\bbenfica\b/ },
];

export function getBarcelonaAllowlistCandidates(question: RareCallQuestion): RareCallAnswerOption[] {
  // Always apply to cur-rare-112 (Barcelona & PSG Crossovers)
  if (question.id === 'cur-rare-112') {
    return BARCELONA_RARE_CALL_ALLOWLIST.map((entry) => buildOption(entry));
  }

  const combinedText = normalizeRuleKey(`${question.topic} ${question.prompt} ${question.criteria ?? ''}`);
  const mentionsBarcelona = /\b(?:fc )?(?:barcelona|barca)\b/.test(combinedText);
  if (!mentionsBarcelona) return [];

  // Only apply to player prompts (exclude pure club/team prompts)
  const asksForPlayer = /\b(?:player|players|who has played|who played|footballer|scorer|teammate)\b/.test(
    combinedText,
  );
  if (!asksForPlayer) return [];

  // Rule-backed and teammate prompts are validated by their dedicated rules
  if (question.validationRule) {
    return [];
  }

  const requiredClubs = KNOWN_CLUB_PATTERNS.filter(({ pattern }) => pattern.test(combinedText)).map(
    ({ id }) => id,
  );

  const matching = BARCELONA_RARE_CALL_ALLOWLIST.filter((entry) =>
    requiredClubs.every((club) => entry.clubs.includes(club)),
  );

  return matching.map((entry) => {
    const dynamicNote =
      requiredClubs.includes('manchester city') && !requiredClubs.includes('paris saint germain')
        ? 'Barcelona & Manchester City'
        : entry.note;
    return buildOption({
      ...entry,
      note: dynamicNote,
    });
  });
}

const EXTRA_PROMPT_ALLOWLIST: Partial<Record<string, RuleRegistryCandidate[]>> = {
  'cur-rare-26': [
    { name: 'Désiré Doué', aliases: ['Desire Doue', 'Doue', 'Doué'], distanceMeters: 36, note: '2025 brace (PSG)' },
    { name: 'Achraf Hakimi', aliases: ['Hakimi', 'Achraf Hakimi'], distanceMeters: 42, note: '2025 (PSG)' },
    { name: 'Khvicha Kvaratskhelia', aliases: ['Kvaratskhelia', 'Khvicha', 'Kvara', 'Khvicha Kvaratskhelia'], distanceMeters: 44, note: '2025 (PSG)' },
    { name: 'Casemiro', aliases: ['Casemiro', 'Carlos Henrique Casimiro'], distanceMeters: 58, note: '2017 (Real Madrid)' },
    { name: 'Senny Mayulu', aliases: ['Mayulu', 'Senny Mayulu'], distanceMeters: 78, note: '2025 (PSG)' },
    { name: 'Neymar', aliases: ['neymar jr'], distanceMeters: 25, note: '2015 (Barcelona)' },
    { name: 'Luis Suárez', aliases: ['suarez', 'luis suarez'], distanceMeters: 27, note: '2015 (Barcelona)' },
    { name: 'Wayne Rooney', aliases: ['rooney'], distanceMeters: 37, note: '2011 (Man Utd)' },
    { name: 'Frank Lampard', aliases: ['lampard'], distanceMeters: 39, note: '2008 (Chelsea)' },
    { name: 'Thomas Müller', aliases: ['thomas muller', 'muller'], distanceMeters: 40, note: '2012 (Bayern Munich)' },
    { name: 'Sadio Mané', aliases: ['sadio mane', 'mane'], distanceMeters: 41, note: '2018 (Liverpool)' },
    { name: 'Marcelo', aliases: ['marcelo vieira'], distanceMeters: 45, note: '2014 (Real Madrid)' },
    { name: 'Xabi Alonso', aliases: ['alonso'], distanceMeters: 50, note: '2005 (Liverpool)' },
    { name: 'David Villa', aliases: ['villa'], distanceMeters: 51, note: '2011 (Barcelona)' },
    { name: 'Ivan Rakitić', aliases: ['ivan rakitic', 'rakitic'], distanceMeters: 57, note: '2015 (Barcelona)' },
    { name: 'Pedro', aliases: ['pedro rodriguez'], distanceMeters: 59, note: '2011 (Barcelona)' },
    { name: 'Marco Asensio', aliases: ['asensio'], distanceMeters: 63, note: '2017 (Real Madrid)' },
    { name: 'Álvaro Morata', aliases: ['alvaro morata', 'morata'], distanceMeters: 65, note: '2015 (Juventus)' },
    { name: 'Diego Godín', aliases: ['diego godin', 'godin'], distanceMeters: 70, note: '2014 (Atlético Madrid)' },
    { name: 'Deco', distanceMeters: 71, note: '2004 (Porto)' },
    { name: 'Yannick Carrasco', aliases: ['carrasco'], distanceMeters: 72, note: '2016 (Atlético Madrid)' },
    { name: 'Dirk Kuyt', aliases: ['kuyt'], distanceMeters: 73, note: '2007 (Liverpool)' },
    { name: 'Fernando Morientes', aliases: ['morientes'], distanceMeters: 77, note: '2000 (Real Madrid)' },
    { name: 'Steve McManaman', aliases: ['mcmanaman'], distanceMeters: 80, note: '2000 (Real Madrid)' },
    { name: 'Lúcio', aliases: ['lucio'], distanceMeters: 84, note: '2002 (Bayer Leverkusen)' },
    { name: 'Stefan Effenberg', aliases: ['effenberg'], distanceMeters: 85, note: '2001 (Bayern Munich)' },
    { name: 'Gaizka Mendieta', aliases: ['mendieta'], distanceMeters: 86, note: '2001 (Valencia)' },
    { name: 'Carlos Alberto', distanceMeters: 90, note: '2004 (Porto)' },
  ],
  'cur-rare-99': [
    {
      name: 'Anatoliy Trubin',
      aliases: ['Trubin', 'Anatoly Trubin', 'Анатолий Трубин'],
      distanceMeters: 76,
      note: 'Official senior goal (Benfica)',
    },
  ],
};

const resolvedPoolCache = new Map<string, RareCallAnswerOption[]>();

/**
 * Builds the unified validation/display answer pool for a Rare Call question:
 * 1. Starts with `question.validAnswers` (preserving the canonical 100m GOAT pick and group metadata).
 * 2. Applies explicit non-mutating client metadata allowlist fallbacks (e.g., "Dro" & "Ferran Torres" for Barcelona/PSG prompts, "Anatoliy Trubin" for Goalscoring Goalkeepers).
 * 3. For rule-backed prompts, merges verified extended registry entries and live metadata-qualified entries.
 */
export function getResolvedRareCallAnswers(question: RareCallQuestion): RareCallAnswerOption[] {
  const barcaFallback = getBarcelonaAllowlistCandidates(question);
  const promptFallback = (EXTRA_PROMPT_ALLOWLIST[question.id] ?? []).map((entry) =>
    buildOption(entry),
  );
  if (!question.validationRule && barcaFallback.length === 0 && promptFallback.length === 0) {
    return question.validAnswers;
  }

  const ruleTag = question.validationRule?.id ?? 'none';
  const cacheKey = `${question.id}::${ruleTag}::${question.validAnswers.length}::${barcaFallback.length}::${promptFallback.length}`;
  const cached = resolvedPoolCache.get(cacheKey);
  if (cached) return cached;

  const seen = new Set<string>();
  const merged: RareCallAnswerOption[] = [];

  const register = (option: RareCallAnswerOption, allowDisallowedPosition = false) => {
    const key = normalizeRuleKey(option.name);
    if (!key || seen.has(key)) return;
    if (!allowDisallowedPosition && isDisallowedByRulePosition(question, option.name)) {
      return;
    }
    seen.add(key);
    merged.push(option);
  };

  for (const ans of question.validAnswers) {
    register(ans, true);
  }

  for (const fallbackAns of barcaFallback) {
    register(fallbackAns, false);
  }

  for (const promptAns of promptFallback) {
    register(promptAns, true);
  }

  if (question.validationRule) {
    const ruleId = question.validationRule.id;

    if (isTeammateRuleId(ruleId)) {
      for (const extra of EXTRA_HISTORICAL_TEAMMATES[ruleId] ?? []) {
        register(buildOption(extra));
      }
      for (const live of getLiveTeammateCandidates(ruleId)) {
        register(buildOption(live));
      }
    } else {
      for (const extra of RULE_EXTRA_CANDIDATES[ruleId] ?? []) {
        if (
          question.validationRule.excludePositions &&
          extra.positionGroup &&
          question.validationRule.excludePositions.includes(extra.positionGroup)
        ) {
          continue;
        }
        if (
          question.validationRule.requirePositionGroups?.length &&
          extra.positionGroup &&
          !question.validationRule.requirePositionGroups.includes(extra.positionGroup)
        ) {
          continue;
        }
        register(buildOption(extra));
      }

      for (const live of getLiveDatasetCandidates(ruleId)) {
        register(buildOption(live));
      }
    }
  }

  resolvedPoolCache.set(cacheKey, merged);
  return merged;
}

/**
 * Computes additional valid matches beyond `question.validAnswers` (including
 * extended rule-engine entries and client-side metadata allowlist fallbacks).
 */
export function getExtraRuleMatchCount(question: RareCallQuestion): number {
  const resolved = getResolvedRareCallAnswers(question);
  return Math.max(0, resolved.length - question.validAnswers.length);
}
