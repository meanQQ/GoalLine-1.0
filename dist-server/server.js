// server.ts
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// server/geminiEngine.ts
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

// src/data/careerTrailBankPart1.ts
var CAREER_TRAIL_ENTRIES_PART_1 = [
  {
    id: "cur-career-01",
    topic: "Midfield Architect",
    answer: "Xabi Alonso",
    aliases: ["xabi alonso", "alonso"],
    clues: [
      "Basque midfielder who began his senior career with Real Sociedad in La Liga.",
      "Scored the equaliser in Istanbul as Liverpool overturned a 3\u20130 deficit to win the 2005 Champions League.",
      "Won La Decima with Real Madrid in 2014 before collecting three straight Bundesliga titles at Bayern Munich.",
      "Lifted Euro 2008, the 2010 World Cup, and Euro 2012 with Spain before coaching Bayer Leverkusen to an unbeaten league title."
    ],
    difficulty: 2,
    note: "Xabi Alonso starred for Real Sociedad, Liverpool, Real Madrid, Bayern Munich, and Spain before moving into elite management."
  },
  {
    id: "cur-career-02",
    topic: "Munich Hero",
    answer: "Didier Drogba",
    aliases: ["didier drogba", "drogba"],
    clues: [
      "Ivorian striker who netted 19 Ligue 1 goals for Marseille in 2003\u201304 to earn a \xA324m switch to England.",
      "Won four Premier League titles and four FA Cups across two spells in West London.",
      "Became Ivory Coast\u2019s all-time top scorer with 65 goals and played at three World Cups.",
      "Headed the 88th-minute equaliser and buried the winning penalty in Chelsea\u2019s 2012 Champions League final."
    ],
    difficulty: 1,
    note: "Didier Drogba became a Chelsea and Ivory Coast icon, famous for delivering in major cup finals."
  },
  {
    id: "cur-career-03",
    topic: "Nomadic Goalscorer",
    answer: "Zlatan Ibrahimovic",
    aliases: ["zlatan ibrahimovic", "ibrahimovic", "zlatan"],
    clues: [
      "Tall Swedish striker who left Malmo FF for Ajax, winning two Eredivisie titles before moving to Turin in 2004.",
      "Represented Juventus, Inter Milan, Barcelona, and AC Milan across an extraordinary seven-year span.",
      "Won domestic league championships in four countries yet never lifted the UEFA Champions League.",
      "Hit a famous 30-yard bicycle kick against England, scored 156 goals for PSG, and retired at AC Milan in 2023."
    ],
    difficulty: 1,
    note: "Zlatan Ibrahimovic scored over 500 career goals across nine clubs in Europe and MLS."
  },
  {
    id: "cur-career-04",
    topic: "Croatian Maestro",
    answer: "Luka Modric",
    aliases: ["luka modric", "modric"],
    clues: [
      "Croatian playmaker who progressed from Dinamo Zagreb to four seasons at Tottenham Hotspur from 2008 to 2012.",
      "Delivered the corner kick for Sergio Ramos\u2019s 92:48 equaliser in the 2014 Champions League final.",
      "Captained Croatia to the 2018 World Cup final and won the Ballon d\u2019Or to end a decade-long duopoly.",
      "Departed Real Madrid in 2025 with 28 trophies and six Champions Leagues before joining AC Milan."
    ],
    difficulty: 1,
    note: "Luka Modric won six Champions League crowns and the 2018 Ballon d\u2019Or at Real Madrid before joining AC Milan."
  },
  {
    id: "cur-career-05",
    topic: "Highbury King",
    answer: "Thierry Henry",
    aliases: ["thierry henry", "henry"],
    clues: [
      "French forward who won Ligue 1 with Monaco and lifted the 1998 World Cup on home soil at age 20.",
      "Endured a brief 1999 spell as a wing-back at Juventus before Arsene Wenger converted him into a centre-forward.",
      "Collected four Premier League Golden Boots and spearheaded an unbeaten 2003\u201304 English top-flight campaign.",
      "Became Arsenal\u2019s all-time top scorer with 228 goals before winning the 2009 European treble at Barcelona."
    ],
    difficulty: 1,
    note: "Thierry Henry combined blistering pace with side-foot finishes to define Arsenal\u2019s Invincibles era."
  },
  {
    id: "cur-career-06",
    topic: "Il Maestro",
    answer: "Andrea Pirlo",
    aliases: ["andrea pirlo", "pirlo"],
    clues: [
      "Italian playmaker who broke through at Brescia and had an early spell at Inter Milan before crossing the city in 2001.",
      "Won two Champions Leagues in a famed AC Milan midfield alongside Gennaro Gattuso and Clarence Seedorf.",
      "Chipped an audacious Panenka penalty past Joe Hart in the Euro 2012 quarter-finals.",
      "Played for Inter, AC Milan, and Juventus, and orchestrated Italy\u2019s 2006 World Cup triumph."
    ],
    difficulty: 1,
    note: "Andrea Pirlo redefined the deep-lying regista role in Serie A across AC Milan and Juventus."
  },
  {
    id: "cur-career-07",
    topic: "Cut-Inside Winger",
    answer: "Arjen Robben",
    aliases: ["arjen robben", "robben"],
    clues: [
      "Left-footed Dutch winger who rose at Groningen and PSV Eindhoven before signing for Chelsea in 2004.",
      "Won back-to-back Premier League titles under Jose Mourinho and a La Liga crown with Real Madrid.",
      "Was denied one-on-one by Iker Casillas\u2019s outstretched boot in the 2010 World Cup final.",
      "Spent a decade at Bayern Munich and scored the 89th-minute winner in the 2013 Champions League final at Wembley."
    ],
    difficulty: 1,
    note: "Arjen Robben made cutting inside from the right wing onto his left foot one of football\u2019s most unstoppable moves."
  },
  {
    id: "cur-career-08",
    topic: "Precision Sniper",
    answer: "Toni Kroos",
    aliases: ["toni kroos", "kroos"],
    clues: [
      "German midfielder who starred on loan at Bayer Leverkusen before winning the 2013 treble with Bayern Munich.",
      "Scored twice in two minutes during Germany\u2019s astonishing 7\u20131 World Cup semi-final victory over Brazil.",
      "Joined Real Madrid in 2014 and forged an iconic midfield trio alongside Luka Modric and Casemiro.",
      "Retired straight after Euro 2024 having lifted his sixth Champions League at Wembley weeks earlier."
    ],
    difficulty: 1,
    note: "Toni Kroos retired with six Champions League titles and the 2014 FIFA World Cup."
  },
  {
    id: "cur-career-09",
    topic: "Anfield Talisman",
    answer: "Mohamed Salah",
    aliases: ["mohamed salah", "mo salah", "salah"],
    clues: [
      "Egyptian winger who arrived in Europe with Swiss champions Basel in 2012.",
      "Found minutes scarce at Chelsea before reviving his career in Serie A with Fiorentina and Roma.",
      "Hit 32 goals in his debut Premier League campaign at Anfield to set a 38-game competition record.",
      "Won the 2019 Champions League and two Premier League titles at Liverpool before moving to Trabzonspor."
    ],
    difficulty: 1,
    note: "Mohamed Salah became a Premier League goalscoring legend at Liverpool before later joining Trabzonspor."
  },
  {
    id: "cur-career-10",
    topic: "Visionary Captain",
    answer: "Kevin De Bruyne",
    aliases: ["kevin de bruyne", "de bruyne", "kdb"],
    clues: [
      "Belgian midfielder who began at Genk before signing for Chelsea in 2012 and spending loans in Bremen.",
      "Claimed the 2014\u201315 Bundesliga Player of the Year award with VfL Wolfsburg after tallying 20 league assists.",
      "Lifted six Premier League titles and the 2023 continental treble under Pep Guardiola.",
      "Departed Manchester City for Napoli in 2025 as a club icon sitting second on the all-time Premier League assists table."
    ],
    difficulty: 1,
    note: "Kevin De Bruyne defined Manchester City\u2019s dominant era with six Premier League titles before joining Napoli in 2025."
  },
  {
    id: "cur-career-11",
    topic: "Record Finisher",
    answer: "Robert Lewandowski",
    aliases: ["robert lewandowski", "lewandowski"],
    clues: [
      "Polish striker who top-scored for Lech Poznan before Jurgen Klopp brought him to Borussia Dortmund in 2010.",
      "Scored all four goals in a single Champions League semi-final clash against Real Madrid in April 2013.",
      "Famously struck five goals in nine minutes off the bench for Bayern Munich against Wolfsburg.",
      "Broke Gerd Muller\u2019s 49-year-old Bundesliga record with 41 goals, won La Liga at Barcelona, and later joined Chicago Fire."
    ],
    difficulty: 1,
    note: "Robert Lewandowski scored over 340 goals for Bayern Munich and starred at Barcelona before moving to Chicago Fire."
  },
  {
    id: "cur-career-12",
    topic: "Big-Final Specialist",
    answer: "Angel Di Maria",
    aliases: ["angel di maria", "di maria"],
    clues: [
      "Left-footed Argentine winger who emerged at Rosario Central before shining in Portugal with Benfica.",
      "Named Man of the Match in the 2014 Champions League final as Real Madrid defeated Atletico in Lisbon.",
      "Later played for Manchester United, PSG, and Juventus, winning five Ligue 1 titles in Paris.",
      "Scored in four separate international finals for Argentina, including the 2021 Copa America and 2022 World Cup."
    ],
    difficulty: 2,
    note: "Angel Di Maria produced decisive goals on the grandest stages for Real Madrid and Argentina."
  },
  {
    id: "cur-career-13",
    topic: "92:48 Defender",
    answer: "Sergio Ramos",
    aliases: ["sergio ramos", "ramos"],
    clues: [
      "Spanish defender who began at Sevilla as an energetic full-back before moving to Madrid in 2005.",
      "Earned 180 caps for Spain while winning Euro 2008, the 2010 World Cup, and Euro 2012.",
      "Headed a 93rd-minute equaliser in the 2014 Champions League final to launch four European triumphs in five years.",
      "Captained Real Madrid for six seasons, spent two years at PSG, and surpassed 130 career goals from defence."
    ],
    difficulty: 1,
    note: "Sergio Ramos combined aggressive defending with clutch headers to win four Champions Leagues and a World Cup."
  },
  {
    id: "cur-career-14",
    topic: "Two-Club Miracle",
    answer: "N'Golo Kante",
    aliases: ["ngolo kante", "n'golo kante", "kante"],
    clues: [
      "Tireless French midfielder who played lower-league football at Boulogne before reaching Ligue 1 with Caen.",
      "Joined an English club for \xA35.6m in 2015 and immediately topped the league for tackles and interceptions.",
      "Became the first outfield player in the Premier League era to win consecutive titles with two different clubs.",
      "Won the 2018 World Cup with France and earned Man of the Match in Chelsea\u2019s 2021 Champions League final."
    ],
    difficulty: 1,
    note: "N\u2019Golo Kante won back-to-back Premier League titles with Leicester City and Chelsea plus the 2018 World Cup."
  },
  {
    id: "cur-career-15",
    topic: "Back-to-Back Trebles",
    answer: "Samuel Eto'o",
    aliases: ["samuel etoo", "samuel eto'o", "etoo", "eto'o"],
    clues: [
      "Cameroonian striker signed by Real Madrid as a teenager who starred on loan at Mallorca before a 2004 move.",
      "Scored crucial goals in both the 2006 and 2009 Champions League finals in Paris and Rome.",
      "Won four African Footballer of the Year honours and two Africa Cup of Nations titles.",
      "Remains the only player to win consecutive European trebles with Barcelona and Inter Milan."
    ],
    difficulty: 2,
    note: "Samuel Eto\u2019o won consecutive trebles in 2009 with Barcelona and 2010 with Inter Milan."
  },
  {
    id: "cur-career-16",
    topic: "Three-Club Champion",
    answer: "Clarence Seedorf",
    aliases: ["clarence seedorf", "seedorf"],
    clues: [
      "Surinamese-born Dutch midfielder who debuted for Ajax at age 16 as a teenage prodigy.",
      "Lifted the 1995 Champions League under Louis van Gaal before spells with Sampdoria and Real Madrid.",
      "Spent a decade wearing the number 10 shirt at AC Milan, winning two Serie A and two European crowns.",
      "Holds the unique distinction of winning the UEFA Champions League with three different clubs."
    ],
    difficulty: 2,
    note: "Clarence Seedorf lifted the Champions League with Ajax (1995), Real Madrid (1998), and AC Milan (2003 and 2007)."
  },
  {
    id: "cur-career-17",
    topic: "Penalty-Box Predator",
    answer: "Ruud van Nistelrooy",
    aliases: ["ruud van nistelrooy", "van nistelrooy", "nistelrooy"],
    clues: [
      "Dutch forward who rose through Den Bosch and Heerenveen before firing PSV Eindhoven to two league titles.",
      "Bounced back from a serious knee injury to score 150 goals across five seasons in England.",
      "Won both the 2002\u201303 Premier League Golden Boot and the 2006\u201307 La Liga Pichichi Trophy.",
      "Netted 56 Champions League goals for PSV, Manchester United, and Real Madrid\u2014almost all inside the box."
    ],
    difficulty: 2,
    note: "Ruud van Nistelrooy was one of Europe\u2019s deadliest penalty-box finishers during the 2000s."
  },
  {
    id: "cur-career-18",
    topic: "Youngest Gunner",
    answer: "Cesc Fabregas",
    aliases: ["cesc fabregas", "fabregas", "cesc"],
    clues: [
      "Spanish midfielder who grew up in La Masia alongside Lionel Messi before relocating to London at age 16.",
      "Became Arsenal\u2019s youngest first-team player in 2003 and took the club captaincy at age 21.",
      "Slipped the extra-time through-ball for Andres Iniesta\u2019s winning strike in the 2010 World Cup final.",
      "Returned to Barcelona, won two Premier Leagues at Chelsea, and later coached Como in Serie A."
    ],
    difficulty: 2,
    note: "Cesc Fabregas amassed 111 Premier League assists across Arsenal and Chelsea and won three straight major honours with Spain."
  },
  {
    id: "cur-career-19",
    topic: "Kyiv Overhead",
    answer: "Gareth Bale",
    aliases: ["gareth bale", "bale"],
    clues: [
      "Welsh international who started his professional career as an attacking left-back at Southampton.",
      "Won two PFA Players\u2019 Player of the Year awards after dazzling in North London with Tottenham Hotspur.",
      "Broke the world transfer record in 2013 and captained Wales to the Euro 2016 semi-finals.",
      "Won five Champions Leagues at Real Madrid and scored an iconic bicycle kick in the 2018 final in Kyiv."
    ],
    difficulty: 1,
    note: "Gareth Bale transitioned from left-back to five-time Champions League winner and Wales\u2019s all-time top scorer."
  },
  {
    id: "cur-career-20",
    topic: "Trophy Breakthrough",
    answer: "Harry Kane",
    aliases: ["harry kane", "kane"],
    clues: [
      "English striker who had early loan spells at Leyton Orient, Millwall, Norwich, and Leicester.",
      "Became the all-time leading goalscorer for both Tottenham Hotspur (280 goals) and England.",
      "Joined Bayern Munich in 2023 and broke his major-trophy wait by lifting the 2024\u201325 Bundesliga.",
      "Capped his prolific club and international scoring run by winning the 2026 Ballon d\u2019Or."
    ],
    difficulty: 1,
    note: "Harry Kane is Tottenham and England\u2019s record scorer, winning the 2024\u201325 Bundesliga and the 2026 Ballon d\u2019Or."
  },
  {
    id: "cur-career-21",
    topic: "2025 Ballon d\u2019Or",
    answer: "Ousmane Dembele",
    aliases: ["ousmane dembele", "dembele"],
    clues: [
      "Two-footed French winger who broke out at Stade Rennais before thrilling crowds at Borussia Dortmund.",
      "Joined Barcelona in a \u20AC105m+ move in 2017 and won the 2018 World Cup with France.",
      "Returned to Ligue 1 in 2023 as the focal point of Luis Enrique\u2019s attack in Paris.",
      "Led PSG to their first UEFA Champions League crown in 2025 and claimed the 2025 Ballon d\u2019Or."
    ],
    difficulty: 1,
    note: "Ousmane Dembele spearheaded PSG\u2019s 2025 Champions League triumph and won the 2025 Ballon d\u2019Or."
  },
  {
    id: "cur-career-22",
    topic: "Evergreen Keeper",
    answer: "Gianluigi Buffon",
    aliases: ["gianluigi buffon", "buffon", "gigi buffon"],
    clues: [
      "Italian goalkeeper who debuted in Serie A at age 17 for Parma and lifted the 1999 UEFA Cup.",
      "Transferred to Turin in 2001 for a goalkeeper world-record fee and stayed loyal during Serie B relegation.",
      "Made a vital extra-time save from Zinedine Zidane\u2019s header before winning the 2006 World Cup.",
      "Won 10 Serie A scudetti with Juventus and 176 Italy caps, yet retired without a Champions League medal."
    ],
    difficulty: 1,
    note: "Gianluigi Buffon starred for Parma, Juventus, PSG, and Italy across a 28-year senior career."
  },
  {
    id: "cur-career-23",
    topic: "El Mago",
    answer: "David Silva",
    aliases: ["david silva", "el mago"],
    clues: [
      "Diminutive Spanish midfielder from the Canary Islands who broke through at Valencia after loans at Eibar and Celta.",
      "Won Euro 2008, the 2010 World Cup, and Euro 2012\u2014heading the opener in the Euro 2012 final.",
      "Provided 93 Premier League assists across 10 seasons in Manchester, collecting four Premier League titles.",
      "Honoured with a statue outside the Etihad Stadium before winding down his career at Real Sociedad."
    ],
    difficulty: 2,
    note: "David Silva won 11 major trophies at Manchester City alongside Spain\u2019s golden generation."
  },
  {
    id: "cur-career-24",
    topic: "Seoul Icon",
    answer: "Son Heung-min",
    aliases: ["son heung-min", "son heung min", "heung-min son", "heung min son", "sonny"],
    clues: [
      "South Korean attacker who moved to Germany as a teenager to develop at Hamburger SV and Bayer Leverkusen.",
      "Became the first Asian player to win the Premier League Golden Boot with 23 non-penalty goals in 2021\u201322.",
      "Claimed the 2020 FIFA Puskas Award for a 70-yard solo run and finish against Burnley.",
      "Captained Tottenham Hotspur to their 2025 UEFA Europa League trophy before concluding his 10-year stay for LAFC."
    ],
    difficulty: 1,
    note: "Son Heung-min scored 173 goals for Tottenham Hotspur and lifted the 2025 Europa League as captain."
  },
  {
    id: "cur-career-25",
    topic: "Sweeper Keeper",
    answer: "Manuel Neuer",
    aliases: ["manuel neuer", "neuer"],
    clues: [
      "German goalkeeper who started at hometown club Schalke 04 before a high-profile 2011 domestic switch.",
      "Revolutionised the sweeper-keeper position with bold sprints outside his penalty area.",
      "Won the Golden Glove at the 2014 World Cup as Germany lifted the trophy in Brazil.",
      "Captained Bayern Munich to the 2020 continental treble, completing his second career treble in Bavaria."
    ],
    difficulty: 1,
    note: "Manuel Neuer won two trebles with Bayern Munich and redefined modern goalkeeping."
  },
  {
    id: "cur-career-26",
    topic: "San Iker",
    answer: "Iker Casillas",
    aliases: ["iker casillas", "casillas"],
    clues: [
      "Spanish goalkeeper who emerged from La Fabrica to start the 2000 Champions League final at age 19.",
      "Made a stunning toe-save to deny Arjen Robben in extra time of the 2010 World Cup final.",
      "Captained Spain to an unprecedented Euro 2008, 2010 World Cup, and Euro 2012 treble.",
      "Spent 16 senior seasons at Real Madrid before finishing his playing days at FC Porto."
    ],
    difficulty: 1,
    note: "Iker Casillas won five La Liga titles, three Champions Leagues, and three major tournaments with Spain."
  },
  {
    id: "cur-career-27",
    topic: "Helmeted Wall",
    answer: "Petr Cech",
    aliases: ["petr cech", "cech"],
    clues: [
      "Czech goalkeeper who starred at Sparta Prague and Rennes before moving to England in 2004.",
      "Kept 24 clean sheets in his debut Premier League campaign, conceding only 15 league goals all season.",
      "Wore protective headgear from 2007 onwards after suffering a fractured skull against Reading.",
      "Saved two penalties in the 2012 Champions League final shoot-out for Chelsea and holds the PL clean-sheet record (202)."
    ],
    difficulty: 2,
    note: "Petr Cech kept a record 202 Premier League clean sheets across Chelsea and Arsenal."
  },
  {
    id: "cur-career-28",
    topic: "Moscow Shootout Hero",
    answer: "Edwin van der Sar",
    aliases: ["edwin van der sar", "van der sar"],
    clues: [
      "Tall Dutch goalkeeper who won the 1995 Champions League as part of Louis van Gaal\u2019s young Ajax side.",
      "Had spells at Juventus and four seasons in West London with Fulham before a late-career move north.",
      "Went 1,311 consecutive Premier League minutes without conceding a goal in 2008\u201309.",
      "Saved Nicolas Anelka\u2019s penalty in Moscow to win the 2008 Champions League with Manchester United."
    ],
    difficulty: 2,
    note: "Edwin van der Sar won Champions League titles 13 years apart with Ajax (1995) and Manchester United (2008)."
  },
  {
    id: "cur-career-29",
    topic: "Der Titan",
    answer: "Oliver Kahn",
    aliases: ["oliver kahn", "kahn"],
    clues: [
      "Fierce German goalkeeper who began his career at Karlsruher SC before moving to Munich in 1994.",
      "Saved three penalties in the 2001 Champions League final shoot-out against Valencia in Milan.",
      "Won eight Bundesliga titles and later served as Bayern Munich\u2019s chief executive.",
      "Remains the only goalkeeper ever awarded the FIFA World Cup Golden Ball (2002)."
    ],
    difficulty: 2,
    note: "Oliver Kahn won the 2001 Champions League with Bayern and the 2002 World Cup Golden Ball."
  },
  {
    id: "cur-career-30",
    topic: "Rossoneri Eternal",
    answer: "Paolo Maldini",
    aliases: ["paolo maldini", "maldini"],
    clues: [
      "Italian defender who spent all 25 seasons of his senior career at a single club, following his father\u2019s footsteps.",
      "Transitioned seamlessly from world-class left-back into an imperious central defender in his thirties.",
      "Played 902 official matches for AC Milan and had his number 3 shirt retired.",
      "Lifted five European Cup / Champions League trophies across three different decades (1989 to 2007)."
    ],
    difficulty: 1,
    note: "Paolo Maldini spent 25 seasons at AC Milan, winning seven Serie A titles and five European Cups."
  },
  {
    id: "cur-career-31",
    topic: "Three Straight Finals",
    answer: "Cafu",
    aliases: ["cafu", "marcos evangelista de moraes"],
    clues: [
      "Tireless Brazilian right-back who won back-to-back Copa Libertadores titles with Sao Paulo in 1992 and 1993.",
      "Won the 2001 Serie A Scudetto with AS Roma under Fabio Capello before joining AC Milan in 2003.",
      "Earned a record 142 caps for Brazil and lifted the 2007 Champions League in Athens.",
      "Stands as the only player in history to appear in three consecutive FIFA World Cup finals (1994, 1998, 2002)."
    ],
    difficulty: 2,
    note: "Cafu is Brazil\u2019s most-capped men\u2019s player and appeared in three straight World Cup finals, winning two."
  },
  {
    id: "cur-career-32",
    topic: "Banana Free-Kick",
    answer: "Roberto Carlos",
    aliases: ["roberto carlos"],
    clues: [
      "Explosive Brazilian left-back who joined Inter Milan from Palmeiras before moving to Spain in 1996.",
      "Bent a gravity-defying 35-yard free-kick around France\u2019s wall at Le Tournoi in 1997.",
      "Served up the lofted cross for Zinedine Zidane\u2019s famous volley in the 2002 Champions League final.",
      "Spent 11 trophy-laden years at Real Madrid and won the 2002 World Cup with Brazil."
    ],
    difficulty: 1,
    note: "Roberto Carlos won three Champions Leagues with Real Madrid and the 2002 World Cup with Brazil."
  },
  {
    id: "cur-career-33",
    topic: "Bavarian Swiss Army",
    answer: "Philipp Lahm",
    aliases: ["philipp lahm", "lahm"],
    clues: [
      "Versatile German defender who honed his craft on a two-year loan at VfB Stuttgart from 2003 to 2005.",
      "Excelled at both left-back and right-back before Pep Guardiola deployed him in central midfield.",
      "Never received a red card across his entire senior club and international career.",
      "Captained Bayern Munich to the 2013 treble and Germany to the 2014 World Cup in Rio."
    ],
    difficulty: 2,
    note: "Philipp Lahm captained both Bayern Munich (2013 treble) and Germany (2014 World Cup) without ever being sent off."
  },
  {
    id: "cur-career-34",
    topic: "Anfield Colossus",
    answer: "Virgil van Dijk",
    aliases: ["virgil van dijk", "van dijk"],
    clues: [
      "Dutch centre-back who moved from FC Groningen to Scotland with Celtic in 2013.",
      "Excelled at Southampton before a \xA375m January 2018 transfer broke the world fee for a defender.",
      "Finished runner-up to Lionel Messi by seven voting points in the 2019 Ballon d\u2019Or.",
      "Captained Liverpool to the 2024\u201325 Premier League title after previously winning the 2019 Champions League."
    ],
    difficulty: 1,
    note: "Virgil van Dijk transformed Liverpool\u2019s defence, winning the Champions League and two Premier League titles."
  },
  {
    id: "cur-career-35",
    topic: "Berlin Wall",
    answer: "Fabio Cannavaro",
    aliases: ["fabio cannavaro", "cannavaro"],
    clues: [
      "Italian centre-back born in Naples who started at hometown Napoli and won the 1999 UEFA Cup at Parma.",
      "Spent spells at Inter Milan and Juventus before lifting consecutive La Liga crowns at Real Madrid.",
      "Captained Italy to victory at the 2006 World Cup without picking up a single yellow card.",
      "Remains the last defender to win the Ballon d\u2019Or (2006)."
    ],
    difficulty: 2,
    note: "Fabio Cannavaro captained Italy to the 2006 World Cup and won that year\u2019s Ballon d\u2019Or."
  },
  {
    id: "cur-career-36",
    topic: "Madrid Wingback",
    answer: "Marcelo",
    aliases: ["marcelo", "marcelo vieira"],
    clues: [
      "Flamboyant Brazilian left-back signed from Fluminense in January 2007 as a teenager.",
      "Scored an extra-time strike in the 2014 Champions League final and assisted Gareth Bale\u2019s overhead kick in 2018.",
      "Returned to Fluminense in 2023 and lifted the Copa Libertadores in Rio de Janeiro.",
      "Won five Champions League trophies across 15 seasons at Real Madrid."
    ],
    difficulty: 2,
    note: "Marcelo won 25 trophies at Real Madrid, including five UEFA Champions League titles."
  },
  {
    id: "cur-career-37",
    topic: "Serial Trophy Winner",
    answer: "Dani Alves",
    aliases: ["dani alves", "alves"],
    clues: [
      "Attack-minded Brazilian right-back who won back-to-back UEFA Cups with Sevilla in 2006 and 2007.",
      "Formed a telepathic right-flank partnership with Lionel Messi under Pep Guardiola.",
      "Later won domestic titles in Italy and France with Juventus and PSG.",
      "Collected over 40 major senior trophies across Sevilla, Barcelona, Juventus, PSG, and Brazil."
    ],
    difficulty: 2,
    note: "Dani Alves starred at Sevilla, Barcelona, Juventus, and PSG, winning three Champions Leagues."
  },
  {
    id: "cur-career-38",
    topic: "Old Trafford Rock",
    answer: "Nemanja Vidic",
    aliases: ["nemanja vidic", "vidic"],
    clues: [
      "Serbian centre-back who played for Red Star Belgrade and Spartak Moscow before moving to England in 2006.",
      "Formed one of Premier League history\u2019s stingiest defensive partnerships alongside Rio Ferdinand.",
      "Won five Premier League titles and the 2008 Champions League in Moscow.",
      "Remains one of the very few defenders to win the Premier League Player of the Season award twice."
    ],
    difficulty: 2,
    note: "Nemanja Vidic captained Manchester United and won five Premier League titles and the 2008 Champions League."
  },
  {
    id: "cur-career-39",
    topic: "Seven-Time FA Cup King",
    answer: "Ashley Cole",
    aliases: ["ashley cole"],
    clues: [
      "English left-back who graduated from Arsenal\u2019s academy and played an integral role in the 2003\u201304 Invincibles.",
      "Completed a fierce cross-London move in 2006 and earned 107 caps for England.",
      "Won the 2012 Champions League final in Munich and later played for AS Roma and LA Galaxy.",
      "Holds the all-time record for the most FA Cup winner\u2019s medals with seven."
    ],
    difficulty: 2,
    note: "Ashley Cole won three Premier Leagues, a Champions League, and a record seven FA Cups across Arsenal and Chelsea."
  },
  {
    id: "cur-career-40",
    topic: "Il Capitano",
    answer: "Javier Zanetti",
    aliases: ["javier zanetti", "zanetti"],
    clues: [
      "Durable Argentine utility player signed from Banfield in 1995 as one of Massimo Moratti\u2019s first purchases.",
      "Appeared in 858 official matches for Inter Milan across 19 seasons in Serie A.",
      "Won five consecutive Scudetti between 2006 and 2010 and played 145 times for Argentina.",
      "Captained Inter Milan to the historic 2010 continental treble under Jose Mourinho."
    ],
    difficulty: 2,
    note: "Javier Zanetti made a club-record 858 appearances for Inter Milan and lifted the 2010 Champions League as captain."
  },
  {
    id: "cur-career-41",
    topic: "Back-to-Back Club Winner",
    answer: "Gerard Pique",
    aliases: ["gerard pique", "pique"],
    clues: [
      "Catalan centre-back who left La Masia as a teenager for Manchester United and spent a loan at Real Zaragoza.",
      "One of just a handful of players to win consecutive Champions League titles with two different clubs (2008 & 2009).",
      "Anchored Spain\u2019s defence for the 2010 World Cup and Euro 2012 triumphs.",
      "Won 30 major trophies after returning to Barcelona, retiring as a club legend in 2022."
    ],
    difficulty: 2,
    note: "Gerard Pique won Champions Leagues in 2008 with Manchester United and 2009, 2011, and 2015 with Barcelona."
  },
  {
    id: "cur-career-42",
    topic: "Glasgow Volley",
    answer: "Zinedine Zidane",
    aliases: ["zinedine zidane", "zidane", "zizou"],
    clues: [
      "French playmaker born in Marseille who rose through Cannes and Bordeaux before joining Juventus in 1996.",
      "Headed two goals in the 1998 World Cup final in Paris and later won the 1998 Ballon d\u2019Or.",
      "Scored an iconic left-footed volley at Hampden Park to win the 2002 Champions League final.",
      "Retired after the 2006 World Cup final before coaching Real Madrid to three straight Champions Leagues."
    ],
    difficulty: 1,
    note: "Zinedine Zidane starred for Juventus, Real Madrid, and France, later winning three straight UCLs as coach."
  },
  {
    id: "cur-career-43",
    topic: "Bernabeu Standing Ovation",
    answer: "Ronaldinho",
    aliases: ["ronaldinho", "ronaldinho gaucho"],
    clues: [
      "Joyful Brazilian forward who started at Gremio before dazzling Europe with PSG from 2001.",
      "Lofted a 40-yard free-kick over David Seaman as Brazil won the 2002 World Cup.",
      "Earned a standing ovation from Real Madrid supporters at the Bernabeu in November 2005.",
      "Won the 2005 Ballon d\u2019Or and 2006 Champions League at Barcelona, plus a 2013 Copa Libertadores with Atletico Mineiro."
    ],
    difficulty: 1,
    note: "Ronaldinho won the World Cup, Champions League, Copa Libertadores, and 2005 Ballon d\u2019Or."
  },
  {
    id: "cur-career-44",
    topic: "Athens Showstopper",
    answer: "Kaka",
    aliases: ["kaka", "ricardo kaka"],
    clues: [
      "Graceful Brazilian attacking midfielder who broke through at Sao Paulo before joining AC Milan in 2003.",
      "Top-scored with 10 goals as AC Milan won the 2007 Champions League, including a dazzling solo brace at Old Trafford.",
      "Won the 2007 Ballon d\u2019Or\u2014the last player before Lionel Messi and Cristiano Ronaldo\u2019s decade-long streak.",
      "Signed for Real Madrid in 2009 alongside Cristiano Ronaldo before finishing in MLS with Orlando City."
    ],
    difficulty: 1,
    note: "Kaka lifted the 2002 World Cup, 2007 Champions League, and 2007 Ballon d\u2019Or."
  },
  {
    id: "cur-career-45",
    topic: "Johannesburg Matchwinner",
    answer: "Andres Iniesta",
    aliases: ["andres iniesta", "iniesta"],
    clues: [
      "La Masia playmaker who glided past defenders despite standing 5ft 7in and spent his late career at Vissel Kobe.",
      "Struck a 93rd-minute rocket at Stamford Bridge in the 2009 Champions League semi-final.",
      "Won nine La Liga titles and four Champions Leagues with Barcelona.",
      "Netted the 116th-minute extra-time winner in Soccer City to give Spain their first World Cup in 2010."
    ],
    difficulty: 1,
    note: "Andres Iniesta scored Spain\u2019s 2010 World Cup winning goal and won four Champions Leagues with Barcelona."
  },
  {
    id: "cur-career-46",
    topic: "Tiki-Taka Metronome",
    answer: "Xavi Hernandez",
    aliases: ["xavi hernandez", "xavi"],
    clues: [
      "Catalan midfielder who debuted for Barcelona under Louis van Gaal in 1998 and played 767 times for the club.",
      "Named Player of the Tournament as Spain ended a 44-year trophy drought at Euro 2008.",
      "Provided two assists in the Euro 2012 final before moving to Qatari side Al Sadd in 2015.",
      "Captained Barcelona to the 2015 treble and later returned as head coach to win the 2022\u201323 La Liga title."
    ],
    difficulty: 1,
    note: "Xavi Hernandez won 25 major trophies as a Barcelona player and returned to guide them to the 2022\u201323 La Liga crown."
  },
  {
    id: "cur-career-47",
    topic: "Invisible Pivot",
    answer: "Sergio Busquets",
    aliases: ["sergio busquets", "busquets"],
    clues: [
      "Lanky Spanish holding midfielder promoted from Barcelona B by Pep Guardiola in 2008.",
      "Played every minute of Spain\u2019s knockout run to win the 2010 World Cup at age 21.",
      "Won nine La Liga titles, three Champions Leagues, and 143 caps for Spain.",
      "Left Camp Nou in 2023 to reunite with Lionel Messi in MLS at Inter Miami."
    ],
    difficulty: 2,
    note: "Sergio Busquets anchored Barcelona and Spain\u2019s midfield for 15 years before joining Inter Miami."
  },
  {
    id: "cur-career-48",
    topic: "North London General",
    answer: "Patrick Vieira",
    aliases: ["patrick vieira", "vieira"],
    clues: [
      "Commanding French midfielder born in Dakar who played for Cannes and AC Milan before moving to England in 1996.",
      "Captained Arsenal\u2019s 2003\u201304 Invincibles and won four FA Cups, scoring the final kick in 2005.",
      "Moved to Juventus in 2005 and then lifted four Serie A titles with Inter Milan.",
      "Won the 1998 World Cup and Euro 2000 with France and finished his playing days at Manchester City."
    ],
    difficulty: 2,
    note: "Patrick Vieira captained Arsenal\u2019s Invincibles before winning Serie A titles with Inter and an FA Cup with Man City."
  },
  {
    id: "cur-career-49",
    topic: "Turin Inspiration",
    answer: "Roy Keane",
    aliases: ["roy keane", "keane"],
    clues: [
      "Irish midfielder spotted at Cobh Ramblers who spent three seasons under Brian Clough at Nottingham Forest.",
      "Joined Manchester United for a then-British record \xA33.75m in 1993.",
      "Produced a legendary semi-final display in Turin in 1999 to drag his side to the Champions League final.",
      "Won seven Premier League titles as captain of United before finishing his career at Celtic."
    ],
    difficulty: 2,
    note: "Roy Keane captained Manchester United to seven Premier League titles and the 1999 continental treble."
  },
  {
    id: "cur-career-50",
    topic: "Istanbul Skipper",
    answer: "Steven Gerrard",
    aliases: ["steven gerrard", "gerrard"],
    clues: [
      "Box-to-box English midfielder who spent 17 senior seasons at his boyhood club before finishing at LA Galaxy.",
      "Scored an unforgettable 35-yard volley in the 2006 FA Cup final against West Ham.",
      "Inspiringly sparked Liverpool\u2019s 2005 Champions League comeback from 3\u20130 down against AC Milan.",
      "Made 710 appearances for Liverpool and earned 114 England caps, yet retired without a Premier League medal."
    ],
    difficulty: 1,
    note: "Steven Gerrard captained Liverpool to the 2005 Champions League and scored 186 goals for his boyhood club."
  },
  {
    id: "cur-career-51",
    topic: "Stamford Bridge Record",
    answer: "Frank Lampard",
    aliases: ["frank lampard", "lampard"],
    clues: [
      "Goalscoring English midfielder who broke through at West Ham United before moving across London in 2001.",
      "Made 164 consecutive Premier League appearances and reached double figures in league goals for 10 straight seasons.",
      "Captained Chelsea to the 2012 Champions League triumph and had brief late stints at Manchester City and NYCFC.",
      "Remains Chelsea\u2019s all-time leading scorer with 211 goals."
    ],
    difficulty: 1,
    note: "Frank Lampard is Chelsea\u2019s all-time top goalscorer with 211 goals and won three Premier League titles."
  },
  {
    id: "cur-career-52",
    topic: "Ginger Maestro",
    answer: "Paul Scholes",
    aliases: ["paul scholes", "scholes"],
    clues: [
      "Quiet English midfielder from the Class of \u201992 who spent his entire 718-game club career at Old Trafford.",
      "Briefly retired in 2011 before returning mid-season in January 2012 to help chase another title.",
      "Struck a blistering half-volley from outside the box to eliminate Barcelona in the 2008 UCL semi-finals.",
      "Won 11 Premier League titles and two Champions Leagues with Manchester United."
    ],
    difficulty: 2,
    note: "Paul Scholes made 718 appearances for Manchester United, winning 11 Premier League titles."
  }
];

// src/data/careerTrailBankPart2.ts
var CAREER_TRAIL_ENTRIES_PART_2 = [
  {
    id: "cur-career-53",
    topic: "Old Trafford All-Time Top",
    answer: "Wayne Rooney",
    aliases: ["wayne rooney", "rooney"],
    clues: [
      "English forward who announced himself at age 16 with a stoppage-time thunderbolt for Everton against Arsenal.",
      "Scored a Champions League debut hat-trick against Fenerbahce in September 2004.",
      "Won five Premier League titles and netted an unforgettable overhead kick in the 2011 Manchester derby.",
      "Finished with 253 Manchester United goals and later played for DC United and Derby County."
    ],
    difficulty: 1,
    note: "Wayne Rooney is Manchester United\u2019s all-time leading scorer with 253 goals across 13 seasons."
  },
  {
    id: "cur-career-54",
    topic: "Five-Time Ballon d\u2019Or",
    answer: "Cristiano Ronaldo",
    aliases: ["cristiano ronaldo", "cr7", "cristiano"],
    clues: [
      "Madeira-born winger spotted at Sporting CP who wore the number 7 shirt at Old Trafford from 2003.",
      "Hit 450 goals in just 438 appearances after moving to Spain for a world-record fee in 2009.",
      "Captained Portugal to Euro 2016 and the 2019 UEFA Nations League.",
      "Won five Ballons d\u2019Or and five Champions Leagues before surpassing 900 career goals while at Al-Nassr."
    ],
    difficulty: 1,
    note: "Cristiano Ronaldo is men\u2019s football\u2019s all-time top goalscorer in Champions League and international football."
  },
  {
    id: "cur-career-55",
    topic: "Rosario Genius",
    answer: "Lionel Messi",
    aliases: ["lionel messi", "leo messi", "messi"],
    clues: [
      "Left-footed Argentine prodigy who moved from Newell\u2019s Old Boys to Barcelona\u2019s academy at age 13.",
      "Scored a record 91 goals across the 2012 calendar year and won four Champions Leagues at Camp Nou.",
      "Lifted the 2021 Copa America and 2022 World Cup in Qatar before joining Inter Miami.",
      "Stands alone with eight Ballon d\u2019Or trophies."
    ],
    difficulty: 1,
    note: "Lionel Messi won eight Ballons d\u2019Or, 10 La Liga titles, four Champions Leagues, and the 2022 World Cup."
  },
  {
    id: "cur-career-56",
    topic: "Bondy Phenomenon",
    answer: "Kylian Mbappe",
    aliases: ["kylian mbappe", "mbappe"],
    clues: [
      "Explosive French forward who fired AS Monaco to the 2016\u201317 Ligue 1 title as an 18-year-old.",
      "Became only the second teenager to score in a World Cup final as France won in 2018.",
      "Left PSG as the club\u2019s all-time top scorer to join Real Madrid on a free transfer in 2024.",
      "Hit a hat-trick in the 2022 World Cup final and claimed the Golden Boot at the 2026 FIFA World Cup."
    ],
    difficulty: 1,
    note: "Kylian Mbappe won the 2018 World Cup, hit a 2022 final hat-trick, and won the 2026 World Cup Golden Boot."
  },
  {
    id: "cur-career-57",
    topic: "Nordic Goal Machine",
    answer: "Erling Haaland",
    aliases: ["erling haaland", "haaland"],
    clues: [
      "Leeds-born Norwegian striker who came through Bryne and Molde before scoring a UCL hat-trick for RB Salzburg.",
      "Netted 86 goals in 89 appearances across two-and-a-half years at Borussia Dortmund.",
      "Shattered the single-season Premier League scoring record with 36 goals in 2022\u201323.",
      "Fired Manchester City to the 2023 continental treble in his debut English campaign."
    ],
    difficulty: 1,
    note: "Erling Haaland broke the Premier League single-season goal record (36) while winning the 2023 treble with Man City."
  },
  {
    id: "cur-career-58",
    topic: "Stourbridge Star",
    answer: "Jude Bellingham",
    aliases: ["jude bellingham", "bellingham"],
    clues: [
      "English box-to-box midfielder whose number 22 shirt was retired by Birmingham City when he left at age 17.",
      "Won the DFB-Pokal and Bundesliga Player of the Season honours with Borussia Dortmund.",
      "Scored an overhead kick against Slovakia at Euro 2024 in the 95th minute.",
      "Joined Real Madrid in 2023, winning La Liga Player of the Season and the 2024 Champions League in year one."
    ],
    difficulty: 1,
    note: "Jude Bellingham won La Liga and the Champions League in his debut Real Madrid season after starring at Dortmund."
  },
  {
    id: "cur-career-59",
    topic: "Two-Final Scorer",
    answer: "Vinicius Junior",
    aliases: ["vinicius junior", "vinicius jr", "vini jr", "vinicius"],
    clues: [
      "Brazilian winger signed by a Spanish giant from Flamengo while still 16 years old.",
      "Stepped up on the left flank following Cristiano Ronaldo\u2019s departure to become a Bernabeu superstar.",
      "Claimed the 2024 FIFA The Best Men\u2019s Player award after dazzling across Spain and Europe.",
      "Scored the decisive goals in both the 2022 and 2024 Champions League finals for Real Madrid."
    ],
    difficulty: 1,
    note: "Vinicius Junior scored in both the 2022 and 2024 Champions League finals for Real Madrid."
  },
  {
    id: "cur-career-60",
    topic: "Istanbul Rocket",
    answer: "Rodri",
    aliases: ["rodri", "rodrigo hernandez"],
    clues: [
      "Spanish holding midfielder who broke through at Villarreal before a season at Atletico Madrid.",
      "Joined Manchester City in 2019 and went on an astonishing 74-match unbeaten run in all competitions.",
      "Hammered the 68th-minute winner in the 2023 Champions League final against Inter Milan.",
      "Won the 2024 Ballon d\u2019Or and 2026 World Cup before making a marquee move to Barcelona."
    ],
    difficulty: 1,
    note: "Rodri anchored Manchester City\u2019s 2023 treble, earned the 2024 Ballon d\u2019Or, and joined Barcelona after the 2026 World Cup."
  },
  {
    id: "cur-career-61",
    topic: "Teenage Champion",
    answer: "Lamine Yamal",
    aliases: ["lamine yamal", "yamal"],
    clues: [
      "Left-footed Spanish winger who debuted in La Liga for Barcelona at just 15 years and 290 days old.",
      "Curled a stunning semi-final equaliser against France at Euro 2024 just before his 17th birthday.",
      "Won the 2024 Kopa Trophy and lifted the European Championship in Berlin.",
      "Helped Spain capture the 2026 FIFA World Cup while wearing Barcelona\u2019s famed right wing."
    ],
    difficulty: 1,
    note: "Lamine Yamal became the youngest goalscorer in Euro history in 2024 and won the 2026 World Cup with Spain."
  },
  {
    id: "cur-career-62",
    topic: "Hale End Starboy",
    answer: "Bukayo Saka",
    aliases: ["bukayo saka", "saka"],
    clues: [
      "Left-footed Londoner who graduated from Hale End and initially broke into the senior side at left-back.",
      "Won consecutive England Men\u2019s Player of the Year awards in 2021\u201322 and 2022\u201323.",
      "Scored against Switzerland before England reached back-to-back European Championship finals in 2024.",
      "Spearheaded Arsenal\u2019s attack from the right wing to win the 2025\u201326 Premier League title."
    ],
    difficulty: 1,
    note: "Bukayo Saka rose from Arsenal\u2019s academy to become the club\u2019s talisman in their 2025\u201326 title triumph."
  },
  {
    id: "cur-career-63",
    topic: "Ice-Cold Playmaker",
    answer: "Cole Palmer",
    aliases: ["cole palmer", "palmer"],
    clues: [
      "Wythenshawe-born playmaker who won the 2023 UEFA Super Cup and continental treble squad honours in Manchester.",
      "Moved to West London on deadline day in 2023 and became famous for a shivering goal celebration.",
      "Scored an equaliser in the Euro 2024 final minutes after coming off England\u2019s bench.",
      "Hit four first-half goals against Brighton and led Chelsea to the 2025 UEFA Conference League trophy."
    ],
    difficulty: 2,
    note: "Cole Palmer blossomed into Chelsea\u2019s centerpiece after leaving Manchester City in 2023."
  },
  {
    id: "cur-career-64",
    topic: "Prague & North London",
    answer: "Declan Rice",
    aliases: ["declan rice", "rice"],
    clues: [
      "English midfielder released by Chelsea at age 14 who rebuilt his career across London at West Ham United.",
      "Captained the Hammers to victory in the 2023 UEFA Europa Conference League final in Prague.",
      "Completed a \xA3105m British-record transfer across London in July 2023.",
      "Anchored Arsenal\u2019s midfield to lift the 2025\u201326 Premier League crown."
    ],
    difficulty: 2,
    note: "Declan Rice lifted a European trophy as West Ham captain before anchoring Arsenal\u2019s 2025\u201326 Premier League win."
  },
  {
    id: "cur-career-65",
    topic: "Drammen Prodigy",
    answer: "Martin Odegaard",
    aliases: ["martin odegaard", "odegaard"],
    clues: [
      "Norwegian left-footed midfielder who made his senior international debut at age 15 for Stromsgodset.",
      "Signed for Real Madrid at 16 before productive loan spells at Heerenveen, Vitesse, and Real Sociedad.",
      "Initially joined North London on loan in January 2021 before making the move permanent.",
      "Captained Arsenal to their 2025\u201326 Premier League title."
    ],
    difficulty: 2,
    note: "Martin Odegaard fulfilled his teenage promise by captaining Arsenal to the 2025\u201326 Premier League title."
  },
  {
    id: "cur-career-66",
    topic: "Canary Islands Silk",
    answer: "Pedri",
    aliases: ["pedri", "pedro gonzalez"],
    clues: [
      "Spanish midfielder spotted at Las Palmas in the Segunda Division before moving to Catalonia in 2020.",
      "Played over 70 club and country matches in 2020\u201321, winning the 2021 Golden Boy and Euro Young Player awards.",
      "Lifted La Liga titles at Barcelona and starred alongside Rodri in central midfield.",
      "Won both Euro 2024 and the 2026 FIFA World Cup with Spain."
    ],
    difficulty: 2,
    note: "Pedri won the 2021 Golden Boy before helping Spain win Euro 2024 and the 2026 World Cup."
  },
  {
    id: "cur-career-67",
    topic: "Invincible Creator",
    answer: "Florian Wirtz",
    aliases: ["florian wirtz", "wirtz"],
    clues: [
      "German attacking midfielder who switched from FC Koln\u2019s youth academy across the Rhine in 2020.",
      "Became the Bundesliga\u2019s youngest scorer at the time before recovering strongly from a 2022 ACL tear.",
      "Scored a title-clinching hat-trick against Werder Bremen under Xabi Alonso during Leverkusen\u2019s unbeaten double.",
      "Named 2023\u201324 Bundesliga Player of the Season before completing a blockbuster move to Liverpool in 2025."
    ],
    difficulty: 2,
    note: "Florian Wirtz drove Bayer Leverkusen\u2019s historic 2023\u201324 unbeaten double before moving to Liverpool."
  },
  {
    id: "cur-career-68",
    topic: "Bambi in Munich",
    answer: "Jamal Musiala",
    aliases: ["jamal musiala", "musiala"],
    clues: [
      "Stuttgart-born attacking midfielder who spent eight academy years at Chelsea and represented England at youth level.",
      "Left England for Germany at age 16 and netted an 89th-minute goal in Koln to clinch the 2022\u201323 Bundesliga.",
      "Shared the Euro 2024 Golden Boot on home soil with three goals.",
      "Became Bayern Munich\u2019s creative jewel wearing the famous number 42 and later number 10."
    ],
    difficulty: 2,
    note: "Jamal Musiala chose Germany after growing up in Chelsea\u2019s academy and starred at Bayern Munich."
  },
  {
    id: "cur-career-69",
    topic: "El Halcon",
    answer: "Federico Valverde",
    aliases: ["federico valverde", "valverde", "fede valverde"],
    clues: [
      "Box-to-box Uruguayan midfielder signed from Penarol as a teenager and loaned to Deportivo La Coruna.",
      "Won his first major European medal in 2022 by whipping in the low assist for Vinicius Junior\u2019s winner in Paris.",
      "Inheriting Toni Kroos\u2019s number 8 shirt in 2024, he became famed for thunderous long-range strikes.",
      "Captained Uruguay and lifted multiple Champions Leagues with Real Madrid."
    ],
    difficulty: 2,
    note: "Federico Valverde inherited Real Madrid\u2019s number 8 shirt after assisting the 2022 UCL final winner."
  },
  {
    id: "cur-career-70",
    topic: "El Toro",
    answer: "Lautaro Martinez",
    aliases: ["lautaro martinez", "lautaro"],
    clues: [
      "Argentine striker nicknamed El Toro who rose at Racing Club before moving to Italy in 2018.",
      "Won two Serie A titles at San Siro, finishing Capocannoniere with 24 goals in 2023\u201324.",
      "Top-scored with five goals\u2014including the extra-time final winner\u2014at the 2024 Copa America.",
      "Captains Inter Milan and won the 2022 FIFA World Cup with Argentina."
    ],
    difficulty: 2,
    note: "Lautaro Martinez won the 2024 Copa America Golden Boot and Serie A Capocannoniere as Inter Milan captain."
  },
  {
    id: "cur-career-71",
    topic: "La Arana",
    answer: "Julian Alvarez",
    aliases: ["julian alvarez", "alvarez"],
    clues: [
      "Industrious Argentine forward nicknamed La Arana who netted six goals in a single Copa Libertadores match for River Plate.",
      "Became the first player to win the World Cup and a European continental treble in the same season (2022\u201323).",
      "Scored four goals in Qatar\u2014including a solo brace in the semi-final against Croatia.",
      "Left Manchester City in 2024 in a \u20AC75m+ switch to Atletico Madrid."
    ],
    difficulty: 2,
    note: "Julian Alvarez won the World Cup and treble in 2022\u201323 before moving from Man City to Atletico Madrid."
  },
  {
    id: "cur-career-72",
    topic: "Atlas Lions Sprinter",
    answer: "Achraf Hakimi",
    aliases: ["achraf hakimi", "hakimi"],
    clues: [
      "Madrid-born right-back who broke into Real Madrid\u2019s senior squad before a standout two-year loan at Dortmund.",
      "Helped Inter Milan win the 2020\u201321 Serie A Scudetto before signing for PSG.",
      "Chipped the winning Panenka penalty against Spain as Morocco reached the 2022 World Cup semi-finals.",
      "Won back-to-back UEFA Champions League titles with PSG in 2025 and 2026."
    ],
    difficulty: 2,
    note: "Achraf Hakimi starred at Dortmund, Inter, and Morocco before winning back-to-back UCLs with PSG."
  },
  {
    id: "cur-career-73",
    topic: "Wembley Shootout Giant",
    answer: "Gianluigi Donnarumma",
    aliases: ["gianluigi donnarumma", "donnarumma", "gigio"],
    clues: [
      "Towering Italian goalkeeper handed his Serie A debut by Sinisa Mihajlovic at just 16 years old.",
      "Spent six senior seasons at AC Milan before making a high-profile free transfer to France in 2021.",
      "Saved two England penalties at Wembley to win Euro 2020 and collect Player of the Tournament.",
      "Lifted the 2025 UEFA Champions League with PSG before making a Premier League switch to Manchester City."
    ],
    difficulty: 2,
    note: "Gianluigi Donnarumma won Euro 2020 Player of the Tournament and PSG\u2019s 2025 Champions League before joining Manchester City."
  },
  {
    id: "cur-career-74",
    topic: "Hawthorns Header",
    answer: "Alisson Becker",
    aliases: ["alisson becker", "alisson"],
    clues: [
      "Brazilian goalkeeper who progressed from Internacional to Serie A with AS Roma in 2016.",
      "Kept a clean sheet in the 2019 Champions League final in Madrid before lifting the 2019 Copa America.",
      "Headed a stoppage-time winner against West Bromwich Albion in May 2021 to secure Champions League qualification.",
      "Won two Premier League Golden Gloves and both the 2019\u201320 and 2024\u201325 titles with Liverpool."
    ],
    difficulty: 2,
    note: "Alisson Becker scored a famous 95th-minute header in 2021 and won two Premier Leagues at Liverpool."
  },
  {
    id: "cur-career-75",
    topic: "Stade de France Wall",
    answer: "Thibaut Courtois",
    aliases: ["thibaut courtois", "courtois"],
    clues: [
      "6ft 7in Belgian goalkeeper signed from Genk who immediately spent three loan years winning trophies in Madrid.",
      "Won two Premier League titles at Stamford Bridge and claimed the 2018 World Cup Golden Glove.",
      "Returned to the Spanish capital in 2018 and went on to lift two Champions League crowns.",
      "Produced a record nine saves against Liverpool in the 2022 Champions League final to win Man of the Match."
    ],
    difficulty: 2,
    note: "Thibaut Courtois won league titles with Atletico, Chelsea, and Real Madrid plus 2022 UCL final MOTM."
  },
  {
    id: "cur-career-76",
    topic: "Dibu",
    answer: "Emiliano Martinez",
    aliases: ["emiliano martinez", "dibu martinez", "emi martinez"],
    clues: [
      "Argentine goalkeeper who spent a decade on Arsenal\u2019s books with six separate loan spells before shining in the 2020 FA Cup.",
      "Spent six seasons at Aston Villa, winning the 2026 Europa League before joining Chelsea.",
      "Made a crucial 123rd-minute save from Randal Kolo Muani before winning the 2022 World Cup shoot-out.",
      "Won back-to-back Yashin Trophies in 2023 and 2024."
    ],
    difficulty: 2,
    note: "Emiliano Martinez starred for Argentina at the 2022 World Cup and Aston Villa before joining Chelsea."
  },
  {
    id: "cur-career-77",
    topic: "Nine Lives in Madrid",
    answer: "Karim Benzema",
    aliases: ["karim benzema", "benzema"],
    clues: [
      "French striker who won four straight Ligue 1 titles at Olympique Lyonnais before heading to Spain in 2009.",
      "Scored 354 goals for Real Madrid across 14 seasons, sitting second on the club\u2019s all-time chart.",
      "Led an unforgettable knockout comeback streak in 2021\u201322 with hat-tricks against PSG and Chelsea.",
      "Won five Champions Leagues and the 2022 Ballon d\u2019Or before signing for Al-Ittihad."
    ],
    difficulty: 1,
    note: "Karim Benzema won five Champions Leagues with Real Madrid and the 2022 Ballon d\u2019Or."
  },
  {
    id: "cur-career-78",
    topic: "El Pistolero",
    answer: "Luis Suarez",
    aliases: ["luis suarez", "el pistolero"],
    clues: [
      "Uruguayan striker who moved from Nacional to Groningen and Ajax before joining Liverpool in January 2011.",
      "Matched the 38-game Premier League scoring record with 31 goals in 2013\u201314 without taking a single penalty.",
      "Won two European Golden Shoes and completed Barcelona\u2019s 2015 treble alongside Messi and Neymar.",
      "Fired Atletico Madrid to the 2020\u201321 La Liga title before later starring at Gremio and Inter Miami."
    ],
    difficulty: 1,
    note: "Luis Suarez scored over 550 career goals across Ajax, Liverpool, Barcelona, Atletico Madrid, and Uruguay."
  },
  {
    id: "cur-career-79",
    topic: "Prince of Santos",
    answer: "Neymar",
    aliases: ["neymar", "neymar jr", "neymar junior"],
    clues: [
      "Skilful Brazilian forward who won the 2011 Copa Libertadores and Puskas Award while still in South America.",
      "Formed the famed MSN trio at Barcelona, scoring in the 2015 Champions League final.",
      "Became the most expensive footballer in history via a \u20AC222m switch to PSG in 2017.",
      "Broke Pele\u2019s Brazil men\u2019s scoring record and returned to boyhood club Santos in early 2025 after Al-Hilal."
    ],
    difficulty: 1,
    note: "Neymar remains football\u2019s \u20AC222m world-record transfer and Brazil\u2019s all-time men\u2019s goalscorer."
  },
  {
    id: "cur-career-80",
    topic: "Bridge Magician",
    answer: "Eden Hazard",
    aliases: ["eden hazard", "hazard"],
    clues: [
      "Belgian winger who inspired Lille to a shock 2010\u201311 Ligue 1 and Coupe de France double at age 20.",
      "Scored a famous solo goal against Arsenal and won two Premier League titles in West London.",
      "Won the Silver Ball as Belgium finished third at the 2018 World Cup.",
      "Hit a brace in the 2019 Europa League final for Chelsea before an injury-hit four years at Real Madrid."
    ],
    difficulty: 1,
    note: "Eden Hazard won the 2014\u201315 PFA Player of the Year and two Premier League titles at Chelsea."
  },
  {
    id: "cur-career-81",
    topic: "Macon Playmaker",
    answer: "Antoine Griezmann",
    aliases: ["antoine griezmann", "griezmann"],
    clues: [
      "French forward overlooked by domestic academies who moved to Spain as a teenager to join Real Sociedad.",
      "Top-scored with six goals at Euro 2016 and converted a penalty in the 2018 World Cup final.",
      "Scored twice in the 2018 Europa League final before spending two seasons at Barcelona.",
      "Returned to the Metropolitano and became Atletico Madrid\u2019s all-time leading scorer."
    ],
    difficulty: 2,
    note: "Antoine Griezmann won the 2018 World Cup with France and became Atletico Madrid\u2019s all-time top scorer."
  },
  {
    id: "cur-career-82",
    topic: "93:20 Legend",
    answer: "Sergio Aguero",
    aliases: ["sergio aguero", "aguero", "kun aguero"],
    clues: [
      "Stocky Argentine striker who debuted in Argentina\u2019s top flight at 15 and lifted the 2010 Europa League in Madrid.",
      "Signed for an English club in 2011 and scored twice off the bench on his Premier League debut.",
      "Won five Premier League titles and hit a record 12 Premier League hat-tricks.",
      "Netted Manchester City\u2019s 93:20 title-clincher against QPR and retired as the club\u2019s all-time top scorer (260 goals)."
    ],
    difficulty: 1,
    note: "Sergio Aguero scored 260 goals for Manchester City, highlighted by his iconic 93:20 title winner in 2012."
  },
  {
    id: "cur-career-83",
    topic: "Assist Artist",
    answer: "Mesut Ozil",
    aliases: ["mesut ozil", "ozil"],
    clues: [
      "Left-footed German playmaker who came through Schalke 04 and won the 2009 DFB-Pokal with Werder Bremen.",
      "Shone at the 2010 World Cup to earn a switch to Real Madrid, where he led Europe in assists.",
      "Provided 19 assists in 2015\u201316 and helped end Arsenal\u2019s nine-year trophy wait with four FA Cups.",
      "Won the 2014 World Cup with Germany before later spells in Turkey with Fenerbahce and Basaksehir."
    ],
    difficulty: 2,
    note: "Mesut Ozil won the 2014 World Cup, La Liga with Real Madrid, and four FA Cups with Arsenal."
  },
  {
    id: "cur-career-84",
    topic: "Triplete Engine",
    answer: "Wesley Sneijder",
    aliases: ["wesley sneijder", "sneijder"],
    clues: [
      "Ambidextrous Dutch number 10 who emerged from Ajax before lifting La Liga at Real Madrid.",
      "Masterminded Inter Milan\u2019s 2010 continental treble alongside Diego Milito and Samuel Eto\u2019o.",
      "Scored five goals at the 2010 World Cup as the Netherlands reached the final in South Africa.",
      "Earned a national-record 134 Netherlands caps and later won Turkish titles with Galatasaray."
    ],
    difficulty: 2,
    note: "Wesley Sneijder orchestrated Inter\u2019s 2010 treble and reached the 2010 World Cup final with the Netherlands."
  },
  {
    id: "cur-career-85",
    topic: "Bavarian Wing Wizard",
    answer: "Franck Ribery",
    aliases: ["franck ribery", "ribery"],
    clues: [
      "French winger who played in France\u2019s lower tiers, Galatasaray, and Marseille before moving to Germany in 2007.",
      "Helped France reach the 2006 World Cup final after scoring against Spain in the last 16.",
      "Formed the feared \u201CRobbery\u201D wing partnership across 12 seasons in Munich.",
      "Won nine Bundesliga titles and the 2013 UEFA Best Player in Europe award after Bayern\u2019s treble."
    ],
    difficulty: 2,
    note: "Franck Ribery won nine Bundesliga titles and the 2013 treble with Bayern Munich before finishing at Salernitana."
  },
  {
    id: "cur-career-86",
    topic: "Fussballgott",
    answer: "Bastian Schweinsteiger",
    aliases: ["bastian schweinsteiger", "schweinsteiger"],
    clues: [
      "German international who transitioned from wide midfielder into a combative central controller.",
      "Spent 17 years in Bayern Munich\u2019s youth and senior ranks, winning eight Bundesliga titles and the 2013 treble.",
      "Played through a cut cheek for 120 minutes to help Germany win the 2014 World Cup in Rio.",
      "Later won the 2016 FA Cup at Manchester United before finishing his career in MLS with Chicago Fire."
    ],
    difficulty: 2,
    note: "Bastian Schweinsteiger won 24 major club honours at Bayern Munich and the 2014 World Cup."
  },
  {
    id: "cur-career-87",
    topic: "The Raumdeuter",
    answer: "Thomas Muller",
    aliases: ["thomas muller", "muller"],
    clues: [
      "Bavarian attacker who coined the term \u201CRaumdeuter\u201D (space interpreter) for his uncanny movement.",
      "Won the Golden Boot as a 20-year-old at the 2010 World Cup and hit five more in 2014.",
      "Lifted two Champions League trebles (2013 and 2020) during 25 years in Munich.",
      "Departed Bayern Munich in 2025 with a record 13 Bundesliga championships before joining Vancouver Whitecaps."
    ],
    difficulty: 2,
    note: "Thomas Muller won a record 13 Bundesliga titles at Bayern Munich before moving to Vancouver Whitecaps."
  },
  {
    id: "cur-career-88",
    topic: "Signal Iduna Loyalist",
    answer: "Marco Reus",
    aliases: ["marco reus", "reus"],
    clues: [
      "Dortmund-born attacker who broke out at Rot Weiss Ahlen and Borussia Monchengladbach before coming home in 2012.",
      "Missed Germany\u2019s 2014 World Cup victory through an ankle injury sustained on the eve of the tournament.",
      "Spent 12 seasons at Signal Iduna Park, winning two DFB-Pokals and twice earning Bundesliga POTY.",
      "Reached the 2024 UCL final in his farewell game before winning the 2024 MLS Cup with LA Galaxy."
    ],
    difficulty: 3,
    note: "Marco Reus starred for Borussia Dortmund for 12 years before lifting the 2024 MLS Cup with LA Galaxy."
  },
  {
    id: "cur-career-89",
    topic: "20-Goal Box-to-Box",
    answer: "Yaya Toure",
    aliases: ["yaya toure", "toure"],
    clues: [
      "Ivorian powerhouse who played for Beveren, Metalurh Donetsk, Olympiacos, and Monaco early in his career.",
      "Played at centre-back in Barcelona\u2019s 2009 Champions League final victory before moving to England in 2010.",
      "Scored 20 Premier League goals from central midfield during the 2013\u201314 title-winning campaign.",
      "Captained Ivory Coast to the 2015 AFCON crown and won four straight African Footballer of the Year awards."
    ],
    difficulty: 2,
    note: "Yaya Toure won the 2009 UCL with Barcelona and three Premier Leagues as Manchester City\u2019s midfield powerhouse."
  },
  {
    id: "cur-career-90",
    topic: "Sarcelles to Etihad",
    answer: "Riyad Mahrez",
    aliases: ["riyad mahrez", "mahrez"],
    clues: [
      "Silky left-footed Algerian winger signed from French Ligue 2 side Le Havre for around \xA3400,000 in 2014.",
      "Hit 17 goals and 11 assists to win the 2015\u201316 PFA Player of the Year during Leicester\u2019s 5,000\u20131 title.",
      "Curled a trademark free-kick in the 95th minute to send Algeria to the 2019 AFCON final.",
      "Won four Premier League titles and the 2023 treble at Manchester City before moving to Al-Ahli."
    ],
    difficulty: 2,
    note: "Riyad Mahrez won Premier League titles with Leicester City and Manchester City plus the 2019 AFCON."
  },
  {
    id: "cur-career-91",
    topic: "Bambali Sprinter",
    answer: "Sadio Mane",
    aliases: ["sadio mane", "mane"],
    clues: [
      "Senegalese forward who arrived in Europe at Metz before shining under Roger Schmidt at RB Salzburg.",
      "Scored the fastest Premier League hat-trick in history (2 minutes 56 seconds) for Southampton in 2015.",
      "Won the Premier League Golden Boot, 2019 Champions League, and 2019\u201320 title at Liverpool.",
      "Scored the winning penalty as Senegal lifted their maiden 2021 AFCON before later spells at Bayern and Al-Nassr."
    ],
    difficulty: 2,
    note: "Sadio Mane starred for Southampton and Liverpool before leading Senegal to their first AFCON title."
  },
  {
    id: "cur-career-92",
    topic: "Non-League to Champion",
    answer: "Jamie Vardy",
    aliases: ["jamie vardy", "vardy"],
    clues: [
      "English striker who worked in a factory while playing non-league football for Stocksbridge Park Steels and Halifax.",
      "Joined his club from Fleetwood Town for a non-league record \xA31m in 2012.",
      "Broke Ruud van Nistelrooy\u2019s record by scoring in 11 consecutive Premier League games in 2015.",
      "Fired Leicester City to the 2015\u201316 Premier League, the 2021 FA Cup, and won the 2019\u201320 Golden Boot."
    ],
    difficulty: 2,
    note: "Jamie Vardy rose from eighth-tier football to win the Premier League, FA Cup, and PL Golden Boot with Leicester."
  },
  {
    id: "cur-career-93",
    topic: "The Flying Dutchman",
    answer: "Robin van Persie",
    aliases: ["robin van persie", "van persie", "rvp"],
    clues: [
      "Left-footed Dutch forward who lifted the 2002 UEFA Cup as a youngster at Feyenoord.",
      "Captained Arsenal and won the 2011\u201312 Premier League Golden Boot with 30 league goals.",
      "Moved to Old Trafford in 2012 and netted a hat-trick against Aston Villa to seal title number 20.",
      "Dived forward for an unforgettable looping header against Spain at the 2014 World Cup."
    ],
    difficulty: 2,
    note: "Robin van Persie won back-to-back Premier League Golden Boots at Arsenal and Manchester United."
  },
  {
    id: "cur-career-94",
    topic: "Asturian Marksman",
    answer: "David Villa",
    aliases: ["david villa", "el guaje"],
    clues: [
      "Two-footed Asturian striker who scored freely for Sporting Gijon, Real Zaragoza, and Valencia.",
      "Won the Euro 2008 Golden Boot before netting five goals as Spain won the 2010 World Cup.",
      "Curled home the third goal at Wembley in Barcelona\u2019s 2011 Champions League final win.",
      "Retired as Spain\u2019s all-time top goalscorer with 59 goals after stints at Atletico Madrid, NYCFC, and Vissel Kobe."
    ],
    difficulty: 3,
    note: "David Villa holds Spain\u2019s all-time international scoring record (59 goals) and won Euro 2008 and the 2010 World Cup."
  },
  {
    id: "cur-career-95",
    topic: "Boyhood Captain",
    answer: "Fernando Torres",
    aliases: ["fernando torres", "el nino"],
    clues: [
      "Spanish striker who rose through Atletico Madrid\u2019s academy and became club captain at just 19 years old.",
      "Scored 24 Premier League goals in his 2007\u201308 debut campaign in England.",
      "Rounded Jens Lehmann to score the Euro 2008 final winner and also scored in the Euro 2012 final.",
      "Moved to Stamford Bridge in a \xA350m deal and netted a famous Camp Nou goal on route to the 2012 Champions League."
    ],
    difficulty: 2,
    note: "Fernando Torres starred for Atletico, Liverpool, and Chelsea, scoring in two European Championship finals."
  },
  {
    id: "cur-career-96",
    topic: "Lord of the Rings",
    answer: "Raul Gonzalez",
    aliases: ["raul gonzalez", "raul"],
    clues: [
      "Left-footed Spanish forward who crossed Madrid from Atletico\u2019s youth ranks to debut at 17 in 1994.",
      "Scored in both the 2000 and 2002 Champions League finals to win three European crowns.",
      "Made 741 appearances and scored 323 goals in Madrid before reaching a UCL semi-final with Schalke 04.",
      "Famously kissed his wedding ring after scoring for Real Madrid."
    ],
    difficulty: 3,
    note: "Raul Gonzalez scored 323 goals for Real Madrid and won three Champions Leagues before starring at Schalke."
  },
  {
    id: "cur-career-97",
    topic: "Pinturicchio",
    answer: "Alessandro Del Piero",
    aliases: ["alessandro del piero", "del piero"],
    clues: [
      "Italian forward signed from Padova in 1993 who spent 19 seasons in black and white.",
      "Top-scored with 10 goals in the 1997\u201398 Champions League, having already lifted the 1996 trophy in Rome.",
      "Stayed in Turin following the 2006 relegation to Serie B and immediately won back-to-back Golden Boots.",
      "Curled home Italy\u2019s extra-time second goal against Germany in Dortmund before winning the 2006 World Cup."
    ],
    difficulty: 2,
    note: "Alessandro Del Piero is Juventus\u2019s all-time leading scorer and appearance holder."
  },
  {
    id: "cur-career-98",
    topic: "Il Re di Roma",
    answer: "Francesco Totti",
    aliases: ["francesco totti", "totti"],
    clues: [
      "Italian playmaker who rejected Real Madrid to spend all 25 senior seasons at his hometown club.",
      "Captained his side to the 2000\u201301 Serie A Scudetto under Fabio Capello.",
      "Converted a dramatic stoppage-time penalty against Australia on Italy\u2019s road to 2006 World Cup glory.",
      "Scored 307 goals for AS Roma and won the 2006\u201307 European Golden Shoe."
    ],
    difficulty: 2,
    note: "Francesco Totti spent 25 seasons as a one-club icon at AS Roma, scoring 307 goals."
  },
  {
    id: "cur-career-99",
    topic: "Jabulani Master",
    answer: "Diego Forlan",
    aliases: ["diego forlan", "forlan"],
    clues: [
      "Uruguayan forward who arrived in England from Independiente in 2002 and famously hit a brace at Anfield.",
      "Won two European Golden Shoes in Spain with Villarreal and Atletico Madrid.",
      "Netted both goals as Atletico won the inaugural 2010 UEFA Europa League final in Hamburg.",
      "Tamed the Jabulani match ball to win the Golden Ball as Uruguay reached the 2010 World Cup semi-finals."
    ],
    difficulty: 3,
    note: "Diego Forlan won two Pichichi/European Golden Shoes and the 2010 FIFA World Cup Golden Ball."
  },
  {
    id: "cur-career-100",
    topic: "The Czech Fury",
    answer: "Pavel Nedved",
    aliases: ["pavel nedved", "nedved"],
    clues: [
      "Tireless blonde Czech midfielder who starred at Sparta Prague and Euro 96 before joining Lazio.",
      "Won the 1999 Cup Winners\u2019 Cup and 2000 Serie A Scudetto in Rome.",
      "Signed by Juventus in 2001 as Zinedine Zidane\u2019s successor and missed the 2003 UCL final through suspension.",
      "Claimed the 2003 Ballon d\u2019Or ahead of Thierry Henry and Paolo Maldini."
    ],
    difficulty: 3,
    note: "Pavel Nedved won Serie A titles with Lazio and Juventus and lifted the 2003 Ballon d\u2019Or."
  },
  {
    id: "cur-career-101",
    topic: "94 Golden Boot",
    answer: "Hristo Stoichkov",
    aliases: ["hristo stoichkov", "stoichkov"],
    clues: [
      "Fiery left-footed Bulgarian forward signed from CSKA Sofia by Johan Cruyff in 1990.",
      "Partnered Romario up front to power Barcelona\u2019s Dream Team to four straight La Liga titles and the 1992 European Cup.",
      "Led Bulgaria to an unforgettable fourth-place run at USA 1994, sharing the World Cup Golden Boot.",
      "Won the 1994 Ballon d\u2019Or and also spent a season in Italy with Parma."
    ],
    difficulty: 5,
    note: "Hristo Stoichkov won the 1994 World Cup Golden Boot and 1994 Ballon d\u2019Or while starring for Barcelona."
  },
  {
    id: "cur-career-102",
    topic: "San Siro to Monrovia",
    answer: "George Weah",
    aliases: ["george weah", "weah"],
    clues: [
      "Liberian striker brought to Europe by Arsene Wenger at AS Monaco in 1988.",
      "Top-scored in the 1994\u201395 UEFA Champions League with PSG before moving to AC Milan.",
      "Scored a jaw-dropping box-to-box solo goal against Hellas Verona in 1996.",
      "Remains the only African player to win the Ballon d\u2019Or (1995) and later served as President of Liberia."
    ],
    difficulty: 3,
    note: "George Weah won the 1995 Ballon d\u2019Or with PSG and AC Milan before becoming President of Liberia."
  },
  {
    id: "cur-career-103",
    topic: "Number 14",
    answer: "Johan Cruyff",
    aliases: ["johan cruyff", "cruyff"],
    clues: [
      "Dutch forward who embodied Total Football under Rinus Michels and made the number 14 shirt iconic.",
      "Won three consecutive European Cups from 1971 to 1973 with Ajax before heading to Spain.",
      "Led the Netherlands to the 1974 World Cup final and later won a league-and-cup double back at Feyenoord.",
      "Won three Ballons d\u2019Or before coaching Barcelona to their first European Cup in 1992."
    ],
    difficulty: 2,
    note: "Johan Cruyff won three Ballons d\u2019Or and three straight European Cups as Ajax\u2019s Total Football pioneer."
  },
  {
    id: "cur-career-104",
    topic: "El Pibe de Oro",
    answer: "Diego Maradona",
    aliases: ["diego maradona", "maradona"],
    clues: [
      "Stocky Argentine genius who broke world transfer records moving from Boca Juniors to Barcelona and then southern Italy.",
      "Turned Napoli into champions with two Serie A Scudetti (1987 and 1990) plus the 1989 UEFA Cup.",
      "Scored both the Hand of God and the Goal of the Century in the same 1986 quarter-final.",
      "Captained Argentina to victory at the 1986 FIFA World Cup in Mexico."
    ],
    difficulty: 1,
    note: "Diego Maradona inspired Argentina to the 1986 World Cup and Napoli to their first two Serie A titles."
  },
  {
    id: "cur-career-105",
    topic: "O Rei",
    answer: "Pele",
    aliases: ["pele", "edson arantes do nascimento"],
    clues: [
      "Brazilian icon who spent nearly his entire club career in Sao Paulo state at Santos before finishing in New York.",
      "Scored six goals\u2014including a final brace\u2014as a 17-year-old at the 1958 World Cup in Sweden.",
      "Won two Copa Libertadores and two Intercontinental Cups with Santos in 1962 and 1963.",
      "Stands as the only footballer in history to win three FIFA World Cups (1958, 1962, 1970)."
    ],
    difficulty: 1,
    note: "Pele won three World Cups with Brazil and scored over 600 goals for Santos."
  },
  {
    id: "cur-career-106",
    topic: "Swan of Utrecht",
    answer: "Marco van Basten",
    aliases: ["marco van basten", "van basten"],
    clues: [
      "Graceful Dutch striker who scored 128 goals in 133 league games for Ajax before moving to Italy in 1987.",
      "Struck an unforgettable acute-angle volley in Munich to win the Euro 1988 final.",
      "Won two European Cups with AC Milan under Arrigo Sacchi before ankle injuries ended his career at 28.",
      "Collected three Ballon d\u2019Or awards in 1988, 1989, and 1992."
    ],
    difficulty: 3,
    note: "Marco van Basten won three Ballons d\u2019Or and Euro 1988 before chronic ankle injuries forced early retirement."
  },
  {
    id: "cur-career-107",
    topic: "The Divine Ponytail",
    answer: "Roberto Baggio",
    aliases: ["roberto baggio", "baggio"],
    clues: [
      "Creative Italian trequartista whose transfer from Fiorentina to Juventus in 1990 sparked street protests.",
      "Won the 1993 UEFA Cup and the 1993 Ballon d\u2019Or before later representing AC Milan, Inter, and Brescia.",
      "Scored five knockout-stage goals to carry Italy to the 1994 World Cup final.",
      "Famously known as the Divine Ponytail, his decisive penalty at Pasadena sailed over the crossbar."
    ],
    difficulty: 3,
    note: "Roberto Baggio won the 1993 Ballon d\u2019Or and led Italy to the 1994 World Cup final."
  },
  {
    id: "cur-career-108",
    topic: "So Good They Named Him Twice",
    answer: "Jay-Jay Okocha",
    aliases: ["jay-jay okocha", "jay jay okocha", "okocha", "augustine okocha"],
    clues: [
      "Dazzling Nigerian playmaker who famously humiliated Oliver Kahn in the penalty box for Eintracht Frankfurt.",
      "Won Olympic football gold at Atlanta 1996 and the 1994 Africa Cup of Nations with the Super Eagles.",
      "Mentored a young Ronaldinho at PSG before lighting up the Premier League under Sam Allardyce.",
      "Captained Bolton Wanderers to the 2004 League Cup final and earned the chant \u201Cso good they named him twice.\u201D"
    ],
    difficulty: 5,
    note: "Jay-Jay Okocha entertained fans at Frankfurt, Fenerbahce, PSG, and Bolton Wanderers."
  },
  {
    id: "cur-career-109",
    topic: "Batigol",
    answer: "Gabriel Batistuta",
    aliases: ["gabriel batistuta", "batistuta", "batigol"],
    clues: [
      "Argentine striker who played briefly for both Newell\u2019s Old Boys and Boca Juniors before moving to Italy in 1991.",
      "Remained fiercely loyal to Fiorentina during Serie B relegation and became the club\u2019s all-time Serie A scorer.",
      "Fired AS Roma to the 2000\u201301 Serie A Scudetto with 20 league goals.",
      "Scored hat-tricks in two consecutive World Cups (1994 and 1998) and won two Copa Americas with Argentina."
    ],
    difficulty: 4,
    note: "Gabriel Batistuta scored 184 Serie A goals across Fiorentina, Roma, and Inter and won back-to-back Copa Americas."
  },
  {
    id: "cur-career-110",
    topic: "Bombonera Puppeteer",
    answer: "Juan Roman Riquelme",
    aliases: ["juan roman riquelme", "riquelme"],
    clues: [
      "Measured Argentine number 10 who rose at Argentinos Juniors before orchestrating Carlos Bianchi\u2019s Boca Juniors.",
      "Won back-to-back Copa Libertadores crowns in 2000 and 2001 and beat Real Madrid in the Intercontinental Cup.",
      "Struggled under Louis van Gaal in Spain before guiding Villarreal to the 2006 Champions League semi-finals.",
      "Captained Argentina to 2008 Olympic gold and later returned to serve as president of Boca Juniors."
    ],
    difficulty: 4,
    note: "Juan Roman Riquelme won three Copa Libertadores titles with Boca Juniors and inspired Villarreal\u2019s golden European run."
  },
  {
    id: "cur-career-111",
    topic: "Carpathian Playmaker",
    answer: "Gheorghe Hagi",
    aliases: ["gheorghe hagi", "hagi"],
    clues: [
      "Left-footed Romanian playmaker who starred for Steaua Bucharest before representing both Real Madrid and Barcelona.",
      "Scored an unforgettable 40-yard lob against Colombia at the 1994 FIFA World Cup.",
      "Finished his European playing career by leading Galatasaray to four consecutive Turkish titles.",
      "Captained the Turkish side to lift the 2000 UEFA Cup and Super Cup."
    ],
    difficulty: 5,
    note: "Gheorghe Hagi played for both Spanish giants, inspired Romania at USA \u201994, and led Galatasaray to the 2000 UEFA Cup."
  },
  {
    id: "cur-career-112",
    topic: "1998 Golden Boot",
    answer: "Davor Suker",
    aliases: ["davor suker", "suker"],
    clues: [
      "Left-footed Croatian striker who moved from Dinamo Zagreb to Sevilla in 1991 before stepping up in La Liga.",
      "Won the 1997 La Liga title and 1998 Champions League while playing for Real Madrid.",
      "Had brief late-career spells in England with Arsenal and West Ham United.",
      "Scored six goals at France \u201998 to win the World Cup Golden Boot as Croatia claimed bronze."
    ],
    difficulty: 5,
    note: "Davor Suker won the 1998 World Cup Golden Boot and 1998 Champions League with Real Madrid."
  },
  {
    id: "cur-career-113",
    topic: "Mestalla Dynamo",
    answer: "Gaizka Mendieta",
    aliases: ["gaizka mendieta", "mendieta"],
    clues: [
      "Bilbao-born Spanish midfielder who converted from full-back into one of Europe\u2019s premier central creators.",
      "Captained Valencia to back-to-back Champions League finals in 2000 and 2001, twice earning UEFA Midfielder of the Year.",
      "Moved to Lazio in a \u20AC48m deal in 2001 before spending a season on loan at Barcelona.",
      "Finished his playing career on Teesside, helping Middlesbrough lift the 2004 League Cup."
    ],
    difficulty: 5,
    note: "Gaizka Mendieta captained Valencia to consecutive UCL finals before winning the 2004 League Cup with Middlesbrough."
  },
  {
    id: "cur-career-114",
    topic: "The Position Namesake",
    answer: "Claude Makelele",
    aliases: ["claude makelele", "makelele"],
    clues: [
      "Kinshasa-born French defensive midfielder who won Ligue 1 with Nantes before spells at Marseille and Celta Vigo.",
      "Joined Real Madrid in 2000 and won the 2002 Champions League alongside Zinedine Zidane and Luis Figo.",
      "Moved to West London in 2003, winning two Premier League titles under Jose Mourinho.",
      "Inspired a famous tactical anchor role named after him and captained PSG late in his career."
    ],
    difficulty: 4,
    note: "Claude Makelele won major honours at Nantes, Real Madrid, and Chelsea while giving his name to the holding midfield role."
  },
  {
    id: "cur-career-115",
    topic: "Saint-Denis Brace",
    answer: "Lilian Thuram",
    aliases: ["lilian thuram", "thuram"],
    clues: [
      "Guadeloupe-born French defender who began at Monaco before lifting the 1999 UEFA Cup at Parma.",
      "Scored the only two goals of his 142-cap international career in the 1998 World Cup semi-final against Croatia.",
      "Played five seasons at Juventus alongside Fabio Cannavaro and Gianluigi Buffon.",
      "Won Euro 2000 and finished at Barcelona, becoming France\u2019s most-capped player of his era."
    ],
    difficulty: 4,
    note: "Lilian Thuram scored twice in the 1998 World Cup semi-final and won Serie A titles before retiring at Barcelona."
  },
  {
    id: "cur-career-116",
    topic: "King of Parkhead",
    answer: "Henrik Larsson",
    aliases: ["henrik larsson", "larsson"],
    clues: [
      "Swedish striker who moved from Helsingborgs IF to Feyenoord before arriving in Scotland for \xA3650,000 in 1997.",
      "Scored 242 goals for Celtic, winning the 2001 European Golden Shoe and reaching the 2003 UEFA Cup final.",
      "Came off the bench in the 2006 Champions League final in Paris to set up both Barcelona goals.",
      "Made a memorable short loan cameo at Manchester United in 2007 and won bronze with Sweden at USA \u201994."
    ],
    difficulty: 4,
    note: "Henrik Larsson scored 242 goals for Celtic and provided two assists off the bench in Barcelona\u2019s 2006 UCL final win."
  },
  {
    id: "cur-career-117",
    topic: "Dublin Hat-Trick to Madrid",
    answer: "Ademola Lookman",
    aliases: ["ademola lookman", "lookman"],
    clues: [
      "London-born winger and second striker who began at Charlton Athletic before spells with Everton, RB Leipzig, Fulham, and Leicester City.",
      "Represented Nigeria at the Africa Cup of Nations and earned the 2024 CAF African Footballer of the Year award.",
      "Scored a historic hat-trick in Dublin for former club Atalanta (2022\u20132026) to defeat Bayer Leverkusen 3\u20130 in the 2024 Europa League final.",
      "Joined Atl\xE9tico Madrid in February 2026 wearing the number 11 shirt."
    ],
    difficulty: 2,
    note: "Ademola Lookman starred for Nigeria and Atalanta (2022\u20132026) before transferring to Atl\xE9tico Madrid in February 2026."
  }
];

// src/data/careerTrailTypes.ts
function buildCareerTrailQuestion(entry) {
  return {
    id: entry.id,
    type: "career_trail",
    topic: entry.topic,
    category: "Player",
    answer: entry.answer,
    acceptedAliases: entry.aliases,
    clues: entry.clues,
    difficulty: entry.difficulty,
    note: entry.note,
    explanation: entry.note
  };
}

// src/data/rareCallTypes.ts
function getTierHintForWeight(weight) {
  if (weight >= 99) return "Ultra-Rare";
  if (weight >= 80) return "Worldie";
  if (weight >= 55) return "Rare";
  if (weight >= 30) return "Squad Pick";
  return "Common";
}
function buildRareCallQuestion(entry) {
  const validAnswers = entry.acceptedAnswers.map(
    ([name, rarityWeight, note, aliases]) => {
      const clampedWeight = Math.min(100, Math.max(8, Math.round(rarityWeight)));
      return {
        name,
        aliases,
        rarityScore: clampedWeight,
        rarityWeight: clampedWeight,
        tierHint: getTierHintForWeight(clampedWeight),
        distanceMeters: clampedWeight,
        note
      };
    }
  );
  let maxIdx = 0;
  for (let i = 1; i < validAnswers.length; i++) {
    if (validAnswers[i].distanceMeters > validAnswers[maxIdx].distanceMeters) {
      maxIdx = i;
    }
  }
  validAnswers.forEach((ans, idx) => {
    if (idx === maxIdx) {
      ans.distanceMeters = 100;
      ans.rarityScore = 100;
      ans.rarityWeight = 100;
      ans.tierHint = "Ultra-Rare";
    } else if (ans.distanceMeters >= 99) {
      ans.distanceMeters = 97;
      ans.rarityScore = 97;
      ans.rarityWeight = 97;
      ans.tierHint = "Worldie";
    }
  });
  return {
    id: entry.id,
    type: "rare_call",
    topic: entry.topic,
    prompt: entry.prompt,
    criteria: entry.criteria,
    hint: entry.hint,
    difficulty: entry.difficulty,
    note: entry.note,
    validAnswers,
    explanation: entry.explanation
  };
}

// src/data/players/careerPaths.ts
var PLAYER_CAREER_PATHS = {
  // === CHELSEA ===
  "martinez-emiliano": [
    { club: "Arsenal", logoKey: "arsenal", years: "2012\u20132020", fee: "Academy" },
    { club: "Reading", logoKey: "reading", years: "2019", fee: "Loan", isLoan: true },
    { club: "Aston Villa", logoKey: "aston-villa", years: "2020\u20132025", fee: "\u20AC20M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2025\u2013", fee: "\u20AC35M" }
  ],
  "fofana-wesley": [
    { club: "Saint-Etienne", logoKey: "saint-etienne", years: "2019\u20132020", fee: "Academy" },
    { club: "Leicester City", logoKey: "leicester-city", years: "2020\u20132022", fee: "\u20AC35M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2022\u2013", fee: "\u20AC80M" }
  ],
  palmer: [
    { club: "Manchester City", logoKey: "manchester-city", years: "2020\u20132023", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2023\u2013", fee: "\u20AC47M" }
  ],
  caicedo: [
    { club: "Independiente del Valle", logoKey: "independiente-del-valle", years: "2019\u20132021", fee: "Academy" },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2021\u20132023", fee: "\u20AC5M" },
    { club: "Beerschot", logoKey: "beerschot", years: "2021\u20132022", fee: "Loan", isLoan: true },
    { club: "Chelsea", logoKey: "chelsea", years: "2023\u2013", fee: "\u20AC116M" }
  ],
  "pedro-neto": [
    { club: "Braga", logoKey: "braga", years: "2017\u20132019", fee: "Academy" },
    { club: "Lazio", logoKey: "lazio", years: "2017\u20132019", fee: "Loan", isLoan: true },
    { club: "Wolverhampton Wanderers", logoKey: "wolves", years: "2019\u20132024", fee: "\u20AC18M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2024\u2013", fee: "\u20AC60M" }
  ],
  "joao-pedro": [
    { club: "Fluminense", logoKey: "fluminense", years: "2019", fee: "Academy" },
    { club: "Watford", logoKey: "watford", years: "2020\u20132023", fee: "\u20AC11.5M" },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2023\u20132025", fee: "\u20AC34M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2025\u2013", fee: "\u20AC64M" }
  ],
  lavia: [
    { club: "Manchester City", logoKey: "manchester-city", years: "2021\u20132022", fee: "Academy" },
    { club: "Southampton", logoKey: "southampton", years: "2022\u20132023", fee: "\u20AC12.5M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2023\u2013", fee: "\u20AC62M" }
  ],
  welbeck: [
    { club: "Manchester United", logoKey: "manchester-united", years: "2008\u20132014", fee: "Academy" },
    { club: "Arsenal", logoKey: "arsenal", years: "2014\u20132019", fee: "\u20AC20M" },
    { club: "Watford", logoKey: "watford", years: "2019\u20132020", fee: "Free" },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2020\u20132025", fee: "Free" },
    { club: "Chelsea", logoKey: "chelsea", years: "2025\u2013", fee: "Free" }
  ],
  henderson: [
    { club: "Sunderland", logoKey: "sunderland", years: "2008\u20132011", fee: "Academy" },
    { club: "Liverpool", logoKey: "liverpool", years: "2011\u20132023", fee: "\u20AC18M" },
    { club: "Al-Ettifaq", logoKey: "al-ettifaq", years: "2023\u20132024", fee: "\u20AC14M" },
    { club: "Ajax", logoKey: "ajax", years: "2024\u20132025", fee: "Free" },
    { club: "Chelsea", logoKey: "chelsea", years: "2025\u2013", fee: "Free" }
  ],
  gittens: [
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2022\u20132025", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2025\u2013", fee: "\u20AC60M" }
  ],
  rogers: [
    { club: "Manchester City", logoKey: "manchester-city", years: "2019\u20132023", fee: "\u20AC4.5M" },
    { club: "Bournemouth", logoKey: "bournemouth", years: "2021\u20132022", fee: "Loan", isLoan: true },
    { club: "Aston Villa", logoKey: "aston-villa", years: "2024\u20132026", fee: "\u20AC9.5M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2026\u2013", fee: "\u20AC75M" }
  ],
  // === ARSENAL ===
  raya: [
    { club: "Blackburn Rovers", logoKey: "blackburn-rovers", years: "2014\u20132019", fee: "Academy" },
    { club: "Brentford", logoKey: "brentford", years: "2019\u20132024", fee: "\u20AC3.3M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2023\u2013", fee: "\u20AC32M" }
  ],
  kepa: [
    { club: "Athletic Club", logoKey: "athletic-club", years: "2016\u20132018", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2018\u20132025", fee: "\u20AC80M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2023\u20132024", fee: "Loan", isLoan: true },
    { club: "Bournemouth", logoKey: "bournemouth", years: "2024\u20132025", fee: "Loan", isLoan: true },
    { club: "Arsenal", logoKey: "arsenal", years: "2025\u2013", fee: "\u20AC6M" }
  ],
  saliba: [
    { club: "Saint-Etienne", logoKey: "saint-etienne", years: "2018\u20132019", fee: "Academy" },
    { club: "Nice", logoKey: "nice", years: "2021", fee: "Loan", isLoan: true },
    { club: "Marseille", logoKey: "marseille", years: "2021\u20132022", fee: "Loan", isLoan: true },
    { club: "Arsenal", logoKey: "arsenal", years: "2019\u2013", fee: "\u20AC30M" }
  ],
  "gabriel-magalhaes": [
    { club: "Avai", logoKey: "avai", years: "2016\u20132017", fee: "Academy" },
    { club: "Lille", logoKey: "lille", years: "2017\u20132020", fee: "\u20AC3M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2020\u2013", fee: "\u20AC26M" }
  ],
  timber: [
    { club: "Ajax", logoKey: "ajax", years: "2020\u20132023", fee: "Academy" },
    { club: "Arsenal", logoKey: "arsenal", years: "2023\u2013", fee: "\u20AC40M" }
  ],
  odegaard: [
    { club: "Stromsgodset", logoKey: "stromsgodset", years: "2014\u20132015", fee: "Academy" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2015\u20132021", fee: "\u20AC2.8M" },
    { club: "Heerenveen", logoKey: "heerenveen", years: "2017\u20132018", fee: "Loan", isLoan: true },
    { club: "Vitesse", logoKey: "vitesse", years: "2018\u20132019", fee: "Loan", isLoan: true },
    { club: "Real Sociedad", logoKey: "real-sociedad", years: "2019\u20132020", fee: "Loan", isLoan: true },
    { club: "Arsenal", logoKey: "arsenal", years: "2021\u2013", fee: "\u20AC35M" }
  ],
  eze: [
    { club: "Queens Park Rangers", logoKey: "qpr", years: "2016\u20132020", fee: "Free" },
    { club: "Crystal Palace", logoKey: "crystal-palace", years: "2020\u20132025", fee: "\u20AC17.8M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2025\u2013", fee: "\u20AC70M" }
  ],
  merino: [
    { club: "Osasuna", logoKey: "osasuna", years: "2014\u20132016", fee: "Academy" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2016\u20132017", fee: "\u20AC3.8M" },
    { club: "Newcastle United", logoKey: "newcastle", years: "2017\u20132018", fee: "\u20AC7M" },
    { club: "Real Sociedad", logoKey: "real-sociedad", years: "2018\u20132024", fee: "\u20AC12M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2024\u2013", fee: "\u20AC32M" }
  ],
  rice: [
    { club: "West Ham United", logoKey: "west-ham", years: "2017\u20132023", fee: "Academy" },
    { club: "Arsenal", logoKey: "arsenal", years: "2023\u2013", fee: "\u20AC116.6M" }
  ],
  gyokeres: [
    { club: "Brommapojkarna", logoKey: "brommapojkarna", years: "2015\u20132017", fee: "Academy" },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2018\u20132021", fee: "\u20AC1M" },
    { club: "Coventry City", logoKey: "coventry-city", years: "2021\u20132023", fee: "\u20AC1.2M" },
    { club: "Sporting CP", logoKey: "sporting-cp", years: "2023\u20132025", fee: "\u20AC24M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2025\u2013", fee: "\u20AC75M" }
  ],
  madueke: [
    { club: "PSV Eindhoven", logoKey: "psv", years: "2019\u20132023", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2023\u20132025", fee: "\u20AC35M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2025\u2013", fee: "\u20AC58M" }
  ],
  havertz: [
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2016\u20132020", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2020\u20132023", fee: "\u20AC80M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2023\u2013", fee: "\u20AC75M" }
  ],
  "bruno-guimaraes": [
    { club: "Lyon", logoKey: "lyon", years: "2020\u20132022", fee: "\u20AC20M" },
    { club: "Newcastle United", logoKey: "newcastle", years: "2022\u20132026", fee: "\u20AC42M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2026\u2013", fee: "\u20AC85M" }
  ],
  // === LIVERPOOL ===
  alisson: [
    { club: "Internacional", logoKey: "internacional", years: "2013\u20132016", fee: "Academy" },
    { club: "AS Roma", logoKey: "as-roma", years: "2016\u20132018", fee: "\u20AC8M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2018\u2013", fee: "\u20AC62.5M" }
  ],
  "van-dijk": [
    { club: "Groningen", logoKey: "groningen", years: "2011\u20132013", fee: "Academy" },
    { club: "Celtic", logoKey: "celtic", years: "2013\u20132015", fee: "\u20AC3M" },
    { club: "Southampton", logoKey: "southampton", years: "2015\u20132018", fee: "\u20AC15.7M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2018\u2013", fee: "\u20AC84.6M" }
  ],
  frimpong: [
    { club: "Celtic", logoKey: "celtic", years: "2019\u20132021", fee: "\u20AC0.4M" },
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2021\u20132025", fee: "\u20AC11M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2025\u2013", fee: "\u20AC35M" }
  ],
  araujo: [
    { club: "Boston River", logoKey: "boston-river", years: "2017\u20132018", fee: "\u20AC0.5M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2018\u20132026", fee: "\u20AC4.7M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2026\u2013", fee: "\u20AC65M" }
  ],
  wirtz: [
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2020\u20132025", fee: "Academy" },
    { club: "Liverpool", logoKey: "liverpool", years: "2025\u2013", fee: "\u20AC125M" }
  ],
  szoboszlai: [
    { club: "Red Bull Salzburg", logoKey: "rb-salzburg", years: "2018\u20132021", fee: "\u20AC0.5M" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2021\u20132023", fee: "\u20AC36M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2023\u2013", fee: "\u20AC70M" }
  ],
  "mac-allister": [
    { club: "Argentinos Juniors", logoKey: "argentinos-juniors", years: "2016\u20132019", fee: "Academy" },
    { club: "Boca Juniors", logoKey: "boca-juniors", years: "2019\u20132020", fee: "Loan", isLoan: true },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2019\u20132023", fee: "\u20AC8M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2023\u2013", fee: "\u20AC42M" }
  ],
  gravenberch: [
    { club: "Ajax", logoKey: "ajax", years: "2018\u20132022", fee: "Academy" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2022\u20132023", fee: "\u20AC18.5M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2023\u2013", fee: "\u20AC40M" }
  ],
  isak: [
    { club: "AIK", logoKey: "aik", years: "2016\u20132017", fee: "Academy" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2017\u20132019", fee: "\u20AC8.6M" },
    { club: "Willem II", logoKey: "willem-ii", years: "2019", fee: "Loan", isLoan: true },
    { club: "Real Sociedad", logoKey: "real-sociedad", years: "2019\u20132022", fee: "\u20AC15M" },
    { club: "Newcastle United", logoKey: "newcastle", years: "2022\u20132025", fee: "\u20AC70M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2025\u2013", fee: "\u20AC145M" }
  ],
  chiesa: [
    { club: "Fiorentina", logoKey: "fiorentina", years: "2016\u20132020", fee: "Academy" },
    { club: "Juventus", logoKey: "juventus", years: "2020\u20132024", fee: "\u20AC44.6M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2024\u2013", fee: "\u20AC12M" }
  ],
  gakpo: [
    { club: "PSV Eindhoven", logoKey: "psv", years: "2018\u20132023", fee: "Academy" },
    { club: "Liverpool", logoKey: "liverpool", years: "2023\u2013", fee: "\u20AC42M" }
  ],
  ekitike: [
    { club: "Stade de Reims", logoKey: "reims", years: "2020\u20132022", fee: "Academy" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2022\u20132024", fee: "\u20AC28.5M" },
    { club: "Eintracht Frankfurt", logoKey: "eintracht-frankfurt", years: "2024\u20132025", fee: "\u20AC16.5M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2025\u2013", fee: "\u20AC90M" }
  ],
  barcola: [
    { club: "Lyon", logoKey: "lyon", years: "2021\u20132023", fee: "Academy" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2023\u20132026", fee: "\u20AC45M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2026\u2013", fee: "\u20AC85M" }
  ],
  // === MANCHESTER CITY ===
  donnarumma: [
    { club: "AC Milan", logoKey: "ac-milan", years: "2015\u20132021", fee: "Academy" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2021\u20132025", fee: "Free" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2025\u2013", fee: "\u20AC35M" }
  ],
  "ruben-dias": [
    { club: "Benfica", logoKey: "benfica", years: "2017\u20132020", fee: "Academy" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2020\u2013", fee: "\u20AC71.6M" }
  ],
  guehi: [
    { club: "Chelsea", logoKey: "chelsea", years: "2019\u20132021", fee: "Academy" },
    { club: "Swansea City", logoKey: "swansea-city", years: "2020\u20132021", fee: "Loan", isLoan: true },
    { club: "Crystal Palace", logoKey: "crystal-palace", years: "2021\u20132026", fee: "\u20AC23.3M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2026\u2013", fee: "\u20AC65M" }
  ],
  gvardiol: [
    { club: "Dinamo Zagreb", logoKey: "dinamo-zagreb", years: "2019\u20132021", fee: "Academy" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2021\u20132023", fee: "\u20AC36.8M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2023\u2013", fee: "\u20AC90M" }
  ],
  kovacic: [
    { club: "Dinamo Zagreb", logoKey: "dinamo-zagreb", years: "2010\u20132013", fee: "Academy" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2013\u20132015", fee: "\u20AC11M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2015\u20132019", fee: "\u20AC38M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2018\u20132023", fee: "\u20AC45M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2023\u2013", fee: "\u20AC29M" }
  ],
  "enzo-fernandez": [
    { club: "River Plate", logoKey: "river-plate", years: "2019\u20132022", fee: "Academy" },
    { club: "Defensa y Justicia", logoKey: "defensa-y-justicia", years: "2020\u20132021", fee: "Loan", isLoan: true },
    { club: "Benfica", logoKey: "benfica", years: "2022\u20132023", fee: "\u20AC44M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2023\u20132026", fee: "\u20AC121M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2026\u2013", fee: "\u20AC110M" }
  ],
  cherki: [
    { club: "Lyon", logoKey: "lyon", years: "2019\u20132025", fee: "Academy" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2025\u2013", fee: "\u20AC40M" }
  ],
  haaland: [
    { club: "Bryne FK", logoKey: "bryne", years: "2016\u20132017", fee: "Academy" },
    { club: "Molde", logoKey: "molde", years: "2017\u20132019", fee: "\u20AC0.1M" },
    { club: "Red Bull Salzburg", logoKey: "rb-salzburg", years: "2019\u20132020", fee: "\u20AC8M" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2020\u20132022", fee: "\u20AC20M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2022\u2013", fee: "\u20AC60M" }
  ],
  doku: [
    { club: "Anderlecht", logoKey: "anderlecht", years: "2018\u20132020", fee: "Academy" },
    { club: "Rennes", logoKey: "rennes", years: "2020\u20132023", fee: "\u20AC26M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2023\u2013", fee: "\u20AC60M" }
  ],
  // === MANCHESTER UNITED ===
  "de-ligt": [
    { club: "Ajax", logoKey: "ajax", years: "2016\u20132019", fee: "Academy" },
    { club: "Juventus", logoKey: "juventus", years: "2019\u20132022", fee: "\u20AC85.5M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2022\u20132024", fee: "\u20AC67M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2024\u2013", fee: "\u20AC45M" }
  ],
  mazraoui: [
    { club: "Ajax", logoKey: "ajax", years: "2018\u20132022", fee: "Academy" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2022\u20132024", fee: "Free" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2024\u2013", fee: "\u20AC15M" }
  ],
  maguire: [
    { club: "Sheffield United", logoKey: "sheffield-united", years: "2011\u20132014", fee: "Academy" },
    { club: "Hull City", logoKey: "hull-city", years: "2014\u20132017", fee: "\u20AC3.1M" },
    { club: "Leicester City", logoKey: "leicester-city", years: "2017\u20132019", fee: "\u20AC13.7M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2019\u2013", fee: "\u20AC87M" }
  ],
  "lisandro-martinez": [
    { club: "Newell's Old Boys", logoKey: "newells", years: "2016\u20132018", fee: "Academy" },
    { club: "Defensa y Justicia", logoKey: "defensa-y-justicia", years: "2017\u20132019", fee: "\u20AC0.7M" },
    { club: "Ajax", logoKey: "ajax", years: "2019\u20132022", fee: "\u20AC7M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2022\u2013", fee: "\u20AC57.4M" }
  ],
  "bruno-fernandes": [
    { club: "Novara", logoKey: "novara", years: "2012\u20132013", fee: "\u20AC0.04M" },
    { club: "Udinese", logoKey: "udinese", years: "2013\u20132016", fee: "\u20AC2.5M" },
    { club: "Sampdoria", logoKey: "sampdoria", years: "2016\u20132017", fee: "\u20AC6M" },
    { club: "Sporting CP", logoKey: "sporting-cp", years: "2017\u20132020", fee: "\u20AC9.7M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2020\u2013", fee: "\u20AC65M" }
  ],
  mount: [
    { club: "Vitesse", logoKey: "vitesse", years: "2017\u20132018", fee: "Loan", isLoan: true },
    { club: "Derby County", logoKey: "derby-county", years: "2018\u20132019", fee: "Loan", isLoan: true },
    { club: "Chelsea", logoKey: "chelsea", years: "2019\u20132023", fee: "Academy" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2023\u2013", fee: "\u20AC64.2M" }
  ],
  tielemans: [
    { club: "Anderlecht", logoKey: "anderlecht", years: "2013\u20132017", fee: "Academy" },
    { club: "AS Monaco", logoKey: "as-monaco", years: "2017\u20132019", fee: "\u20AC25M" },
    { club: "Leicester City", logoKey: "leicester-city", years: "2019\u20132023", fee: "\u20AC45M" },
    { club: "Aston Villa", logoKey: "aston-villa", years: "2023\u20132026", fee: "Free" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2026\u2013", fee: "\u20AC38M" }
  ],
  rashford: [
    { club: "Manchester United", logoKey: "manchester-united", years: "2016\u20132025", fee: "Academy" },
    { club: "Aston Villa", logoKey: "aston-villa", years: "2025", fee: "Loan", isLoan: true },
    { club: "Barcelona", logoKey: "barcelona", years: "2025\u20132026", fee: "Loan", isLoan: true },
    { club: "Manchester United", logoKey: "manchester-united", years: "2026\u2013", fee: "Return" }
  ],
  cunha: [
    { club: "Sion", logoKey: "sion", years: "2017\u20132018", fee: "\u20AC0.5M" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2018\u20132020", fee: "\u20AC15M" },
    { club: "Hertha BSC", logoKey: "hertha-bsc", years: "2020\u20132021", fee: "\u20AC18M" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2021\u20132023", fee: "\u20AC35M" },
    { club: "Wolverhampton Wanderers", logoKey: "wolves", years: "2023\u20132025", fee: "\u20AC50M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2025\u2013", fee: "\u20AC74M" }
  ],
  mbeumo: [
    { club: "Troyes", logoKey: "troyes", years: "2018\u20132019", fee: "Academy" },
    { club: "Brentford", logoKey: "brentford", years: "2019\u20132025", fee: "\u20AC6.5M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2025\u2013", fee: "\u20AC75M" }
  ],
  sesko: [
    { club: "Red Bull Salzburg", logoKey: "rb-salzburg", years: "2021\u20132023", fee: "\u20AC2.5M" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2023\u20132025", fee: "\u20AC24M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2025\u2013", fee: "\u20AC80M" }
  ],
  // === OTHER PREMIER LEAGUE ===
  tonali: [
    { club: "Brescia", logoKey: "brescia", years: "2017\u20132020", fee: "Academy" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2020\u20132023", fee: "\u20AC14.5M" },
    { club: "Newcastle United", logoKey: "newcastle", years: "2023\u20132026", fee: "\u20AC64M" },
    { club: "Tottenham Hotspur", logoKey: "tottenham", years: "2026\u2013", fee: "\u20AC115M" }
  ],
  romero: [
    { club: "Belgrano", logoKey: "belgrano", years: "2016\u20132018", fee: "Academy" },
    { club: "Genoa", logoKey: "genoa", years: "2018\u20132020", fee: "\u20AC4M" },
    { club: "Atalanta", logoKey: "atalanta", years: "2020\u20132021", fee: "\u20AC17M" },
    { club: "Tottenham Hotspur", logoKey: "tottenham", years: "2021\u2013", fee: "\u20AC52M" }
  ],
  marmoush: [
    { club: "Wadi Degla", logoKey: "wadi-degla", years: "2016\u20132017", fee: "Academy" },
    { club: "VfL Wolfsburg", logoKey: "wolfsburg", years: "2020\u20132023", fee: "\u20AC0.1M" },
    { club: "Eintracht Frankfurt", logoKey: "eintracht-frankfurt", years: "2023\u20132025", fee: "Free" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2025\u20132026", fee: "\u20AC75M" },
    { club: "Tottenham Hotspur", logoKey: "tottenham", years: "2026\u2013", fee: "\u20AC65M" }
  ],
  // === REAL MADRID ===
  courtois: [
    { club: "Genk", logoKey: "genk", years: "2009\u20132011", fee: "Academy" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2011\u20132014", fee: "Loan", isLoan: true },
    { club: "Chelsea", logoKey: "chelsea", years: "2011\u20132018", fee: "\u20AC9M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2018\u2013", fee: "\u20AC35M" }
  ],
  "alexander-arnold": [
    { club: "Liverpool", logoKey: "liverpool", years: "2016\u20132025", fee: "Academy" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2025\u2013", fee: "Free" }
  ],
  konate: [
    { club: "Sochaux", logoKey: "sochaux", years: "2017", fee: "Academy" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2017\u20132021", fee: "Free" },
    { club: "Liverpool", logoKey: "liverpool", years: "2021\u20132026", fee: "\u20AC40M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2026\u2013", fee: "Free" }
  ],
  cucurella: [
    { club: "Barcelona", logoKey: "barcelona", years: "2017\u20132020", fee: "Academy" },
    { club: "Eibar", logoKey: "eibar", years: "2018\u20132019", fee: "Loan", isLoan: true },
    { club: "Getafe", logoKey: "getafe", years: "2019\u20132021", fee: "\u20AC11.8M" },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2021\u20132022", fee: "\u20AC18M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2022\u20132026", fee: "\u20AC65.3M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2026\u2013", fee: "\u20AC60M" }
  ],
  rudiger: [
    { club: "VfB Stuttgart", logoKey: "vfb-stuttgart", years: "2012\u20132015", fee: "Academy" },
    { club: "AS Roma", logoKey: "as-roma", years: "2015\u20132017", fee: "\u20AC9M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2017\u20132022", fee: "\u20AC35M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2022\u2013", fee: "Free" }
  ],
  bellingham: [
    { club: "Birmingham City", logoKey: "birmingham-city", years: "2019\u20132020", fee: "Academy" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2020\u20132023", fee: "\u20AC30.2M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2023\u2013", fee: "\u20AC103M" }
  ],
  camavinga: [
    { club: "Rennes", logoKey: "rennes", years: "2019\u20132021", fee: "Academy" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2021\u2013", fee: "\u20AC31M" }
  ],
  tchouameni: [
    { club: "Bordeaux", logoKey: "bordeaux", years: "2018\u20132020", fee: "Academy" },
    { club: "AS Monaco", logoKey: "as-monaco", years: "2020\u20132022", fee: "\u20AC18M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2022\u2013", fee: "\u20AC80M" }
  ],
  "arda-guler": [
    { club: "Fenerbahce", logoKey: "fenerbahce", years: "2021\u20132023", fee: "Academy" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2023\u2013", fee: "\u20AC20M" }
  ],
  "bernardo-silva": [
    { club: "Benfica", logoKey: "benfica", years: "2013\u20132015", fee: "Academy" },
    { club: "AS Monaco", logoKey: "as-monaco", years: "2014\u20132017", fee: "\u20AC15.8M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2017\u20132026", fee: "\u20AC50M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2026\u2013", fee: "Free" }
  ],
  mbappe: [
    { club: "AS Monaco", logoKey: "as-monaco", years: "2015\u20132017", fee: "Academy" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2017\u20132024", fee: "\u20AC180M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2024\u2013", fee: "Free" }
  ],
  "brahim-diaz": [
    { club: "Manchester City", logoKey: "manchester-city", years: "2016\u20132019", fee: "Academy" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2019\u20132020", fee: "\u20AC17M" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2020\u20132023", fee: "Loan", isLoan: true },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2023\u2013", fee: "Return" }
  ],
  "yan-diomande": [
    { club: "Leganes", logoKey: "leganes", years: "2024\u20132025", fee: "Academy" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2025\u20132026", fee: "\u20AC20M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2026\u2013", fee: "\u20AC125M" }
  ],
  // === BARCELONA ===
  szczesny: [
    { club: "Arsenal", logoKey: "arsenal", years: "2009\u20132017", fee: "Academy" },
    { club: "AS Roma", logoKey: "as-roma", years: "2015\u20132017", fee: "Loan", isLoan: true },
    { club: "Juventus", logoKey: "juventus", years: "2017\u20132024", fee: "\u20AC18.4M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2024\u2013", fee: "Free" }
  ],
  cancelo: [
    { club: "Benfica", logoKey: "benfica", years: "2014\u20132015", fee: "Academy" },
    { club: "Valencia", logoKey: "valencia", years: "2014\u20132018", fee: "\u20AC15M" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2017\u20132018", fee: "Loan", isLoan: true },
    { club: "Juventus", logoKey: "juventus", years: "2018\u20132019", fee: "\u20AC40.4M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2019\u20132024", fee: "\u20AC65M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2023", fee: "Loan", isLoan: true },
    { club: "Al-Hilal", logoKey: "al-hilal", years: "2024\u20132026", fee: "\u20AC25M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2026\u2013", fee: "Free" }
  ],
  kounde: [
    { club: "Bordeaux", logoKey: "bordeaux", years: "2017\u20132019", fee: "Academy" },
    { club: "Sevilla", logoKey: "sevilla", years: "2019\u20132022", fee: "\u20AC25M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2022\u2013", fee: "\u20AC50M" }
  ],
  pedri: [
    { club: "Las Palmas", logoKey: "las-palmas", years: "2019\u20132020", fee: "Academy" },
    { club: "Barcelona", logoKey: "barcelona", years: "2020\u2013", fee: "\u20AC23M" }
  ],
  rodri: [
    { club: "Villarreal", logoKey: "villarreal", years: "2015\u20132018", fee: "Academy" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2018\u20132019", fee: "\u20AC20M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2019\u20132026", fee: "\u20AC70M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2026\u2013", fee: "\u20AC95M" }
  ],
  "dani-olmo": [
    { club: "Dinamo Zagreb", logoKey: "dinamo-zagreb", years: "2015\u20132020", fee: "Free" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2020\u20132024", fee: "\u20AC29M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2024\u2013", fee: "\u20AC55M" }
  ],
  "de-jong": [
    { club: "Willem II", logoKey: "willem-ii", years: "2015", fee: "Academy" },
    { club: "Ajax", logoKey: "ajax", years: "2016\u20132019", fee: "\u20AC0.3M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2019\u2013", fee: "\u20AC86M" }
  ],
  raphinha: [
    { club: "Vitoria Guimaraes", logoKey: "vitoria-guimaraes", years: "2016\u20132018", fee: "\u20AC0.6M" },
    { club: "Sporting CP", logoKey: "sporting-cp", years: "2018\u20132019", fee: "\u20AC6.5M" },
    { club: "Rennes", logoKey: "rennes", years: "2019\u20132020", fee: "\u20AC21M" },
    { club: "Leeds United", logoKey: "leeds-united", years: "2020\u20132022", fee: "\u20AC18.6M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2022\u2013", fee: "\u20AC58M" }
  ],
  "gabriel-jesus": [
    { club: "Palmeiras", logoKey: "palmeiras", years: "2015\u20132017", fee: "Academy" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2017\u20132022", fee: "\u20AC32M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2022\u20132026", fee: "\u20AC52.2M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2026\u2013", fee: "\u20AC45M" }
  ],
  // === ATLETICO MADRID ===
  "julian-alvarez": [
    { club: "River Plate", logoKey: "river-plate", years: "2018\u20132022", fee: "Academy" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2022\u20132024", fee: "\u20AC21.4M" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2024\u2013", fee: "\u20AC75M" }
  ],
  griezmann: [
    { club: "Real Sociedad", logoKey: "real-sociedad", years: "2009\u20132014", fee: "Academy" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2014\u20132019", fee: "\u20AC30M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2019\u20132021", fee: "\u20AC120M" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2021\u2013", fee: "\u20AC22M" }
  ],
  oblak: [
    { club: "Olimpija Ljubljana", logoKey: "olimpija-ljubljana", years: "2009\u20132010", fee: "Academy" },
    { club: "Benfica", logoKey: "benfica", years: "2010\u20132014", fee: "\u20AC1.7M" },
    { club: "Rio Ave", logoKey: "rio-ave", years: "2012\u20132013", fee: "Loan", isLoan: true },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2014\u2013", fee: "\u20AC16M" }
  ],
  "conor-gallagher": [
    { club: "Chelsea", logoKey: "chelsea", years: "2019\u20132024", fee: "Academy" },
    { club: "Crystal Palace", logoKey: "crystal-palace", years: "2021\u20132022", fee: "Loan", isLoan: true },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2024\u2013", fee: "\u20AC42M" }
  ],
  "alexander-sorloth": [
    { club: "Rosenborg", logoKey: "rosenborg", years: "2013\u20132015", fee: "Academy" },
    { club: "Crystal Palace", logoKey: "crystal-palace", years: "2018\u20132020", fee: "\u20AC10M" },
    { club: "Trabzonspor", logoKey: "trabzonspor", years: "2019\u20132020", fee: "Loan", isLoan: true },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2020\u20132023", fee: "\u20AC20M" },
    { club: "Villarreal", logoKey: "villarreal", years: "2023\u20132024", fee: "\u20AC10M" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2024\u2013", fee: "\u20AC32M" }
  ],
  // === BAYERN MUNICH & BUNDESLIGA ===
  neuer: [
    { club: "Schalke 04", logoKey: "schalke-04", years: "2006\u20132011", fee: "Academy" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2011\u2013", fee: "\u20AC30M" }
  ],
  upamecano: [
    { club: "Red Bull Salzburg", logoKey: "rb-salzburg", years: "2015\u20132017", fee: "\u20AC2.2M" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2017\u20132021", fee: "\u20AC18.5M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2021\u2013", fee: "\u20AC42.5M" }
  ],
  "kim-min-jae": [
    { club: "Jeonbuk Hyundai", logoKey: "jeonbuk-hyundai", years: "2017\u20132019", fee: "Free" },
    { club: "Beijing Guoan", logoKey: "beijing-guoan", years: "2019\u20132021", fee: "\u20AC5.3M" },
    { club: "Fenerbahce", logoKey: "fenerbahce", years: "2021\u20132022", fee: "\u20AC3M" },
    { club: "Napoli", logoKey: "napoli", years: "2022\u20132023", fee: "\u20AC18M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2023\u2013", fee: "\u20AC50M" }
  ],
  tah: [
    { club: "Hamburger SV", logoKey: "hamburger-sv", years: "2013\u20132015", fee: "Academy" },
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2015\u20132025", fee: "\u20AC7.5M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2025\u2013", fee: "Free" }
  ],
  davies: [
    { club: "Vancouver Whitecaps", logoKey: "vancouver-whitecaps", years: "2016\u20132018", fee: "Academy" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2019\u2013", fee: "\u20AC14M" }
  ],
  kimmich: [
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2013\u20132015", fee: "\u20AC0.5M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2015\u2013", fee: "\u20AC8.5M" }
  ],
  gnabry: [
    { club: "Arsenal", logoKey: "arsenal", years: "2012\u20132016", fee: "Academy" },
    { club: "Werder Bremen", logoKey: "werder-bremen", years: "2016\u20132017", fee: "\u20AC5M" },
    { club: "TSG Hoffenheim", logoKey: "hoffenheim", years: "2017\u20132018", fee: "Loan", isLoan: true },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2017\u2013", fee: "\u20AC8M" }
  ],
  kane: [
    { club: "Tottenham Hotspur", logoKey: "tottenham", years: "2011\u20132023", fee: "Academy" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2023\u2013", fee: "\u20AC95M" }
  ],
  "luis-diaz": [
    { club: "Junior", logoKey: "junior", years: "2017\u20132019", fee: "\u20AC0.5M" },
    { club: "Porto", logoKey: "porto", years: "2019\u20132022", fee: "\u20AC7.2M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2022\u20132025", fee: "\u20AC54M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2025\u2013", fee: "\u20AC75M" }
  ],
  olise: [
    { club: "Reading", logoKey: "reading", years: "2019\u20132021", fee: "Academy" },
    { club: "Crystal Palace", logoKey: "crystal-palace", years: "2021\u20132024", fee: "\u20AC9.3M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2024\u2013", fee: "\u20AC53M" }
  ],
  grimaldo: [
    { club: "Benfica", logoKey: "benfica", years: "2016\u20132023", fee: "\u20AC2.1M" },
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2023\u2013", fee: "Free" }
  ],
  guirassy: [
    { club: "Lille", logoKey: "lille", years: "2015\u20132016", fee: "\u20AC1M" },
    { club: "1. FC Koln", logoKey: "koln", years: "2016\u20132019", fee: "\u20AC3.8M" },
    { club: "Amiens", logoKey: "amiens", years: "2019\u20132020", fee: "\u20AC6M" },
    { club: "Rennes", logoKey: "rennes", years: "2020\u20132022", fee: "\u20AC15M" },
    { club: "VfB Stuttgart", logoKey: "vfb-stuttgart", years: "2022\u20132024", fee: "\u20AC9M" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2024\u2013", fee: "\u20AC18M" }
  ],
  // === SERIE A ===
  "lautaro-martinez": [
    { club: "Racing Club", logoKey: "racing-club", years: "2015\u20132018", fee: "Academy" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2018\u2013", fee: "\u20AC25M" }
  ],
  calhanoglu: [
    { club: "Hamburger SV", logoKey: "hamburger-sv", years: "2013\u20132014", fee: "\u20AC2.5M" },
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2014\u20132017", fee: "\u20AC15.2M" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2017\u20132021", fee: "\u20AC23.3M" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2021\u2013", fee: "Free" }
  ],
  "marcus-thuram": [
    { club: "Sochaux", logoKey: "sochaux", years: "2015\u20132017", fee: "Academy" },
    { club: "Guingamp", logoKey: "guingamp", years: "2017\u20132019", fee: "\u20AC0.6M" },
    { club: "Borussia Monchengladbach", logoKey: "gladbach", years: "2019\u20132023", fee: "\u20AC9M" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2023\u2013", fee: "Free" }
  ],
  "yann-sommer": [
    { club: "Basel", logoKey: "basel", years: "2007\u20132014", fee: "Academy" },
    { club: "Borussia Monchengladbach", logoKey: "gladbach", years: "2014\u20132023", fee: "\u20AC9M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2023", fee: "\u20AC9M" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2023\u2013", fee: "\u20AC6.7M" }
  ],
  "rafael-leao": [
    { club: "Sporting CP", logoKey: "sporting-cp", years: "2017\u20132018", fee: "Academy" },
    { club: "Lille", logoKey: "lille", years: "2018\u20132019", fee: "Free" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2019\u2013", fee: "\u20AC49.5M" }
  ],
  pulisic: [
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2016\u20132019", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2019\u20132023", fee: "\u20AC64M" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2023\u2013", fee: "\u20AC20.8M" }
  ],
  maignan: [
    { club: "Lille", logoKey: "lille", years: "2015\u20132021", fee: "\u20AC1M" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2021\u2013", fee: "\u20AC16.4M" }
  ],
  modric: [
    { club: "Dinamo Zagreb", logoKey: "dinamo-zagreb", years: "2003\u20132008", fee: "Academy" },
    { club: "Tottenham Hotspur", logoKey: "tottenham", years: "2008\u20132012", fee: "\u20AC22.5M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2012\u20132025", fee: "\u20AC35M" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2025\u2013", fee: "Free" }
  ],
  "fikayo-tomori": [
    { club: "Chelsea", logoKey: "chelsea", years: "2016\u20132021", fee: "Academy" },
    { club: "Derby County", logoKey: "derby-county", years: "2018\u20132019", fee: "Loan", isLoan: true },
    { club: "AC Milan", logoKey: "ac-milan", years: "2021\u2013", fee: "\u20AC35.3M" }
  ],
  "de-bruyne": [
    { club: "Genk", logoKey: "genk", years: "2008\u20132012", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2012\u20132014", fee: "\u20AC8M" },
    { club: "Werder Bremen", logoKey: "werder-bremen", years: "2012\u20132013", fee: "Loan", isLoan: true },
    { club: "VfL Wolfsburg", logoKey: "wolfsburg", years: "2014\u20132015", fee: "\u20AC22M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2015\u20132025", fee: "\u20AC76M" },
    { club: "Napoli", logoKey: "napoli", years: "2025\u2013", fee: "Free" }
  ],
  mctominay: [
    { club: "Manchester United", logoKey: "manchester-united", years: "2017\u20132024", fee: "Academy" },
    { club: "Napoli", logoKey: "napoli", years: "2024\u2013", fee: "\u20AC30.5M" }
  ],
  lukaku: [
    { club: "Anderlecht", logoKey: "anderlecht", years: "2009\u20132011", fee: "Academy" },
    { club: "Chelsea", logoKey: "chelsea", years: "2011\u20132014", fee: "\u20AC15M" },
    { club: "Everton", logoKey: "everton", years: "2013\u20132017", fee: "\u20AC35.4M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2017\u20132019", fee: "\u20AC84.7M" },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2019\u20132021", fee: "\u20AC74M" },
    { club: "AS Roma", logoKey: "as-roma", years: "2023\u20132024", fee: "Loan", isLoan: true },
    { club: "Napoli", logoKey: "napoli", years: "2024\u2013", fee: "\u20AC30M" }
  ],
  dybala: [
    { club: "Instituto", logoKey: "instituto", years: "2011\u20132012", fee: "Academy" },
    { club: "Palermo", logoKey: "palermo", years: "2012\u20132015", fee: "\u20AC11.9M" },
    { club: "Juventus", logoKey: "juventus", years: "2015\u20132022", fee: "\u20AC41M" },
    { club: "AS Roma", logoKey: "as-roma", years: "2022\u2013", fee: "Free" }
  ],
  lookman: [
    { club: "Charlton Athletic", logoKey: "charlton-athletic", years: "2015\u20132017", fee: "Academy" },
    { club: "Everton", logoKey: "everton", years: "2017\u20132019", fee: "\u20AC8.8M" },
    { club: "RB Leipzig", logoKey: "rb-leipzig", years: "2018\u20132022", fee: "\u20AC18M" },
    { club: "Fulham", logoKey: "fulham", years: "2020\u20132021", fee: "Loan", isLoan: true },
    { club: "Leicester City", logoKey: "leicester-city", years: "2021\u20132022", fee: "Loan", isLoan: true },
    { club: "Atalanta", logoKey: "atalanta", years: "2022\u20132026", fee: "\u20AC10.9M" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2026\u2013", fee: "\u20AC35M" }
  ],
  // === LIGUE 1 ===
  hakimi: [
    { club: "Real Madrid", logoKey: "real-madrid", years: "2017\u20132020", fee: "Academy" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2018\u20132020", fee: "Loan", isLoan: true },
    { club: "Inter Milan", logoKey: "inter-milan", years: "2020\u20132021", fee: "\u20AC43M" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2021\u2013", fee: "\u20AC68M" }
  ],
  "joao-neves": [
    { club: "Benfica", logoKey: "benfica", years: "2022\u20132024", fee: "Academy" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2024\u2013", fee: "\u20AC59.9M" }
  ],
  vitinha: [
    { club: "Porto", logoKey: "porto", years: "2020\u20132022", fee: "Academy" },
    { club: "Wolverhampton Wanderers", logoKey: "wolves", years: "2020\u20132021", fee: "Loan", isLoan: true },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2022\u2013", fee: "\u20AC41.5M" }
  ],
  kvaratskhelia: [
    { club: "Rubin Kazan", logoKey: "rubin-kazan", years: "2019\u20132022", fee: "\u20AC0.6M" },
    { club: "Dinamo Batumi", logoKey: "dinamo-batumi", years: "2022", fee: "Free" },
    { club: "Napoli", logoKey: "napoli", years: "2022\u20132025", fee: "\u20AC13.3M" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2025\u2013", fee: "\u20AC70M" }
  ],
  "ferran-torres": [
    { club: "Valencia", logoKey: "valencia", years: "2017\u20132020", fee: "Academy" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2020\u20132022", fee: "\u20AC33.5M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2022\u20132026", fee: "\u20AC55M" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2026\u2013", fee: "\u20AC50M" }
  ],
  dembele: [
    { club: "Rennes", logoKey: "rennes", years: "2015\u20132016", fee: "Academy" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2016\u20132017", fee: "\u20AC35M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2017\u20132023", fee: "\u20AC135M" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2023\u2013", fee: "\u20AC50M" }
  ],
  giroud: [
    { club: "Tours", logoKey: "tours", years: "2008\u20132010", fee: "Free" },
    { club: "Montpellier", logoKey: "montpellier", years: "2010\u20132012", fee: "\u20AC2M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2012\u20132018", fee: "\u20AC12M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2018\u20132021", fee: "\u20AC17M" },
    { club: "AC Milan", logoKey: "ac-milan", years: "2021\u20132024", fee: "\u20AC4.8M" },
    { club: "Los Angeles FC", logoKey: "lafc", years: "2024\u20132025", fee: "Free" },
    { club: "Lille", logoKey: "lille", years: "2025\u2013", fee: "Free" }
  ],
  "paul-pogba": [
    { club: "Manchester United", logoKey: "manchester-united", years: "2011\u20132012", fee: "Academy" },
    { club: "Juventus", logoKey: "juventus", years: "2012\u20132016", fee: "Free" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2016\u20132022", fee: "\u20AC105M" },
    { club: "Juventus", logoKey: "juventus", years: "2022\u20132024", fee: "Free" },
    { club: "AS Monaco", logoKey: "as-monaco", years: "2025\u2013", fee: "Free" }
  ],
  // === TURKEY, SAUDI PRO LEAGUE, MLS, SOUTH AMERICA ===
  salah: [
    { club: "Basel", logoKey: "basel", years: "2012\u20132014", fee: "\u20AC2.5M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2014\u20132016", fee: "\u20AC16.5M" },
    { club: "Fiorentina", logoKey: "fiorentina", years: "2015", fee: "Loan", isLoan: true },
    { club: "AS Roma", logoKey: "as-roma", years: "2015\u20132017", fee: "\u20AC15M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2017\u20132026", fee: "\u20AC42M" },
    { club: "Trabzonspor", logoKey: "trabzonspor", years: "2026\u2013", fee: "Free" }
  ],
  trossard: [
    { club: "Genk", logoKey: "genk", years: "2012\u20132019", fee: "Academy" },
    { club: "Brighton & Hove Albion", logoKey: "brighton", years: "2019\u20132023", fee: "\u20AC20M" },
    { club: "Arsenal", logoKey: "arsenal", years: "2023\u20132026", fee: "\u20AC24M" },
    { club: "Besiktas", logoKey: "besiktas", years: "2026\u2013", fee: "\u20AC15M" }
  ],
  osimhen: [
    { club: "VfL Wolfsburg", logoKey: "wolfsburg", years: "2017\u20132019", fee: "\u20AC3.5M" },
    { club: "Charleroi", logoKey: "charleroi", years: "2018\u20132019", fee: "\u20AC3.5M" },
    { club: "Lille", logoKey: "lille", years: "2019\u20132020", fee: "\u20AC22.4M" },
    { club: "Napoli", logoKey: "napoli", years: "2020\u20132025", fee: "\u20AC77.5M" },
    { club: "Galatasaray", logoKey: "galatasaray", years: "2024\u2013", fee: "\u20AC75M" }
  ],
  sane: [
    { club: "Schalke 04", logoKey: "schalke-04", years: "2014\u20132016", fee: "Academy" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2016\u20132020", fee: "\u20AC52M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2020\u20132025", fee: "\u20AC49M" },
    { club: "Galatasaray", logoKey: "galatasaray", years: "2025\u2013", fee: "Free" }
  ],
  gundogan: [
    { club: "1. FC Nurnberg", logoKey: "nurnberg", years: "2009\u20132011", fee: "\u20AC0.8M" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2011\u20132016", fee: "\u20AC5.5M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2016\u20132023", fee: "\u20AC27M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2023\u20132024", fee: "Free" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2024\u20132025", fee: "Free" },
    { club: "Galatasaray", logoKey: "galatasaray", years: "2025\u2013", fee: "Free" }
  ],
  ederson: [
    { club: "Rio Ave", logoKey: "rio-ave", years: "2012\u20132015", fee: "Free" },
    { club: "Benfica", logoKey: "benfica", years: "2015\u20132017", fee: "\u20AC0.5M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2017\u20132025", fee: "\u20AC40M" },
    { club: "Fenerbahce", logoKey: "fenerbahce", years: "2025\u2013", fee: "\u20AC14M" }
  ],
  "cristiano-ronaldo": [
    { club: "Sporting CP", logoKey: "sporting-cp", years: "2002\u20132003", fee: "Academy" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2003\u20132009", fee: "\u20AC19M" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2009\u20132018", fee: "\u20AC94M" },
    { club: "Juventus", logoKey: "juventus", years: "2018\u20132021", fee: "\u20AC117M" },
    { club: "Manchester United", logoKey: "manchester-united", years: "2021\u20132022", fee: "\u20AC17M" },
    { club: "Al-Nassr", logoKey: "al-nassr", years: "2023\u2013", fee: "Free" }
  ],
  benzema: [
    { club: "Lyon", logoKey: "lyon", years: "2004\u20132009", fee: "Academy" },
    { club: "Real Madrid", logoKey: "real-madrid", years: "2009\u20132023", fee: "\u20AC35M" },
    { club: "Al-Ittihad", logoKey: "al-ittihad", years: "2023\u2013", fee: "Free" }
  ],
  mane: [
    { club: "Metz", logoKey: "metz", years: "2011\u20132012", fee: "Academy" },
    { club: "Red Bull Salzburg", logoKey: "rb-salzburg", years: "2012\u20132014", fee: "\u20AC4M" },
    { club: "Southampton", logoKey: "southampton", years: "2014\u20132016", fee: "\u20AC23M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2016\u20132022", fee: "\u20AC41.2M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2022\u20132023", fee: "\u20AC32M" },
    { club: "Al-Nassr", logoKey: "al-nassr", years: "2023\u2013", fee: "\u20AC30M" }
  ],
  kante: [
    { club: "Caen", logoKey: "caen", years: "2013\u20132015", fee: "Free" },
    { club: "Leicester City", logoKey: "leicester-city", years: "2015\u20132016", fee: "\u20AC9M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2016\u20132023", fee: "\u20AC35.8M" },
    { club: "Al-Ittihad", logoKey: "al-ittihad", years: "2023\u2013", fee: "Free" }
  ],
  mahrez: [
    { club: "Le Havre", logoKey: "le-havre", years: "2011\u20132014", fee: "Free" },
    { club: "Leicester City", logoKey: "leicester-city", years: "2014\u20132018", fee: "\u20AC0.5M" },
    { club: "Manchester City", logoKey: "manchester-city", years: "2018\u20132023", fee: "\u20AC67.8M" },
    { club: "Al-Ahli", logoKey: "al-ahli", years: "2023\u2013", fee: "\u20AC35M" }
  ],
  "joao-felix": [
    { club: "Benfica", logoKey: "benfica", years: "2018\u20132019", fee: "Academy" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2019\u20132024", fee: "\u20AC127.2M" },
    { club: "Chelsea", logoKey: "chelsea", years: "2023", fee: "Loan", isLoan: true },
    { club: "Barcelona", logoKey: "barcelona", years: "2023\u20132024", fee: "Loan", isLoan: true },
    { club: "Chelsea", logoKey: "chelsea", years: "2024\u20132025", fee: "\u20AC52M" },
    { club: "Al-Nassr", logoKey: "al-nassr", years: "2025\u2013", fee: "\u20AC50M" }
  ],
  nunez: [
    { club: "Penarol", logoKey: "penarol", years: "2017\u20132019", fee: "Academy" },
    { club: "Benfica", logoKey: "benfica", years: "2020\u20132022", fee: "\u20AC34M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2022\u20132025", fee: "\u20AC85M" },
    { club: "Al-Hilal", logoKey: "al-hilal", years: "2025\u2013", fee: "\u20AC53M" }
  ],
  messi: [
    { club: "Barcelona", logoKey: "barcelona", years: "2004\u20132021", fee: "Academy" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2021\u20132023", fee: "Free" },
    { club: "Inter Miami", logoKey: "inter-miami", years: "2023\u2013", fee: "Free" }
  ],
  suarez: [
    { club: "Nacional", logoKey: "nacional", years: "2005\u20132006", fee: "Academy" },
    { club: "Groningen", logoKey: "groningen", years: "2006\u20132007", fee: "\u20AC0.8M" },
    { club: "Ajax", logoKey: "ajax", years: "2007\u20132011", fee: "\u20AC7.5M" },
    { club: "Liverpool", logoKey: "liverpool", years: "2011\u20132014", fee: "\u20AC26.5M" },
    { club: "Barcelona", logoKey: "barcelona", years: "2014\u20132020", fee: "\u20AC81.7M" },
    { club: "Atletico Madrid", logoKey: "atletico-madrid", years: "2020\u20132022", fee: "\u20AC9M" },
    { club: "Gremio", logoKey: "gremio", years: "2023", fee: "Free" },
    { club: "Inter Miami", logoKey: "inter-miami", years: "2024\u2013", fee: "Free" }
  ],
  lewandowski: [
    { club: "Lech Poznan", logoKey: "lech-poznan", years: "2008\u20132010", fee: "\u20AC0.4M" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2010\u20132014", fee: "\u20AC4.8M" },
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2014\u20132022", fee: "Free" },
    { club: "Barcelona", logoKey: "barcelona", years: "2022\u20132026", fee: "\u20AC45M" },
    { club: "Chicago Fire", logoKey: "chicago-fire", years: "2026\u2013", fee: "Free" }
  ],
  son: [
    { club: "Hamburger SV", logoKey: "hamburger-sv", years: "2010\u20132013", fee: "Academy" },
    { club: "Bayer Leverkusen", logoKey: "bayer-leverkusen", years: "2013\u20132015", fee: "\u20AC12.5M" },
    { club: "Tottenham Hotspur", logoKey: "tottenham", years: "2015\u20132025", fee: "\u20AC30M" },
    { club: "Los Angeles FC", logoKey: "lafc", years: "2025\u2013", fee: "\u20AC22M" }
  ],
  muller: [
    { club: "Bayern Munich", logoKey: "bayern-munich", years: "2008\u20132025", fee: "Academy" },
    { club: "Vancouver Whitecaps", logoKey: "vancouver-whitecaps", years: "2025\u2013", fee: "Free" }
  ],
  reus: [
    { club: "Rot Weiss Ahlen", logoKey: "rot-weiss-ahlen", years: "2007\u20132009", fee: "Academy" },
    { club: "Borussia Monchengladbach", logoKey: "gladbach", years: "2009\u20132012", fee: "\u20AC1M" },
    { club: "Borussia Dortmund", logoKey: "borussia-dortmund", years: "2012\u20132024", fee: "\u20AC17.1M" },
    { club: "LA Galaxy", logoKey: "la-galaxy", years: "2024\u2013", fee: "Free" }
  ],
  neymar: [
    { club: "Santos", logoKey: "santos", years: "2009\u20132013", fee: "Academy" },
    { club: "Barcelona", logoKey: "barcelona", years: "2013\u20132017", fee: "\u20AC88M" },
    { club: "Paris Saint-Germain", logoKey: "psg", years: "2017\u20132023", fee: "\u20AC222M" },
    { club: "Al-Hilal", logoKey: "al-hilal", years: "2023\u20132025", fee: "\u20AC90M" },
    { club: "Santos", logoKey: "santos", years: "2025\u2013", fee: "Free" }
  ],
  "de-arrascaeta": [
    { club: "Defensor Sporting", logoKey: "defensor", years: "2012\u20132015", fee: "Academy" },
    { club: "Cruzeiro", logoKey: "cruzeiro", years: "2015\u20132019", fee: "\u20AC4M" },
    { club: "Flamengo", logoKey: "flamengo", years: "2019\u2013", fee: "\u20AC15M" }
  ],
  "ousmane-diomande": [
    { club: "FC Midtjylland", logoKey: "midtjylland", years: "2022\u20132023", fee: "Academy" },
    { club: "Mafra", logoKey: "mafra", years: "2022\u20132023", fee: "Loan", isLoan: true },
    { club: "Sporting CP", logoKey: "sporting-cp", years: "2023\u2013", fee: "\u20AC7.5M" }
  ]
};

// src/data/players/franceAndWorld.ts
var FRANCE_AND_WORLD_PLAYERS = [
  {
    "id": "chevalier",
    "name": "Lucas Chevalier",
    "aliases": [
      "Chevalier"
    ],
    "birthDate": "2001-11-06",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 30,
    "marketValueMillions": 40,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "safonov",
    "name": "Matvey Safonov",
    "aliases": [
      "Safonov"
    ],
    "birthDate": "1999-02-25",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Russia",
    "countryContinent": "Europe",
    "shirtNumber": 39,
    "marketValueMillions": 20,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "hakimi",
    "name": "Achraf Hakimi",
    "aliases": [
      "Hakimi"
    ],
    "birthDate": "1998-11-04",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Morocco",
    "countryContinent": "Africa",
    "shirtNumber": 2,
    "marketValueMillions": 85,
    "careerGoals": 56,
    "careerAssists": 76,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 14,
    "ballonDorTop30": 1
  },
  {
    "id": "beraldo",
    "name": "Lucas Beraldo",
    "aliases": [
      "Beraldo"
    ],
    "birthDate": "2003-11-24",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 4,
    "marketValueMillions": 30,
    "careerGoals": 5,
    "careerAssists": 4,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "marquinhos",
    "name": "Marquinhos",
    "aliases": [
      "Marcos Aoas Correa"
    ],
    "birthDate": "1994-05-14",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 5,
    "marketValueMillions": 32,
    "careerGoals": 49,
    "careerAssists": 26,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 32,
    "ballonDorTop30": 0
  },
  {
    "id": "zabarnyi",
    "name": "Illya Zabarnyi",
    "aliases": [
      "Zabarnyi"
    ],
    "birthDate": "2002-09-01",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Ukraine",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 50,
    "careerGoals": 4,
    "careerAssists": 4,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "digne",
    "name": "Lucas Digne",
    "aliases": [
      "Digne"
    ],
    "birthDate": "1993-07-20",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 12,
    "marketValueMillions": 12,
    "careerGoals": 16,
    "careerAssists": 68,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 9,
    "ballonDorTop30": 0
  },
  {
    "id": "lucas-hernandez",
    "name": "Lucas Hernandez",
    "aliases": [
      "Lucas Hern\xE1ndez"
    ],
    "birthDate": "1996-02-14",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 21,
    "marketValueMillions": 25,
    "careerGoals": 6,
    "careerAssists": 18,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 17,
    "ballonDorTop30": 0
  },
  {
    "id": "nuno-mendes",
    "name": "Nuno Mendes",
    "aliases": [
      "Mendes"
    ],
    "birthDate": "2002-06-19",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 25,
    "marketValueMillions": 75,
    "careerGoals": 16,
    "careerAssists": 34,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 14,
    "ballonDorTop30": 1
  },
  {
    "id": "pacho",
    "name": "William Pacho",
    "aliases": [
      "Pacho"
    ],
    "birthDate": "2001-10-16",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Ecuador",
    "countryContinent": "South America",
    "shirtNumber": 51,
    "marketValueMillions": 65,
    "careerGoals": 2,
    "careerAssists": 5,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "fabian-ruiz",
    "name": "Fabian Ruiz",
    "aliases": [
      "Fabian",
      "Fabi\xE1n Ruiz"
    ],
    "birthDate": "1996-04-03",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 40,
    "careerGoals": 42,
    "careerAssists": 48,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "akliouche",
    "name": "Maghnes Akliouche",
    "aliases": [
      "Akliouche"
    ],
    "birthDate": "2002-02-25",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 50,
    "careerGoals": 28,
    "careerAssists": 28,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "desire-doue",
    "name": "Desire Doue",
    "aliases": [
      "Doue",
      "D\xE9sir\xE9 Dou\xE9"
    ],
    "birthDate": "2005-06-03",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 95,
    "careerGoals": 42,
    "careerAssists": 36,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 5,
    "ballonDorTop30": 1
  },
  {
    "id": "vitinha",
    "name": "Vitinha",
    "aliases": [
      "Vitor Ferreira"
    ],
    "birthDate": "2000-02-13",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 140,
    "careerGoals": 40,
    "careerAssists": 38,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 13,
    "ballonDorTop30": 2
  },
  {
    "id": "mayulu",
    "name": "Senny Mayulu",
    "aliases": [
      "Mayulu"
    ],
    "birthDate": "2006-05-17",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 25,
    "careerGoals": 10,
    "careerAssists": 10,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "dro-fernandez",
    "name": "Dro Fernandez",
    "aliases": [
      "Dro",
      "Pedro Fernandez",
      "Dro Fern\xE1ndez"
    ],
    "birthDate": "2008-01-12",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 27,
    "marketValueMillions": 18,
    "careerGoals": 3,
    "careerAssists": 4,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "zaire-emery",
    "name": "Warren Zaire-Emery",
    "aliases": [
      "Zaire-Emery",
      "Warren Za\xEFre-Emery"
    ],
    "birthDate": "2006-03-08",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 33,
    "marketValueMillions": 65,
    "careerGoals": 14,
    "careerAssists": 18,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "joao-neves",
    "name": "Joao Neves",
    "aliases": [
      "Neves",
      "Jo\xE3o Neves"
    ],
    "birthDate": "2004-09-27",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 87,
    "marketValueMillions": 90,
    "careerGoals": 20,
    "careerAssists": 24,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 1
  },
  {
    "id": "kvaratskhelia",
    "name": "Khvicha Kvaratskhelia",
    "aliases": [
      "Kvaratskhelia",
      "Kvara"
    ],
    "birthDate": "2001-02-12",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Georgia",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 95,
    "careerGoals": 88,
    "careerAssists": 74,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 7,
    "ballonDorTop30": 2
  },
  {
    "id": "ferran-torres",
    "name": "Ferran Torres",
    "aliases": [
      "Ferran"
    ],
    "birthDate": "2000-02-29",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 45,
    "careerGoals": 94,
    "careerAssists": 44,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "dembele",
    "name": "Ousmane Dembele",
    "aliases": [
      "Dembele",
      "Ousmane Demb\xE9l\xE9"
    ],
    "birthDate": "1997-05-15",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 90,
    "careerGoals": 132,
    "careerAssists": 128,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 16,
    "ballonDorTop30": 2
  },
  {
    "id": "mika-godts",
    "name": "Mika Godts",
    "aliases": [
      "Godts"
    ],
    "birthDate": "2005-06-07",
    "team": "Paris Saint-Germain",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 30,
    "careerGoals": 22,
    "careerAssists": 18,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "modric",
    "name": "Luka Modric",
    "aliases": [
      "Modric",
      "Luka Modri\u0107"
    ],
    "birthDate": "1985-09-09",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Croatia",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 4,
    "careerGoals": 126,
    "careerAssists": 182,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 34,
    "ballonDorTop30": 6
  },
  {
    "id": "de-bruyne",
    "name": "Kevin De Bruyne",
    "aliases": [
      "De Bruyne",
      "KDB"
    ],
    "birthDate": "1991-06-28",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 20,
    "careerGoals": 188,
    "careerAssists": 284,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 21,
    "ballonDorTop30": 8
  },
  {
    "id": "mctominay",
    "name": "Scott McTominay",
    "aliases": [
      "McTominay"
    ],
    "birthDate": "1996-12-08",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Scotland",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 55,
    "careerGoals": 66,
    "careerAssists": 24,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 1
  },
  {
    "id": "lukaku",
    "name": "Romelu Lukaku",
    "aliases": [
      "Lukaku"
    ],
    "birthDate": "1993-05-13",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 20,
    "careerGoals": 404,
    "careerAssists": 108,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 8,
    "ballonDorTop30": 2
  },
  {
    "id": "yildiz",
    "name": "Kenan Yildiz",
    "aliases": [
      "Yildiz",
      "Kenan Y\u0131ld\u0131z"
    ],
    "birthDate": "2005-05-04",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Turkey",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 70,
    "careerGoals": 32,
    "careerAssists": 24,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "vlahovic",
    "name": "Dusan Vlahovic",
    "aliases": [
      "Vlahovic",
      "Du\u0161an Vlahovi\u0107"
    ],
    "birthDate": "2000-01-28",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Serbia",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 42,
    "careerGoals": 136,
    "careerAssists": 32,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "dybala",
    "name": "Paulo Dybala",
    "aliases": [
      "Dybala"
    ],
    "birthDate": "1993-11-15",
    "team": "AS Roma",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 21,
    "marketValueMillions": 16,
    "careerGoals": 192,
    "careerAssists": 104,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 15,
    "ballonDorTop30": 2
  },
  {
    "id": "calhanoglu",
    "name": "Hakan Calhanoglu",
    "aliases": [
      "Calhanoglu",
      "Hakan \xC7alhano\u011Flu"
    ],
    "birthDate": "1994-02-08",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Turkey",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 32,
    "careerGoals": 124,
    "careerAssists": 112,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 1
  },
  {
    "id": "greenwood",
    "name": "Mason Greenwood",
    "aliases": [
      "Greenwood"
    ],
    "birthDate": "2001-10-01",
    "team": "Marseille",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 45,
    "careerGoals": 102,
    "careerAssists": 42,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "giroud",
    "name": "Olivier Giroud",
    "aliases": [
      "Giroud"
    ],
    "birthDate": "1986-09-30",
    "team": "Lille",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 2,
    "careerGoals": 358,
    "careerAssists": 104,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 13,
    "ballonDorTop30": 1
  },
  {
    "id": "diogo-costa",
    "name": "Diogo Costa",
    "aliases": [
      "Costa"
    ],
    "birthDate": "1999-09-19",
    "team": "Porto",
    "teamCountry": "Portugal",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 99,
    "marketValueMillions": 45,
    "careerGoals": 0,
    "careerAssists": 1,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 9,
    "ballonDorTop30": 0
  },
  {
    "id": "pavlidis",
    "name": "Vangelis Pavlidis",
    "aliases": [
      "Pavlidis"
    ],
    "birthDate": "1998-11-21",
    "team": "Benfica",
    "teamCountry": "Portugal",
    "teamContinent": "Europe",
    "country": "Greece",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 35,
    "careerGoals": 180,
    "careerAssists": 54,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "salah",
    "name": "Mohamed Salah",
    "aliases": [
      "Salah",
      "Mo Salah"
    ],
    "birthDate": "1992-06-15",
    "team": "Trabzonspor",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Egypt",
    "countryContinent": "Africa",
    "shirtNumber": 10,
    "marketValueMillions": 35,
    "careerGoals": 374,
    "careerAssists": 176,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 12,
    "ballonDorTop30": 7
  },
  {
    "id": "trossard",
    "name": "Leandro Trossard",
    "aliases": [
      "Trossard"
    ],
    "birthDate": "1994-12-04",
    "team": "Besiktas",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 19,
    "marketValueMillions": 22,
    "careerGoals": 132,
    "careerAssists": 78,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "osimhen",
    "name": "Victor Osimhen",
    "aliases": [
      "Osimhen"
    ],
    "birthDate": "1998-12-29",
    "team": "Galatasaray",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Nigeria",
    "countryContinent": "Africa",
    "shirtNumber": 45,
    "marketValueMillions": 75,
    "careerGoals": 194,
    "careerAssists": 46,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 1
  },
  {
    "id": "sane",
    "name": "Leroy Sane",
    "aliases": [
      "Sane",
      "Leroy San\xE9"
    ],
    "birthDate": "1996-01-11",
    "team": "Galatasaray",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 30,
    "careerGoals": 142,
    "careerAssists": 122,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 17,
    "ballonDorTop30": 0
  },
  {
    "id": "gundogan",
    "name": "Ilkay Gundogan",
    "aliases": [
      "Gundogan",
      "\u0130lkay G\xFCndo\u011Fan"
    ],
    "birthDate": "1990-10-24",
    "team": "Galatasaray",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 5,
    "careerGoals": 120,
    "careerAssists": 96,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 19,
    "ballonDorTop30": 1
  },
  {
    "id": "ederson",
    "name": "Ederson",
    "aliases": [
      "Ederson Moraes"
    ],
    "birthDate": "1993-08-17",
    "team": "Fenerbahce",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 31,
    "marketValueMillions": 18,
    "careerGoals": 0,
    "careerAssists": 7,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 21,
    "ballonDorTop30": 0
  },
  {
    "id": "cristiano-ronaldo",
    "name": "Cristiano Ronaldo",
    "aliases": [
      "Ronaldo",
      "CR7",
      "Cristiano"
    ],
    "birthDate": "1985-02-05",
    "team": "Al-Nassr",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 12,
    "careerGoals": 960,
    "careerAssists": 264,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 34,
    "ballonDorTop30": 18
  },
  {
    "id": "benzema",
    "name": "Karim Benzema",
    "aliases": [
      "Benzema"
    ],
    "birthDate": "1987-12-19",
    "team": "Al-Ittihad",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 8,
    "careerGoals": 510,
    "careerAssists": 208,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 35,
    "ballonDorTop30": 12
  },
  {
    "id": "mane",
    "name": "Sadio Mane",
    "aliases": [
      "Mane",
      "Sadio Man\xE9"
    ],
    "birthDate": "1992-04-10",
    "team": "Al-Nassr",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Senegal",
    "countryContinent": "Africa",
    "shirtNumber": 10,
    "marketValueMillions": 8,
    "careerGoals": 272,
    "careerAssists": 128,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 12,
    "ballonDorTop30": 5
  },
  {
    "id": "theo-hernandez",
    "name": "Theo Hernandez",
    "aliases": [
      "Theo",
      "Theo Hern\xE1ndez"
    ],
    "birthDate": "1997-10-06",
    "team": "Al-Hilal",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 19,
    "marketValueMillions": 40,
    "careerGoals": 46,
    "careerAssists": 58,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "nunez",
    "name": "Darwin Nunez",
    "aliases": [
      "Nunez",
      "Darwin N\xFA\xF1ez"
    ],
    "birthDate": "1999-06-24",
    "team": "Al-Hilal",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 7,
    "marketValueMillions": 45,
    "careerGoals": 148,
    "careerAssists": 48,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "martinelli",
    "name": "Gabriel Martinelli",
    "aliases": [
      "Martinelli"
    ],
    "birthDate": "2001-06-18",
    "team": "Al-Hilal",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 7,
    "marketValueMillions": 55,
    "careerGoals": 78,
    "careerAssists": 42,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "reijnders",
    "name": "Tijjani Reijnders",
    "aliases": [
      "Reijnders"
    ],
    "birthDate": "1998-07-29",
    "team": "Al-Qadsiah",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 55,
    "careerGoals": 50,
    "careerAssists": 36,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "kante",
    "name": "N'Golo Kante",
    "aliases": [
      "Kante",
      "N'Golo Kant\xE9"
    ],
    "birthDate": "1991-03-29",
    "team": "Al-Ittihad",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 6,
    "careerGoals": 28,
    "careerAssists": 38,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 11,
    "ballonDorTop30": 3
  },
  {
    "id": "mahrez",
    "name": "Riyad Mahrez",
    "aliases": [
      "Mahrez"
    ],
    "birthDate": "1991-02-21",
    "team": "Al-Ahli",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Algeria",
    "countryContinent": "Africa",
    "shirtNumber": 7,
    "marketValueMillions": 10,
    "careerGoals": 190,
    "careerAssists": 148,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 16,
    "ballonDorTop30": 4
  },
  {
    "id": "joao-felix",
    "name": "Joao Felix",
    "aliases": [
      "Felix",
      "Jo\xE3o F\xE9lix"
    ],
    "birthDate": "1999-11-10",
    "team": "Al-Nassr",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 79,
    "marketValueMillions": 25,
    "careerGoals": 98,
    "careerAssists": 52,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 1
  },
  {
    "id": "toney",
    "name": "Ivan Toney",
    "aliases": [
      "Toney"
    ],
    "birthDate": "1996-03-16",
    "team": "Al-Ahli",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 28,
    "careerGoals": 202,
    "careerAssists": 58,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "messi",
    "name": "Lionel Messi",
    "aliases": [
      "Messi",
      "Leo Messi"
    ],
    "birthDate": "1987-06-24",
    "team": "Inter Miami",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 18,
    "careerGoals": 902,
    "careerAssists": 392,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 46,
    "ballonDorTop30": 16
  },
  {
    "id": "suarez",
    "name": "Luis Suarez",
    "aliases": [
      "Suarez",
      "Luis Su\xE1rez"
    ],
    "birthDate": "1987-01-24",
    "team": "Inter Miami",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 9,
    "marketValueMillions": 3,
    "careerGoals": 602,
    "careerAssists": 296,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 24,
    "ballonDorTop30": 8
  },
  {
    "id": "de-paul",
    "name": "Rodrigo De Paul",
    "aliases": [
      "De Paul"
    ],
    "birthDate": "1994-05-24",
    "team": "Inter Miami",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 7,
    "marketValueMillions": 22,
    "careerGoals": 56,
    "careerAssists": 68,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "lewandowski",
    "name": "Robert Lewandowski",
    "aliases": [
      "Lewandowski",
      "Lewy"
    ],
    "birthDate": "1988-08-21",
    "team": "Chicago Fire",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "Poland",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 10,
    "careerGoals": 716,
    "careerAssists": 168,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 30,
    "ballonDorTop30": 8
  },
  {
    "id": "son",
    "name": "Heung-min Son",
    "aliases": [
      "Son",
      "Son Heung-min",
      "Sonny"
    ],
    "birthDate": "1992-07-08",
    "team": "Los Angeles FC",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "South Korea",
    "countryContinent": "Asia",
    "shirtNumber": 7,
    "marketValueMillions": 20,
    "careerGoals": 284,
    "careerAssists": 134,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 2
  },
  {
    "id": "muller",
    "name": "Thomas Muller",
    "aliases": [
      "Muller",
      "Thomas M\xFCller"
    ],
    "birthDate": "1989-09-13",
    "team": "Vancouver Whitecaps",
    "teamCountry": "Canada",
    "teamContinent": "North America",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 4,
    "careerGoals": 302,
    "careerAssists": 276,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 35,
    "ballonDorTop30": 6
  },
  {
    "id": "reus",
    "name": "Marco Reus",
    "aliases": [
      "Reus"
    ],
    "birthDate": "1989-05-31",
    "team": "LA Galaxy",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 18,
    "marketValueMillions": 3,
    "careerGoals": 240,
    "careerAssists": 168,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 2
  },
  {
    "id": "neymar",
    "name": "Neymar",
    "aliases": [
      "Neymar Jr"
    ],
    "birthDate": "1992-02-05",
    "team": "Santos",
    "teamCountry": "Brazil",
    "teamContinent": "South America",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 12,
    "careerGoals": 450,
    "careerAssists": 258,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 29,
    "ballonDorTop30": 10
  },
  {
    "id": "paredes",
    "name": "Leandro Paredes",
    "aliases": [
      "Paredes"
    ],
    "birthDate": "1994-06-29",
    "team": "Boca Juniors",
    "teamCountry": "Argentina",
    "teamContinent": "South America",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 5,
    "marketValueMillions": 7,
    "careerGoals": 35,
    "careerAssists": 44,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 14,
    "ballonDorTop30": 0
  },
  {
    "id": "de-arrascaeta",
    "name": "Giorgian De Arrascaeta",
    "aliases": [
      "Arrascaeta",
      "De Arrascaeta"
    ],
    "birthDate": "1994-06-01",
    "team": "Flamengo",
    "teamCountry": "Brazil",
    "teamContinent": "South America",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 14,
    "careerGoals": 148,
    "careerAssists": 132,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 15,
    "ballonDorTop30": 0
  },
  {
    "id": "sergio-ramos",
    "name": "Sergio Ramos",
    "aliases": [
      "Ramos"
    ],
    "birthDate": "1986-03-30",
    "team": "Free Agent",
    "teamCountry": "Free Agent",
    "teamContinent": "Free Agent",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 0,
    "marketValueMillions": 2,
    "careerGoals": 142,
    "careerAssists": 42,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 29,
    "ballonDorTop30": 6
  },
  {
    "id": "dele-alli",
    "name": "Dele Alli",
    "aliases": [
      "Dele",
      "Alli"
    ],
    "birthDate": "1996-04-11",
    "team": "Free Agent",
    "teamCountry": "Free Agent",
    "teamContinent": "Free Agent",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 0,
    "marketValueMillions": 3,
    "careerGoals": 94,
    "careerAssists": 52,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "insigne",
    "name": "Lorenzo Insigne",
    "aliases": [
      "Insigne"
    ],
    "birthDate": "1991-06-04",
    "team": "Free Agent",
    "teamCountry": "Free Agent",
    "teamContinent": "Free Agent",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 0,
    "marketValueMillions": 3,
    "careerGoals": 196,
    "careerAssists": 122,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "oxlade-chamberlain",
    "name": "Alex Oxlade-Chamberlain",
    "aliases": [
      "Oxlade-Chamberlain",
      "Chamberlain",
      "The Ox"
    ],
    "birthDate": "1993-08-15",
    "team": "Free Agent",
    "teamCountry": "Free Agent",
    "teamContinent": "Free Agent",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 0,
    "marketValueMillions": 2,
    "careerGoals": 62,
    "careerAssists": 56,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 12,
    "ballonDorTop30": 0
  },
  {
    "id": "pierre-emile-hojbjerg",
    "name": "Pierre-Emile Hojbjerg",
    "aliases": [
      "Hojbjerg",
      "Pierre-Emile H\xF8jbjerg"
    ],
    "birthDate": "1995-08-05",
    "team": "Marseille",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "Denmark",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 18,
    "careerGoals": 30,
    "careerAssists": 36,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "adrien-rabiot",
    "name": "Adrien Rabiot",
    "aliases": [
      "Rabiot"
    ],
    "birthDate": "1995-04-03",
    "team": "Marseille",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 25,
    "marketValueMillions": 25,
    "careerGoals": 62,
    "careerAssists": 44,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 20,
    "ballonDorTop30": 0
  },
  {
    "id": "corentin-tolisso",
    "name": "Corentin Tolisso",
    "aliases": [
      "Tolisso"
    ],
    "birthDate": "1994-08-03",
    "team": "Lyon",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 12,
    "careerGoals": 66,
    "careerAssists": 46,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 13,
    "ballonDorTop30": 0
  },
  {
    "id": "paul-pogba",
    "name": "Paul Pogba",
    "aliases": [
      "Pogba"
    ],
    "birthDate": "1993-03-15",
    "team": "AS Monaco",
    "teamCountry": "France",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 8,
    "careerGoals": 86,
    "careerAssists": 102,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 13,
    "ballonDorTop30": 3
  },
  {
    "id": "morten-hjulmand",
    "name": "Morten Hjulmand",
    "aliases": [
      "Hjulmand"
    ],
    "birthDate": "1999-06-25",
    "team": "Sporting CP",
    "teamCountry": "Portugal",
    "teamContinent": "Europe",
    "country": "Denmark",
    "countryContinent": "Europe",
    "shirtNumber": 42,
    "marketValueMillions": 50,
    "careerGoals": 14,
    "careerAssists": 22,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "goncalo-inacio",
    "name": "Goncalo Inacio",
    "aliases": [
      "Inacio",
      "Gon\xE7alo In\xE1cio"
    ],
    "birthDate": "2001-08-25",
    "team": "Sporting CP",
    "teamCountry": "Portugal",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 25,
    "marketValueMillions": 45,
    "careerGoals": 22,
    "careerAssists": 14,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "ousmane-diomande",
    "name": "Ousmane Diomande",
    "aliases": [
      "Diomande",
      "O. Diomande"
    ],
    "birthDate": "2003-12-04",
    "team": "Sporting CP",
    "teamCountry": "Portugal",
    "teamContinent": "Europe",
    "country": "Ivory Coast",
    "countryContinent": "Africa",
    "shirtNumber": 26,
    "marketValueMillions": 45,
    "careerGoals": 8,
    "careerAssists": 4,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "mauro-icardi",
    "name": "Mauro Icardi",
    "aliases": [
      "Icardi"
    ],
    "birthDate": "1993-02-19",
    "team": "Galatasaray",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 9,
    "marketValueMillions": 12,
    "careerGoals": 244,
    "careerAssists": 56,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 9,
    "ballonDorTop30": 0
  },
  {
    "id": "milan-skriniar",
    "name": "Milan Skriniar",
    "aliases": [
      "Skriniar",
      "Milan \u0160kriniar"
    ],
    "birthDate": "1995-02-11",
    "team": "Fenerbahce",
    "teamCountry": "Turkey",
    "teamContinent": "Europe",
    "country": "Slovakia",
    "countryContinent": "Europe",
    "shirtNumber": 37,
    "marketValueMillions": 16,
    "careerGoals": 18,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 9,
    "ballonDorTop30": 0
  },
  {
    "id": "inigo-martinez",
    "name": "Inigo Martinez",
    "aliases": [
      "Martinez",
      "I\xF1igo Mart\xEDnez"
    ],
    "birthDate": "1991-05-17",
    "team": "Al-Nassr",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 26,
    "marketValueMillions": 5,
    "careerGoals": 26,
    "careerAssists": 14,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "marcelo-brozovic",
    "name": "Marcelo Brozovic",
    "aliases": [
      "Brozovic",
      "Marcelo Brozovi\u0107"
    ],
    "birthDate": "1992-11-16",
    "team": "Al-Nassr",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Croatia",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 10,
    "careerGoals": 58,
    "careerAssists": 76,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "aleksandar-mitrovic",
    "name": "Aleksandar Mitrovic",
    "aliases": [
      "Mitrovic",
      "Aleksandar Mitrovi\u0107",
      "Mitro"
    ],
    "birthDate": "1994-09-16",
    "team": "Al-Hilal",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Serbia",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 20,
    "careerGoals": 292,
    "careerAssists": 62,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "ruben-neves",
    "name": "Ruben Neves",
    "aliases": [
      "Neves",
      "R\xFAben Neves"
    ],
    "birthDate": "1997-03-13",
    "team": "Al-Hilal",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 28,
    "careerGoals": 44,
    "careerAssists": 40,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "sergej-milinkovic-savic",
    "name": "Sergej Milinkovic-Savic",
    "aliases": [
      "Milinkovic-Savic",
      "SMS"
    ],
    "birthDate": "1995-02-27",
    "team": "Al-Hilal",
    "teamCountry": "Saudi Arabia",
    "teamContinent": "Asia",
    "country": "Serbia",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 22,
    "careerGoals": 104,
    "careerAssists": 84,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "riqui-puig",
    "name": "Riqui Puig",
    "aliases": [
      "Puig"
    ],
    "birthDate": "1999-08-13",
    "team": "LA Galaxy",
    "teamCountry": "USA",
    "teamContinent": "North America",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 20,
    "careerGoals": 30,
    "careerAssists": 36,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "james-rodriguez",
    "name": "James Rodriguez",
    "aliases": [
      "James",
      "James Rodr\xEDguez"
    ],
    "birthDate": "1991-07-12",
    "team": "Free Agent",
    "teamCountry": "Free Agent",
    "teamContinent": "Free Agent",
    "country": "Colombia",
    "countryContinent": "South America",
    "shirtNumber": 0,
    "marketValueMillions": 3,
    "careerGoals": 156,
    "careerAssists": 184,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 21,
    "ballonDorTop30": 3
  },
  {
    "id": "christian-eriksen",
    "name": "Christian Eriksen",
    "aliases": [
      "Eriksen"
    ],
    "birthDate": "1992-02-14",
    "team": "Free Agent",
    "teamCountry": "Free Agent",
    "teamContinent": "Free Agent",
    "country": "Denmark",
    "countryContinent": "Europe",
    "shirtNumber": 0,
    "marketValueMillions": 4,
    "careerGoals": 168,
    "careerAssists": 208,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 1
  }
];

// src/data/players/laLigaGermanyItaly.ts
var LA_LIGA_GERMANY_ITALY_PLAYERS = [
  {
    "id": "courtois",
    "name": "Thibaut Courtois",
    "aliases": [
      "Courtois"
    ],
    "birthDate": "1992-05-11",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 20,
    "careerGoals": 0,
    "careerAssists": 1,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 21,
    "ballonDorTop30": 2
  },
  {
    "id": "lunin",
    "name": "Andriy Lunin",
    "aliases": [
      "Lunin"
    ],
    "birthDate": "1999-02-11",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Ukraine",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 20,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 11,
    "ballonDorTop30": 0
  },
  {
    "id": "raul-asencio",
    "name": "Raul Asencio",
    "aliases": [
      "Asencio",
      "Ra\xFAl Asencio"
    ],
    "birthDate": "2003-02-13",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 10,
    "careerGoals": 2,
    "careerAssists": 3,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "militao",
    "name": "Eder Militao",
    "aliases": [
      "Militao",
      "\xC9der Milit\xE3o"
    ],
    "birthDate": "1998-01-18",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 3,
    "marketValueMillions": 40,
    "careerGoals": 16,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 13,
    "ballonDorTop30": 0
  },
  {
    "id": "huijsen",
    "name": "Dean Huijsen",
    "aliases": [
      "Huijsen"
    ],
    "birthDate": "2005-04-14",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 70,
    "careerGoals": 8,
    "careerAssists": 4,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "alexander-arnold",
    "name": "Trent Alexander-Arnold",
    "aliases": [
      "Alexander-Arnold",
      "Trent"
    ],
    "birthDate": "1998-10-07",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 12,
    "marketValueMillions": 75,
    "careerGoals": 29,
    "careerAssists": 98,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 9,
    "ballonDorTop30": 2
  },
  {
    "id": "konate",
    "name": "Ibrahima Konate",
    "aliases": [
      "Konate",
      "Ibrahima Konat\xE9",
      "Ibou Konate"
    ],
    "birthDate": "1999-05-25",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 16,
    "marketValueMillions": 60,
    "careerGoals": 11,
    "careerAssists": 6,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "cucurella",
    "name": "Marc Cucurella",
    "aliases": [
      "Cucurella"
    ],
    "birthDate": "1998-07-22",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 50,
    "careerGoals": 15,
    "careerAssists": 32,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "alvaro-carreras",
    "name": "Alvaro Carreras",
    "aliases": [
      "Carreras",
      "\xC1lvaro Carreras",
      "Alvaro Fernandez"
    ],
    "birthDate": "2003-03-23",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 18,
    "marketValueMillions": 45,
    "careerGoals": 10,
    "careerAssists": 19,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "rudiger",
    "name": "Antonio Rudiger",
    "aliases": [
      "Rudiger",
      "Antonio R\xFCdiger"
    ],
    "birthDate": "1993-03-03",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 18,
    "careerGoals": 26,
    "careerAssists": 14,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 12,
    "ballonDorTop30": 1
  },
  {
    "id": "dumfries",
    "name": "Denzel Dumfries",
    "aliases": [
      "Dumfries"
    ],
    "birthDate": "1996-04-18",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 35,
    "careerGoals": 42,
    "careerAssists": 54,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "bellingham",
    "name": "Jude Bellingham",
    "aliases": [
      "Bellingham"
    ],
    "birthDate": "2003-06-29",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 180,
    "careerGoals": 98,
    "careerAssists": 64,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 3
  },
  {
    "id": "camavinga",
    "name": "Eduardo Camavinga",
    "aliases": [
      "Camavinga"
    ],
    "birthDate": "2002-11-10",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 75,
    "careerGoals": 10,
    "careerAssists": 18,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "valverde",
    "name": "Federico Valverde",
    "aliases": [
      "Valverde",
      "Fede Valverde"
    ],
    "birthDate": "1998-07-22",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 8,
    "marketValueMillions": 130,
    "careerGoals": 52,
    "careerAssists": 52,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 14,
    "ballonDorTop30": 2
  },
  {
    "id": "tchouameni",
    "name": "Aurelien Tchouameni",
    "aliases": [
      "Tchouameni",
      "Aur\xE9lien Tchouam\xE9ni"
    ],
    "birthDate": "2000-01-27",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 85,
    "careerGoals": 18,
    "careerAssists": 16,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "arda-guler",
    "name": "Arda Guler",
    "aliases": [
      "Guler",
      "Arda G\xFCler"
    ],
    "birthDate": "2005-02-25",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Turkey",
    "countryContinent": "Europe",
    "shirtNumber": 15,
    "marketValueMillions": 90,
    "careerGoals": 38,
    "careerAssists": 42,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "bernardo-silva",
    "name": "Bernardo Silva",
    "aliases": [
      "Bernardo",
      "Silva"
    ],
    "birthDate": "1994-08-10",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 40,
    "careerGoals": 118,
    "careerAssists": 118,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 21,
    "ballonDorTop30": 5
  },
  {
    "id": "vinicius-jr",
    "name": "Vinicius Junior",
    "aliases": [
      "Vinicius",
      "Vini Jr",
      "Vinicius Jr",
      "Vin\xEDcius J\xFAnior"
    ],
    "birthDate": "2000-07-12",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 7,
    "marketValueMillions": 170,
    "careerGoals": 146,
    "careerAssists": 104,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 14,
    "ballonDorTop30": 4
  },
  {
    "id": "endrick",
    "name": "Endrick",
    "aliases": [
      "Endrick Felipe"
    ],
    "birthDate": "2006-07-21",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 9,
    "marketValueMillions": 65,
    "careerGoals": 46,
    "careerAssists": 14,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "mbappe",
    "name": "Kylian Mbappe",
    "aliases": [
      "Mbappe",
      "Kylian Mbapp\xE9"
    ],
    "birthDate": "1998-12-20",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 190,
    "careerGoals": 432,
    "careerAssists": 178,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 21,
    "ballonDorTop30": 8
  },
  {
    "id": "rodrygo",
    "name": "Rodrygo",
    "aliases": [
      "Rodrygo Goes"
    ],
    "birthDate": "2001-01-09",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 11,
    "marketValueMillions": 95,
    "careerGoals": 98,
    "careerAssists": 62,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 13,
    "ballonDorTop30": 0
  },
  {
    "id": "brahim-diaz",
    "name": "Brahim Diaz",
    "aliases": [
      "Brahim",
      "Brahim D\xEDaz"
    ],
    "birthDate": "1999-08-03",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Morocco",
    "countryContinent": "Africa",
    "shirtNumber": 21,
    "marketValueMillions": 45,
    "careerGoals": 72,
    "careerAssists": 48,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "yan-diomande",
    "name": "Yan Diomande",
    "aliases": [
      "Diomande",
      "Y. Diomande"
    ],
    "birthDate": "2006-11-14",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Ivory Coast",
    "countryContinent": "Africa",
    "shirtNumber": 19,
    "marketValueMillions": 100,
    "careerGoals": 28,
    "careerAssists": 22,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "thiago-pitarch",
    "name": "Thiago Pitarch",
    "aliases": [
      "Pitarch"
    ],
    "birthDate": "2007-08-03",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 27,
    "marketValueMillions": 18,
    "careerGoals": 2,
    "careerAssists": 3,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "ferland-mendy",
    "name": "Ferland Mendy",
    "aliases": [
      "Mendy",
      "F. Mendy"
    ],
    "birthDate": "1995-06-08",
    "team": "Real Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 3.5,
    "careerGoals": 11,
    "careerAssists": 18,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 13,
    "ballonDorTop30": 0
  },
  {
    "id": "joan-garcia",
    "name": "Joan Garcia",
    "aliases": [
      "Joan Garc\xEDa",
      "Garcia"
    ],
    "birthDate": "2001-05-04",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 40,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "szczesny",
    "name": "Wojciech Szczesny",
    "aliases": [
      "Szczesny",
      "Wojciech Szcz\u0119sny"
    ],
    "birthDate": "1990-04-18",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Poland",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 3,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 14,
    "ballonDorTop30": 0
  },
  {
    "id": "livakovic",
    "name": "Dominik Livakovic",
    "aliases": [
      "Livakovic",
      "Dominik Livakovi\u0107"
    ],
    "birthDate": "1995-01-09",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Croatia",
    "countryContinent": "Europe",
    "shirtNumber": 25,
    "marketValueMillions": 10,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 11,
    "ballonDorTop30": 0
  },
  {
    "id": "cancelo",
    "name": "Joao Cancelo",
    "aliases": [
      "Cancelo",
      "Jo\xE3o Cancelo"
    ],
    "birthDate": "1994-05-27",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 18,
    "careerGoals": 32,
    "careerAssists": 72,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 14,
    "ballonDorTop30": 1
  },
  {
    "id": "balde",
    "name": "Alejandro Balde",
    "aliases": [
      "Balde"
    ],
    "birthDate": "2003-10-18",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 3,
    "marketValueMillions": 60,
    "careerGoals": 4,
    "careerAssists": 22,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "cubarsi",
    "name": "Pau Cubarsi",
    "aliases": [
      "Cubarsi",
      "Pau Cubars\xED"
    ],
    "birthDate": "2007-01-22",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 85,
    "careerGoals": 5,
    "careerAssists": 7,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "christensen",
    "name": "Andreas Christensen",
    "aliases": [
      "Christensen"
    ],
    "birthDate": "1996-04-10",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Denmark",
    "countryContinent": "Europe",
    "shirtNumber": 15,
    "marketValueMillions": 22,
    "careerGoals": 12,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "gerard-martin",
    "name": "Gerard Martin",
    "aliases": [
      "Gerard Mart\xEDn"
    ],
    "birthDate": "2002-02-26",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 18,
    "marketValueMillions": 18,
    "careerGoals": 2,
    "careerAssists": 10,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "kounde",
    "name": "Jules Kounde",
    "aliases": [
      "Kounde",
      "Jules Kound\xE9"
    ],
    "birthDate": "1998-11-12",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 65,
    "careerGoals": 19,
    "careerAssists": 28,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "eric-garcia",
    "name": "Eric Garcia",
    "aliases": [
      "Eric Garc\xEDa"
    ],
    "birthDate": "2001-01-09",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 25,
    "careerGoals": 9,
    "careerAssists": 7,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "gavi",
    "name": "Gavi",
    "aliases": [
      "Pablo Paez Gavira"
    ],
    "birthDate": "2004-08-05",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 70,
    "careerGoals": 21,
    "careerAssists": 26,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "fermin-lopez",
    "name": "Fermin Lopez",
    "aliases": [
      "Fermin",
      "Ferm\xEDn L\xF3pez"
    ],
    "birthDate": "2003-05-11",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 65,
    "careerGoals": 36,
    "careerAssists": 22,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "pedri",
    "name": "Pedri",
    "aliases": [
      "Pedro Gonzalez",
      "Pedro Gonz\xE1lez"
    ],
    "birthDate": "2002-11-25",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 140,
    "careerGoals": 38,
    "careerAssists": 44,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 2
  },
  {
    "id": "rodri",
    "name": "Rodri",
    "aliases": [
      "Rodrigo Hernandez",
      "Rodrigo Hern\xE1ndez"
    ],
    "birthDate": "1996-06-22",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 16,
    "marketValueMillions": 100,
    "careerGoals": 48,
    "careerAssists": 46,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 15,
    "ballonDorTop30": 3
  },
  {
    "id": "dani-olmo",
    "name": "Dani Olmo",
    "aliases": [
      "Olmo"
    ],
    "birthDate": "1998-05-07",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 60,
    "careerGoals": 88,
    "careerAssists": 68,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 11,
    "ballonDorTop30": 1
  },
  {
    "id": "de-jong",
    "name": "Frenkie de Jong",
    "aliases": [
      "De Jong",
      "Frenkie"
    ],
    "birthDate": "1997-05-12",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 21,
    "marketValueMillions": 45,
    "careerGoals": 30,
    "careerAssists": 42,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 1
  },
  {
    "id": "marc-bernal",
    "name": "Marc Bernal",
    "aliases": [
      "Bernal"
    ],
    "birthDate": "2007-05-26",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 25,
    "careerGoals": 3,
    "careerAssists": 4,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "gabriel-jesus",
    "name": "Gabriel Jesus",
    "aliases": [
      "Jesus"
    ],
    "birthDate": "1997-04-03",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 9,
    "marketValueMillions": 40,
    "careerGoals": 178,
    "careerAssists": 72,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 14,
    "ballonDorTop30": 0
  },
  {
    "id": "lamine-yamal",
    "name": "Lamine Yamal",
    "aliases": [
      "Yamal"
    ],
    "birthDate": "2007-07-13",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 200,
    "careerGoals": 58,
    "careerAssists": 62,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 6,
    "ballonDorTop30": 3
  },
  {
    "id": "raphinha",
    "name": "Raphinha",
    "aliases": [
      "Raphael Dias Belloli"
    ],
    "birthDate": "1996-12-14",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 11,
    "marketValueMillions": 90,
    "careerGoals": 132,
    "careerAssists": 84,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 6,
    "ballonDorTop30": 1
  },
  {
    "id": "adeyemi",
    "name": "Karim Adeyemi",
    "aliases": [
      "Adeyemi"
    ],
    "birthDate": "2002-01-18",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 55,
    "careerGoals": 84,
    "careerAssists": 44,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "anthony-gordon",
    "name": "Anthony Gordon",
    "aliases": [
      "Gordon"
    ],
    "birthDate": "2001-02-24",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 65,
    "careerGoals": 62,
    "careerAssists": 42,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "bardghji",
    "name": "Roony Bardghji",
    "aliases": [
      "Bardghji",
      "Roony"
    ],
    "birthDate": "2005-11-15",
    "team": "Barcelona",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Sweden",
    "countryContinent": "Europe",
    "shirtNumber": 19,
    "marketValueMillions": 22,
    "careerGoals": 24,
    "careerAssists": 14,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "julian-alvarez",
    "name": "Julian Alvarez",
    "aliases": [
      "Alvarez",
      "Juli\xE1n \xC1lvarez"
    ],
    "birthDate": "2000-01-31",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 19,
    "marketValueMillions": 100,
    "careerGoals": 164,
    "careerAssists": 66,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 14,
    "ballonDorTop30": 2
  },
  {
    "id": "griezmann",
    "name": "Antoine Griezmann",
    "aliases": [
      "Griezmann"
    ],
    "birthDate": "1991-03-21",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 15,
    "careerGoals": 332,
    "careerAssists": 186,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 7,
    "ballonDorTop30": 6
  },
  {
    "id": "oblak",
    "name": "Jan Oblak",
    "aliases": [
      "Oblak"
    ],
    "birthDate": "1993-01-07",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Slovenia",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 20,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 7,
    "ballonDorTop30": 2
  },
  {
    "id": "nico-williams",
    "name": "Nico Williams",
    "aliases": [
      "Williams"
    ],
    "birthDate": "2002-07-12",
    "team": "Athletic Club",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 75,
    "careerGoals": 50,
    "careerAssists": 48,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 1
  },
  {
    "id": "unai-simon",
    "name": "Unai Simon",
    "aliases": [
      "Simon",
      "Unai Sim\xF3n"
    ],
    "birthDate": "1997-06-11",
    "team": "Athletic Club",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 30,
    "careerGoals": 0,
    "careerAssists": 1,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "kubo",
    "name": "Takefusa Kubo",
    "aliases": [
      "Kubo",
      "Take Kubo"
    ],
    "birthDate": "2001-06-04",
    "team": "Real Sociedad",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Japan",
    "countryContinent": "Asia",
    "shirtNumber": 14,
    "marketValueMillions": 40,
    "careerGoals": 52,
    "careerAssists": 46,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "carlos-espi",
    "name": "Carlos Espi",
    "aliases": [
      "Espi",
      "Carlos Esp\xED",
      "Esp\xED"
    ],
    "birthDate": "2005-07-24",
    "team": "Levante",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 19,
    "marketValueMillions": 5,
    "careerGoals": 14,
    "careerAssists": 3,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "neuer",
    "name": "Manuel Neuer",
    "aliases": [
      "Neuer"
    ],
    "birthDate": "1986-03-27",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 2.1,
    "careerGoals": 0,
    "careerAssists": 2,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 31,
    "ballonDorTop30": 6
  },
  {
    "id": "ulreich",
    "name": "Sven Ulreich",
    "aliases": [
      "Ulreich"
    ],
    "birthDate": "1988-08-03",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 26,
    "marketValueMillions": 0.3,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 21,
    "ballonDorTop30": 0
  },
  {
    "id": "urbig",
    "name": "Jonas Urbig",
    "aliases": [
      "Urbig"
    ],
    "birthDate": "2003-08-08",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 40,
    "marketValueMillions": 22,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "upamecano",
    "name": "Dayot Upamecano",
    "aliases": [
      "Upamecano"
    ],
    "birthDate": "1998-10-27",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 67,
    "careerGoals": 13,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "kim-min-jae",
    "name": "Kim Min-jae",
    "aliases": [
      "Kim",
      "Min-jae Kim"
    ],
    "birthDate": "1996-11-15",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "South Korea",
    "countryContinent": "Asia",
    "shirtNumber": 3,
    "marketValueMillions": 17,
    "careerGoals": 17,
    "careerAssists": 8,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 1
  },
  {
    "id": "tah",
    "name": "Jonathan Tah",
    "aliases": [
      "Tah"
    ],
    "birthDate": "1996-02-11",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 29,
    "careerGoals": 24,
    "careerAssists": 12,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "nathaniel-brown",
    "name": "Nathaniel Brown",
    "aliases": [
      "Brown",
      "Nene Brown"
    ],
    "birthDate": "2003-06-16",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 63,
    "careerGoals": 8,
    "careerAssists": 18,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "davies",
    "name": "Alphonso Davies",
    "aliases": [
      "Davies",
      "Phonzie"
    ],
    "birthDate": "2000-11-02",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Canada",
    "countryContinent": "North America",
    "shirtNumber": 19,
    "marketValueMillions": 44,
    "careerGoals": 34,
    "careerAssists": 46,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 15,
    "ballonDorTop30": 0
  },
  {
    "id": "stanisic",
    "name": "Josip Stanisic",
    "aliases": [
      "Stanisic",
      "Josip Stani\u0161i\u0107",
      "Stani\u0161i\u0107"
    ],
    "birthDate": "2000-04-02",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Croatia",
    "countryContinent": "Europe",
    "shirtNumber": 44,
    "marketValueMillions": 41,
    "careerGoals": 8,
    "careerAssists": 13,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 9,
    "ballonDorTop30": 0
  },
  {
    "id": "kimmich",
    "name": "Joshua Kimmich",
    "aliases": [
      "Kimmich"
    ],
    "birthDate": "1995-02-08",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 36,
    "careerGoals": 62,
    "careerAssists": 132,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 23,
    "ballonDorTop30": 1
  },
  {
    "id": "gnabry",
    "name": "Serge Gnabry",
    "aliases": [
      "Gnabry"
    ],
    "birthDate": "1995-07-14",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 13,
    "careerGoals": 146,
    "careerAssists": 84,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 17,
    "ballonDorTop30": 0
  },
  {
    "id": "bischof",
    "name": "Tom Bischof",
    "aliases": [
      "Bischof"
    ],
    "birthDate": "2005-06-28",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 48,
    "careerGoals": 12,
    "careerAssists": 16,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "musiala",
    "name": "Jamal Musiala",
    "aliases": [
      "Musiala"
    ],
    "birthDate": "2003-02-26",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 87,
    "careerGoals": 92,
    "careerAssists": 56,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 13,
    "ballonDorTop30": 2
  },
  {
    "id": "laimer",
    "name": "Konrad Laimer",
    "aliases": [
      "Laimer"
    ],
    "birthDate": "1997-05-27",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Austria",
    "countryContinent": "Europe",
    "shirtNumber": 27,
    "marketValueMillions": 35,
    "careerGoals": 32,
    "careerAssists": 44,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "bara-ndiaye",
    "name": "Bara Ndiaye",
    "aliases": [
      "Ndiaye"
    ],
    "birthDate": "2004-04-12",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Senegal",
    "countryContinent": "Africa",
    "shirtNumber": 39,
    "marketValueMillions": 10,
    "careerGoals": 4,
    "careerAssists": 7,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "pavlovic",
    "name": "Aleksandar Pavlovic",
    "aliases": [
      "Pavlovic",
      "Aleksandar Pavlovi\u0107",
      "Pavlovi\u0107"
    ],
    "birthDate": "2004-05-03",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 45,
    "marketValueMillions": 92,
    "careerGoals": 9,
    "careerAssists": 14,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "kane",
    "name": "Harry Kane",
    "aliases": [
      "Kane"
    ],
    "birthDate": "1993-07-28",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 85,
    "careerGoals": 488,
    "careerAssists": 116,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 6
  },
  {
    "id": "luis-diaz",
    "name": "Luis Diaz",
    "aliases": [
      "Diaz",
      "Luis D\xEDaz",
      "Lucho Diaz"
    ],
    "birthDate": "1997-01-13",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Colombia",
    "countryContinent": "South America",
    "shirtNumber": 14,
    "marketValueMillions": 75,
    "careerGoals": 118,
    "careerAssists": 58,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "olise",
    "name": "Michael Olise",
    "aliases": [
      "Olise"
    ],
    "birthDate": "2001-12-12",
    "team": "Bayern Munich",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 110,
    "careerGoals": 62,
    "careerAssists": 58,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 1
  },
  {
    "id": "grimaldo",
    "name": "Alejandro Grimaldo",
    "aliases": [
      "Grimaldo"
    ],
    "birthDate": "1995-09-20",
    "team": "Bayer Leverkusen",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 38,
    "careerGoals": 56,
    "careerAssists": 92,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 12,
    "ballonDorTop30": 1
  },
  {
    "id": "guirassy",
    "name": "Serhou Guirassy",
    "aliases": [
      "Guirassy"
    ],
    "birthDate": "1996-03-12",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Guinea",
    "countryContinent": "Africa",
    "shirtNumber": 9,
    "marketValueMillions": 45,
    "careerGoals": 182,
    "careerAssists": 38,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 1
  },
  {
    "id": "kobel",
    "name": "Gregor Kobel",
    "aliases": [
      "Kobel"
    ],
    "birthDate": "1997-12-06",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Switzerland",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 40,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "schlotterbeck",
    "name": "Nico Schlotterbeck",
    "aliases": [
      "Schlotterbeck"
    ],
    "birthDate": "1999-12-01",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 45,
    "careerGoals": 17,
    "careerAssists": 16,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "lautaro-martinez",
    "name": "Lautaro Martinez",
    "aliases": [
      "Lautaro",
      "Lautaro Mart\xEDnez"
    ],
    "birthDate": "1997-08-22",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 100,
    "careerGoals": 232,
    "careerAssists": 74,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 11,
    "ballonDorTop30": 4
  },
  {
    "id": "barella",
    "name": "Nicolo Barella",
    "aliases": [
      "Barella",
      "Nicol\xF2 Barella"
    ],
    "birthDate": "1997-02-07",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 75,
    "careerGoals": 40,
    "careerAssists": 68,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 2
  },
  {
    "id": "bastoni",
    "name": "Alessandro Bastoni",
    "aliases": [
      "Bastoni"
    ],
    "birthDate": "1999-04-13",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 95,
    "marketValueMillions": 80,
    "careerGoals": 10,
    "careerAssists": 28,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "dimarco",
    "name": "Federico Dimarco",
    "aliases": [
      "Dimarco"
    ],
    "birthDate": "1997-11-10",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 32,
    "marketValueMillions": 60,
    "careerGoals": 30,
    "careerAssists": 56,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "marcus-thuram",
    "name": "Marcus Thuram",
    "aliases": [
      "Thuram"
    ],
    "birthDate": "1997-08-06",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 75,
    "careerGoals": 120,
    "careerAssists": 54,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "rafael-leao",
    "name": "Rafael Leao",
    "aliases": [
      "Leao",
      "Rafael Le\xE3o"
    ],
    "birthDate": "1999-06-10",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 75,
    "careerGoals": 112,
    "careerAssists": 78,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 5,
    "ballonDorTop30": 1
  },
  {
    "id": "pulisic",
    "name": "Christian Pulisic",
    "aliases": [
      "Pulisic"
    ],
    "birthDate": "1998-09-18",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "USA",
    "countryContinent": "North America",
    "shirtNumber": 11,
    "marketValueMillions": 55,
    "careerGoals": 128,
    "careerAssists": 74,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "maignan",
    "name": "Mike Maignan",
    "aliases": [
      "Maignan"
    ],
    "birthDate": "1995-07-03",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 16,
    "marketValueMillions": 35,
    "careerGoals": 0,
    "careerAssists": 2,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "alexander-sorloth",
    "name": "Alexander Sorloth",
    "aliases": [
      "Sorloth",
      "Alexander S\xF8rloth"
    ],
    "birthDate": "1995-12-05",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Norway",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 30,
    "careerGoals": 178,
    "careerAssists": 44,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "conor-gallagher",
    "name": "Conor Gallagher",
    "aliases": [
      "Gallagher"
    ],
    "birthDate": "2000-02-06",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 45,
    "careerGoals": 36,
    "careerAssists": 28,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "marcos-llorente",
    "name": "Marcos Llorente",
    "aliases": [
      "Llorente"
    ],
    "birthDate": "1995-01-30",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 28,
    "careerGoals": 44,
    "careerAssists": 52,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "robin-le-normand",
    "name": "Robin Le Normand",
    "aliases": [
      "Le Normand"
    ],
    "birthDate": "1996-11-11",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 40,
    "careerGoals": 9,
    "careerAssists": 6,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "jose-gimenez",
    "name": "Jose Maria Gimenez",
    "aliases": [
      "Gimenez",
      "Jos\xE9 Mar\xEDa Gim\xE9nez"
    ],
    "birthDate": "1995-01-20",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 2,
    "marketValueMillions": 20,
    "careerGoals": 22,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "pablo-barrios",
    "name": "Pablo Barrios",
    "aliases": [
      "Barrios"
    ],
    "birthDate": "2003-06-15",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 55,
    "careerGoals": 10,
    "careerAssists": 14,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "alex-baena",
    "name": "Alex Baena",
    "aliases": [
      "Baena",
      "\xC1lex Baena"
    ],
    "birthDate": "2001-07-20",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 55,
    "careerGoals": 44,
    "careerAssists": 62,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "lookman",
    "name": "Ademola Lookman",
    "aliases": [
      "Lookman"
    ],
    "birthDate": "1997-10-20",
    "team": "Atletico Madrid",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Nigeria",
    "countryContinent": "Africa",
    "shirtNumber": 11,
    "marketValueMillions": 55,
    "careerGoals": 118,
    "careerAssists": 58,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 1
  },
  {
    "id": "oihan-sancet",
    "name": "Oihan Sancet",
    "aliases": [
      "Sancet"
    ],
    "birthDate": "2000-04-25",
    "team": "Athletic Club",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 55,
    "careerGoals": 52,
    "careerAssists": 26,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "mikel-oyarzabal",
    "name": "Mikel Oyarzabal",
    "aliases": [
      "Oyarzabal"
    ],
    "birthDate": "1997-04-21",
    "team": "Real Sociedad",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 35,
    "careerGoals": 134,
    "careerAssists": 68,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "isco",
    "name": "Isco",
    "aliases": [
      "Francisco Alarcon"
    ],
    "birthDate": "1992-04-21",
    "team": "Real Betis",
    "teamCountry": "Spain",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 8,
    "careerGoals": 108,
    "careerAssists": 96,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 20,
    "ballonDorTop30": 1
  },
  {
    "id": "exequiel-palacios",
    "name": "Exequiel Palacios",
    "aliases": [
      "Palacios"
    ],
    "birthDate": "1998-10-05",
    "team": "Bayer Leverkusen",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 25,
    "marketValueMillions": 45,
    "careerGoals": 24,
    "careerAssists": 30,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "edmond-tapsoba",
    "name": "Edmond Tapsoba",
    "aliases": [
      "Tapsoba"
    ],
    "birthDate": "1999-02-02",
    "team": "Bayer Leverkusen",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Burkina Faso",
    "countryContinent": "Africa",
    "shirtNumber": 12,
    "marketValueMillions": 45,
    "careerGoals": 16,
    "careerAssists": 8,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "patrik-schick",
    "name": "Patrik Schick",
    "aliases": [
      "Schick"
    ],
    "birthDate": "1996-01-24",
    "team": "Bayer Leverkusen",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Czechia",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 30,
    "careerGoals": 152,
    "careerAssists": 26,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "robert-andrich",
    "name": "Robert Andrich",
    "aliases": [
      "Andrich"
    ],
    "birthDate": "1994-09-22",
    "team": "Bayer Leverkusen",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 14,
    "careerGoals": 36,
    "careerAssists": 24,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "aleix-garcia",
    "name": "Aleix Garcia",
    "aliases": [
      "Aleix Garc\xEDa"
    ],
    "birthDate": "1997-06-28",
    "team": "Bayer Leverkusen",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 25,
    "careerGoals": 20,
    "careerAssists": 38,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "julian-brandt",
    "name": "Julian Brandt",
    "aliases": [
      "Brandt"
    ],
    "birthDate": "1996-05-02",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 25,
    "careerGoals": 104,
    "careerAssists": 122,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "felix-nmecha",
    "name": "Felix Nmecha",
    "aliases": [
      "Nmecha"
    ],
    "birthDate": "2000-10-10",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 32,
    "careerGoals": 18,
    "careerAssists": 18,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "pascal-gross",
    "name": "Pascal Gross",
    "aliases": [
      "Gross",
      "Pascal Gro\xDF"
    ],
    "birthDate": "1991-06-15",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 6,
    "careerGoals": 62,
    "careerAssists": 104,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "waldemar-anton",
    "name": "Waldemar Anton",
    "aliases": [
      "Anton"
    ],
    "birthDate": "1996-07-20",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 3,
    "marketValueMillions": 22,
    "careerGoals": 11,
    "careerAssists": 12,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "maximilian-beier",
    "name": "Maximilian Beier",
    "aliases": [
      "Beier",
      "Maxi Beier"
    ],
    "birthDate": "2002-10-17",
    "team": "Borussia Dortmund",
    "teamCountry": "Germany",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 35,
    "careerGoals": 54,
    "careerAssists": 18,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "yann-sommer",
    "name": "Yann Sommer",
    "aliases": [
      "Sommer"
    ],
    "birthDate": "1988-12-17",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Switzerland",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 4,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 8,
    "ballonDorTop30": 1
  },
  {
    "id": "davide-frattesi",
    "name": "Davide Frattesi",
    "aliases": [
      "Frattesi"
    ],
    "birthDate": "1999-09-22",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 16,
    "marketValueMillions": 35,
    "careerGoals": 44,
    "careerAssists": 18,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "piotr-zielinski",
    "name": "Piotr Zielinski",
    "aliases": [
      "Zielinski",
      "Piotr Zieli\u0144ski"
    ],
    "birthDate": "1994-05-20",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Poland",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 15,
    "careerGoals": 74,
    "careerAssists": 68,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "carlos-augusto",
    "name": "Carlos Augusto",
    "aliases": [
      "Augusto"
    ],
    "birthDate": "1999-01-07",
    "team": "Inter Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 30,
    "marketValueMillions": 28,
    "careerGoals": 20,
    "careerAssists": 26,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "youssouf-fofana",
    "name": "Youssouf Fofana",
    "aliases": [
      "Fofana"
    ],
    "birthDate": "1999-01-10",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 29,
    "marketValueMillions": 35,
    "careerGoals": 16,
    "careerAssists": 22,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "fikayo-tomori",
    "name": "Fikayo Tomori",
    "aliases": [
      "Tomori"
    ],
    "birthDate": "1997-12-19",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 24,
    "careerGoals": 12,
    "careerAssists": 5,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "samuele-ricci",
    "name": "Samuele Ricci",
    "aliases": [
      "Ricci"
    ],
    "birthDate": "2001-08-21",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 35,
    "careerGoals": 10,
    "careerAssists": 16,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "santiago-gimenez",
    "name": "Santiago Gimenez",
    "aliases": [
      "Gimenez",
      "Santiago Gim\xE9nez",
      "Bebote"
    ],
    "birthDate": "2001-04-18",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Mexico",
    "countryContinent": "North America",
    "shirtNumber": 7,
    "marketValueMillions": 38,
    "careerGoals": 108,
    "careerAssists": 22,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "ruben-loftus-cheek",
    "name": "Ruben Loftus-Cheek",
    "aliases": [
      "Loftus-Cheek"
    ],
    "birthDate": "1996-01-23",
    "team": "AC Milan",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 18,
    "careerGoals": 34,
    "careerAssists": 26,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "gleison-bremer",
    "name": "Gleison Bremer",
    "aliases": [
      "Bremer"
    ],
    "birthDate": "1997-03-18",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 3,
    "marketValueMillions": 55,
    "careerGoals": 24,
    "careerAssists": 8,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "manuel-locatelli",
    "name": "Manuel Locatelli",
    "aliases": [
      "Locatelli"
    ],
    "birthDate": "1998-01-08",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 30,
    "careerGoals": 20,
    "careerAssists": 28,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "khephren-thuram",
    "name": "Khephren Thuram",
    "aliases": [
      "Kh\xE9phren Thuram",
      "Thuram"
    ],
    "birthDate": "2001-03-26",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 19,
    "marketValueMillions": 42,
    "careerGoals": 16,
    "careerAssists": 22,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "teun-koopmeiners",
    "name": "Teun Koopmeiners",
    "aliases": [
      "Koopmeiners"
    ],
    "birthDate": "1998-02-28",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 40,
    "careerGoals": 82,
    "careerAssists": 44,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "andrea-cambiaso",
    "name": "Andrea Cambiaso",
    "aliases": [
      "Cambiaso"
    ],
    "birthDate": "2000-02-20",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 27,
    "marketValueMillions": 45,
    "careerGoals": 14,
    "careerAssists": 24,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "michele-di-gregorio",
    "name": "Michele Di Gregorio",
    "aliases": [
      "Di Gregorio"
    ],
    "birthDate": "1997-07-27",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 29,
    "marketValueMillions": 22,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "jonathan-david",
    "name": "Jonathan David",
    "aliases": [
      "David"
    ],
    "birthDate": "2000-01-14",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Canada",
    "countryContinent": "North America",
    "shirtNumber": 30,
    "marketValueMillions": 50,
    "careerGoals": 196,
    "careerAssists": 54,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "stanislav-lobotka",
    "name": "Stanislav Lobotka",
    "aliases": [
      "Lobotka"
    ],
    "birthDate": "1994-11-25",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Slovakia",
    "countryContinent": "Europe",
    "shirtNumber": 68,
    "marketValueMillions": 28,
    "careerGoals": 10,
    "careerAssists": 22,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "alessandro-buongiorno",
    "name": "Alessandro Buongiorno",
    "aliases": [
      "Buongiorno"
    ],
    "birthDate": "1999-06-06",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 45,
    "careerGoals": 9,
    "careerAssists": 6,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "giovanni-di-lorenzo",
    "name": "Giovanni Di Lorenzo",
    "aliases": [
      "Di Lorenzo"
    ],
    "birthDate": "1993-08-04",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 15,
    "careerGoals": 28,
    "careerAssists": 44,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "alex-meret",
    "name": "Alex Meret",
    "aliases": [
      "Meret"
    ],
    "birthDate": "1997-03-22",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 16,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "david-neres",
    "name": "David Neres",
    "aliases": [
      "Neres"
    ],
    "birthDate": "1997-03-03",
    "team": "Napoli",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 7,
    "marketValueMillions": 32,
    "careerGoals": 84,
    "careerAssists": 76,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "nico-paz",
    "name": "Nico Paz",
    "aliases": [
      "Paz",
      "Nicol\xE1s Paz",
      "Nicolas Paz"
    ],
    "birthDate": "2004-09-08",
    "team": "Como",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 80,
    "careerGoals": 24,
    "careerAssists": 18,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  }
];

// src/data/players/offPitchVerified.ts
var VERIFIED_INSTAGRAM_FOLLOWERS_MILLIONS = {
  "cristiano-ronaldo": 675,
  messi: 513,
  neymar: 230,
  mbappe: 130.5,
  "sergio-ramos": 69.5,
  "vinicius-jr": 63.5,
  "paul-pogba": 63.4,
  salah: 61,
  benzema: 58,
  "james-rodriguez": 49.8,
  dybala: 45,
  "lamine-yamal": 43,
  haaland: 40.5,
  modric: 39.7,
  lewandowski: 35.5,
  griezmann: 28.4,
  endrick: 28,
  bellingham: 27.5,
  "de-bruyne": 25.9,
  hakimi: 25.2,
  pedri: 24.6,
  rodrygo: 24.1,
  raphinha: 22.4,
  "julian-alvarez": 22.3,
  mane: 22,
  valverde: 22,
  rashford: 21.9,
  kane: 21.3,
  dembele: 21,
  gavi: 20.9,
  "lautaro-martinez": 20.4,
  lukaku: 20.1,
  havertz: 20,
  kimmich: 20,
  courtois: 18.9,
  "van-dijk": 17.9,
  "martinez-emiliano": 17,
  "alexander-arnold": 16.7,
  "enzo-fernandez": 16.5,
  neuer: 15,
  camavinga: 14.9,
  foden: 12.2,
  "bruno-fernandes": 11.4,
  kvaratskhelia: 9.5,
  tchouameni: 9.4,
  alisson: 9.1,
  palmer: 8.6,
  saka: 8.4,
  "rafael-leao": 8,
  odegaard: 7.7,
  osimhen: 7.7,
  pulisic: 7.6,
  rice: 7.5,
  donnarumma: 6.8,
  "bernardo-silva": 6.1,
  wirtz: 5.3,
  musiala: 5
};

// src/data/players/premierLeague.ts
var PREMIER_LEAGUE_PLAYERS = [
  {
    "id": "martinez-emiliano",
    "name": "Emiliano Martinez",
    "aliases": [
      "Dibu Martinez",
      "Emi Martinez",
      "Emiliano Mart\xEDnez"
    ],
    "birthDate": "1992-09-02",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 1,
    "marketValueMillions": 22,
    "careerGoals": 0,
    "careerAssists": 2,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 8,
    "ballonDorTop30": 2
  },
  {
    "id": "fofana-wesley",
    "name": "Wesley Fofana",
    "aliases": [
      "Fofana"
    ],
    "birthDate": "2000-12-17",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 3,
    "marketValueMillions": 30,
    "careerGoals": 4,
    "careerAssists": 4,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "lacroix",
    "name": "Maxence Lacroix",
    "aliases": [
      "Lacroix"
    ],
    "birthDate": "2000-04-06",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 40,
    "careerGoals": 11,
    "careerAssists": 8,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "colwill",
    "name": "Levi Colwill",
    "aliases": [
      "Colwill"
    ],
    "birthDate": "2003-02-26",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 55,
    "careerGoals": 5,
    "careerAssists": 6,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "hato",
    "name": "Jorrel Hato",
    "aliases": [
      "Hato"
    ],
    "birthDate": "2006-03-07",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 21,
    "marketValueMillions": 45,
    "careerGoals": 5,
    "careerAssists": 9,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "reece-james",
    "name": "Reece James",
    "aliases": [
      "James"
    ],
    "birthDate": "1999-12-08",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 35,
    "careerGoals": 18,
    "careerAssists": 34,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "gusto",
    "name": "Malo Gusto",
    "aliases": [
      "Gusto"
    ],
    "birthDate": "2003-05-19",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 27,
    "marketValueMillions": 40,
    "careerGoals": 3,
    "careerAssists": 22,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "barco",
    "name": "Valentin Barco",
    "aliases": [
      "Barco",
      "Colo Barco",
      "Valent\xEDn Barco"
    ],
    "birthDate": "2004-07-23",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 4,
    "marketValueMillions": 30,
    "careerGoals": 8,
    "careerAssists": 19,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "palmer",
    "name": "Cole Palmer",
    "aliases": [
      "Palmer"
    ],
    "birthDate": "2002-05-06",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 130,
    "careerGoals": 84,
    "careerAssists": 58,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 2
  },
  {
    "id": "henderson",
    "name": "Jordan Henderson",
    "aliases": [
      "Henderson",
      "Hendo"
    ],
    "birthDate": "1990-06-17",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 4,
    "careerGoals": 46,
    "careerAssists": 94,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 1
  },
  {
    "id": "rogers",
    "name": "Morgan Rogers",
    "aliases": [
      "Rogers"
    ],
    "birthDate": "2002-07-26",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 75,
    "careerGoals": 52,
    "careerAssists": 38,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "quenda",
    "name": "Geovany Quenda",
    "aliases": [
      "Quenda"
    ],
    "birthDate": "2007-04-30",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 55,
    "careerGoals": 14,
    "careerAssists": 18,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "caicedo",
    "name": "Moises Caicedo",
    "aliases": [
      "Caicedo",
      "Mois\xE9s Caicedo"
    ],
    "birthDate": "2001-11-02",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Ecuador",
    "countryContinent": "South America",
    "shirtNumber": 25,
    "marketValueMillions": 95,
    "careerGoals": 17,
    "careerAssists": 20,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "lavia",
    "name": "Romeo Lavia",
    "aliases": [
      "Lavia",
      "Rom\xE9o Lavia"
    ],
    "birthDate": "2004-01-06",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 45,
    "marketValueMillions": 40,
    "careerGoals": 2,
    "careerAssists": 4,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "pedro-neto",
    "name": "Pedro Neto",
    "aliases": [
      "Neto"
    ],
    "birthDate": "2000-03-09",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 60,
    "careerGoals": 36,
    "careerAssists": 46,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "joao-pedro",
    "name": "Joao Pedro",
    "aliases": [
      "Jo\xE3o Pedro"
    ],
    "birthDate": "2001-09-26",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 9,
    "marketValueMillions": 65,
    "careerGoals": 82,
    "careerAssists": 34,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "gittens",
    "name": "Jamie Gittens",
    "aliases": [
      "Gittens",
      "Jamie Bynoe-Gittens"
    ],
    "birthDate": "2004-08-08",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 55,
    "careerGoals": 31,
    "careerAssists": 24,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "welbeck",
    "name": "Danny Welbeck",
    "aliases": [
      "Welbeck"
    ],
    "birthDate": "1990-11-26",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 18,
    "marketValueMillions": 5,
    "careerGoals": 142,
    "careerAssists": 64,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "estevao",
    "name": "Estevao Willian",
    "aliases": [
      "Estevao",
      "Est\xEAv\xE3o",
      "Estevao Willian"
    ],
    "birthDate": "2007-04-24",
    "team": "Chelsea",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 41,
    "marketValueMillions": 80,
    "careerGoals": 44,
    "careerAssists": 31,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "raya",
    "name": "David Raya",
    "aliases": [
      "Raya"
    ],
    "birthDate": "1995-09-15",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 40,
    "careerGoals": 0,
    "careerAssists": 1,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "kepa",
    "name": "Kepa Arrizabalaga",
    "aliases": [
      "Kepa"
    ],
    "birthDate": "1994-10-03",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 10,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "meslier",
    "name": "Illan Meslier",
    "aliases": [
      "Meslier"
    ],
    "birthDate": "2000-03-02",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 30,
    "marketValueMillions": 16,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "saliba",
    "name": "William Saliba",
    "aliases": [
      "Saliba"
    ],
    "birthDate": "2001-03-24",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 90,
    "careerGoals": 12,
    "careerAssists": 7,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 2
  },
  {
    "id": "mosquera",
    "name": "Cristhian Mosquera",
    "aliases": [
      "Mosquera"
    ],
    "birthDate": "2004-06-27",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 3,
    "marketValueMillions": 40,
    "careerGoals": 3,
    "careerAssists": 3,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "ben-white",
    "name": "Ben White",
    "aliases": [
      "White"
    ],
    "birthDate": "1997-10-08",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 45,
    "careerGoals": 11,
    "careerAssists": 21,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "hincapie",
    "name": "Piero Hincapie",
    "aliases": [
      "Hincapie",
      "Piero Hincapi\xE9"
    ],
    "birthDate": "2002-01-09",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Ecuador",
    "countryContinent": "South America",
    "shirtNumber": 5,
    "marketValueMillions": 55,
    "careerGoals": 8,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "gabriel-magalhaes",
    "name": "Gabriel Magalhaes",
    "aliases": [
      "Gabriel",
      "Gabriel Magalh\xE3es"
    ],
    "birthDate": "1997-12-19",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 6,
    "marketValueMillions": 75,
    "careerGoals": 28,
    "careerAssists": 11,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "timber",
    "name": "Jurrien Timber",
    "aliases": [
      "Timber",
      "Jurri\xEBn Timber"
    ],
    "birthDate": "2001-06-17",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 12,
    "marketValueMillions": 60,
    "careerGoals": 11,
    "careerAssists": 14,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "konsa",
    "name": "Ezri Konsa",
    "aliases": [
      "Konsa"
    ],
    "birthDate": "1997-10-23",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 15,
    "marketValueMillions": 40,
    "careerGoals": 12,
    "careerAssists": 8,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "calafiori",
    "name": "Riccardo Calafiori",
    "aliases": [
      "Calafiori"
    ],
    "birthDate": "2002-05-19",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 33,
    "marketValueMillions": 50,
    "careerGoals": 8,
    "careerAssists": 13,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "lewis-skelly",
    "name": "Myles Lewis-Skelly",
    "aliases": [
      "Lewis-Skelly",
      "MLS"
    ],
    "birthDate": "2006-09-26",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 49,
    "marketValueMillions": 45,
    "careerGoals": 4,
    "careerAssists": 8,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "odegaard",
    "name": "Martin Odegaard",
    "aliases": [
      "Odegaard",
      "Martin \xD8degaard",
      "\xD8degaard"
    ],
    "birthDate": "1998-12-17",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Norway",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 95,
    "careerGoals": 76,
    "careerAssists": 108,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 2
  },
  {
    "id": "eze",
    "name": "Eberechi Eze",
    "aliases": [
      "Eze"
    ],
    "birthDate": "1998-06-29",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 65,
    "careerGoals": 78,
    "careerAssists": 54,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "merino",
    "name": "Mikel Merino",
    "aliases": [
      "Merino"
    ],
    "birthDate": "1996-06-22",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 40,
    "careerGoals": 54,
    "careerAssists": 44,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "zubimendi",
    "name": "Martin Zubimendi",
    "aliases": [
      "Zubimendi",
      "Mart\xEDn Zubimendi"
    ],
    "birthDate": "1999-02-02",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 36,
    "marketValueMillions": 65,
    "careerGoals": 16,
    "careerAssists": 18,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "bruno-guimaraes",
    "name": "Bruno Guimaraes",
    "aliases": [
      "Guimaraes",
      "Bruno Guimar\xE3es"
    ],
    "birthDate": "1997-11-16",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 39,
    "marketValueMillions": 80,
    "careerGoals": 41,
    "careerAssists": 48,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "rice",
    "name": "Declan Rice",
    "aliases": [
      "Rice"
    ],
    "birthDate": "1999-01-14",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 41,
    "marketValueMillions": 120,
    "careerGoals": 40,
    "careerAssists": 38,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 2
  },
  {
    "id": "saka",
    "name": "Bukayo Saka",
    "aliases": [
      "Saka"
    ],
    "birthDate": "2001-09-05",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 150,
    "careerGoals": 98,
    "careerAssists": 96,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 3
  },
  {
    "id": "gyokeres",
    "name": "Viktor Gyokeres",
    "aliases": [
      "Gyokeres",
      "Viktor Gy\xF6keres",
      "Gy\xF6keres"
    ],
    "birthDate": "1998-06-04",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Sweden",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 85,
    "careerGoals": 224,
    "careerAssists": 68,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 1
  },
  {
    "id": "tzolis",
    "name": "Christos Tzolis",
    "aliases": [
      "Tzolis"
    ],
    "birthDate": "2002-01-30",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Greece",
    "countryContinent": "Europe",
    "shirtNumber": 17,
    "marketValueMillions": 35,
    "careerGoals": 78,
    "careerAssists": 41,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "madueke",
    "name": "Noni Madueke",
    "aliases": [
      "Madueke"
    ],
    "birthDate": "2002-03-10",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 50,
    "careerGoals": 48,
    "careerAssists": 29,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "havertz",
    "name": "Kai Havertz",
    "aliases": [
      "Havertz"
    ],
    "birthDate": "1999-06-11",
    "team": "Arsenal",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 29,
    "marketValueMillions": 70,
    "careerGoals": 128,
    "careerAssists": 68,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "alisson",
    "name": "Alisson Becker",
    "aliases": [
      "Alisson"
    ],
    "birthDate": "1992-10-02",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 1,
    "marketValueMillions": 25,
    "careerGoals": 1,
    "careerAssists": 3,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 9,
    "ballonDorTop30": 2
  },
  {
    "id": "mamardashvili",
    "name": "Giorgi Mamardashvili",
    "aliases": [
      "Mamardashvili"
    ],
    "birthDate": "2000-09-29",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Georgia",
    "countryContinent": "Europe",
    "shirtNumber": 25,
    "marketValueMillions": 35,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "joe-gomez",
    "name": "Joe Gomez",
    "aliases": [
      "Gomez"
    ],
    "birthDate": "1997-05-23",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 22,
    "careerGoals": 0,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 9,
    "ballonDorTop30": 0
  },
  {
    "id": "van-dijk",
    "name": "Virgil van Dijk",
    "aliases": [
      "Van Dijk",
      "Virgil"
    ],
    "birthDate": "1991-07-08",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 22,
    "careerGoals": 64,
    "careerAssists": 32,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 12,
    "ballonDorTop30": 4
  },
  {
    "id": "jacquet",
    "name": "Jeremy Jacquet",
    "aliases": [
      "Jacquet",
      "J\xE9r\xE9my Jacquet"
    ],
    "birthDate": "2005-07-13",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 45,
    "careerGoals": 3,
    "careerAssists": 3,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "kerkez",
    "name": "Milos Kerkez",
    "aliases": [
      "Kerkez"
    ],
    "birthDate": "2003-11-07",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Hungary",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 45,
    "careerGoals": 11,
    "careerAssists": 18,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "bradley",
    "name": "Conor Bradley",
    "aliases": [
      "Bradley"
    ],
    "birthDate": "2003-07-09",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Northern Ireland",
    "countryContinent": "Europe",
    "shirtNumber": 12,
    "marketValueMillions": 35,
    "careerGoals": 10,
    "careerAssists": 17,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "leoni",
    "name": "Giovanni Leoni",
    "aliases": [
      "Leoni"
    ],
    "birthDate": "2006-12-21",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 15,
    "marketValueMillions": 25,
    "careerGoals": 2,
    "careerAssists": 2,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "tsimikas",
    "name": "Kostas Tsimikas",
    "aliases": [
      "Tsimikas",
      "Konstantinos Tsimikas"
    ],
    "birthDate": "1996-05-12",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Greece",
    "countryContinent": "Europe",
    "shirtNumber": 21,
    "marketValueMillions": 18,
    "careerGoals": 2,
    "careerAssists": 33,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "frimpong",
    "name": "Jeremie Frimpong",
    "aliases": [
      "Frimpong"
    ],
    "birthDate": "2000-12-10",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 30,
    "marketValueMillions": 50,
    "careerGoals": 38,
    "careerAssists": 52,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "araujo",
    "name": "Ronald Araujo",
    "aliases": [
      "Araujo",
      "Ronald Ara\xFAjo"
    ],
    "birthDate": "1999-03-07",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 33,
    "marketValueMillions": 55,
    "careerGoals": 12,
    "careerAssists": 8,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "endo",
    "name": "Wataru Endo",
    "aliases": [
      "Endo"
    ],
    "birthDate": "1993-02-09",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Japan",
    "countryContinent": "Asia",
    "shirtNumber": 3,
    "marketValueMillions": 8,
    "careerGoals": 45,
    "careerAssists": 28,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "wirtz",
    "name": "Florian Wirtz",
    "aliases": [
      "Wirtz"
    ],
    "birthDate": "2003-05-03",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Germany",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 140,
    "careerGoals": 84,
    "careerAssists": 92,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 2
  },
  {
    "id": "szoboszlai",
    "name": "Dominik Szoboszlai",
    "aliases": [
      "Szoboszlai"
    ],
    "birthDate": "2000-10-25",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Hungary",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 85,
    "careerGoals": 82,
    "careerAssists": 68,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "mac-allister",
    "name": "Alexis Mac Allister",
    "aliases": [
      "Mac Allister"
    ],
    "birthDate": "1998-12-24",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 90,
    "careerGoals": 56,
    "careerAssists": 49,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 1
  },
  {
    "id": "gravenberch",
    "name": "Ryan Gravenberch",
    "aliases": [
      "Gravenberch"
    ],
    "birthDate": "2002-05-16",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 38,
    "marketValueMillions": 75,
    "careerGoals": 24,
    "careerAssists": 24,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "isak",
    "name": "Alexander Isak",
    "aliases": [
      "Isak"
    ],
    "birthDate": "1999-09-21",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Sweden",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 125,
    "careerGoals": 178,
    "careerAssists": 44,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 1
  },
  {
    "id": "chiesa",
    "name": "Federico Chiesa",
    "aliases": [
      "Chiesa"
    ],
    "birthDate": "1997-10-25",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 22,
    "careerGoals": 84,
    "careerAssists": 66,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "gakpo",
    "name": "Cody Gakpo",
    "aliases": [
      "Gakpo"
    ],
    "birthDate": "1999-05-07",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 18,
    "marketValueMillions": 70,
    "careerGoals": 128,
    "careerAssists": 68,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "ekitike",
    "name": "Hugo Ekitike",
    "aliases": [
      "Ekitike",
      "Hugo Ekitik\xE9"
    ],
    "birthDate": "2002-06-20",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 75,
    "careerGoals": 68,
    "careerAssists": 28,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "victor-munoz",
    "name": "Victor Munoz",
    "aliases": [
      "Munoz",
      "V\xEDctor Mu\xF1oz"
    ],
    "birthDate": "2003-07-13",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 35,
    "careerGoals": 26,
    "careerAssists": 16,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "barcola",
    "name": "Bradley Barcola",
    "aliases": [
      "Barcola"
    ],
    "birthDate": "2002-09-02",
    "team": "Liverpool",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 29,
    "marketValueMillions": 95,
    "careerGoals": 64,
    "careerAssists": 48,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 7,
    "ballonDorTop30": 0
  },
  {
    "id": "donnarumma",
    "name": "Gianluigi Donnarumma",
    "aliases": [
      "Donnarumma",
      "Gigio"
    ],
    "birthDate": "1999-02-25",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 45,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 13,
    "ballonDorTop30": 2
  },
  {
    "id": "rulli",
    "name": "Geronimo Rulli",
    "aliases": [
      "Rulli",
      "Ger\xF3nimo Rulli"
    ],
    "birthDate": "1992-05-20",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 28,
    "marketValueMillions": 8,
    "careerGoals": 0,
    "careerAssists": 1,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "ruben-dias",
    "name": "Ruben Dias",
    "aliases": [
      "Dias",
      "R\xFAben Dias"
    ],
    "birthDate": "1997-05-14",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 3,
    "marketValueMillions": 65,
    "careerGoals": 17,
    "careerAssists": 12,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 15,
    "ballonDorTop30": 3
  },
  {
    "id": "guehi",
    "name": "Marc Guehi",
    "aliases": [
      "Guehi",
      "Marc Gu\xE9hi"
    ],
    "birthDate": "2000-07-13",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 6,
    "marketValueMillions": 60,
    "careerGoals": 12,
    "careerAssists": 9,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "ait-nouri",
    "name": "Rayan Ait-Nouri",
    "aliases": [
      "Ait-Nouri",
      "Rayan A\xEFt-Nouri"
    ],
    "birthDate": "2001-06-06",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Algeria",
    "countryContinent": "Africa",
    "shirtNumber": 21,
    "marketValueMillions": 45,
    "careerGoals": 14,
    "careerAssists": 24,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "gvardiol",
    "name": "Josko Gvardiol",
    "aliases": [
      "Gvardiol",
      "Jo\u0161ko Gvardiol"
    ],
    "birthDate": "2002-01-23",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Croatia",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 75,
    "careerGoals": 20,
    "careerAssists": 14,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 8,
    "ballonDorTop30": 1
  },
  {
    "id": "matheus-nunes",
    "name": "Matheus Nunes",
    "aliases": [
      "Nunes"
    ],
    "birthDate": "1998-08-27",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 27,
    "marketValueMillions": 35,
    "careerGoals": 16,
    "careerAssists": 28,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "khusanov",
    "name": "Abdukodir Khusanov",
    "aliases": [
      "Khusanov"
    ],
    "birthDate": "2004-02-29",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Uzbekistan",
    "countryContinent": "Asia",
    "shirtNumber": 45,
    "marketValueMillions": 38,
    "careerGoals": 2,
    "careerAssists": 2,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "rico-lewis",
    "name": "Rico Lewis",
    "aliases": [
      "Lewis"
    ],
    "birthDate": "2004-11-21",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 82,
    "marketValueMillions": 40,
    "careerGoals": 6,
    "careerAssists": 14,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "elliot-anderson",
    "name": "Elliot Anderson",
    "aliases": [
      "Anderson"
    ],
    "birthDate": "2002-11-06",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 55,
    "careerGoals": 22,
    "careerAssists": 21,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "kovacic",
    "name": "Mateo Kovacic",
    "aliases": [
      "Kovacic",
      "Mateo Kova\u010Di\u0107"
    ],
    "birthDate": "1994-05-06",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Croatia",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 22,
    "careerGoals": 27,
    "careerAssists": 52,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 22,
    "ballonDorTop30": 0
  },
  {
    "id": "cherki",
    "name": "Rayan Cherki",
    "aliases": [
      "Cherki"
    ],
    "birthDate": "2003-08-17",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 55,
    "careerGoals": 42,
    "careerAssists": 64,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "enzo-fernandez",
    "name": "Enzo Fernandez",
    "aliases": [
      "Enzo",
      "Enzo Fern\xE1ndez"
    ],
    "birthDate": "2001-01-17",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 17,
    "marketValueMillions": 95,
    "careerGoals": 42,
    "careerAssists": 44,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "bouaddi",
    "name": "Ayyoub Bouaddi",
    "aliases": [
      "Bouaddi"
    ],
    "birthDate": "2007-10-02",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Morocco",
    "countryContinent": "Africa",
    "shirtNumber": 32,
    "marketValueMillions": 45,
    "careerGoals": 4,
    "careerAssists": 6,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "oreilly",
    "name": "Nico O'Reilly",
    "aliases": [
      "O'Reilly"
    ],
    "birthDate": "2005-03-21",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 33,
    "marketValueMillions": 30,
    "careerGoals": 7,
    "careerAssists": 6,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "foden",
    "name": "Phil Foden",
    "aliases": [
      "Foden"
    ],
    "birthDate": "2000-05-28",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 47,
    "marketValueMillions": 120,
    "careerGoals": 118,
    "careerAssists": 76,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 17,
    "ballonDorTop30": 3
  },
  {
    "id": "iliman-ndiaye",
    "name": "Iliman Ndiaye",
    "aliases": [
      "Ndiaye"
    ],
    "birthDate": "2000-03-06",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Senegal",
    "countryContinent": "Africa",
    "shirtNumber": 7,
    "marketValueMillions": 50,
    "careerGoals": 62,
    "careerAssists": 32,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "haaland",
    "name": "Erling Haaland",
    "aliases": [
      "Haaland",
      "Erling Braut Haaland"
    ],
    "birthDate": "2000-07-21",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Norway",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 200,
    "careerGoals": 342,
    "careerAssists": 66,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 10,
    "ballonDorTop30": 5
  },
  {
    "id": "doku",
    "name": "Jeremy Doku",
    "aliases": [
      "Doku",
      "J\xE9r\xE9my Doku"
    ],
    "birthDate": "2002-05-27",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 65,
    "careerGoals": 34,
    "careerAssists": 48,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "allan-city",
    "name": "Allan",
    "aliases": [
      "Allan Andrade",
      "Allan Elias"
    ],
    "birthDate": "2004-04-19",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 37,
    "marketValueMillions": 25,
    "careerGoals": 18,
    "careerAssists": 14,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "semenyo",
    "name": "Antoine Semenyo",
    "aliases": [
      "Semenyo"
    ],
    "birthDate": "2000-01-07",
    "team": "Manchester City",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Ghana",
    "countryContinent": "Africa",
    "shirtNumber": 42,
    "marketValueMillions": 60,
    "careerGoals": 68,
    "careerAssists": 36,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "lammens",
    "name": "Senne Lammens",
    "aliases": [
      "Lammens"
    ],
    "birthDate": "2002-07-07",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 28,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "dalot",
    "name": "Diogo Dalot",
    "aliases": [
      "Dalot"
    ],
    "birthDate": "1999-03-18",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 35,
    "careerGoals": 14,
    "careerAssists": 24,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "mazraoui",
    "name": "Noussair Mazraoui",
    "aliases": [
      "Mazraoui"
    ],
    "birthDate": "1997-11-14",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Morocco",
    "countryContinent": "Africa",
    "shirtNumber": 3,
    "marketValueMillions": 30,
    "careerGoals": 12,
    "careerAssists": 26,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 8,
    "ballonDorTop30": 0
  },
  {
    "id": "de-ligt",
    "name": "Matthijs de Ligt",
    "aliases": [
      "De Ligt"
    ],
    "birthDate": "1999-08-12",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 45,
    "careerGoals": 26,
    "careerAssists": 15,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 7,
    "ballonDorTop30": 1
  },
  {
    "id": "maguire",
    "name": "Harry Maguire",
    "aliases": [
      "Maguire"
    ],
    "birthDate": "1993-03-05",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 5,
    "marketValueMillions": 15,
    "careerGoals": 34,
    "careerAssists": 16,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "lisandro-martinez",
    "name": "Lisandro Martinez",
    "aliases": [
      "Licha",
      "Lisandro Mart\xEDnez"
    ],
    "birthDate": "1998-01-18",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 6,
    "marketValueMillions": 40,
    "careerGoals": 10,
    "careerAssists": 11,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 10,
    "ballonDorTop30": 0
  },
  {
    "id": "dorgu",
    "name": "Patrick Dorgu",
    "aliases": [
      "Dorgu"
    ],
    "birthDate": "2004-10-26",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Denmark",
    "countryContinent": "Europe",
    "shirtNumber": 13,
    "marketValueMillions": 30,
    "careerGoals": 8,
    "careerAssists": 11,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "yoro",
    "name": "Leny Yoro",
    "aliases": [
      "Yoro"
    ],
    "birthDate": "2005-11-13",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "France",
    "countryContinent": "Europe",
    "shirtNumber": 15,
    "marketValueMillions": 55,
    "careerGoals": 5,
    "careerAssists": 2,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "shaw",
    "name": "Luke Shaw",
    "aliases": [
      "Shaw"
    ],
    "birthDate": "1995-07-12",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 14,
    "careerGoals": 5,
    "careerAssists": 32,
    "position": "LB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "mount",
    "name": "Mason Mount",
    "aliases": [
      "Mount"
    ],
    "birthDate": "1999-01-10",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 28,
    "careerGoals": 64,
    "careerAssists": 54,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 1
  },
  {
    "id": "bruno-fernandes",
    "name": "Bruno Fernandes",
    "aliases": [
      "Fernandes",
      "Bruno"
    ],
    "birthDate": "1994-09-08",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Portugal",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 50,
    "careerGoals": 204,
    "careerAssists": 184,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 7,
    "ballonDorTop30": 3
  },
  {
    "id": "amad",
    "name": "Amad Diallo",
    "aliases": [
      "Amad",
      "Diallo"
    ],
    "birthDate": "2002-07-11",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Ivory Coast",
    "countryContinent": "Africa",
    "shirtNumber": 16,
    "marketValueMillions": 45,
    "careerGoals": 38,
    "careerAssists": 26,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "andrey-santos",
    "name": "Andrey Santos",
    "aliases": [
      "Santos"
    ],
    "birthDate": "2004-05-03",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 17,
    "marketValueMillions": 45,
    "careerGoals": 22,
    "careerAssists": 14,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "tielemans",
    "name": "Youri Tielemans",
    "aliases": [
      "Tielemans"
    ],
    "birthDate": "1997-05-07",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 18,
    "marketValueMillions": 35,
    "careerGoals": 76,
    "careerAssists": 78,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "baleba",
    "name": "Carlos Baleba",
    "aliases": [
      "Baleba"
    ],
    "birthDate": "2004-01-03",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Cameroon",
    "countryContinent": "Africa",
    "shirtNumber": 20,
    "marketValueMillions": 60,
    "careerGoals": 9,
    "careerAssists": 9,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "ugarte",
    "name": "Manuel Ugarte",
    "aliases": [
      "Ugarte"
    ],
    "birthDate": "2001-04-11",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Uruguay",
    "countryContinent": "South America",
    "shirtNumber": 25,
    "marketValueMillions": 40,
    "careerGoals": 6,
    "careerAssists": 12,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "mainoo",
    "name": "Kobbie Mainoo",
    "aliases": [
      "Mainoo"
    ],
    "birthDate": "2005-04-19",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 37,
    "marketValueMillions": 55,
    "careerGoals": 11,
    "careerAssists": 9,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "rashford",
    "name": "Marcus Rashford",
    "aliases": [
      "Rashford"
    ],
    "birthDate": "1997-10-31",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 9,
    "marketValueMillions": 45,
    "careerGoals": 162,
    "careerAssists": 86,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 6,
    "ballonDorTop30": 0
  },
  {
    "id": "cunha",
    "name": "Matheus Cunha",
    "aliases": [
      "Cunha"
    ],
    "birthDate": "1999-05-27",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 10,
    "marketValueMillions": 65,
    "careerGoals": 88,
    "careerAssists": 46,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "zirkzee",
    "name": "Joshua Zirkzee",
    "aliases": [
      "Zirkzee"
    ],
    "birthDate": "2001-05-22",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 35,
    "careerGoals": 62,
    "careerAssists": 28,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "mbeumo",
    "name": "Bryan Mbeumo",
    "aliases": [
      "Mbeumo"
    ],
    "birthDate": "1999-08-07",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Cameroon",
    "countryContinent": "Africa",
    "shirtNumber": 19,
    "marketValueMillions": 65,
    "careerGoals": 104,
    "careerAssists": 52,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "sesko",
    "name": "Benjamin Sesko",
    "aliases": [
      "Sesko",
      "Benjamin \u0160e\u0161ko"
    ],
    "birthDate": "2003-05-31",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Slovenia",
    "countryContinent": "Europe",
    "shirtNumber": 30,
    "marketValueMillions": 70,
    "careerGoals": 118,
    "careerAssists": 30,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "lacey",
    "name": "Shea Lacey",
    "aliases": [
      "Lacey"
    ],
    "birthDate": "2007-04-14",
    "team": "Manchester United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 38,
    "marketValueMillions": 10,
    "careerGoals": 2,
    "careerAssists": 3,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "watkins",
    "name": "Ollie Watkins",
    "aliases": [
      "Watkins"
    ],
    "birthDate": "1995-12-30",
    "team": "Aston Villa",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 11,
    "marketValueMillions": 45,
    "careerGoals": 182,
    "careerAssists": 62,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "tonali",
    "name": "Sandro Tonali",
    "aliases": [
      "Tonali"
    ],
    "birthDate": "2000-05-08",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 8,
    "marketValueMillions": 65,
    "careerGoals": 22,
    "careerAssists": 34,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "pickford",
    "name": "Jordan Pickford",
    "aliases": [
      "Pickford"
    ],
    "birthDate": "1994-03-07",
    "team": "Everton",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 22,
    "careerGoals": 0,
    "careerAssists": 2,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "romero",
    "name": "Cristian Romero",
    "aliases": [
      "Romero",
      "Cuti Romero"
    ],
    "birthDate": "1998-04-27",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Argentina",
    "countryContinent": "South America",
    "shirtNumber": 17,
    "marketValueMillions": 60,
    "careerGoals": 16,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 5,
    "ballonDorTop30": 0
  },
  {
    "id": "van-de-ven",
    "name": "Micky van de Ven",
    "aliases": [
      "Van de Ven"
    ],
    "birthDate": "2001-04-19",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 37,
    "marketValueMillions": 60,
    "careerGoals": 10,
    "careerAssists": 6,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "marmoush",
    "name": "Omar Marmoush",
    "aliases": [
      "Marmoush"
    ],
    "birthDate": "1999-02-07",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Egypt",
    "countryContinent": "Africa",
    "shirtNumber": 22,
    "marketValueMillions": 65,
    "careerGoals": 98,
    "careerAssists": 44,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "mitoma",
    "name": "Kaoru Mitoma",
    "aliases": [
      "Mitoma"
    ],
    "birthDate": "1997-05-20",
    "team": "Brighton & Hove Albion",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Japan",
    "countryContinent": "Asia",
    "shirtNumber": 22,
    "marketValueMillions": 42,
    "careerGoals": 70,
    "careerAssists": 42,
    "position": "LW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "pau-torres",
    "name": "Pau Torres",
    "aliases": [
      "Torres"
    ],
    "birthDate": "1997-01-16",
    "team": "Aston Villa",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 14,
    "marketValueMillions": 35,
    "careerGoals": 16,
    "careerAssists": 10,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "matty-cash",
    "name": "Matty Cash",
    "aliases": [
      "Cash"
    ],
    "birthDate": "1997-08-07",
    "team": "Aston Villa",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Poland",
    "countryContinent": "Europe",
    "shirtNumber": 2,
    "marketValueMillions": 25,
    "careerGoals": 24,
    "careerAssists": 28,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "amadou-onana",
    "name": "Amadou Onana",
    "aliases": [
      "Onana"
    ],
    "birthDate": "2001-08-16",
    "team": "Aston Villa",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Belgium",
    "countryContinent": "Europe",
    "shirtNumber": 24,
    "marketValueMillions": 50,
    "careerGoals": 14,
    "careerAssists": 10,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "john-mcginn",
    "name": "John McGinn",
    "aliases": [
      "McGinn"
    ],
    "birthDate": "1994-10-18",
    "team": "Aston Villa",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Scotland",
    "countryContinent": "Europe",
    "shirtNumber": 7,
    "marketValueMillions": 22,
    "careerGoals": 68,
    "careerAssists": 72,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "nick-pope",
    "name": "Nick Pope",
    "aliases": [
      "Pope"
    ],
    "birthDate": "1992-04-19",
    "team": "Newcastle United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 22,
    "marketValueMillions": 12,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "sven-botman",
    "name": "Sven Botman",
    "aliases": [
      "Botman"
    ],
    "birthDate": "2000-01-12",
    "team": "Newcastle United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Netherlands",
    "countryContinent": "Europe",
    "shirtNumber": 4,
    "marketValueMillions": 40,
    "careerGoals": 9,
    "careerAssists": 6,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "tino-livramento",
    "name": "Tino Livramento",
    "aliases": [
      "Livramento"
    ],
    "birthDate": "2002-11-12",
    "team": "Newcastle United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 21,
    "marketValueMillions": 45,
    "careerGoals": 4,
    "careerAssists": 12,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "joelinton",
    "name": "Joelinton",
    "aliases": [
      "Joelinton Cassio"
    ],
    "birthDate": "1996-08-14",
    "team": "Newcastle United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Brazil",
    "countryContinent": "South America",
    "shirtNumber": 7,
    "marketValueMillions": 35,
    "careerGoals": 54,
    "careerAssists": 36,
    "position": "CM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "anthony-elanga",
    "name": "Anthony Elanga",
    "aliases": [
      "Elanga"
    ],
    "birthDate": "2002-04-27",
    "team": "Newcastle United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Sweden",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 45,
    "careerGoals": 34,
    "careerAssists": 36,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "guglielmo-vicario",
    "name": "Guglielmo Vicario",
    "aliases": [
      "Vicario"
    ],
    "birthDate": "1996-10-07",
    "team": "Juventus",
    "teamCountry": "Italy",
    "teamContinent": "Europe",
    "country": "Italy",
    "countryContinent": "Europe",
    "shirtNumber": 1,
    "marketValueMillions": 12,
    "careerGoals": 0,
    "careerAssists": 0,
    "position": "GK",
    "positionGroup": "GK",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "pedro-porro",
    "name": "Pedro Porro",
    "aliases": [
      "Porro"
    ],
    "birthDate": "1999-09-13",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Spain",
    "countryContinent": "Europe",
    "shirtNumber": 23,
    "marketValueMillions": 45,
    "careerGoals": 28,
    "careerAssists": 48,
    "position": "RB",
    "positionGroup": "DEF",
    "trophies": 4,
    "ballonDorTop30": 0
  },
  {
    "id": "james-maddison",
    "name": "James Maddison",
    "aliases": [
      "Maddison"
    ],
    "birthDate": "1996-11-23",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 45,
    "careerGoals": 104,
    "careerAssists": 96,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "dejan-kulusevski",
    "name": "Dejan Kulusevski",
    "aliases": [
      "Kulusevski"
    ],
    "birthDate": "2000-04-25",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "Sweden",
    "countryContinent": "Europe",
    "shirtNumber": 21,
    "marketValueMillions": 55,
    "careerGoals": 56,
    "careerAssists": 62,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 3,
    "ballonDorTop30": 0
  },
  {
    "id": "dominic-solanke",
    "name": "Dominic Solanke",
    "aliases": [
      "Solanke"
    ],
    "birthDate": "1997-09-14",
    "team": "Tottenham Hotspur",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 19,
    "marketValueMillions": 40,
    "careerGoals": 134,
    "careerAssists": 34,
    "position": "ST",
    "positionGroup": "FWD",
    "trophies": 2,
    "ballonDorTop30": 0
  },
  {
    "id": "jarrod-bowen",
    "name": "Jarrod Bowen",
    "aliases": [
      "Bowen"
    ],
    "birthDate": "1996-12-20",
    "team": "West Ham United",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 40,
    "careerGoals": 146,
    "careerAssists": 64,
    "position": "RW",
    "positionGroup": "FWD",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "morgan-gibbs-white",
    "name": "Morgan Gibbs-White",
    "aliases": [
      "Gibbs-White"
    ],
    "birthDate": "2000-01-27",
    "team": "Nottingham Forest",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 10,
    "marketValueMillions": 55,
    "careerGoals": 48,
    "careerAssists": 56,
    "position": "CAM",
    "positionGroup": "MID",
    "trophies": 0,
    "ballonDorTop30": 0
  },
  {
    "id": "adam-wharton",
    "name": "Adam Wharton",
    "aliases": [
      "Wharton"
    ],
    "birthDate": "2004-02-06",
    "team": "Crystal Palace",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 20,
    "marketValueMillions": 50,
    "careerGoals": 5,
    "careerAssists": 16,
    "position": "CDM",
    "positionGroup": "MID",
    "trophies": 1,
    "ballonDorTop30": 0
  },
  {
    "id": "jarrad-branthwaite",
    "name": "Jarrad Branthwaite",
    "aliases": [
      "Branthwaite"
    ],
    "birthDate": "2002-06-27",
    "team": "Everton",
    "teamCountry": "England",
    "teamContinent": "Europe",
    "country": "England",
    "countryContinent": "Europe",
    "shirtNumber": 32,
    "marketValueMillions": 50,
    "careerGoals": 8,
    "careerAssists": 4,
    "position": "CB",
    "positionGroup": "DEF",
    "trophies": 1,
    "ballonDorTop30": 0
  }
];

// src/data/players/index.ts
var SHARED_PLAYERS_POOL = [
  ...PREMIER_LEAGUE_PLAYERS,
  ...LA_LIGA_GERMANY_ITALY_PLAYERS,
  ...FRANCE_AND_WORLD_PLAYERS
].map((player) => {
  const igFollowers = VERIFIED_INSTAGRAM_FOLLOWERS_MILLIONS[player.id];
  const careerPath = PLAYER_CAREER_PATHS[player.id];
  if (typeof igFollowers !== "number" && !careerPath) {
    return player;
  }
  return {
    ...player,
    ...typeof igFollowers === "number" ? { instagramFollowersMillions: igFollowers } : {},
    ...careerPath ? { careerPath } : {}
  };
});

// src/data/players/playerModeSync.ts
function normalizeLookupKey(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’`.]/g, "").replace(/\s+/g, " ").trim();
}
var SHARED_PLAYER_BY_KEY = /* @__PURE__ */ new Map();
for (const player of SHARED_PLAYERS_POOL) {
  const keys = [player.name, ...player.aliases ?? []];
  for (const rawKey of keys) {
    const key = normalizeLookupKey(rawKey);
    if (key && !SHARED_PLAYER_BY_KEY.has(key)) {
      SHARED_PLAYER_BY_KEY.set(key, player);
    }
  }
}
function findSharedPlayerByNameOrAlias(name, aliases = []) {
  for (const candidate of [name, ...aliases]) {
    const found = SHARED_PLAYER_BY_KEY.get(normalizeLookupKey(candidate));
    if (found) return found;
  }
  return void 0;
}
function mergeDistinctAliases(primaryName, existing = [], fromShared = []) {
  const seen = /* @__PURE__ */ new Set([normalizeLookupKey(primaryName)]);
  const merged = [];
  for (const alias of [...existing, ...fromShared]) {
    const clean = alias.trim();
    const key = normalizeLookupKey(clean);
    if (!clean || !key || seen.has(key)) continue;
    seen.add(key);
    merged.push(clean);
  }
  return merged;
}
function syncCareerTrailWithSharedPlayers(question) {
  const shared = findSharedPlayerByNameOrAlias(
    question.answer,
    question.acceptedAliases
  );
  if (!shared) return question;
  const syncedAliases = mergeDistinctAliases(
    question.answer,
    question.acceptedAliases,
    [shared.name, ...shared.aliases ?? []]
  );
  return {
    ...question,
    acceptedAliases: syncedAliases
  };
}
function syncRareCallWithSharedPlayers(question) {
  let modified = false;
  const validAnswers = question.validAnswers.map((ans) => {
    const shared = findSharedPlayerByNameOrAlias(ans.name, ans.aliases ?? []);
    if (!shared) return ans;
    const mergedAliases = mergeDistinctAliases(
      ans.name,
      ans.aliases ?? [],
      [shared.name, ...shared.aliases ?? []]
    );
    if (mergedAliases.length === (ans.aliases?.length ?? 0) && mergedAliases.every((val, i) => val === ans.aliases?.[i])) {
      return ans;
    }
    modified = true;
    return {
      ...ans,
      aliases: mergedAliases
    };
  });
  return modified ? { ...question, validAnswers } : question;
}
function rankPoolAnswersByMarketValue(players, noteFormatter) {
  const sorted = [...players].sort((a, b) => {
    if (b.marketValueMillions !== a.marketValueMillions) {
      return b.marketValueMillions - a.marketValueMillions;
    }
    return b.careerGoals + b.careerAssists - (a.careerGoals + a.careerAssists);
  });
  const count = sorted.length;
  return sorted.map((player, index) => {
    const progress = count > 1 ? index / (count - 1) : 1;
    const rarityWeight = index === count - 1 ? 100 : Math.min(97, Math.max(12, Math.round(12 + progress * 85)));
    const aliases = mergeDistinctAliases(player.name, player.aliases ?? []);
    return [player.name, rarityWeight, noteFormatter(player), aliases];
  });
}
function buildSharedPoolRareCallQuestions() {
  const pl100GoalScorers = SHARED_PLAYERS_POOL.filter(
    (p) => p.teamCountry === "England" && p.team !== "Free Agent" && p.careerGoals >= 100
  );
  const activeNumberTens = SHARED_PLAYERS_POOL.filter(
    (p) => p.shirtNumber === 10 && p.team !== "Free Agent"
  );
  const topFourEuropeanSquads = SHARED_PLAYERS_POOL.filter(
    (p) => ["Real Madrid", "Barcelona", "Bayern Munich", "Paris Saint-Germain"].includes(
      p.team
    )
  );
  const trophyRichActivePlayers = SHARED_PLAYERS_POOL.filter(
    (p) => p.trophies >= 15
  );
  const activeBallonDorNominees = SHARED_PLAYERS_POOL.filter(
    (p) => p.ballonDorTop30
  );
  const generated = [];
  if (pl100GoalScorers.length >= 6) {
    generated.push(
      buildRareCallQuestion({
        id: "cur-rare-pool-pl-100",
        topic: "2026\u201327 Premier League Centurions",
        prompt: "Active Premier League Players with 100+ Senior Career Goals",
        criteria: "Name an active player currently registered to an English club (2026\u201327) with at least 100 senior career goals.",
        hint: "Covers marquee Premier League forwards and midfielders\u2014from Haaland, Saka, and Watkins to Gabriel Jesus, Bowen, and Welbeck.",
        difficulty: 3,
        note: "Computed live from the 2026\u201327 active roster (career senior club + international goals).",
        explanation: "Erling Haaland and Bukayo Saka are headline picks, while veteran forwards and deeper squad scorers push into the 80m+ Worldie zone.",
        acceptedAnswers: rankPoolAnswersByMarketValue(
          pl100GoalScorers,
          (p) => `${p.team} \xB7 ${p.careerGoals} career goals`
        )
      })
    );
  }
  if (activeNumberTens.length >= 8) {
    generated.push(
      buildRareCallQuestion({
        id: "cur-rare-pool-shirt-10",
        topic: "Active #10 Shirts",
        prompt: "Active Players Wearing the #10 Shirt (2026\u201327)",
        criteria: "Name an active player wearing shirt #10 for their club in the 2026\u201327 roster.",
        hint: "Includes headline #10s like Mbappe, Yamal, Cole Palmer, Musiala, Dembele, Lautaro, and Leao alongside international stars.",
        difficulty: 2,
        note: "Computed live from verified 2026\u201327 club squad numbers.",
        explanation: "Kylian Mbappe, Lamine Yamal, and Jamal Musiala lead the popular picks, while clubs outside the usual headlines offer 85m+ rarity.",
        acceptedAnswers: rankPoolAnswersByMarketValue(
          activeNumberTens,
          (p) => `${p.team} \xB7 #10`
        )
      })
    );
  }
  if (topFourEuropeanSquads.length >= 12) {
    generated.push(
      buildRareCallQuestion({
        id: "cur-rare-pool-big-four",
        topic: "European Superclub Squads",
        prompt: "Active Players at Real Madrid, Barcelona, Bayern Munich, or PSG (2026\u201327)",
        criteria: "Name any active player currently on the 2026\u201327 roster of Real Madrid, Barcelona, Bayern Munich, or Paris Saint-Germain.",
        hint: "Spans headline stars (Bellingham, Yamal, Kane, Dembele, Rodri) as well as defenders, goalkeepers, and summer signings.",
        difficulty: 2,
        note: "Computed live from the 2026\u201327 squads of Real Madrid, Barcelona, Bayern Munich, and PSG.",
        explanation: "Star forwards get typed in seconds, while squad defenders, backups, and emerging talents score highest on distance.",
        acceptedAnswers: rankPoolAnswersByMarketValue(
          topFourEuropeanSquads,
          (p) => `${p.team} \xB7 #${p.shirtNumber || "\u2014"} (${p.position})`
        )
      })
    );
  }
  if (trophyRichActivePlayers.length >= 10) {
    generated.push(
      buildRareCallQuestion({
        id: "cur-rare-pool-trophies-15",
        topic: "Active Serial Winners",
        prompt: "Active Players with 15+ Senior Career Trophies",
        criteria: "Name an active player or free agent who has won at least 15 official senior club and international trophies.",
        hint: "Ranges from Lionel Messi, Modric, Carvajal, and Marquinhos to Rodri, Valverde, Neuer, Kimmich, and Alaba.",
        difficulty: 3,
        note: "Includes official senior club and senior international team trophies from the active player pool.",
        explanation: "Lionel Messi and Real Madrid veterans come to mind quickly, whereas full-backs and keepers with long title runs push toward 95m\u2013100m.",
        acceptedAnswers: rankPoolAnswersByMarketValue(
          trophyRichActivePlayers,
          (p) => `${p.team} \xB7 ${p.trophies} trophies`
        )
      })
    );
  }
  if (activeBallonDorNominees.length >= 12) {
    generated.push(
      buildRareCallQuestion({
        id: "cur-rare-pool-ballon-dor",
        topic: "Ballon d'Or Pedigree",
        prompt: "Active Players with a Ballon d'Or Top-30 Nomination",
        criteria: "Name any active player or free agent who has earned a Ballon d'Or Top-30 finish.",
        hint: "Covers winners (Messi, Rodri, Benzema, Modric, Dembele) plus recent contenders, goalkeepers, and defenders across Europe.",
        difficulty: 2,
        note: "Computed live from active players with verified Ballon d'Or Top-30 finishes.",
        explanation: "Picking recent podium winners is safe, while naming nominated goalkeepers, defenders, or veterans in smaller leagues pays huge distance.",
        acceptedAnswers: rankPoolAnswersByMarketValue(
          activeBallonDorNominees,
          (p) => `${p.team} \xB7 ${p.country}`
        )
      })
    );
  }
  return generated;
}

// src/data/careerTrailBank.ts
var CAREER_TRAIL_BANK_ENTRIES = [
  ...CAREER_TRAIL_ENTRIES_PART_1,
  ...CAREER_TRAIL_ENTRIES_PART_2
];
var CURATED_CAREER_TRAIL = CAREER_TRAIL_BANK_ENTRIES.map(buildCareerTrailQuestion).map(
  syncCareerTrailWithSharedPlayers
);

// src/data/chronologyBankPart1.ts
var CHRONOLOGY_ENTRIES_PART_1 = [
  // ==========================================
  // 1. WORLD CUP & INTERNATIONAL MILESTONES (10)
  // ==========================================
  {
    id: "cur-chron-9",
    topic: "Early World Cup Pioneers",
    prompt: "Order these foundational FIFA World Cup milestones from earliest to latest.",
    difficulty: 3,
    note: "Verified tournament dates from the inaugural 1930 World Cup through 1958.",
    explanation: "Uruguay won at home in 1930, Italy retained the trophy in 1938, Uruguay shocked Brazil in 1950, and a 17-year-old Pele announced himself in 1958.",
    events: [
      ["Uruguay win first World Cup", 1930, "Beat Argentina 4\u20132 at Estadio Centenario"],
      ["Italy retain the World Cup", 1938, "Vittorio Pozzo\u2019s side beat Hungary 4\u20132 in Paris"],
      ["Uruguay shock Brazil in Maracanazo", 1950, "2\u20131 decisive win in front of ~200,000 fans"],
      ["Teenage Pele shines in final", 1958, "17-year-old nets twice as Brazil beat Sweden 5\u20132"]
    ]
  },
  {
    id: "cur-chron-10",
    topic: "World Cup Iconic Moments",
    prompt: "Order these unforgettable men\u2019s FIFA World Cup moments from earliest to latest.",
    difficulty: 2,
    note: "Includes Geoff Hurst (1966) through Zinedine Zidane\u2019s 2006 final.",
    explanation: "Hurst\u2019s Wembley treble arrived in 1966, Maradona struck twice against England in 1986, Baggio missed in Pasadena in 1994, and Zidane bowed out in Berlin in 2006.",
    events: [
      ["Hurst hits World Cup final treble", 1966, "England beat West Germany 4\u20132 at Wembley"],
      ["Maradona\u2019s Hand of God vs England", 1986, "Argentina beat England 2\u20131 at the Azteca"],
      ["Baggio misses final penalty", 1994, "Brazil defeat Italy on penalties in Pasadena"],
      ["Zidane sent off in Berlin final", 2006, "Italy prevail on penalties against France"]
    ]
  },
  {
    id: "cur-chron-11",
    topic: "21st Century World Cup Finals",
    prompt: "Order these 21st-century men\u2019s FIFA World Cup breakthroughs from earliest to latest.",
    difficulty: 1,
    note: "Covers 2010\u20132026 including Spain\u2019s second World Cup triumph in 2026.",
    explanation: "Spain won their first World Cup in 2010, France beat Croatia 4\u20132 in 2018, Argentina prevailed in Lusail in 2022, and Spain lifted their second trophy at MetLife Stadium in 2026.",
    events: [
      ["Spain win first World Cup", 2010, "Andres Iniesta strikes in extra time vs Netherlands"],
      ["France win World Cup in Moscow", 2018, "Beat Croatia 4\u20132 as teenage Mbappe scores"],
      ["Argentina lift trophy in Qatar", 2022, "Beat France on penalties after 3\u20133 Lusail classic"],
      ["Spain win second World Cup", 2026, "Ferran Torres seals 1\u20130 AET win over Argentina"]
    ]
  },
  {
    id: "cur-chron-12",
    topic: "World Cup Breakthrough Runs",
    prompt: "Order these historic World Cup underdog and regional runs from earliest to latest.",
    difficulty: 4,
    note: "Exact tournament years for North Korea, Cameroon, South Korea, and Morocco.",
    explanation: "North Korea stunned Italy in 1966, Roger Milla\u2019s Cameroon reached the 1990 quarters, South Korea made the 2002 semis, and Morocco became Africa\u2019s first semi-finalist in 2022.",
    events: [
      ["North Korea stun Italy", 1966, "Pak Doo-ik scores to reach the quarter-finals"],
      ["Cameroon reach quarter-finals", 1990, "First African nation in the last eight"],
      ["South Korea make semi-finals", 2002, "Guus Hiddink\u2019s co-hosts beat Italy and Spain"],
      ["Morocco reach semi-finals", 2022, "First African World Cup semi-finalists"]
    ]
  },
  {
    id: "cur-chron-13",
    topic: "European Championship Classics",
    prompt: "Order these UEFA European Championship triumphs from earliest to latest.",
    difficulty: 3,
    note: "Includes Czechoslovakia\u2019s Panenka (1976) through Spain\u2019s Euro 2024 triumph.",
    explanation: "Panenka clipped his famous penalty in 1976, Platini\u2019s France won at home in 1984, Spain kicked off their dynasty in 2008, and La Roja won a record fourth Euro in 2024.",
    events: [
      ["Panenka penalty wins Euros", 1976, "Czechoslovakia beat West Germany in shootout"],
      ["Platini\u2019s France win Euros at home", 1984, "Scores 9 goals as France beat Spain in Paris"],
      ["Spain win Euros in Vienna", 2008, "Fernando Torres hits winner vs Germany"],
      ["Spain win fourth Euro in Berlin", 2024, "Mikel Oyarzabal seals 2\u20131 win over England"]
    ]
  },
  {
    id: "cur-chron-14",
    topic: "UEFA Nations League Eras",
    prompt: "Order these four men\u2019s UEFA Nations League final tournaments from earliest to latest.",
    difficulty: 3,
    note: "Verified winners: Portugal (2019), France (2021), Spain (2023), Portugal (2025).",
    explanation: "Portugal won the inaugural edition in 2019, France beat Spain in 2021, Spain won on penalties in 2023, and Portugal reclaimed the trophy in Munich in 2025.",
    events: [
      ["Portugal win first Nations League", 2019, "Goncalo Guedes scores vs Netherlands in Porto"],
      ["France win Nations League in Milan", 2021, "Benzema and Mbappe turn around 2\u20131 win vs Spain"],
      ["Spain win Nations League shootout", 2023, "Beat Croatia on penalties in Rotterdam"],
      ["Portugal win second Nations League", 2025, "Beat Spain on penalties in Munich"]
    ]
  },
  {
    id: "cur-chron-15",
    topic: "Copa America Turning Points",
    prompt: "Order these modern Copa America finals from earliest to latest.",
    difficulty: 2,
    note: "Verified Copa America finals in 2015, 2019, 2021, and 2024.",
    explanation: "Chile won their first Copa on home soil in 2015, Brazil won at the Maracana in 2019, Argentina broke a 28-year drought in 2021, and Lautaro Martinez won it again in 2024.",
    events: [
      ["Chile win first Copa America", 2015, "Beat Argentina on penalties in Santiago"],
      ["Brazil lift Copa at Maracana", 2019, "Beat Peru 3\u20131 in Rio de Janeiro"],
      ["Argentina win Copa in Rio", 2021, "Di Maria lobs Ederson for 1\u20130 win vs Brazil"],
      ["Argentina win 16th Copa America", 2024, "Lautaro Martinez hits extra-time winner in Miami"]
    ]
  },
  {
    id: "cur-chron-16",
    topic: "Women\u2019s Major Tournament Milestones",
    prompt: "Order these landmark women\u2019s international tournaments from earliest to latest.",
    difficulty: 2,
    note: "Includes USA 2019, England Euro 2022, Spain WWC 2023, and England Euro 2025.",
    explanation: "USA retained the World Cup in Lyon in 2019, England won Euro 2022 at Wembley, Spain lifted the World Cup in Sydney in 2023, and England defended their European crown in 2025.",
    events: [
      ["USA win fourth Women\u2019s World Cup", 2019, "Beat Netherlands 2\u20130 in Lyon"],
      ["England win first Women\u2019s Euro", 2022, "Chloe Kelly hits extra-time winner at Wembley"],
      ["Spain win Women\u2019s World Cup", 2023, "Olga Carmona beats England 1\u20130 in Sydney"],
      ["England retain Women\u2019s Euro", 2025, "Beat Spain on penalties in Basel"]
    ]
  },
  {
    id: "cur-chron-17",
    topic: "Olympic Football Gold",
    prompt: "Order these men\u2019s Olympic football gold medal triumphs from earliest to latest.",
    difficulty: 4,
    note: "Exact Summer Olympic Games years: 1996, 2004, 2016, 2024.",
    explanation: "Nigeria shocked Brazil and Argentina in Atlanta 1996, Tevez led Argentina in Athens 2004, Neymar won Brazil\u2019s first gold at Rio 2016, and Spain prevailed 5\u20133 in Paris 2024.",
    events: [
      ["Nigeria win Olympic gold", 1996, "Stun Argentina 3\u20132 in Atlanta"],
      ["Argentina win gold in Athens", 2004, "Finish tournament without conceding a goal"],
      ["Brazil win first Olympic gold", 2016, "Neymar nets winning penalty at the Maracana"],
      ["Spain win Olympic gold in Paris", 2024, "Beat hosts France 5\u20133 after extra time"]
    ]
  },
  {
    id: "cur-chron-18",
    topic: "Asian & African Continental Champions",
    prompt: "Order these continental championship triumphs in Africa and Asia from earliest to latest.",
    difficulty: 4,
    note: "Verified tournament dates: Zambia 2012, Australia 2015, Algeria 2019, Qatar 2024 (2023 edition).",
    explanation: "Zambia won AFCON on penalties in 2012, Australia won the Asian Cup at home in 2015, Algeria won AFCON in Cairo in 2019, and Qatar defended the Asian Cup in early 2024.",
    events: [
      ["Zambia win emotional AFCON", 2012, "Beat Ivory Coast on penalties in Libreville"],
      ["Australia win home Asian Cup", 2015, "Beat South Korea 2\u20131 after extra time"],
      ["Algeria lift AFCON in Cairo", 2019, "Beat Senegal 1\u20130 with early Bounedjah strike"],
      ["Qatar retain AFC Asian Cup", 2024, "Akram Afif hits penalty hat-trick vs Jordan"]
    ]
  },
  // ==========================================
  // 2. PREMIER LEAGUE & ENGLISH FOOTBALL (10)
  // ==========================================
  {
    id: "cur-chron-19",
    topic: "Early Premier League Chapters",
    prompt: "Order these early Premier League seasons from earliest to latest.",
    difficulty: 2,
    note: "Covers 1992\u201395 founding era, Blackburn title, and Wenger\u2019s first Double.",
    explanation: "Man Utd won the inaugural 1992\u201393 Premier League, Blackburn won in 1995, Newcastle lost a 12-point lead in 1996, and Wenger won his first Double in 1998.",
    events: [
      ["Man Utd win first Premier League", 1993, "Ended a 26-year top-flight wait under Alex Ferguson"],
      ["Blackburn win the Premier League", 1995, "Shearer and Sutton fire Dalglish\u2019s side to title"],
      ['Keegan\u2019s "I would love it!" rant', 1996, "During Newcastle\u2019s dramatic title race with Man Utd"],
      ["Wenger wins first Arsenal Double", 1998, "Premier League and FA Cup double"]
    ]
  },
  {
    id: "cur-chron-20",
    topic: "English Title Drought Breakers",
    prompt: "Order these Premier League title triumphs from earliest to latest.",
    difficulty: 1,
    note: "Includes Chelsea 2005, Man City 2012, Liverpool 2025 (Slot), and Arsenal 2026 (Arteta).",
    explanation: "Mourinho\u2019s Chelsea ended a 50-year drought in 2005, Mancini delivered City\u2019s first PL in 2012, Arne Slot won with Liverpool in 2025, and Mikel Arteta ended Arsenal\u2019s 22-year wait in 2026.",
    events: [
      ["Chelsea end 50-year title wait", 2005, "Conceded just 15 goals under Jose Mourinho"],
      ["Man City win first Premier League", 2012, "Dzeko and Aguero complete dramatic QPR turnaround"],
      ["Liverpool win 20th English title", 2025, "Arne Slot matches Man Utd\u2019s all-time mark"],
      ["Arsenal win PL under Arteta", 2026, "Ends 22-year wait since Invincibles"]
    ]
  },
  {
    id: "cur-chron-21",
    topic: "FA Cup Underdog Finals",
    prompt: "Order these famous FA Cup upsets and shocks from earliest to latest.",
    difficulty: 3,
    note: "Covers Sunderland (1973), Wimbledon (1988), Wigan (2013), and Crystal Palace (2025).",
    explanation: "Second-tier Sunderland beat Leeds in 1973, Wimbledon\u2019s Crazy Gang stunned Liverpool in 1988, Wigan beat Man City in 2013, and Crystal Palace won their first major trophy in 2025.",
    events: [
      ["Sunderland shock Leeds in FA Cup", 1973, "Second-tier upset powered by Jim Montgomery saves"],
      ["Wimbledon stun Liverpool 1\u20130", 1988, "Crazy Gang triumph with Beasant penalty save"],
      ["Wigan beat Man City in FA Cup", 2013, "Ben Watson heads a 91st-minute winner"],
      ["Crystal Palace win first trophy", 2025, "Beat Man City 1\u20130 in the FA Cup final"]
    ]
  },
  {
    id: "cur-chron-22",
    topic: "League Cup Milestones",
    prompt: "Order these English League Cup final triumphs from earliest to latest.",
    difficulty: 3,
    note: "Includes Arsenal 1993, Birmingham 2011, Newcastle 2025, and Man City 2026.",
    explanation: "Arsenal beat Sheffield Wednesday in both domestic cup finals in 1993, Birmingham shocked Arsenal in 2011, Newcastle ended a 56-year wait in 2025, and Man City beat Arsenal 2\u20130 in 2026.",
    events: [
      ["Arsenal win League Cup", 1993, "Beat Sheffield Wednesday 2\u20131 at Wembley"],
      ["Birmingham shock Arsenal 2\u20131", 2011, "Obafemi Martins nets late Wembley winner"],
      ["Newcastle end 56-year trophy wait", 2025, "Beat Liverpool 2\u20131 in the League Cup final"],
      ["Man City beat Arsenal in EFL Cup", 2026, "2\u20130 triumph at Wembley under Guardiola"]
    ]
  },
  {
    id: "cur-chron-23",
    topic: "Premier League Golden Eras",
    prompt: "Order these Premier League scoring and points records from earliest to latest.",
    difficulty: 2,
    note: "Exact years for Shearer 1995 (34), Cole/Henry (2004), Man City (2018), Haaland (2023).",
    explanation: "Shearer scored 34 goals in 1994\u201395, Henry won his second Golden Boot with the Invincibles in 2004, Man City hit 100 points in 2018, and Haaland netted 36 goals in 2023.",
    events: [
      ["Shearer hits 34 PL goals", 1995, "Fires Blackburn Rovers to the title"],
      ["Henry hits 30 goals for Invincibles", 2004, "Claims second of four PL Golden Boots"],
      ["Man City reach 100 PL points", 2018, "Centurions seal record on final day"],
      ["Haaland scores 36 PL goals", 2023, "Breaks 38-game Premier League scoring record"]
    ]
  },
  {
    id: "cur-chron-24",
    topic: "Premier League Debutant Campaigns",
    prompt: "Order these clubs\u2019 first-ever promotions to the Premier League (since 1992) from earliest to latest.",
    difficulty: 4,
    note: "Fulham (2001), Swansea (2011), Bournemouth (2015), Brentford (2021).",
    explanation: "Fulham rose under Jean Tigana in 2001, Swansea became the first Welsh club in the PL in 2011, Bournemouth surged into the top flight in 2015, and Brentford won the playoff final in 2021.",
    events: [
      ["Fulham win promotion to PL", 2001, "101 points under Jean Tigana"],
      ["Swansea become first Welsh PL club", 2011, "Beat Reading 4\u20132 in Championship play-off final"],
      ["Bournemouth reach top flight", 2015, "Guided from near-extinction by Eddie Howe"],
      ["Brentford win PL play-off final", 2021, "Ended 74-year top-flight absence under Frank"]
    ]
  },
  {
    id: "cur-chron-25",
    topic: "Chelsea\u2019s Trophy Revolutions",
    prompt: "Order these major Chelsea breakthroughs from earliest to latest.",
    difficulty: 2,
    note: "1997 FA Cup, 2010 Double, 2021 UCL Porto, 2025 Club World Cup.",
    explanation: "Gullit\u2019s Chelsea lifted the 1997 FA Cup, Ancelotti delivered Chelsea\u2019s first Double in 2010, Tuchel won the 2021 UCL in Porto, and Chelsea won the 32-team Club World Cup in 2025.",
    events: [
      ["Gullit\u2019s Chelsea win FA Cup", 1997, "Ended 26-year major trophy wait"],
      ["Ancelotti seals first Chelsea Double", 2010, "Scored 103 league goals plus FA Cup win"],
      ["Havertz wins Porto UCL final", 2021, "Chelsea defeat Man City 1\u20130"],
      ["Chelsea win 32-team Club World Cup", 2025, "Cole Palmer stars in 3\u20130 win over PSG"]
    ]
  },
  {
    id: "cur-chron-26",
    topic: "Liverpool Modern Era Milestones",
    prompt: "Order these Liverpool FC moments from earliest to latest.",
    difficulty: 2,
    note: "2001 Cup Treble, 2015 Klopp arrival, 2019 Madrid UCL, 2025 Arne Slot title.",
    explanation: "Gerard Houllier won the cup treble in 2001, Jurgen Klopp arrived in 2015, Liverpool beat Spurs in Madrid in 2019, and Arne Slot delivered title #20 in 2025.",
    events: [
      ["Liverpool win cup treble", 2001, "League Cup, FA Cup, and UEFA Cup"],
      ["Jurgen Klopp joins Liverpool", 2015, "Replaces Brendan Rodgers at Anfield"],
      ["Liverpool win sixth UCL in Madrid", 2019, "Salah and Origi beat Tottenham 2\u20130"],
      ["Arne Slot wins PL in debut year", 2025, "Clinches title #20 convincingly at Anfield"]
    ]
  },
  {
    id: "cur-chron-27",
    topic: "Manchester United Post-Busby Arc",
    prompt: "Order these Manchester United landmarks from earliest to latest.",
    difficulty: 3,
    note: "1968 European Cup, 1986 Ferguson arrival, 2008 Moscow UCL, 2024 FA Cup.",
    explanation: "Matt Busby\u2019s United lifted the European Cup in 1968, Alex Ferguson took over in 1986, United beat Chelsea in Moscow in 2008, and Kobbie Mainoo starred in the 2024 FA Cup final.",
    events: [
      ["Man Utd win European Cup at Wembley", 1968, "First English club to lift the trophy"],
      ["Alex Ferguson takes Man Utd job", 1986, "Arrives from Aberdeen in November"],
      ["Man Utd win Moscow UCL shootout", 2008, "Van der Sar saves from Anelka vs Chelsea"],
      ["Mainoo stars in FA Cup final win", 2024, "Man Utd beat Man City 2\u20131 at Wembley"]
    ]
  },
  {
    id: "cur-chron-28",
    topic: "English Stadium Switches",
    prompt: "Order these major English club stadium openings from earliest to latest.",
    difficulty: 3,
    note: "Stadium of Light (1997), Emirates (2006), Tottenham Hotspur Stadium (2019), Hill Dickinson Stadium (2025).",
    explanation: "Sunderland opened the Stadium of Light in 1997, Arsenal moved to the Emirates in 2006, Spurs opened their new ground in 2019, and Everton moved to Bramley-Moore Dock in 2025.",
    events: [
      ["Stadium of Light opens in Sunderland", 1997, "Inaugural friendly against Ajax"],
      ["Arsenal open the Emirates Stadium", 2006, "Moved from Highbury for Bergkamp testimonial"],
      ["Spurs open new 62,850-seat stadium", 2019, "Son scores first official goal vs Crystal Palace"],
      ["Everton open Bramley-Moore stadium", 2025, "Replaces historic Goodison Park"]
    ]
  },
  // ==========================================
  // 3. CHAMPIONS LEAGUE & EUROPEAN CUPS (10)
  // ==========================================
  {
    id: "cur-chron-29",
    topic: "Founding European Cup Era",
    prompt: "Order these historic early European Cup victories from earliest to latest.",
    difficulty: 3,
    note: "Real Madrid 1956, Benfica 1961, Inter 1964, Celtic 1967.",
    explanation: "Real Madrid won the inaugural final in 1956, Benfica ended Madrid\u2019s five-peat in 1961, Herrera\u2019s Inter won in 1964, and Celtic\u2019s Lisbon Lions became Britain\u2019s first winners in 1967.",
    events: [
      ["Real Madrid win first European Cup", 1956, "Beat Stade de Reims 4\u20133 in Paris"],
      ["Benfica win first European Cup", 1961, "Beat Barcelona 3\u20132 in Bern under Guttmann"],
      ["Grande Inter win European Cup", 1964, "Mazzola nets twice vs Real Madrid in Vienna"],
      ["Celtic\u2019s Lisbon Lions win Cup", 1967, "First British club to win European Cup"]
    ]
  },
  {
    id: "cur-chron-30",
    topic: "Total Football & English Dominance",
    prompt: "Order these 1970s\u20131980s European Cup milestones from earliest to latest.",
    difficulty: 4,
    note: "Ajax 1971, Bayern 1974, Nottingham Forest 1979, Aston Villa 1982.",
    explanation: "Cruyff\u2019s Ajax began a three-peat in 1971, Bayern began theirs in 1974, Brian Clough\u2019s Forest won in 1979, and Aston Villa shocked Bayern in 1982.",
    events: [
      ["Cruyff\u2019s Ajax win at Wembley", 1971, "Starts a three-year European Cup streak"],
      ["Bayern win first European Cup", 1974, "Beat Atletico Madrid 4\u20130 in Brussels replay"],
      ["Forest lift European Cup in Munich", 1979, "Trevor Francis heads winner vs Malmo"],
      ["Aston Villa beat Bayern in final", 1982, "Peter Withe seals 1\u20130 win in Rotterdam"]
    ]
  },
  {
    id: "cur-chron-31",
    topic: "Eastern European & Dutch Classics",
    prompt: "Order these classic 1986\u20131993 European Cup / UCL winners from earliest to latest.",
    difficulty: 4,
    note: "Steaua 1986, PSV 1988, Red Star 1991, Marseille 1993.",
    explanation: "Steaua Bucharest won on penalties in 1986, Guus Hiddink\u2019s PSV won the treble in 1988, Red Star Belgrade won in Bari in 1991, and Marseille won the first rebranded UCL in 1993.",
    events: [
      ["Steaua stun Barcelona on penalties", 1986, "Helmuth Duckadam saves all four spot-kicks"],
      ["PSV Eindhoven win European Cup", 1988, "Seals historic Dutch treble under Hiddink"],
      ["Red Star Belgrade win European Cup", 1991, "Beat Marseille on penalties in Bari"],
      ["Marseille win first rebranded UCL", 1993, "Basile Boli heads past AC Milan in Munich"]
    ]
  },
  {
    id: "cur-chron-32",
    topic: "Galacticos & Milan Revivals",
    prompt: "Order these 1997\u20132007 UEFA Champions League final wins from earliest to latest.",
    difficulty: 3,
    note: "Dortmund 1997, Real Madrid 2002, AC Milan 2003, AC Milan 2007.",
    explanation: "Borussia Dortmund upset Juventus in 1997, Zidane hit his Glasgow volley in 2002, AC Milan beat Juventus at Old Trafford in 2003, and Inzaghi\u2019s brace avenged Istanbul in 2007.",
    events: [
      ["Dortmund beat Juventus in UCL final", 1997, "Riedle brace and Ricken chip in Munich"],
      ["Zidane\u2019s Glasgow volley wins UCL", 2002, "Real Madrid beat Bayer Leverkusen 2\u20131"],
      ["AC Milan win Old Trafford shootout", 2003, "Shevchenko converts vs Juventus"],
      ["Inzaghi\u2019s brace wins UCL in Athens", 2007, "AC Milan avenge Istanbul vs Liverpool"]
    ]
  },
  {
    id: "cur-chron-33",
    topic: "Modern UCL Dynasty Shifts",
    prompt: "Order these 2011\u20132026 UEFA Champions League finals from earliest to latest.",
    difficulty: 1,
    note: "Barcelona Wembley (2011), Bayern Wembley (2013), Real Madrid Kyiv (2018), PSG Munich (2025).",
    explanation: "Guardiola\u2019s Barcelona dazzled at Wembley in 2011, Robben won it for Bayern in 2013, Bale\u2019s bicycle kick sealed Madrid\u2019s three-peat in 2018, and PSG crushed Inter 5\u20130 in 2025.",
    events: [
      ["Barcelona beat Man Utd at Wembley", 2011, "Pedro, Messi, and Villa score in 3\u20131 win"],
      ["Robben wins Wembley UCL for Bayern", 2013, "2\u20131 win over Borussia Dortmund"],
      ["Bale overhead kick wins UCL in Kyiv", 2018, "Real Madrid seal three-peat vs Liverpool"],
      ["PSG crush Inter 5\u20130 in Munich", 2025, "Maiden Champions League under Luis Enrique"]
    ]
  },
  {
    id: "cur-chron-34",
    topic: "Budapest & Wembley Finals",
    prompt: "Order these recent UEFA Champions League finals from earliest to latest.",
    difficulty: 2,
    note: "Covers 2020 Lisbon, 2022 Paris, 2024 Wembley, and 2026 Budapest.",
    explanation: "Bayern beat PSG behind closed doors in 2020, Real Madrid edged Liverpool in Paris in 2022, Madrid beat Dortmund at Wembley in 2024, and PSG beat Arsenal on penalties in Budapest in 2026.",
    events: [
      ["Coman sinks PSG in Lisbon final", 2020, "Bayern complete sextuple-year UCL triumph"],
      ["Real Madrid beat Liverpool in Paris", 2022, "Vinicius Jr scores as Courtois makes 9 saves"],
      ["Real Madrid win 15th UCL at Wembley", 2024, "Beat Borussia Dortmund 2\u20130"],
      ["PSG win UCL shootout in Budapest", 2026, "Beat Arsenal 4\u20133 on penalties after 1\u20131 draw"]
    ]
  },
  {
    id: "cur-chron-35",
    topic: "Europa League Eras",
    prompt: "Order these UEFA Europa League breakthroughs from earliest to latest.",
    difficulty: 3,
    note: "Atletico 2010, Sevilla 2014, Villarreal 2021, Tottenham 2025.",
    explanation: "Atletico Madrid won the inaugural rebranded Europa League in 2010, Sevilla began a historic three-peat in 2014, Villarreal beat Man Utd 11\u201310 on penalties in 2021, and Spurs ended their trophy drought in 2025.",
    events: [
      ["Atletico win first Europa League", 2010, "Forlan scores twice vs Fulham in Hamburg"],
      ["Sevilla begin UEL three-peat", 2014, "Beat Benfica on penalties in Turin"],
      ["Villarreal win 11\u201310 UEL shootout", 2021, "Beat Man Utd in Gdansk marathon"],
      ["Tottenham win Europa League", 2025, "Beat Man Utd 1\u20130 in Bilbao"]
    ]
  },
  {
    id: "cur-chron-36",
    topic: "Conference League Roll of Honour",
    prompt: "Order these UEFA Conference League winners from earliest to latest.",
    difficulty: 2,
    note: "Every Conference League winner: Roma 2022, West Ham 2023, Olympiacos 2024, Crystal Palace 2026 (Chelsea won 2025).",
    explanation: "Roma won the inaugural trophy in Tirana in 2022, West Ham triumphed in Prague in 2023, Olympiacos won Greece\u2019s first major UEFA club trophy in 2024, and Crystal Palace beat Rayo Vallecano in 2026.",
    events: [
      ["Roma win first Conference League", 2022, "Zaniolo scores 1\u20130 winner vs Feyenoord"],
      ["Bowen wins trophy for West Ham", 2023, "90th-minute winner vs Fiorentina in Prague"],
      ["Olympiacos win in Athens", 2024, "First Greek senior UEFA club trophy"],
      ["Crystal Palace win Conference League", 2026, "Beat Rayo Vallecano 1\u20130"]
    ]
  },
  {
    id: "cur-chron-37",
    topic: "UEFA Super Cup Battles",
    prompt: "Order these UEFA Super Cup finals from earliest to latest.",
    difficulty: 3,
    note: "Atletico 2012, Bayern 2020, Real Madrid 2024, PSG 2026.",
    explanation: "Falcao hit a hat-trick for Atletico in 2012, Bayern beat Sevilla in Budapest in 2020, Mbappe scored on debut for Real Madrid in 2024, and PSG beat Aston Villa 2\u20131 in 2026.",
    events: [
      ["Falcao hat-trick sinks Chelsea", 2012, "Atletico win 4\u20131 in final Monaco Super Cup"],
      ["Bayern edge Sevilla in Super Cup", 2020, "Javi Martinez heads 2\u20131 AET winner in Budapest"],
      ["Mbappe scores on Madrid debut", 2024, "2\u20130 Super Cup win over Atalanta in Warsaw"],
      ["PSG beat Aston Villa in Super Cup", 2026, "2\u20131 win defends their Super Cup crown"]
    ]
  },
  {
    id: "cur-chron-38",
    topic: "European Format & Rule Shifts",
    prompt: "Order these structural shifts in UEFA club competitions from earliest to latest.",
    difficulty: 4,
    note: "1992 UCL rebrand, 1999 Cup Winners\u2019 Cup ends, 2019 UCL VAR debut, 2024 36-team Swiss league phase.",
    explanation: "The European Cup rebranded to the Champions League in 1992, the Cup Winners\u2019 Cup closed in 1999, VAR debuted in UCL knockouts in 2019, and the 36-team Swiss league phase launched in 2024.",
    events: [
      ["Champions League rebrand launches", 1992, "Introduces the group-stage anthem era"],
      ["Final Cup Winners\u2019 Cup played", 1999, "Lazio beat Mallorca 2\u20131 before merger"],
      ["VAR debuts in UCL knockouts", 2019, "Introduced in the Round of 16"],
      ["36-club Swiss league phase starts", 2024, "Expands UCL to 8 league-phase matches"]
    ]
  },
  // ==========================================
  // 4. TOP EUROPEAN LEAGUES (10)
  // ==========================================
  {
    id: "cur-chron-39",
    topic: "La Liga Outsider Triumphs",
    prompt: "Order these landmark non-Clasico La Liga title wins from earliest to latest.",
    difficulty: 3,
    note: "Atletico 1996, Deportivo 2000, Valencia 2004, Atletico 2021.",
    explanation: "Atletico won the Doblete in 1996, Super Depor shocked Spain in 2000, Rafa Benitez\u2019s Valencia won a second title in 2004, and Luis Suarez fired Atletico to the crown in 2021.",
    events: [
      ["Atletico win La Liga Doblete", 1996, "Radomir Antic\u2019s side win league and cup"],
      ["Deportivo win only La Liga title", 2e3, "Roy Makaay leads Super Depor"],
      ["Benitez\u2019s Valencia win La Liga", 2004, "Add UEFA Cup double five points clear"],
      ["Suarez fires Atletico to La Liga", 2021, "Final-day winner at Valladolid"]
    ]
  },
  {
    id: "cur-chron-40",
    topic: "Serie A Drought Breakers",
    prompt: "Order these unforgettable Scudetto breakthroughs from earliest to latest.",
    difficulty: 3,
    note: "Napoli 1987, Sampdoria 1991, Roma 2001, Napoli 2023.",
    explanation: "Maradona delivered Napoli\u2019s first Scudetto in 1987, Vialli and Mancini powered Sampdoria in 1991, Capello\u2019s Roma triumphed in 2001, and Spalletti\u2019s Napoli ended a 33-year wait in 2023.",
    events: [
      ["Maradona wins first Napoli Scudetto", 1987, "Also adds the Coppa Italia double"],
      ["Sampdoria win sole Scudetto", 1991, "Led by Roberto Mancini and Gianluca Vialli"],
      ["Roma win Scudetto under Capello", 2001, "Totti and Batistuta seal 3\u20131 finale vs Parma"],
      ["Napoli end 33-year title drought", 2023, "Osimhen and Kvaratskhelia claim third crown"]
    ]
  },
  {
    id: "cur-chron-41",
    topic: "Bundesliga Shocks & Imperiums",
    prompt: "Order these dramatic Bundesliga title stories from earliest to latest.",
    difficulty: 3,
    note: "Kaiserslautern 1998, Wolfsburg 2009, Leverkusen 2024, Bayern Kane 2025.",
    explanation: "Promoted Kaiserslautern stunned Germany in 1998, Grafite and Dzeko fired Wolfsburg in 2009, Xabi Alonso\u2019s Leverkusen went unbeaten in 2024, and Harry Kane lifted his first major trophy with Bayern in 2025.",
    events: [
      ["Promoted Kaiserslautern win league", 1998, "Led by coach Otto Rehhagel"],
      ["Wolfsburg win maiden Bundesliga", 2009, "Grafite and Dzeko hit 54 league goals"],
      ["Leverkusen win unbeaten Bundesliga", 2024, "Ends Bayern Munich\u2019s 11-year streak"],
      ["Harry Kane wins first major trophy", 2025, "Kompany\u2019s Bayern reclaim the Meisterschale"]
    ]
  },
  {
    id: "cur-chron-42",
    topic: "Ligue 1 Before & Beyond PSG",
    prompt: "Order these non-PSG French Ligue 1 championship seasons from earliest to latest.",
    difficulty: 3,
    note: "Lyon 2002 (first of 7), Montpellier 2012, Monaco 2017, Lille 2021.",
    explanation: "Lyon won their first title in 2002, Olivier Giroud fired Montpellier in 2012, teenage Mbappe powered Monaco in 2017, and Lille pipped PSG by a single point in 2021.",
    events: [
      ["Lyon win first Ligue 1 title", 2002, "Start of seven consecutive French crowns"],
      ["Montpellier shock PSG for title", 2012, "Olivier Giroud finishes joint top scorer"],
      ["Mbappe powers Monaco to Ligue 1", 2017, "Scoring 107 league goals under Jardim"],
      ["Lille pip PSG to Ligue 1", 2021, "Win title by one point under Galtier"]
    ]
  },
  {
    id: "cur-chron-43",
    topic: "Recent Continental League Shifts",
    prompt: "Order these recent European domestic campaigns (2022\u20132026) from earliest to latest.",
    difficulty: 2,
    note: "AC Milan 2022, Barcelona 2023, Napoli 2025, Inter Milan 2026.",
    explanation: "AC Milan ended an 11-year wait in 2022, Xavi\u2019s Barcelona won La Liga in 2023, Antonio Conte\u2019s Napoli won Serie A in 2025, and Inter Milan won the 2025\u201326 Scudetto.",
    events: [
      ["AC Milan win Scudetto under Pioli", 2022, "Ended an 11-year league wait"],
      ["Xavi\u2019s Barcelona win La Liga", 2023, "Conceded just 20 league goals all season"],
      ["Conte\u2019s Napoli win fourth Scudetto", 2025, "Edged Inter Milan in dramatic run-in"],
      ["Inter Milan lift the Scudetto", 2026, "Lautaro finishes Capocannoniere with cup double"]
    ]
  },
  {
    id: "cur-chron-44",
    topic: "Historic Spanish & Italian Cup Finals",
    prompt: "Order these memorable Spanish and Italian domestic cup triumphs from earliest to latest.",
    difficulty: 4,
    note: "Verified Spanish and Italian cup winners from 2022 through 2026.",
    explanation: "Real Betis won the 2022 Copa del Rey, Athletic Club ended a 40-year wait in 2024, Bologna lifted the Coppa Italia in 2025, and Real Sociedad won the Copa del Rey in 2026.",
    events: [
      ["Real Betis win Copa del Rey", 2022, "Beat Valencia on penalties in Seville"],
      ["Athletic Club end 40-year wait", 2024, "Beat Mallorca on penalties in Copa final"],
      ["Bologna lift the Coppa Italia", 2025, "Dan Ndoye beats AC Milan 1\u20130"],
      ["Real Sociedad win Copa del Rey", 2026, "End six-year wait for the Spanish Cup"]
    ]
  },
  {
    id: "cur-chron-45",
    topic: "German & French Cup Stories",
    prompt: "Order these DFB-Pokal and Coupe de France triumphs from earliest to latest.",
    difficulty: 4,
    note: "Eintracht Frankfurt 2018, Nantes 2022, VfB Stuttgart 2025, RC Lens 2026.",
    explanation: "Frankfurt beat Bayern in 2018, Nantes lifted the Coupe de France in 2022, Stuttgart won the 2025 DFB-Pokal, and RC Lens beat Nice 3\u20131 to win the 2026 Coupe de France.",
    events: [
      ["Frankfurt beat Bayern in Berlin", 2018, "Ante Rebic nets twice in 3\u20131 DFB-Pokal win"],
      ["Nantes win Coupe de France", 2022, "Beat Nice 1\u20130 for first trophy in 21 years"],
      ["Stuttgart lift the DFB-Pokal", 2025, "Beat Arminia Bielefeld 4\u20132"],
      ["RC Lens win Coupe de France", 2026, "Beat Nice 3\u20131 for first major French Cup"]
    ]
  },
  {
    id: "cur-chron-46",
    topic: "Scottish & Dutch Old-Firm Rivalries",
    prompt: "Order these landmark Scottish Premiership and Eredivisie seasons from earliest to latest.",
    difficulty: 4,
    note: "Rangers 1997 (9-in-a-row), AZ Alkmaar 2009, Rangers Invincibles 2021, Feyenoord Slot 2023.",
    explanation: "Rangers sealed 9-in-a-row in 1997, Louis van Gaal\u2019s AZ Alkmaar won the Eredivisie in 2009, Steven Gerrard\u2019s Rangers went unbeaten in 2021, and Arne Slot guided Feyenoord to the title in 2023.",
    events: [
      ["Rangers clinch 9-in-a-row", 1997, "Brian Laudrup scores decider at Tannadice"],
      ["Van Gaal\u2019s AZ win Eredivisie", 2009, "Just their second Dutch top-flight crown"],
      ["Gerrard\u2019s Rangers go unbeaten", 2021, "102-point Scottish Premiership campaign"],
      ["Slot\u2019s Feyenoord win Eredivisie", 2023, "First Dutch title in six years"]
    ]
  },
  {
    id: "cur-chron-47",
    topic: "Portuguese & Turkish Breakthroughs",
    prompt: "Order these Primeira Liga and Super Lig title milestones from earliest to latest.",
    difficulty: 5,
    note: "Boavista 2001, Bursaspor 2010, Sporting CP 2021, Galatasaray Osimhen 2025.",
    explanation: "Boavista won a rare non-Big Three Portuguese crown in 2001, Bursaspor shocked Istanbul\u2019s Big Three in 2010, Ruben Amorim ended Sporting\u2019s 19-year drought in 2021, and Galatasaray claimed their 25th league title in 2025.",
    events: [
      ["Boavista win Primeira Liga", 2001, "Rare champion outside Portugal\u2019s Big Three"],
      ["Bursaspor win Turkish Super Lig", 2010, "First Anatolian champion in 26 years"],
      ["Amorim\u2019s Sporting end 19-year wait", 2021, "Portuguese champions after 32-game streak"],
      ["Galatasaray win 25th Super Lig", 2025, "Earn a fifth star above their crest"]
    ]
  },
  {
    id: "cur-chron-48",
    topic: "La Liga Dynasties & Streaks",
    prompt: "Order these Barcelona and Real Madrid milestone campaigns from earliest to latest.",
    difficulty: 2,
    note: "Cruyff Dream Team 1994, Mourinho 100 pts 2012, Barcelona MSN Treble 2015, Flick Barcelona 2025.",
    explanation: "Cruyff\u2019s Dream Team won a fourth straight title in 1994, Mourinho\u2019s Madrid set a 100-point record in 2012, Luis Enrique\u2019s MSN won the 2015 treble, and Hansi Flick won La Liga in his debut 2025 season.",
    events: [
      ["Cruyff\u2019s Dream Team win four-peat", 1994, "Snatched La Liga on the final day"],
      ["Mourinho\u2019s Madrid hit 100 points", 2012, "121 league goals breaks points record"],
      ["MSN fire Barcelona to treble", 2015, "Beat Juventus 3\u20131 in Berlin UCL final"],
      ["Hansi Flick wins La Liga double", 2025, "Lamine Yamal and Raphinha lead Barca"]
    ]
  },
  // ==========================================
  // 5. ICONIC TRANSFERS & CAREER MOVES (10)
  // ==========================================
  {
    id: "cur-chron-49",
    topic: "20th-Century Blockbuster Moves",
    prompt: "Order these famous 20th-century player transfers from earliest to latest.",
    difficulty: 4,
    note: "Cruyff to Barca 1973, Maradona to Napoli 1984, Baggio to Juve 1990, Cantona to Man Utd 1992.",
    explanation: "Johan Cruyff moved from Ajax to Barcelona in 1973, Diego Maradona joined Napoli in 1984, Roberto Baggio switched to Juventus in 1990, and Eric Cantona signed for Man Utd in 1992.",
    events: [
      ["Cruyff moves to Barcelona", 1973, "Breaks world transfer record from Ajax"],
      ["Maradona joins Napoli", 1984, "Presented to 75,000 fans at San Paolo"],
      ["Baggio transfers to Juventus", 1990, "World-record move from Fiorentina"],
      ["Cantona moves to Man Utd", 1992, "\xA31.2m switch from Leeds United"]
    ]
  },
  {
    id: "cur-chron-50",
    topic: "Early 2000s Superclub Transfers",
    prompt: "Order these headline early-2000s transfers from earliest to latest.",
    difficulty: 3,
    note: "Figo 2000, Ronaldo R9 2002, Ronaldinho 2003, Thierry Henry to Barca 2007.",
    explanation: "Luis Figo stunned Barcelona for Real Madrid in 2000, Ronaldo followed the World Cup by joining Madrid in 2002, Ronaldinho chose Barcelona in 2003, and Thierry Henry left Arsenal in 2007.",
    events: [
      ["Figo moves to Real Madrid", 2e3, "Crosses El Clasico to launch Galactico era"],
      ["Ronaldo joins Real Madrid", 2002, "Arrives from Inter after World Cup triumph"],
      ["Ronaldinho joins Barcelona", 2003, "Signed from PSG ahead of Man Utd"],
      ["Thierry Henry joins Barcelona", 2007, "Leaves Arsenal as all-time top scorer"]
    ]
  },
  {
    id: "cur-chron-51",
    topic: "Premier League Record Signings",
    prompt: "Order these landmark Premier League incoming transfers from earliest to latest.",
    difficulty: 2,
    note: "Shearer to Newcastle 1996, Torres to Chelsea 2011, Van Dijk to Liverpool 2018, Rice to Arsenal 2023.",
    explanation: "Alan Shearer joined hometown Newcastle for \xA315m in 1996, Fernando Torres moved to Chelsea for \xA350m in 2011, Virgil van Dijk signed for Liverpool in January 2018, and Declan Rice joined Arsenal in 2023.",
    events: [
      ["Shearer signs for Newcastle", 1996, "World-record \xA315m move from Blackburn"],
      ["Torres moves to Chelsea", 2011, "British-record \xA350m deadline-day deal"],
      ["Van Dijk signs for Liverpool", 2018, "\xA375m move from Southampton"],
      ["Declan Rice joins Arsenal", 2023, "Club-record \xA3105m deal from West Ham"]
    ]
  },
  {
    id: "cur-chron-52",
    topic: "2010s Supernova Deals",
    prompt: "Order these major 2010s European transfers from earliest to latest.",
    difficulty: 3,
    note: "Aguero to Man City 2011, Suarez to Barca 2014, De Bruyne to Man City 2015, Salah to Liverpool 2017.",
    explanation: "Sergio Aguero joined City in 2011, Luis Suarez joined Barcelona in 2014, Kevin De Bruyne signed from Wolfsburg in 2015, and Mohamed Salah moved from Roma to Liverpool in 2017.",
    events: [
      ["Aguero joins Man City", 2011, "Signed from Atletico Madrid"],
      ["Suarez moves to Barcelona", 2014, "Forms MSN trio with Messi and Neymar"],
      ["De Bruyne joins Man City", 2015, "Signed from VfL Wolfsburg"],
      ["Salah signs for Liverpool", 2017, "Arrives from AS Roma"]
    ]
  },
  {
    id: "cur-chron-53",
    topic: "2020s Marquee Moves",
    prompt: "Order these blockbuster transfers of the 2020s from earliest to latest.",
    difficulty: 1,
    note: "Messi to PSG 2021, Haaland to Man City 2022, Kane to Bayern 2023, Mbappe to Real Madrid 2024.",
    explanation: "Lionel Messi left Barcelona for PSG in 2021, Erling Haaland signed for Man City in 2022, Harry Kane joined Bayern Munich in 2023, and Kylian Mbappe moved to Real Madrid in 2024.",
    events: [
      ["Messi joins PSG", 2021, "Ends 21-year stay at Barcelona"],
      ["Haaland moves to Man City", 2022, "Transfers from Borussia Dortmund"],
      ["Harry Kane joins Bayern Munich", 2023, "Leaves Spurs in Bundesliga-record deal"],
      ["Mbappe moves to Real Madrid", 2024, "Unveiled before 80,000 fans at Bernabeu"]
    ]
  },
  {
    id: "cur-chron-54",
    topic: "2023\u20132025 Summer Headliners",
    prompt: "Order these recent headline player moves from earliest to latest.",
    difficulty: 2,
    note: "Verified headline moves from 2022 through Trent Alexander-Arnold (2025).",
    explanation: "Lewandowski moved to Barcelona in 2022, Jude Bellingham joined Real Madrid in 2023, Julian Alvarez signed for Atletico Madrid in 2024, and Trent Alexander-Arnold left Liverpool for Real Madrid in 2025.",
    events: [
      ["Lewandowski joins Barcelona", 2022, "Leaves Bayern Munich for Camp Nou"],
      ["Bellingham signs for Real Madrid", 2023, "Arrives from Borussia Dortmund"],
      ["Alvarez joins Atletico Madrid", 2024, "Headline \u20AC75m+ move from Man City"],
      ["Alexander-Arnold joins Real Madrid", 2025, "Leaves Liverpool to link up with Bellingham"]
    ]
  },
  {
    id: "cur-chron-55",
    topic: "North & West London Switches",
    prompt: "Order these cross-London player transfers from earliest to latest.",
    difficulty: 3,
    note: "Sol Campbell 2001, Ashley Cole 2006, Petr Cech 2015, Kai Havertz 2023.",
    explanation: "Sol Campbell moved from Spurs to Arsenal in 2001, Ashley Cole joined Chelsea in 2006, Petr Cech switched to Arsenal in 2015, and Kai Havertz moved from Chelsea to Arsenal in 2023.",
    events: [
      ["Sol Campbell crosses to Arsenal", 2001, "Free transfer from Tottenham"],
      ["Ashley Cole moves to Chelsea", 2006, "Deadline-day swap with William Gallas"],
      ["Petr Cech signs for Arsenal", 2015, "Leaves Chelsea after 11 years"],
      ["Kai Havertz joins Arsenal", 2023, "\xA365m switch from Chelsea"]
    ]
  },
  {
    id: "cur-chron-56",
    topic: "Italian Giants Crossings",
    prompt: "Order these famous transfers between AC Milan, Inter Milan, and Juventus from earliest to latest.",
    difficulty: 4,
    note: "Pirlo Juve 2011, Bonucci Milan 2017, Calhanoglu Inter 2021, Modric Milan 2025.",
    explanation: "Andrea Pirlo joined Juventus on a free in 2011, Leonardo Bonucci moved to AC Milan in 2017, Hakan Calhanoglu crossed Milan to Inter in 2021, and Luka Modric joined AC Milan in 2025.",
    events: [
      ["Pirlo moves to Juventus", 2011, "Free transfer from AC Milan"],
      ["Bonucci joins AC Milan", 2017, "Captains Rossoneri for one season"],
      ["Calhanoglu crosses to Inter", 2021, "Free switch from AC Milan"],
      ["Luka Modric signs for AC Milan", 2025, "Leaves Real Madrid after 13 years"]
    ]
  },
  {
    id: "cur-chron-57",
    topic: "Record Goalkeeper Deals",
    prompt: "Order these landmark goalkeeper transfers from earliest to latest.",
    difficulty: 4,
    note: "Buffon Juve 2001, Neuer Bayern 2011, Ederson Man City 2017, Kepa Chelsea 2018.",
    explanation: "Gianluigi Buffon moved to Juventus for \u20AC52m in 2001, Manuel Neuer left Schalke for Bayern in 2011, Ederson joined Man City in 2017, and Kepa Arrizabalaga became the costliest keeper ever at Chelsea in 2018.",
    events: [
      ["Buffon joins Juventus for \u20AC52m", 2001, "Record keeper fee from Parma for 17 years"],
      ["Neuer signs for Bayern Munich", 2011, "Moves from boyhood Schalke 04"],
      ["Ederson joins Man City", 2017, "Arrives from Benfica"],
      ["Kepa joins Chelsea for \u20AC80m", 2018, "World-record goalkeeper clause"]
    ]
  },
  {
    id: "cur-chron-58",
    topic: "South American Prodigy Exports",
    prompt: "Order these high-profile Brazilian and Argentine teenage arrivals in Europe from earliest to latest.",
    difficulty: 3,
    note: "Neymar Barca 2013, Vinicius Madrid 2018, Endrick Madrid 2024, Estevao Chelsea 2025.",
    explanation: "Neymar joined Barcelona in 2013, Vinicius Junior arrived at Real Madrid in 2018, Endrick joined Real Madrid upon turning 18 in 2024, and Estevao Willian moved from Palmeiras to Chelsea in 2025.",
    events: [
      ["Neymar joins Barcelona", 2013, "Arrives from Santos"],
      ["Vinicius Jr joins Real Madrid", 2018, "Moves from Flamengo at age 18"],
      ["Endrick moves to Real Madrid", 2024, "Arrives from Palmeiras"],
      ["Estevao joins Chelsea", 2025, "Moves from Palmeiras after Club World Cup"]
    ]
  }
];

// src/data/chronologyBankPart2.ts
var CHRONOLOGY_ENTRIES_PART_2 = [
  // ==========================================
  // 6. MANAGERIAL APPOINTMENTS & REIGNS (10)
  // ==========================================
  {
    id: "cur-chron-59",
    topic: "British Managerial Legends",
    prompt: "Order these iconic British managerial appointments from earliest to latest.",
    difficulty: 4,
    note: "Busby Man Utd (1945), Shankly Liverpool (1959), Clough Forest (1975), Robson England (1982).",
    explanation: "Matt Busby took over Manchester United in 1945, Bill Shankly arrived at Liverpool in 1959, Brian Clough took charge of Nottingham Forest in 1975, and Bobby Robson became England manager in 1982.",
    events: [
      ["Matt Busby takes over Man Utd", 1945, "Rebuilds the club with the Busby Babes"],
      ["Bill Shankly joins Liverpool", 1959, "Takes over in the Second Division"],
      ["Brian Clough joins Forest", 1975, "Leads club to back-to-back European Cups"],
      ["Bobby Robson takes England job", 1982, "Later guides Three Lions to World Cup semis"]
    ]
  },
  {
    id: "cur-chron-60",
    topic: "Tactical Innovators in the Dugout",
    prompt: "Order these transformative European club coaching appointments from earliest to latest.",
    difficulty: 4,
    note: "Sacchi Milan (1987), Cruyff Barca (1988), Lippi Juve (1994), Ancelotti Milan (2001).",
    explanation: "Arrigo Sacchi joined AC Milan in 1987, Johan Cruyff took over Barcelona in 1988, Marcello Lippi joined Juventus in 1994, and Carlo Ancelotti took charge of AC Milan in 2001.",
    events: [
      ["Arrigo Sacchi joins AC Milan", 1987, "Hired from Parma to build pressing dynasty"],
      ["Johan Cruyff coaches Barcelona", 1988, "Assembles the Dream Team"],
      ["Marcello Lippi joins Juventus", 1994, "Wins three Scudetti and a Champions League"],
      ["Carlo Ancelotti coaches AC Milan", 2001, "Lifts two Champions League trophies"]
    ]
  },
  {
    id: "cur-chron-61",
    topic: "Modern Dugout Revolutions",
    prompt: "Order these 21st-century European coaching hires from earliest to latest.",
    difficulty: 2,
    note: "Klopp Dortmund (2008), Simeone Atletico (2011), Guardiola Bayern (2013), Conte Chelsea (2016).",
    explanation: "Jurgen Klopp joined Dortmund in 2008, Diego Simeone arrived at Atletico Madrid in 2011, Pep Guardiola took charge of Bayern Munich in 2013, and Antonio Conte joined Chelsea in 2016.",
    events: [
      ["Jurgen Klopp joins Dortmund", 2008, "Wins back-to-back Bundesliga titles"],
      ["Diego Simeone joins Atletico", 2011, "Begins longest active top-tier tenure in Spain"],
      ["Guardiola takes Bayern Munich job", 2013, "Succeeds treble-winner Jupp Heynckes"],
      ["Antonio Conte joins Chelsea", 2016, "Wins Premier League with back-three system"]
    ]
  },
  {
    id: "cur-chron-62",
    topic: "2020s High-Profile Coaching Moves",
    prompt: "Order these recent managerial appointments (2021\u20132026) from earliest to latest.",
    difficulty: 2,
    note: "Tuchel Chelsea (2021), Xabi Alonso Leverkusen (2022), Hansi Flick Barca (2024), Carlo Ancelotti Brazil (2025).",
    explanation: "Thomas Tuchel joined Chelsea in 2021, Xabi Alonso took over Bayer Leverkusen in 2022, Hansi Flick became Barcelona boss in 2024, and Carlo Ancelotti took charge of Brazil in 2025.",
    events: [
      ["Tuchel takes Chelsea job", 2021, "Wins the Champions League four months later"],
      ["Alonso appointed at Leverkusen", 2022, "Turns club into unbeaten German champions"],
      ["Hansi Flick joins Barcelona", 2024, "Wins domestic double in debut season"],
      ["Ancelotti takes Brazil job", 2025, "Steps into international management"]
    ]
  },
  {
    id: "cur-chron-63",
    topic: "England Touchline Eras",
    prompt: "Order these England men\u2019s national team managers by the year they took charge, earliest to latest.",
    difficulty: 3,
    note: "Venables (1994), Eriksson (2001), Southgate (2016), Tuchel (2025).",
    explanation: "Terry Venables took charge in 1994, Sven-Goran Eriksson became England\u2019s first foreign boss in 2001, Gareth Southgate stepped up in 2016, and Thomas Tuchel started in January 2025.",
    events: [
      ["Terry Venables manages England", 1994, "Leads hosts to European Championship semis"],
      ["Eriksson takes England job", 2001, "England\u2019s first overseas men\u2019s coach"],
      ["Gareth Southgate takes England job", 2016, "Reaches World Cup semi and two Euro finals"],
      ["Thomas Tuchel starts England job", 2025, "Leads England to World Cup semi-finals"]
    ]
  },
  {
    id: "cur-chron-64",
    topic: "Xabi Alonso & Mikel Arteta Parallels",
    prompt: "Order these coaching milestones from Xabi Alonso and Mikel Arteta from earliest to latest.",
    difficulty: 3,
    note: "Arteta Arsenal (2019), Arteta FA Cup (2020), Alonso unbeaten Bundesliga (2024), Alonso Chelsea (2026).",
    explanation: "Mikel Arteta took over Arsenal in December 2019 and won the FA Cup in 2020; Xabi Alonso won the unbeaten Bundesliga in 2024 and later took charge of Chelsea in 2026.",
    events: [
      ["Mikel Arteta joins Arsenal", 2019, "Appointed in December following Unai Emery"],
      ["Arteta\u2019s Arsenal win FA Cup", 2020, "Beat Chelsea 2\u20131 at Wembley"],
      ["Alonso\u2019s Leverkusen go unbeaten", 2024, "Club\u2019s first-ever Bundesliga crown"],
      ["Xabi Alonso joins Chelsea", 2026, "Takes over as head coach at Stamford Bridge"]
    ]
  },
  {
    id: "cur-chron-65",
    topic: "International Dugout Glory",
    prompt: "Order these major international coaching appointments from earliest to latest.",
    difficulty: 4,
    note: "Rehhagel Greece (2001), Del Bosque Spain (2008), Deschamps France (2012), Scaloni Argentina (2018).",
    explanation: "Otto Rehhagel took over Greece in 2001, Vicente del Bosque succeeded Aragones at Spain in 2008, Didier Deschamps took over France in 2012, and Lionel Scaloni stepped up for Argentina in 2018.",
    events: [
      ["Otto Rehhagel coaches Greece", 2001, "Engineers historic European Championship upset"],
      ["Del Bosque takes Spain job", 2008, "Wins World Cup and retains European crown"],
      ["Didier Deschamps coaches France", 2012, "Wins World Cup as both captain and manager"],
      ["Lionel Scaloni coaches Argentina", 2018, "Wins Copa America twice and World Cup"]
    ]
  },
  {
    id: "cur-chron-66",
    topic: "Manchester City Dugout Timeline",
    prompt: "Order these Manchester City managerial appointments from earliest to latest.",
    difficulty: 3,
    note: "Keegan (2001), Mancini (2009), Pellegrini (2013), Guardiola (2016).",
    explanation: "Kevin Keegan took charge in 2001, Roberto Mancini arrived in December 2009, Manuel Pellegrini took over in 2013, and Pep Guardiola arrived in 2016.",
    events: [
      ["Kevin Keegan joins Man City", 2001, "Wins promotion back to the Premier League"],
      ["Roberto Mancini joins Man City", 2009, "Ends trophy wait and wins first PL title"],
      ["Manuel Pellegrini joins Man City", 2013, "Wins debut-season PL and League Cup double"],
      ["Pep Guardiola joins Man City", 2016, "Builds six-title dynasty and historic Treble"]
    ]
  },
  {
    id: "cur-chron-67",
    topic: "Real Madrid Bench Carousel",
    prompt: "Order these Real Madrid head coaching appointments from earliest to latest.",
    difficulty: 3,
    note: "Mourinho (2010), Ancelotti first spell (2013), Zidane first spell (2016), Xabi Alonso (2025).",
    explanation: "Jose Mourinho arrived at the Bernabeu in 2010, Carlo Ancelotti began his first spell in 2013, Zinedine Zidane stepped up in January 2016, and Xabi Alonso took charge in 2025.",
    events: [
      ["Jose Mourinho joins Real Madrid", 2010, "Ends Barcelona\u2019s La Liga streak with 100 pts"],
      ["Ancelotti starts first Madrid spell", 2013, "Delivers La Decima in Lisbon"],
      ["Zidane takes Real Madrid job", 2016, "Wins three consecutive Champions Leagues"],
      ["Xabi Alonso coaches Real Madrid", 2025, "Succeeds Carlo Ancelotti"]
    ]
  },
  {
    id: "cur-chron-68",
    topic: "Luis Enrique Coaching Arc",
    prompt: "Order these milestones in Luis Enrique\u2019s coaching career from earliest to latest.",
    difficulty: 3,
    note: "Roma (2011), Barcelona (2014), Spain (2018), PSG first UCL (2025).",
    explanation: "Luis Enrique coached AS Roma in 2011, returned to Barcelona in 2014, took charge of Spain in 2018, and guided PSG to their maiden Champions League title in 2025.",
    events: [
      ["Luis Enrique coaches AS Roma", 2011, "Moves from Barcelona B to Serie A"],
      ["Barcelona hire Luis Enrique", 2014, "Wins the continental treble in debut year"],
      ["Luis Enrique coaches Spain", 2018, "Leads La Roja to European semi-finals"],
      ["Luis Enrique wins UCL with PSG", 2025, "Wins back-to-back titles starting in Munich"]
    ]
  },
  // ==========================================
  // 7. INDIVIDUAL AWARDS & SCORING RECORDS (10)
  // ==========================================
  {
    id: "cur-chron-69",
    topic: "Classic Ballon d\u2019Or Era",
    prompt: "Order these classic Ballon d\u2019Or breakthroughs from earliest to latest.",
    difficulty: 4,
    note: "Matthews (1956), Yashin (1963), Cruyff first (1971), Platini first (1983).",
    explanation: "Stanley Matthews won the inaugural Ballon d\u2019Or in 1956, Lev Yashin became the sole goalkeeper winner in 1963, Johan Cruyff won his first in 1971, and Michel Platini began his three-peat in 1983.",
    events: [
      ["Matthews wins first Ballon d\u2019Or", 1956, "Edges Alfredo Di Stefano at age 41"],
      ["Lev Yashin wins Ballon d\u2019Or", 1963, "Only goalkeeper ever to win the award"],
      ["Johan Cruyff wins first Ballon d\u2019Or", 1971, "After Ajax lift European Cup at Wembley"],
      ["Platini wins first Ballon d\u2019Or", 1983, "Starts three-year winning streak"]
    ]
  },
  {
    id: "cur-chron-70",
    topic: "2020s Ballon d\u2019Or Roll",
    prompt: "Order these 2020s Ballon d\u2019Or winners from earliest to latest.",
    difficulty: 1,
    note: "Benzema (2022), Rodri (2024), Dembele (2025), Kane (2026).",
    explanation: "Karim Benzema won in 2022, Rodri won in 2024, Ousmane Dembele won after PSG\u2019s 2025 UCL triumph, and Harry Kane claimed his first Ballon d\u2019Or in 2026.",
    events: [
      ["Benzema wins Ballon d\u2019Or", 2022, "After Madrid\u2019s La Liga and UCL double"],
      ["Rodri wins Ballon d\u2019Or", 2024, "First Man City player to win the award"],
      ["Dembele wins Ballon d\u2019Or", 2025, "Spearheads PSG\u2019s treble-winning campaign"],
      ["Harry Kane wins Ballon d\u2019Or", 2026, "First English winner since Michael Owen"]
    ]
  },
  {
    id: "cur-chron-71",
    topic: "European Golden Boy Timeline",
    prompt: "Order these European Golden Boy award winners from earliest to latest.",
    difficulty: 2,
    note: "Rooney (2004), Pogba (2013), Bellingham (2023), Cubarsi (2026).",
    explanation: "Wayne Rooney won in 2004, Paul Pogba won at Juventus in 2013, Jude Bellingham won in 2023, and Barcelona defender Pau Cubarsi won the 2026 Golden Boy.",
    events: [
      ["Wayne Rooney wins Golden Boy", 2004, "After breakout Euros and Man Utd move"],
      ["Paul Pogba wins Golden Boy", 2013, "After starring at Juventus and U20 World Cup"],
      ["Jude Bellingham wins Golden Boy", 2023, "Follows Barcelona pair Pedri and Gavi"],
      ["Pau Cubarsi wins Golden Boy", 2026, "Succeeds previous winner Desire Doue"]
    ]
  },
  {
    id: "cur-chron-72",
    topic: "FIFA Puskas Wonder Goals",
    prompt: "Order these FIFA Puskas Award (Goal of the Year) winners from earliest to latest.",
    difficulty: 3,
    note: "Cristiano Ronaldo (2009), Zlatan Ibrahimovic (2013), Son Heung-min (2020), Alejandro Garnacho (2024).",
    explanation: "Cristiano Ronaldo won the inaugural award in 2009, Zlatan won in 2013 for his overhead kick vs England, Son won in 2020 for his solo sprint vs Burnley, and Garnacho won in 2024.",
    events: [
      ["Ronaldo wins first Puskas Award", 2009, "40-yard strike at Porto"],
      ["Zlatan\u2019s bicycle kick wins Puskas", 2013, "30-yard overhead vs England in Stockholm"],
      ["Son\u2019s solo run vs Burnley wins", 2020, "Box-to-box dribble at Spurs Stadium"],
      ["Garnacho\u2019s overhead wins Puskas", 2024, "Acrobatic strike at Goodison Park"]
    ]
  },
  {
    id: "cur-chron-73",
    topic: "Yashin Trophy Goalkeepers",
    prompt: "Order these Yashin Trophy (World\u2019s Best Goalkeeper) winners from earliest to latest.",
    difficulty: 3,
    note: "Alisson (2019), Courtois (2022), Martinez (2023), Unai Simon (2026).",
    explanation: "Alisson Becker won the inaugural Yashin Trophy in 2019, Thibaut Courtois won in 2022, Emiliano Martinez won his first in 2023, and Spain\u2019s World Cup keeper Unai Simon won in 2026.",
    events: [
      ["Alisson wins first Yashin Trophy", 2019, "After UCL and Copa America triumphs"],
      ["Courtois wins Yashin Trophy", 2022, "Nine saves in Paris UCL final"],
      ["Emiliano Martinez wins Yashin", 2023, "Recognised for Argentina\u2019s Qatar triumph"],
      ["Unai Simon wins Yashin Trophy", 2026, "Following Spain\u2019s World Cup triumph"]
    ]
  },
  {
    id: "cur-chron-74",
    topic: "All-Time Goal Records Shattered",
    prompt: "Order these historic goalscoring records from earliest to latest.",
    difficulty: 3,
    note: "Fontaine 13 goals (1958), Shearer 260 PL (2006), Klose 16 WC goals (2014), Mbappe 22 WC goals (2026).",
    explanation: "Just Fontaine scored 13 in 1958, Alan Shearer retired on 260 PL goals in 2006, Miroslav Klose reached 16 World Cup goals in 2014, and Kylian Mbappe hit 22 World Cup goals in 2026.",
    events: [
      ["Fontaine hits 13 World Cup goals", 1958, "Single-tournament record in Sweden"],
      ["Shearer retires on 260 PL goals", 2006, "All-time Premier League goal record"],
      ["Klose hits 16 World Cup goals", 2014, "Strikes in Germany\u2019s 7\u20131 win over Brazil"],
      ["Mbappe hits 22 World Cup goals", 2026, "Breaks all-time World Cup scoring mark"]
    ]
  },
  {
    id: "cur-chron-75",
    topic: "PFA Players\u2019 Player of the Year",
    prompt: "Order these Premier League PFA Players\u2019 Player of the Year wins from earliest to latest.",
    difficulty: 3,
    note: "Cantona (1994), Bale first (2011), De Bruyne first (2020), Bruno Fernandes (2026).",
    explanation: "Eric Cantona won in 1994, Gareth Bale won his first in 2011, Kevin De Bruyne won his first in 2020, and Bruno Fernandes won the 2025\u201326 PFA award.",
    events: [
      ["Cantona wins PFA Player of Year", 1994, "Drives Man Utd to their first Double"],
      ["Bale wins first PFA Player award", 2011, "After starring in Spurs\u2019 UCL debut"],
      ["De Bruyne wins first PFA award", 2020, "Equalled Henry\u2019s 20-assist record"],
      ["Bruno Fernandes wins PFA award", 2026, "Succeeds previous winner Mohamed Salah"]
    ]
  },
  {
    id: "cur-chron-76",
    topic: "European Golden Shoe Winners",
    prompt: "Order these European Golden Shoe (top league scorer) seasons from earliest to latest.",
    difficulty: 4,
    note: "Eusebio (1968), Henrik Larsson (2001), Messi 50-goal season (2012), Haaland first (2023).",
    explanation: "Eusebio won the inaugural European Golden Shoe in 1968, Henrik Larsson won with Celtic in 2001, Lionel Messi hit 50 league goals in 2012, and Erling Haaland won his first in 2023.",
    events: [
      ["Eusebio wins first Golden Shoe", 1968, "42 league goals for Benfica"],
      ["Larsson wins Golden Shoe at Celtic", 2001, "35 Scottish league goals"],
      ["Messi hits 50 La Liga goals", 2012, "Part of 73-goal club season"],
      ["Haaland wins first Golden Shoe", 2023, "36 PL goals for treble winners"]
    ]
  },
  {
    id: "cur-chron-77",
    topic: "Century & 900-Goal Milestones",
    prompt: "Order these iconic career goal milestones from earliest to latest.",
    difficulty: 3,
    note: "Muller 85 in a year (1972), Messi 91 in a year (2012), Ronaldo 800th goal (2021), Ronaldo 900th goal (2024).",
    explanation: "Gerd Muller scored 85 goals in 1972, Lionel Messi shattered that with 91 in 2012, Cristiano Ronaldo reached 800 official goals in 2021, and Ronaldo hit 900 vs Croatia in 2024.",
    events: [
      ["Gerd Muller hits 85 goals in year", 1972, "Record stood for four decades"],
      ["Messi scores 91 goals in a year", 2012, "79 for Barcelona, 12 for Argentina"],
      ["Ronaldo hits 800th career goal", 2021, "Scores twice for Man Utd vs Arsenal"],
      ["Ronaldo nets 900th career goal", 2024, "Volleys home for Portugal vs Croatia"]
    ]
  },
  {
    id: "cur-chron-78",
    topic: "Kopa Trophy & Young Stars",
    prompt: "Order these Kopa Trophy (World\u2019s Best U21 Player) triumphs from earliest to latest.",
    difficulty: 3,
    note: "Mbappe (2018), De Ligt (2019), Bellingham (2023), Yamal three-peat start (2024).",
    explanation: "Kylian Mbappe won the inaugural Kopa Trophy in 2018, Matthijs de Ligt won in 2019, Jude Bellingham won in 2023, and Lamine Yamal won the first of his Kopa Trophies in 2024.",
    events: [
      ["Mbappe wins first Kopa Trophy", 2018, "Wins at age 19 after World Cup triumph"],
      ["Matthijs de Ligt wins Kopa Trophy", 2019, "After Ajax\u2019s Champions League run"],
      ["Jude Bellingham wins Kopa Trophy", 2023, "Completes Golden Boy and Kopa double"],
      ["Lamine Yamal wins first Kopa", 2024, "Goes on to win the trophy three years running"]
    ]
  },
  // ==========================================
  // 8. SINGLE-PLAYER CAREER ARCS (10)
  // ==========================================
  {
    id: "cur-chron-79",
    topic: "Cristiano Ronaldo\u2019s Career Path",
    prompt: "Order these milestones in Cristiano Ronaldo\u2019s career from earliest to latest.",
    difficulty: 1,
    note: "Sporting debut (2002), Man Utd arrival (2003), Juventus arrival (2018), Al-Nassr debut (2023).",
    explanation: "Ronaldo made his Sporting CP senior debut in 2002, joined Manchester United in 2003, transferred to Juventus in 2018, and joined Al-Nassr in early 2023.",
    events: [
      ["Ronaldo debuts for Sporting CP", 2002, "Scores twice vs Moreirense as teenager"],
      ["Ronaldo signs for Man Utd", 2003, "Takes the iconic #7 shirt"],
      ["Ronaldo moves to Juventus", 2018, "\u20AC100m+ transfer from Real Madrid"],
      ["Ronaldo debuts for Al-Nassr", 2023, "Begins Saudi Pro League chapter"]
    ]
  },
  {
    id: "cur-chron-80",
    topic: "Lionel Messi\u2019s Career Arc",
    prompt: "Order these Lionel Messi career landmarks from earliest to latest.",
    difficulty: 1,
    note: "Barca debut (2004), first Ballon d\u2019Or (2009), World Cup lift (2022), Inter Miami debut (2023).",
    explanation: "Messi debuted for Barcelona in 2004, won his first Ballon d\u2019Or in 2009, lifted the FIFA World Cup in 2022, and debuted for Inter Miami in 2023.",
    events: [
      ["Messi debuts for Barcelona", 2004, "Comes on for Deco vs Espanyol at 17"],
      ["Messi wins first Ballon d\u2019Or", 2009, "After Barcelona\u2019s historic treble"],
      ["Messi wins World Cup in Qatar", 2022, "Captains Argentina to third star"],
      ["Messi debuts for Inter Miami", 2023, "94th-minute free-kick winner"]
    ]
  },
  {
    id: "cur-chron-81",
    topic: "Zlatan Ibrahimovic\u2019s Journey",
    prompt: "Order these clubs Zlatan Ibrahimovic joined from earliest to latest.",
    difficulty: 2,
    note: "Malmo debut (1999), Ajax (2001), PSG (2012), LA Galaxy (2018).",
    explanation: "Zlatan debuted for Malmo FF in 1999, moved to Ajax in 2001, signed for PSG in 2012, and joined LA Galaxy in 2018.",
    events: [
      ["Zlatan debuts for Malmo FF", 1999, "Breaks through in Swedish Allsvenskan"],
      ["Zlatan moves to Ajax", 2001, "Wins two Eredivisie titles"],
      ["Zlatan signs for PSG", 2012, "Arrives from AC Milan"],
      ["Zlatan joins LA Galaxy", 2018, "Hits 40-yard volley on MLS debut"]
    ]
  },
  {
    id: "cur-chron-82",
    topic: "David Beckham\u2019s Club Stops",
    prompt: "Order these landmarks in David Beckham\u2019s playing career from earliest to latest.",
    difficulty: 2,
    note: "Man Utd PL debut (1995), Real Madrid (2003), LA Galaxy (2007), PSG farewell (2013).",
    explanation: "Beckham made his Premier League debut in 1995, joined Real Madrid in 2003, moved to LA Galaxy in 2007, and retired after winning Ligue 1 with PSG in 2013.",
    events: [
      ["Beckham makes Man Utd PL debut", 1995, "Graduates from famed Old Trafford youth side"],
      ["Beckham joins Real Madrid", 2003, "Wears #23 alongside Zidane and Ronaldo"],
      ["Beckham moves to LA Galaxy", 2007, "Landmark MLS Designated Player move"],
      ["Beckham retires at PSG", 2013, "Finishes as Ligue 1 champion"]
    ]
  },
  {
    id: "cur-chron-83",
    topic: "Luka Modric\u2019s Longevity",
    prompt: "Order these Luka Modric career milestones from earliest to latest.",
    difficulty: 2,
    note: "Tottenham (2008), Real Madrid (2012), Ballon d\u2019Or (2018), AC Milan (2025).",
    explanation: "Modric joined Tottenham in 2008, moved to Real Madrid in 2012, won the Ballon d\u2019Or in 2018, and joined AC Milan in 2025.",
    events: [
      ["Modric joins Tottenham", 2008, "Arrives from Dinamo Zagreb"],
      ["Modric moves to Real Madrid", 2012, "Signed under Jose Mourinho"],
      ["Modric wins the Ballon d\u2019Or", 2018, "Captained Croatia to World Cup final"],
      ["Modric joins AC Milan", 2025, "Plays on into his 40s at San Siro"]
    ]
  },
  {
    id: "cur-chron-84",
    topic: "Thierry Henry\u2019s Playing Trail",
    prompt: "Order these clubs where Thierry Henry played from earliest to latest.",
    difficulty: 2,
    note: "Monaco debut (1994), Arsenal (1999), Barcelona (2007), New York Red Bulls (2010).",
    explanation: "Henry debuted for Monaco in 1994, joined Arsenal in 1999, moved to Barcelona in 2007, and signed for New York Red Bulls in 2010.",
    events: [
      ["Henry debuts for AS Monaco", 1994, "Plays under Arsene Wenger"],
      ["Henry signs for Arsenal", 1999, "Converted from winger into #14 icon"],
      ["Henry moves to Barcelona", 2007, "Completes historic continental treble"],
      ["Henry joins NY Red Bulls", 2010, "Moves to MLS before brief Arsenal loan"]
    ]
  },
  {
    id: "cur-chron-85",
    topic: "Mohamed Salah\u2019s Rise",
    prompt: "Order these clubs in Mohamed Salah\u2019s European career from earliest to latest.",
    difficulty: 3,
    note: "Basel (2012), Chelsea (2014), Fiorentina/Roma start (2015), Liverpool arrival (2017).",
    explanation: "Salah moved to FC Basel in 2012, joined Chelsea in January 2014, revitalized his career in Serie A in 2015, and signed for Liverpool in 2017.",
    events: [
      ["Salah signs for FC Basel", 2012, "Moves from Al Mokawloon in Egypt"],
      ["Salah transfers to Chelsea", 2014, "January move after catching Europe\u2019s eye"],
      ["Salah moves to Serie A", 2015, "Explodes at Fiorentina and AS Roma"],
      ["Salah signs for Liverpool", 2017, "Wins four Premier League Golden Boots"]
    ]
  },
  {
    id: "cur-chron-86",
    topic: "Robert Lewandowski\u2019s Ladder",
    prompt: "Order these clubs Robert Lewandowski joined from earliest to latest.",
    difficulty: 3,
    note: "Lech Poznan (2008), Borussia Dortmund (2010), Bayern Munich (2014), Barcelona (2022).",
    explanation: "Lewandowski joined Lech Poznan in 2008, signed for Borussia Dortmund in 2010, joined Bayern Munich in 2014, and moved to Barcelona in 2022.",
    events: [
      ["Lewandowski joins Lech Poznan", 2008, "Fires them to Polish league crown"],
      ["Lewandowski joins Dortmund", 2010, "Stars under Jurgen Klopp"],
      ["Lewandowski moves to Bayern", 2014, "Free transfer from Dortmund rivals"],
      ["Lewandowski joins Barcelona", 2022, "Wins two La Liga titles in Catalonia"]
    ]
  },
  {
    id: "cur-chron-87",
    topic: "Kylian Mbappe\u2019s Ascent",
    prompt: "Order these Kylian Mbappe milestones from earliest to latest.",
    difficulty: 2,
    note: "Monaco debut (2015), PSG arrival (2017), Real Madrid move (2024), 22 WC goals (2026).",
    explanation: "Mbappe debuted for Monaco at 16 in 2015, joined PSG in 2017, transferred to Real Madrid in 2024, and broke the all-time World Cup scoring record in 2026.",
    events: [
      ["Mbappe debuts for Monaco at 16", 2015, "Breaks Henry\u2019s club age record"],
      ["Mbappe moves to PSG", 2017, "\u20AC180m deal makes him PSG\u2019s top scorer"],
      ["Mbappe joins Real Madrid", 2024, "Free transfer after seven years in Paris"],
      ["Mbappe hits 22 World Cup goals", 2026, "10 goals wins Golden Boot and record"]
    ]
  },
  {
    id: "cur-chron-88",
    topic: "Harry Kane\u2019s Milestones",
    prompt: "Order these milestones in Harry Kane\u2019s career from earliest to latest.",
    difficulty: 2,
    note: "Leicester loan (2013), first PL Golden Boot (2016), Bayern Munich move (2023), Ballon d\u2019Or (2026).",
    explanation: "Kane spent a Championship loan spell at Leicester in 2013, won his first Premier League Golden Boot in 2016, joined Bayern Munich in 2023, and won the Ballon d\u2019Or in 2026.",
    events: [
      ["Kane loaned to Leicester City", 2013, "Early EFL Championship spell alongside Vardy"],
      ["Kane wins first PL Golden Boot", 2016, "Scores 25 league goals for Spurs"],
      ["Kane transfers to Bayern Munich", 2023, "Leaves Spurs as club record scorer"],
      ["Kane lifts the Ballon d\u2019Or", 2026, "First Englishman since Michael Owen"]
    ]
  },
  // ==========================================
  // 9. RULES, STADIUMS & CLUB BIRTHS (10)
  // ==========================================
  {
    id: "cur-chron-89",
    topic: "Laws of the Game Evolution",
    prompt: "Order these landmark IFAB rule changes from earliest to latest.",
    difficulty: 3,
    note: "Red/yellow cards WC (1970), 3 pts win England (1981), back-pass rule (1992), 5 subs permanent (2022).",
    explanation: "Red and yellow cards debuted at Mexico 1970, England introduced three points for a win in 1981, the back-pass rule arrived in 1992, and five substitutions became permanent in 2022.",
    events: [
      ["Red & yellow cards debut at WC", 1970, "Inspired by Ken Aston\u2019s traffic-light idea"],
      ["England adopts 3 pts for a win", 1981, "Championed by Jimmy Hill"],
      ["Back-pass rule bans handling", 1992, "Transforms modern build-up play"],
      ["Five subs adopted permanently", 2022, "IFAB locks in pandemic-era expansion"]
    ]
  },
  {
    id: "cur-chron-90",
    topic: "Football Technology Rollout",
    prompt: "Order these major match-officiating technologies from earliest to latest.",
    difficulty: 3,
    note: "Vanishing spray WC (2014), VAR at World Cup (2018), UEFA away goals scrapped (2021), Semi-automated offside WC (2022).",
    explanation: "Vanishing spray and goal-line tech debuted at Brazil 2014, VAR launched at Russia 2018, UEFA abolished away goals in 2021, and semi-automated offside debuted at Qatar 2022.",
    events: [
      ["Goal-line tech debuts at WC", 2014, "Used alongside vanishing spray in Brazil"],
      ["VAR debuts at FIFA World Cup", 2018, "Includes review in Moscow final"],
      ["UEFA scraps away goals rule", 2021, "Ends 56-year European tiebreaker"],
      ["Semi-automated offside at WC", 2022, "Limb-tracking cameras launch in Qatar"]
    ]
  },
  {
    id: "cur-chron-91",
    topic: "World Cathedrals of Football",
    prompt: "Order these legendary stadium openings from earliest to latest.",
    difficulty: 4,
    note: "Old Wembley (1923), Maracana (1950), Camp Nou (1957), Estadio Azteca (1966).",
    explanation: "Old Wembley opened in 1923, the Maracana opened for the 1950 World Cup, Camp Nou opened in 1957, and Estadio Azteca opened in 1966.",
    events: [
      ["Old Wembley opens in London", 1923, "Hosts the famous White Horse FA Cup final"],
      ["Maracana opens in Rio", 1950, "Built as centerpiece for Brazil\u2019s World Cup"],
      ["Camp Nou opens in Barcelona", 1957, "Replaces Les Corts as Europe\u2019s largest ground"],
      ["Estadio Azteca opens in Mexico", 1966, "Later hosts both Pele and Maradona triumphs"]
    ]
  },
  {
    id: "cur-chron-92",
    topic: "21st-Century Super Arenas",
    prompt: "Order these modern stadium openings from earliest to latest.",
    difficulty: 3,
    note: "Allianz Arena (2005), New Wembley (2007), Juventus Stadium (2011), and Everton\u2019s Bramley-Moore Dock stadium (2025).",
    explanation: "Munich\u2019s Allianz Arena opened in 2005, New Wembley opened in 2007, Juventus Stadium opened in 2011, and Everton\u2019s Bramley-Moore Dock stadium opened in 2025.",
    events: [
      ["Allianz Arena opens in Munich", 2005, "Famed for its illuminated ETFE exterior"],
      ["New Wembley opens for FA Cup", 2007, "Drogba scores extra-time winner for Chelsea"],
      ["Juventus Stadium opens in Turin", 2011, "Italy\u2019s first modern club-owned arena"],
      ["Everton open waterfront stadium", 2025, "52,888-seat arena replaces Goodison Park"]
    ]
  },
  {
    id: "cur-chron-93",
    topic: "Birth of Global Football Giants",
    prompt: "Order these famous football clubs by founding year from earliest to latest.",
    difficulty: 4,
    note: "Arsenal (1886), Real Madrid (1902), PSG (1970), Inter Miami (2018).",
    explanation: "Arsenal were founded as Dial Square in 1886, Real Madrid were founded in 1902, Paris Saint-Germain were formed by a merger in 1970, and Inter Miami CF were established in 2018.",
    events: [
      ["Arsenal founded as Dial Square", 1886, "Started by munitions workers in Woolwich"],
      ["Real Madrid officially founded", 1902, "Originally established as Madrid Football Club"],
      ["PSG formed via Parisian merger", 1970, "Uniting Paris FC and Stade Saint-Germain"],
      ["Inter Miami founded in MLS", 2018, "Co-owned by David Beckham and Jorge Mas"]
    ]
  },
  {
    id: "cur-chron-94",
    topic: "19th-Century English Pioneers",
    prompt: "Order these foundational 19th-century football milestones from earliest to latest.",
    difficulty: 5,
    note: "Sheffield FC (1857), FA formed (1863), first FA Cup final (1872), Football League begins (1888).",
    explanation: "Sheffield FC were founded in 1857, The Football Association formed in 1863, Wanderers won the inaugural FA Cup in 1872, and the 12-team Football League launched in 1888.",
    events: [
      ["Sheffield FC founded", 1857, "World\u2019s oldest active football club"],
      ["Football Association formed", 1863, "Codifies unified Laws of the Game in London"],
      ["First FA Cup final played", 1872, "Wanderers beat Royal Engineers 1\u20130"],
      ["English Football League launches", 1888, "Preston finish first season unbeaten"]
    ]
  },
  {
    id: "cur-chron-95",
    topic: "Global Governing & Format Shifts",
    prompt: "Order these global football governance and tournament milestones from earliest to latest.",
    difficulty: 5,
    note: "FIFA founded (1904), UEFA founded (1954), Bosman ruling (1995), 48-team World Cup (2026).",
    explanation: "FIFA was founded in Paris in 1904, UEFA formed in Basel in 1954, the Bosman ruling reshaped European transfers in 1995, and the 48-team World Cup launched in 2026.",
    events: [
      ["FIFA founded in Paris", 1904, "Formed by seven European associations"],
      ["UEFA established in Basel", 1954, "Creates the European Cup the next year"],
      ["Bosman ruling changes transfers", 1995, "Grants EU players free movement on expiry"],
      ["World Cup expands to 48 teams", 2026, "Staged across USA, Canada, and Mexico"]
    ]
  },
  {
    id: "cur-chron-96",
    topic: "Shirt & Broadcast Milestones",
    prompt: "Order these innovations in how football looks and is watched from earliest to latest.",
    difficulty: 5,
    note: "Numbered FA Cup final shirts (1933), Match of the Day debut (1964), Liverpool Hitachi shirt deal (1979), Sky PL launch (1992).",
    explanation: "Numbered shirts graced the 1933 FA Cup final, BBC\u2019s Match of the Day debuted in 1964, Liverpool became the first English top-flight club with a shirt sponsor in 1979, and the Premier League launched on Sky in 1992.",
    events: [
      ["Numbered shirts debut in FA Cup", 1933, "Everton wear 1\u201311 and Man City wear 12\u201322"],
      ["Match of the Day first airs", 1964, "Highlights of Liverpool vs Arsenal on BBC"],
      ["Liverpool sign first shirt sponsor", 1979, "Hitachi logo debuts on red jersey"],
      ["Premier League launches on Sky", 1992, "Nottingham Forest vs Liverpool opens live era"]
    ]
  },
  {
    id: "cur-chron-97",
    topic: "MLS & North American Growth",
    prompt: "Order these Major League Soccer milestones from earliest to latest.",
    difficulty: 4,
    note: "Inaugural MLS season (1996), Beckham Designated Player arrival (2007), Atlanta United 70k crowds/title (2018), Inter Miami MLS Cup (2025).",
    explanation: "MLS kicked off in 1996, David Beckham triggered the Designated Player era in 2007, Atlanta United won MLS Cup in front of 73,000 fans in 2018, and Inter Miami lifted MLS Cup in 2025.",
    events: [
      ["MLS launches inaugural season", 1996, "DC United win the first MLS Cup"],
      ["Beckham triggers MLS DP Rule", 2007, "Opens door to global marquee signings"],
      ["Atlanta United win MLS Cup", 2018, "Played in front of 73,019 fans"],
      ["Inter Miami win MLS Cup", 2025, "Lionel Messi and Jordi Alba lift trophy"]
    ]
  },
  {
    id: "cur-chron-98",
    topic: "Copa Libertadores Eras",
    prompt: "Order these historic Copa Libertadores triumphs from earliest to latest.",
    difficulty: 4,
    note: "Pele Santos (1962), Once Caldas (2004), River Plate in Madrid (2018), Botafogo (2024).",
    explanation: "Pele\u2019s Santos won their first Libertadores in 1962, Colombia\u2019s Once Caldas shocked Boca Juniors in 2004, River Plate beat Boca in Madrid in 2018, and Botafogo won their maiden title in 2024.",
    events: [
      ["Pele\u2019s Santos win Libertadores", 1962, "Beat Penarol in Buenos Aires playoff"],
      ["Once Caldas shock Boca Juniors", 2004, "Colombian underdogs win on penalties"],
      ["River Plate win final in Madrid", 2018, "Beat Boca Juniors 3\u20131 at the Bernabeu"],
      ["Botafogo win first Libertadores", 2024, "Beat Atletico Mineiro 3\u20131 despite red card"]
    ]
  },
  // ==========================================
  // 10. ICONIC MATCHES, COMEBACKS & STREAKS (10)
  // ==========================================
  {
    id: "cur-chron-99",
    topic: "All-Time Classic Matches",
    prompt: "Order these legendary single matches from earliest to latest.",
    difficulty: 3,
    note: "Hungary 6-3 England (1953), Italy 4-3 West Germany (1970), Liverpool 4-3 Newcastle (1996), Germany 7-1 Brazil (2014).",
    explanation: "Hungary\u2019s Magical Magyars stunned England 6\u20133 in 1953, Italy beat West Germany 4\u20133 in 1970, Liverpool edged Newcastle 4\u20133 in 1996, and Germany routed Brazil 7\u20131 in 2014.",
    events: [
      ["Hungary beat England 6\u20133", 1953, "Puskas scores twice in Match of the Century"],
      ["Italy beat West Germany 4\u20133", 1970, "Five extra-time goals in Azteca classic"],
      ["Liverpool 4\u20133 Newcastle at Anfield", 1996, "Stan Collymore hits stoppage-time winner"],
      ["Germany rout Brazil 7\u20131", 2014, "Five goals scored inside opening 29 minutes"]
    ]
  },
  {
    id: "cur-chron-100",
    topic: "Champions League Comebacks",
    prompt: "Order these famous Champions League knockout comebacks from earliest to latest.",
    difficulty: 2,
    note: "Deportivo 4-0 Milan (2004), Barcelona 6-1 PSG (2017), Liverpool 4-0 Barcelona (2019), Real Madrid Man City (2022).",
    explanation: "Deportivo stunned Milan 4\u20130 in 2004, Barcelona pulled off La Remontada 6\u20131 vs PSG in 2017, Liverpool beat Barca 4\u20130 at Anfield in 2019, and Rodrygo inspired Madrid\u2019s miracle vs City in 2022.",
    events: [
      ["Deportivo crush AC Milan 4\u20130", 2004, "Overturn 4\u20131 deficit against the holders"],
      ["Barcelona 6\u20131 PSG Remontada", 2017, "Sergi Roberto nets 95th-minute winner"],
      ["Liverpool 4\u20130 Barcelona at Anfield", 2019, '"Corner taken quickly... Origi!" seals tie'],
      ["Real Madrid shock Man City", 2022, "Rodrygo stoppage-time brace forces extra time"]
    ]
  },
  {
    id: "cur-chron-101",
    topic: "Unbeaten Runs & Centurions",
    prompt: "Order these historic club unbeaten streaks and points hauls from earliest to latest.",
    difficulty: 3,
    note: "AC Milan 58 unbeaten ends (1993), Arsenal 49 unbeaten ends (2004), Juventus 102 pts (2014), Leverkusen 51 unbeaten (2024).",
    explanation: "AC Milan\u2019s 58-match Serie A unbeaten run ended in 1993, Arsenal\u2019s 49-match run ended at Old Trafford in 2004, Antonio Conte\u2019s Juventus hit 102 points in 2014, and Leverkusen\u2019s 51-match run reached 2024.",
    events: [
      ["AC Milan\u2019s 58-game run ends", 1993, "Parma end near-two-year Serie A streak"],
      ["Arsenal\u2019s 49-game streak ends", 2004, "2\u20130 loss to Man Utd at Old Trafford"],
      ["Juventus finish on 102 points", 2014, "Won all 19 home Serie A games under Conte"],
      ["Leverkusen hit 51 games unbeaten", 2024, "Run ends in Europa League final vs Atalanta"]
    ]
  },
  {
    id: "cur-chron-102",
    topic: "Sextuple & Treble Campaigns",
    prompt: "Order these historic multi-trophy club seasons from earliest to latest.",
    difficulty: 2,
    note: "Barcelona sextuple (2009), Bayern first treble (2013), Bayern sextuple (2020), Man City treble (2023).",
    explanation: "Guardiola\u2019s Barcelona completed the first sextuple in 2009, Jupp Heynckes\u2019 Bayern won Germany\u2019s first treble in 2013, Hansi Flick\u2019s Bayern swept six trophies in 2020, and Man City won the 2023 treble.",
    events: [
      ["Barcelona complete first sextuple", 2009, "Messi chests Club World Cup winner"],
      ["Bayern win first German treble", 2013, "Jupp Heynckes sweeps league, cup, and UCL"],
      ["Flick\u2019s Bayern complete sextuple", 2020, "Swept six trophies after Lisbon UCL win"],
      ["Man City win English treble", 2023, "Rodri strikes in Istanbul vs Inter"]
    ]
  },
  {
    id: "cur-chron-103",
    topic: "World Cup Shock Upsets",
    prompt: "Order these seismic World Cup group-stage upsets from earliest to latest.",
    difficulty: 2,
    note: "USA 1-0 England (1950), Senegal 1-0 France (2002), South Korea 2-0 Germany (2018), Saudi Arabia 2-1 Argentina (2022).",
    explanation: "The USA stunned England 1\u20130 in Belo Horizonte in 1950, Senegal beat holders France 1\u20130 in 2002, South Korea eliminated holders Germany 2\u20130 in 2018, and Saudi Arabia beat eventual winners Argentina in 2022.",
    events: [
      ["USA shock England 1\u20130", 1950, "Joe Gaetjens heads winner in Belo Horizonte"],
      ["Senegal beat holders France 1\u20130", 2002, "Papa Bouba Diop scores opening goal"],
      ["South Korea eliminate Germany", 2018, "2\u20130 win sends holders out in Kazan"],
      ["Saudi Arabia stun Argentina 2\u20131", 2022, "Snaps 36-match unbeaten run in Lusail"]
    ]
  },
  {
    id: "cur-chron-104",
    topic: "Iconic Premier League Derbies",
    prompt: "Order these unforgettable Premier League rivalry matches from earliest to latest.",
    difficulty: 3,
    note: "Arsenal 5\u20134 Spurs (2004), Man City 6\u20131 Man Utd (2011), Battle of the Bridge (2016), Liverpool 7\u20130 Man Utd (2023).",
    explanation: "Arsenal beat Spurs 5\u20134 at White Hart Lane in 2004, Man City won 6\u20131 at Old Trafford in 2011, Chelsea\u2019s 2\u20132 draw with Spurs handed Leicester the 2016 title, and Liverpool thrashed Man Utd 7\u20130 in 2023.",
    events: [
      ["Arsenal beat Spurs 5\u20134 away", 2004, "Nine-goal thriller at White Hart Lane"],
      ["Man City win 6\u20131 at Old Trafford", 2011, 'Balotelli reveals "Why Always Me?" shirt'],
      ["Battle of the Bridge ends 2\u20132", 2016, "Hazard equaliser hands Leicester PL title"],
      ["Liverpool thrash Man Utd 7\u20130", 2023, "Gakpo, Nunez, and Salah all score twice"]
    ]
  },
  {
    id: "cur-chron-105",
    topic: "Penalty Shootout Classics",
    prompt: "Order these dramatic major-final penalty shootouts from earliest to latest.",
    difficulty: 3,
    note: "Rome 1984 shootout, Euro 96 semi-final, Berlin 2006 World Cup final, Budapest 2026 Champions League final.",
    explanation: "Bruce Grobbelaar\u2019s spaghetti legs won the 1984 European Cup in Rome, Germany beat England at Euro 96, Italy won the 2006 World Cup final on penalties, and PSG beat Arsenal in Budapest in 2026.",
    events: [
      ["Liverpool win shootout in Rome", 1984, "Grobbelaar\u2019s wobbly legs distract Roma"],
      ["Germany beat England at Wembley", 1996, "Andreas Moller nets after Southgate miss"],
      ["Italy win World Cup on penalties", 2006, "Fabio Grosso nets decider vs France"],
      ["PSG beat Arsenal in UCL shootout", 2026, "4\u20133 on penalties in Budapest"]
    ]
  },
  {
    id: "cur-chron-106",
    topic: "9-0 Scorelines & Scoring Feats",
    prompt: "Order these infamous 9\u20130 / five-goal Premier League scorelines from earliest to latest.",
    difficulty: 4,
    note: "Man Utd 9-0 Ipswich (1995), Spurs 9-1 Wigan (2009), Leicester 9-0 Southampton (2019), Liverpool 9-0 Bournemouth (2022).",
    explanation: "Man Utd beat Ipswich 9\u20130 in 1995, Jermain Defoe scored five in Tottenham\u2019s 9\u20131 win over Wigan in 2009, Leicester routed Southampton 9\u20130 away in 2019, and Liverpool beat Bournemouth 9\u20130 in 2022.",
    events: [
      ["Man Utd 9\u20130 Ipswich Town", 1995, "Andy Cole scores five at Old Trafford"],
      ["Spurs 9\u20131 Wigan Athletic", 2009, "Jermain Defoe hits five in 36 minutes"],
      ["Leicester win 9\u20130 at Southampton", 2019, "Record away English top-flight win"],
      ["Liverpool 9\u20130 Bournemouth", 2022, "Seven different Reds players score"]
    ]
  },
  {
    id: "cur-chron-107",
    topic: "Five-Goal Individual Masterclasses",
    prompt: "Order these famous five-goal individual performances from earliest to latest.",
    difficulty: 4,
    note: "Salenko 5 vs Cameroon (1994), Messi 5 vs Leverkusen (2012), Lewandowski 5 in 9 mins (2015), Haaland 5 vs Leipzig (2023).",
    explanation: "Oleg Salenko hit five in a 1994 World Cup match, Lionel Messi scored five in a UCL knockout game in 2012, Robert Lewandowski struck five off the bench in nine minutes in 2015, and Erling Haaland netted five vs RB Leipzig in 2023.",
    events: [
      ["Salenko scores 5 vs Cameroon", 1994, "Single-match men\u2019s World Cup record"],
      ["Messi scores 5 vs Leverkusen", 2012, "First player to hit 5 in a UCL match"],
      ["Lewandowski hits 5 in 9 minutes", 2015, "Comes off Bayern bench vs Wolfsburg"],
      ["Haaland nets 5 vs RB Leipzig", 2023, "Scored inside 63 minutes"]
    ]
  },
  {
    id: "cur-chron-108",
    topic: "2025\u20132026 Breakthrough Trophies",
    prompt: "Order these recent breakthrough football triumphs (2023\u20132026) from earliest to latest.",
    difficulty: 2,
    note: "Napoli first Scudetto post-Maradona (2023), Bayer Leverkusen first Bundesliga (2024), Crystal Palace first major trophy (2025), Spain second World Cup (2026).",
    explanation: "Napoli ended a 33-year wait in 2023, Bayer Leverkusen won their maiden Bundesliga in 2024, Crystal Palace won their first major trophy in the 2025 FA Cup, and Spain lifted their second World Cup in 2026.",
    events: [
      ["Napoli win Scudetto post-Maradona", 2023, "First Serie A title in 33 years"],
      ["Leverkusen win first Bundesliga", 2024, "Unbeaten domestic campaign"],
      ["Crystal Palace win FA Cup", 2025, "Beat Man City 1\u20130 for first major trophy"],
      ["Spain win 48-team World Cup", 2026, "Beat Argentina 1\u20130 AET at MetLife"]
    ]
  },
  {
    id: "cur-chron-109",
    topic: "First Ballon d'Or Wins",
    prompt: "Order these players' first Ballon d'Or victories from earliest to latest.",
    difficulty: 2,
    note: "Ronaldo Naz\xE1rio (1997), Zinedine Zidane (1998), Ronaldinho (2005), Lionel Messi (2009).",
    explanation: "Ronaldo Naz\xE1rio won his first Ballon d\u2019Or in 1997, followed by Zinedine Zidane in 1998, Ronaldinho in 2005, and Lionel Messi\u2019s first in 2009.",
    events: [
      ["Ronaldo Naz\xE1rio", 1997, "Youngest-ever Ballon d\u2019Or winner (aged 21)"],
      ["Zinedine Zidane", 1998, "Led France to World Cup glory in Paris"],
      ["Ronaldinho", 2005, "Iconic campaign with FC Barcelona"],
      ["Lionel Messi", 2009, "First of his record eight Ballons d\u2019Or"]
    ]
  },
  {
    id: "cur-chron-110",
    topic: "UEFA Champions League Finals",
    prompt: "Order these UEFA Champions League finals from earliest to latest.",
    difficulty: 2,
    note: "AC Milan 4\u20130 Barcelona (1994), Real Madrid 3\u20130 Valencia (2000), Inter Milan 2\u20130 Bayern Munich (2010), Real Madrid 3\u20131 Liverpool (2018).",
    explanation: "AC Milan routed Barcelona in Athens in 1994, Real Madrid beat Valencia in 2000, Inter Milan completed their treble in 2010, and Real Madrid beat Liverpool in Kyiv in 2018.",
    events: [
      ["AC Milan 4\u20130 Barcelona, Athens", 1994, "Massaro brace and Savi\u0107evi\u0107 lob stun Bar\xE7a"],
      ["Real Madrid 3\u20130 Valencia", 2e3, "First single-nation final, staged in Paris"],
      ["Inter Milan 2\u20130 Bayern Munich", 2010, "Diego Milito brace seals Italian treble"],
      ["Real Madrid 3\u20131 Liverpool, Kyiv", 2018, "Gareth Bale overhead kick seals three-peat"]
    ]
  },
  {
    id: "cur-chron-111",
    topic: "FIFA World Cup Hosts",
    prompt: "Order these men\u2019s FIFA World Cup host nations from earliest to latest.",
    difficulty: 1,
    note: "France (1998), South Korea & Japan (2002), South Africa (2010), Qatar (2022).",
    explanation: "France hosted in 1998, South Korea & Japan co-hosted in 2002, South Africa hosted Africa\u2019s first in 2010, and Qatar hosted in 2022.",
    events: [
      ["France", 1998, "Les Bleus lift the trophy on home soil"],
      ["South Korea & Japan", 2002, "First co-hosted and Asian World Cup"],
      ["South Africa", 2010, "First World Cup hosted in Africa"],
      ["Qatar", 2022, "First World Cup in the Middle East"]
    ]
  },
  {
    id: "cur-chron-112",
    topic: "Zlatan Ibrahimovi\u0107 Club Career",
    prompt: "Order these clubs Zlatan Ibrahimovi\u0107 signed for from earliest to latest.",
    difficulty: 2,
    note: "Ajax (2001), Inter Milan (2006), Barcelona (2009), Paris Saint-Germain (2012).",
    explanation: "Zlatan joined Ajax in 2001, signed for Inter Milan in 2006, transferred to Barcelona in 2009, and moved to Paris Saint-Germain in 2012.",
    events: [
      ["Ajax", 2001, "Joined from Malm\xF6 FF for Eredivisie breakthrough"],
      ["Inter Milan", 2006, "Signed from Juventus; won three Serie A titles"],
      ["Barcelona", 2009, "Arrived in high-profile swap from Inter"],
      ["Paris Saint-Germain", 2012, "Became PSG\u2019s talisman in Ligue 1"]
    ]
  },
  {
    id: "cur-chron-113",
    topic: "Football Rules & Tech Milestones",
    prompt: "Order these football rules and officiating technology milestones from earliest to latest.",
    difficulty: 2,
    note: "Golden goal (1996), goal-line technology (2014), World Cup VAR (2018), UCL league phase (2024/25).",
    explanation: "The golden goal debuted at major tournaments in 1996, goal-line tech hit the World Cup in 2014, VAR rolled out widely at Russia 2018, and the Champions League switched to the league-phase format in 2024/25.",
    events: [
      ["Golden goal introduced at major tournaments", 1996, "Oliver Bierhoff wins Euro 96 final in extra time"],
      ["Goal-line technology at the World Cup", 2014, "First confirmed World Cup goal tech in Brazil"],
      ["Widespread VAR at the World Cup", 2018, "Video assistant referee debuts across Russia 2018"],
      ["Champions League league-phase format", 2024, "36-team Swiss-style phase replaces groups (2024/25)"]
    ]
  },
  {
    id: "cur-chron-114",
    topic: "Maiden Champions League Titles",
    prompt: "Order these clubs\u2019 maiden UEFA Champions League titles from earliest to latest.",
    difficulty: 2,
    note: "Borussia Dortmund (1997), FC Porto (2004), Chelsea (2012), Manchester City (2023).",
    explanation: "Borussia Dortmund lifted their first European title in 1997, FC Porto won under Jos\xE9 Mourinho in 2004, Chelsea triumphed in 2012, and Manchester City won their maiden crown in 2023.",
    events: [
      ["Borussia Dortmund", 1997, "Beat Juventus 3\u20131 in Munich"],
      ["FC Porto", 2004, "Mourinho\u2019s side defeated Monaco 3\u20130"],
      ["Chelsea", 2012, "Defeated Bayern Munich on penalties in Munich"],
      ["Manchester City", 2023, "Rodri winner beat Inter 1\u20130 in Istanbul"]
    ]
  },
  {
    id: "cur-chron-115",
    topic: "FIFA & National Team Milestones",
    prompt: "Order these FIFA World Cup and national team milestones from earliest to latest.",
    difficulty: 2,
    note: "First WC in Asia (2002), Iceland Euro debut (2016), first Nov\u2013Dec WC in Qatar (2022), 48-team WC (2026).",
    explanation: "Japan & South Korea hosted Asia\u2019s first World Cup in 2002, Iceland made their major tournament debut at Euro 2016, Qatar staged the first November\u2013December World Cup in 2022, and the tournament expanded to 48 teams in 2026.",
    events: [
      ["First World Cup in Asia \u2014 Japan & South Korea", 2002, "Co-hosted across East Asia"],
      ["Iceland\u2019s major tournament debut \u2014 Euro", 2016, "Reached quarter-finals after beating England"],
      ["First November\u2013December World Cup \u2014 Qatar", 2022, "Moved to winter schedule in the Middle East"],
      ["Expansion to 48 World Cup teams", 2026, "Expanded format across USA, Canada & Mexico"]
    ]
  },
  {
    id: "cur-chron-116",
    topic: "El Cl\xE1sico Iconic Moments",
    prompt: "Order these iconic El Cl\xE1sico moments from earliest to latest.",
    difficulty: 2,
    note: "Figo joins Real Madrid (2000), Bar\xE7a 5\u20130 Real Madrid (2010), Bar\xE7a 1\u20132 Real Madrid (2012), Bale Copa del Rey winner (2014).",
    explanation: "Lu\xEDs Figo moved from Barcelona to Real Madrid in July 2000, Guardiola\u2019s Bar\xE7a beat Mourinho\u2019s Madrid 5\u20130 in November 2010, Real Madrid won 2\u20131 at Camp Nou in April 2012, and Gareth Bale won the 2014 Copa del Rey final.",
    events: [
      ["Lu\xEDs Figo joins Real Madrid", 2e3, "July 2000 \u2014 Direct transfer from Barcelona to Real Madrid, triggering the infamous pig\u2019s head reception at Camp Nou."],
      ["Barcelona 5\u20130 Real Madrid", 2010, "29 Nov 2010, Camp Nou, La Liga \u2014 Guardiola\u2019s Bar\xE7a dominates Mourinho\u2019s first Cl\xE1sico."],
      ["Barcelona 1\u20132 Real Madrid", 2012, "21 Apr 2012, Camp Nou, La Liga \u2014 Khedira and Ronaldo clinch a decisive title-race win."],
      ["Gareth Bale Copa del Rey final winner vs Barcelona", 2014, "Iconic sideline sprint seals Real Madrid\u2019s 2\u20131 final victory in Valencia."]
    ]
  }
];

// src/data/chronologyTypes.ts
function buildChronologyQuestion(entry) {
  const letters = ["a", "b", "c", "d"];
  return {
    id: entry.id,
    type: "chronology",
    topic: entry.topic,
    prompt: entry.prompt,
    difficulty: entry.difficulty,
    note: entry.note,
    items: entry.events.map(([label, year, detail], idx) => ({
      id: `${entry.id}-${letters[idx]}`,
      label,
      year,
      detail
    })),
    explanation: entry.explanation
  };
}

// src/data/chronologyBank.ts
var CHRONOLOGY_BANK_ENTRIES = [
  ...CHRONOLOGY_ENTRIES_PART_1,
  ...CHRONOLOGY_ENTRIES_PART_2
];
var CHRONOLOGY_BANK = CHRONOLOGY_BANK_ENTRIES.map(buildChronologyQuestion);

// src/data/clubTrailBank.ts
var EXTRA_CLUB_TRAIL_BANK = [
  {
    id: "cur-trail-19",
    type: "club_trail",
    topic: "European Kings",
    category: "Club",
    answer: "Real Madrid",
    acceptedAliases: ["real madrid", "madrid", "los blancos"],
    clues: [
      "Originally known simply as Madrid Football Club until King Alfonso XIII granted royal patronage in 1920.",
      "Won the first five editions of the European Cup consecutively from 1956 to 1960.",
      "Captured three straight UEFA Champions League titles from 2016 to 2018 under Zinedine Zidane.",
      "Plays in iconic all-white kits at the Santiago Bernab\xE9u with a record 15 European Cups/Champions Leagues."
    ],
    explanation: "Real Madrid are the most decorated club in UEFA Champions League history with 15 titles."
  },
  {
    id: "cur-trail-20",
    type: "club_trail",
    topic: "Catalan Giants",
    category: "Club",
    answer: "Barcelona",
    acceptedAliases: ["barcelona", "fc barcelona", "barca", "fcb"],
    clues: [
      "Founded in 1899 by a group of Swiss, Catalan, German, and English footballers led by Joan Gamper.",
      "Built the famed La Masia academy and won their first European Cup via Ronald Koeman\u2019s 1992 Wembley free-kick.",
      "Won an unprecedented six trophies in 2009 under Pep Guardiola and added another treble in 2015.",
      'Wears Blaugrana stripes at Camp Nou with the motto "M\xE9s que un club."'
    ],
    explanation: "FC Barcelona have won five Champions League crowns and nurtured legends including Lionel Messi, Xavi, and Andr\xE9s Iniesta."
  },
  {
    id: "cur-trail-21",
    type: "club_trail",
    topic: "Theatre of Dreams",
    category: "Club",
    answer: "Manchester United",
    acceptedAliases: ["manchester united", "man united", "man utd", "united"],
    clues: [
      "Founded in 1878 as Newton Heath LYR Football Club by railway workers before changing names in 1902.",
      "Became the first English club to win the European Cup in 1968 under Sir Matt Busby.",
      "Completed an iconic Premier League, FA Cup, and Champions League treble in 1999 under Alex Ferguson.",
      "Nicknamed the Red Devils and plays at Old Trafford with 20 English top-flight titles."
    ],
    explanation: "Manchester United conquered Europe in 1968, 1999, and 2008 while winning 13 Premier League trophies."
  },
  {
    id: "cur-trail-22",
    type: "club_trail",
    topic: "Sky Blue Dominance",
    category: "Club",
    answer: "Manchester City",
    acceptedAliases: ["manchester city", "man city", "city", "mcfc"],
    clues: [
      "Began as St. Mark\u2019s (West Gorton) in 1880 before briefly becoming Ardwick AFC prior to adopting their current name in 1894.",
      "Ended a 44-year top-flight title wait through Sergio Ag\xFCero\u2019s 93:20 goal against QPR in 2012.",
      "Achieved a 100-point Premier League season in 2017\u201318 and completed a historic treble in 2022\u201323.",
      "Wears sky blue at the Etihad Stadium under Pep Guardiola."
    ],
    explanation: "Manchester City lifted their maiden UEFA Champions League in 2023 alongside four consecutive Premier League titles (2021\u201324)."
  },
  {
    id: "cur-trail-23",
    type: "club_trail",
    topic: "West London Royalty",
    category: "Club",
    answer: "Chelsea",
    acceptedAliases: ["chelsea", "chelsea fc", "the blues"],
    clues: [
      "Formed in 1905 inside The Rising Sun pub opposite a newly built stadium rather than emerging from an existing amateur team.",
      "Conceded a Premier League-record 15 goals across the entire 2004\u201305 title campaign under Jos\xE9 Mourinho.",
      "Won UEFA Champions League titles in 2012 (Munich) and 2021 (Porto).",
      "Plays in royal blue at Stamford Bridge in Fulham, West London."
    ],
    explanation: "Chelsea have won five Premier League titles and two UEFA Champions League trophies at Stamford Bridge."
  },
  {
    id: "cur-trail-24",
    type: "club_trail",
    topic: "Bavarian Record Champions",
    category: "Club",
    answer: "Bayern Munich",
    acceptedAliases: ["bayern munich", "bayern", "fc bayern", "fcb"],
    clues: [
      "Were omitted from the founding 16-team Bundesliga in 1963 despite winning the 1932 German championship.",
      "Won three straight European Cups between 1974 and 1976 anchored by Franz Beckenbauer and Gerd M\xFCller.",
      "Won 11 consecutive Bundesliga titles from 2013 to 2023 and completed continental trebles in 2013 and 2020.",
      "Known as Die Roten / Rekordmeister and plays at the Allianz Arena."
    ],
    explanation: "FC Bayern M\xFCnchen are Germany\u2019s all-time record champions with six European Cups and over 30 Bundesliga crowns."
  },
  {
    id: "cur-trail-25",
    type: "club_trail",
    topic: "Turin Old Lady",
    category: "Club",
    answer: "Juventus",
    acceptedAliases: ["juventus", "juve", "la vecchia signora"],
    clues: [
      "Originally wore pink shirts with black ties before ordering black-and-white replacements inspired by Notts County in 1903.",
      "Won two European Cups/Champions Leagues (1985 and 1996) despite losing a record seven finals.",
      "Captured nine consecutive Serie A Scudetti from 2011\u201312 through 2019\u201320.",
      "Nicknamed La Vecchia Signora (The Old Lady) and plays in Turin."
    ],
    explanation: "Juventus hold the all-time Italian record with 36 official Serie A league titles."
  },
  {
    id: "cur-trail-26",
    type: "club_trail",
    topic: "North London Lilywhites",
    category: "Club",
    answer: "Tottenham Hotspur",
    acceptedAliases: ["tottenham hotspur", "tottenham", "spurs", "thfc"],
    clues: [
      "Founded in 1882 by schoolboys from a local cricket club and named after Shakespearean nobleman Henry Percy.",
      "Became the first British club to win a major European trophy by lifting the 1963 Cup Winners\u2019 Cup.",
      "Reached the 2019 UEFA Champions League final after Lucas Moura\u2019s hat-trick against Ajax.",
      "Wears white shirts with a cockerel badge at the Tottenham Hotspur Stadium."
    ],
    explanation: "Tottenham Hotspur achieved England\u2019s first 20th-century League and FA Cup double in 1960\u201361."
  },
  {
    id: "cur-trail-27",
    type: "club_trail",
    topic: "Tyneside Magpies",
    category: "Club",
    answer: "Newcastle United",
    acceptedAliases: ["newcastle united", "newcastle", "nufc", "magpies"],
    clues: [
      "Born from an 1892 merger between Newcastle East End and Newcastle West End.",
      "Won four English league titles between 1905 and 1927 and lifted the 1969 Inter-Cities Fairs Cup.",
      "Featured all-time Premier League top scorer Alan Shearer after his world-record \xA315M move in 1996.",
      "Nicknamed the Magpies / Toon Army and plays in black-and-white stripes at St James\u2019 Park."
    ],
    explanation: "Newcastle United ended a decades-long domestic wait by winning the 2025 EFL Cup at Wembley."
  },
  {
    id: "cur-trail-28",
    type: "club_trail",
    topic: "East London Irons",
    category: "Club",
    answer: "West Ham United",
    acceptedAliases: ["west ham united", "west ham", "the hammers", "irons"],
    clues: [
      "Started life in 1895 as Thames Ironworks FC, formed by workers at a shipbuilding yard on the River Thames.",
      "Supplied England\u2019s captain Bobby Moore and scorers Geoff Hurst and Martin Peters for the 1966 World Cup final.",
      "Won the 1965 Cup Winners\u2019 Cup and ended a 43-year major trophy wait by winning the 2023 Conference League.",
      "Nicknamed the Hammers and wears claret-and-blue at the London Stadium."
    ],
    explanation: "West Ham United famously won the 2023 UEFA Europa Conference League unbeaten in Prague."
  },
  {
    id: "cur-trail-29",
    type: "club_trail",
    topic: "Merseyside Toffees",
    category: "Club",
    answer: "Everton",
    acceptedAliases: ["everton", "everton fc", "toffees"],
    clues: [
      "Founded out of St. Domingo\u2019s Methodist chapel in 1878 and originally played home games at Anfield before moving across Stanley Park.",
      "Featured Dixie Dean, who netted a record 60 English top-flight league goals in 1927\u201328.",
      "Won two league titles and the 1985 European Cup Winners\u2019 Cup under Howard Kendall.",
      "Plays in royal blue on Merseyside and is moving from historic Goodison Park."
    ],
    explanation: "Everton are nine-time English champions and one of the founding members of the Football League in 1888."
  },
  {
    id: "cur-trail-30",
    type: "club_trail",
    topic: "Trentside Double Champions",
    category: "Club",
    answer: "Nottingham Forest",
    acceptedAliases: ["nottingham forest", "forest", "nffc"],
    clues: [
      "Founded in 1865 by a group of shinney (bandy) players and once donated maroon shirts that inspired Arsenal\u2019s first kits.",
      "Appointed Brian Clough in 1975 and promoted straight into England\u2019s First Division to win the 1978 title.",
      "Won back-to-back European Cups in 1979 and 1980\u2014more than their tally of English league titles.",
      "Plays in Garibaldi red at the City Ground beside the River Trent."
    ],
    explanation: "Nottingham Forest remain the only club to have won more European Cups (2) than domestic top-flight titles (1)."
  },
  {
    id: "cur-trail-31",
    type: "club_trail",
    topic: "Lancashire Pioneers",
    category: "Club",
    answer: "Blackburn Rovers",
    acceptedAliases: ["blackburn rovers", "blackburn", "rovers"],
    clues: [
      "Founding members of the Football League in 1888 who won three consecutive FA Cups in the 1880s.",
      "Backed by steel magnate Jack Walker and managed by Kenny Dalglish in the early 1990s.",
      "Fired by Alan Shearer and Chris Sutton to capture the 1994\u201395 Premier League title at Anfield.",
      "Wears distinctive blue-and-white halved shirts at Ewood Park."
    ],
    explanation: "Blackburn Rovers remain one of only seven clubs ever to win the English Premier League."
  },
  {
    id: "cur-trail-32",
    type: "club_trail",
    topic: "Yorkshire Whites",
    category: "Club",
    answer: "Leeds United",
    acceptedAliases: ["leeds united", "leeds", "lufc"],
    clues: [
      "Replaced Leeds City in 1919 and switched to all-white kits in the 1960s inspired by Real Madrid.",
      "Dominated English football under Don Revie and reached the 1975 European Cup final.",
      "Won the final old First Division title in 1991\u201392 under Howard Wilkinson and reached the 2001 UCL semi-finals.",
      "Plays in front of passionate Yorkshire support at Elland Road."
    ],
    explanation: "Leeds United are three-time English champions famous for their Revie-era powerhouses and Marcelo Bielsa revival."
  },
  {
    id: "cur-trail-33",
    type: "club_trail",
    topic: "Old Gold Heritage",
    category: "Club",
    answer: "Wolverhampton Wanderers",
    acceptedAliases: ["wolverhampton wanderers", "wolves", "wolverhampton"],
    clues: [
      "Formed by pupils at St. Luke\u2019s Church School in 1877 and named after a Midlands town.",
      "Staged pioneering floodlit friendlies against Honv\xE9d and Spartak Moscow in the 1950s that helped inspire the European Cup.",
      "Won three First Division titles under Stan Cullis between 1954 and 1959.",
      "Nicknamed Wolves, wearing old-gold and black shirts at Molineux."
    ],
    explanation: "Wolverhampton Wanderers were founding Football League members whose 1950s European friendlies helped birth UEFA club football."
  },
  {
    id: "cur-trail-34",
    type: "club_trail",
    topic: "South Coast Seagulls",
    category: "Club",
    answer: "Brighton & Hove Albion",
    acceptedAliases: ["brighton", "brighton and hove albion", "brighton & hove albion", "seagulls"],
    clues: [
      "Nearly fell out of the Football League in 1997 and lost their Goldstone Ground before rebuilding through years in temporary exile.",
      "Reached the 1983 FA Cup final against Manchester United, forcing a famous Wembley replay.",
      "Earned maiden UEFA Europa League football in 2023 under Roberto De Zerbi.",
      "Nicknamed the Seagulls and wears blue-and-white stripes at the Amex Stadium."
    ],
    explanation: "Brighton transformed from near-extinction in 1997 into one of the Premier League\u2019s sharpest recruitment clubs."
  },
  {
    id: "cur-trail-35",
    type: "club_trail",
    topic: "Thames Cottagers",
    category: "Club",
    answer: "Fulham",
    acceptedAliases: ["fulham", "fulham fc", "cottagers"],
    clues: [
      "London\u2019s oldest professional football club, founded in 1879 by church Sunday-school cricketers.",
      "Boasted Johnny Haynes, the first \xA3100-a-week footballer in England.",
      "Staged a 4\u20131 Juventus comeback en route to the 2010 UEFA Europa League final under Roy Hodgson.",
      "Plays on the banks of the River Thames at historic Craven Cottage."
    ],
    explanation: "Fulham\u2019s Craven Cottage ground dates back to 1896 and famously blends Victorian brick architecture with riverside football."
  },
  {
    id: "cur-trail-36",
    type: "club_trail",
    topic: "West London Bees",
    category: "Club",
    answer: "Brentford",
    acceptedAliases: ["brentford", "brentford fc", "the bees"],
    clues: [
      "Founded in 1889 by members of a local rowing club who needed a winter sport.",
      "Wait-listed a record 74 years outside England\u2019s top division after relegation in 1947.",
      "Used analytics-driven recruitment to climb into the Premier League in 2021 under Thomas Frank.",
      "Nicknamed the Bees and plays in red-and-white stripes at the Gtech Community Stadium."
    ],
    explanation: "Brentford returned to England\u2019s top flight in 2021 after 74 years away and immediately established themselves."
  },
  {
    id: "cur-trail-37",
    type: "club_trail",
    topic: "South Coast Saints",
    category: "Club",
    answer: "Southampton",
    acceptedAliases: ["southampton", "saints", "southampton fc"],
    clues: [
      "Formed in 1885 by members of St. Mary\u2019s Church Young Men\u2019s Association.",
      "Shocked Manchester United 1\u20130 at Wembley to win the 1976 FA Cup\u2014their lone major trophy.",
      "Developed elite talents including Alan Shearer, Gareth Bale, Theo Walcott, and Sadio Man\xE9.",
      "Nicknamed the Saints and plays at St Mary\u2019s Stadium on the English south coast."
    ],
    explanation: "Southampton\u2019s academy and Staplewood pipeline became one of the Premier League\u2019s richest talent factories."
  },
  {
    id: "cur-trail-38",
    type: "club_trail",
    topic: "Suffolk Tractor Boys",
    category: "Club",
    answer: "Ipswich Town",
    acceptedAliases: ["ipswich town", "ipswich", "tractor boys"],
    clues: [
      "Remaining amateur until 1936, they won England\u2019s First Division title under future World Cup boss Alf Ramsey in 1961\u201362.",
      "Won the 1978 FA Cup and the 1981 UEFA Cup under Sir Bobby Robson.",
      "Achieved back-to-back promotions from League One to the Premier League under Kieran McKenna in 2024.",
      "Nicknamed the Tractor Boys and wears blue at Portman Road."
    ],
    explanation: "Ipswich Town enjoy a remarkable unbeaten home record across European competitions at Portman Road."
  },
  {
    id: "cur-trail-39",
    type: "club_trail",
    topic: "Wearside Black Cats",
    category: "Club",
    answer: "Sunderland",
    acceptedAliases: ["sunderland", "sunderland afc", "black cats"],
    clues: [
      'Founded by Scottish schoolmaster James Allan in 1879 and known as "The Team of All Talents" in the 1890s.',
      "Won six English top-flight championships, all before World War II (most recently in 1936).",
      "Produced one of English football\u2019s great Cup shocks by beating Leeds United 1\u20130 in the 1973 FA Cup final.",
      "Nicknamed the Black Cats and plays at the Stadium of Light."
    ],
    explanation: 'Sunderland also inspired the acclaimed football documentary series "Sunderland \u2019Til I Die."'
  },
  {
    id: "cur-trail-40",
    type: "club_trail",
    topic: "Eternal City Wolves",
    category: "Club",
    answer: "AS Roma",
    acceptedAliases: ["as roma", "roma"],
    clues: [
      "Born in 1927 from the merger of three Roman clubs\u2014Roman, Alba-Audace, and Fortitudo\u2014to challenge northern Italian dominance.",
      "Revered one-club legend Francesco Totti, who won the 2000\u201301 Scudetto under Fabio Capello.",
      "Captured the inaugural UEFA Europa Conference League in 2022 under Jos\xE9 Mourinho.",
      "Nicknamed the Giallorossi, wears imperial red and gold, and shares the Stadio Olimpico."
    ],
    explanation: "AS Roma carry the Capitoline wolf crest of Rome and lifted three Serie A titles (1942, 1983, 2001)."
  },
  {
    id: "cur-trail-41",
    type: "club_trail",
    topic: "Roman Eagles",
    category: "Club",
    answer: "Lazio",
    acceptedAliases: ["lazio", "ss lazio"],
    clues: [
      "Founded in Rome\u2019s Piazza della Libert\xE0 in 1900 as an athletics society\u201427 years before their city rivals.",
      "Won their first Scudetto in 1974 with striker Giorgio Chinaglia.",
      "Won the 1999 Cup Winners\u2019 Cup and snatched the 1999\u20132000 Serie A title under Sven-G\xF6ran Eriksson.",
      "Nicknamed the Biancocelesti and shares the Stadio Olimpico with AS Roma."
    ],
    explanation: "SS Lazio wear sky-blue shirts inspired by Greece\u2019s Olympic colours and carry a golden eagle emblem."
  },
  {
    id: "cur-trail-42",
    type: "club_trail",
    topic: "Tuscan Viola",
    category: "Club",
    answer: "Fiorentina",
    acceptedAliases: ["fiorentina", "acf fiorentina", "la viola"],
    clues: [
      "Created in 1926 from a merger of CS Firenze and PG Libertas, initially wearing halved red-and-white shirts.",
      "Were the first Italian club to reach a European Cup final in 1957 (losing to Real Madrid) and won the 1961 Cup Winners\u2019 Cup.",
      "Famed for Gabriel Batistuta\u2019s golden 1990s era alongside Rui Costa.",
      "Known worldwide as La Viola, wearing purple kits at the Stadio Artemio Franchi in Florence."
    ],
    explanation: "ACF Fiorentina have won two Serie A titles and six Coppe Italia, famed for their signature purple colours."
  },
  {
    id: "cur-trail-43",
    type: "club_trail",
    topic: "Bergamo Renaissance",
    category: "Club",
    answer: "Atalanta",
    acceptedAliases: ["atalanta", "atalanta bc"],
    clues: [
      "Named by classical-studies students in 1907 after a mythical Greek runner.",
      'Known as La Dea ("The Goddess") and famed for its Zingonia youth academy.',
      "Thrived under Gian Piero Gasperini, breaking Bayer Leverkusen\u2019s 51-match unbeaten run to win the 2024 Europa League.",
      "Plays in black-and-blue stripes at Bergamo\u2019s Gewiss Stadium."
    ],
    explanation: "Atalanta won their first major European trophy in 2024 behind Ademola Lookman\u2019s Dublin final hat-trick."
  },
  {
    id: "cur-trail-44",
    type: "club_trail",
    topic: "Emilia-Romagna Classics",
    category: "Club",
    answer: "Bologna",
    acceptedAliases: ["bologna", "bologna fc"],
    clues: [
      'Won seven Italian league championships, including four Scudetti in the 1930s when known as "the team that makes the world tremble."',
      "Lifted the 1964 Scudetto via a rare championship play-off against Inter Milan.",
      "Returned to the UEFA Champions League in 2024 under Thiago Motta and won the 2025 Coppa Italia.",
      "Plays in red-and-blue (Rossobl\xF9) at the Stadio Renato Dall\u2019Ara."
    ],
    explanation: "Bologna ended a 51-year trophy wait by lifting the 2025 Coppa Italia against AC Milan."
  },
  {
    id: "cur-trail-45",
    type: "club_trail",
    topic: "Granata Heritage",
    category: "Club",
    answer: "Torino",
    acceptedAliases: ["torino", "torino fc", "il toro"],
    clues: [
      "Founded in 1906 by Swiss businessman Alfred Dick and dissident members of their Turin neighbours.",
      "Dominated Italy as Il Grande Torino with five straight league crowns in the 1940s prior to the 1949 Superga tragedy.",
      "Reclaimed a beloved Scudetto in 1975\u201376 with strikers Paolo Pulici and Francesco Graziani.",
      "Wears deep maroon (Granata) shirts and fights the Derby della Mole."
    ],
    explanation: "Torino FC remain one of Italian football\u2019s most storied and deeply mourned institutions."
  },
  {
    id: "cur-trail-46",
    type: "club_trail",
    topic: "Ligurian Blucerchiati",
    category: "Club",
    answer: "Sampdoria",
    acceptedAliases: ["sampdoria", "uc sampdoria", "la samp"],
    clues: [
      "Formed in 1946 through a merger of Sampierdarenese and Andrea Doria, blending all four clubs\u2019 colours onto one shirt.",
      "Won the 1990 Cup Winners\u2019 Cup and reached the 1992 European Cup final at Wembley.",
      "Powered by strike duo Roberto Mancini and Gianluca Vialli to win their lone Scudetto in 1990\u201391.",
      "Sports an iconic horizontal blue-white-red-black chest band and shares Genoa\u2019s Marassi stadium."
    ],
    explanation: "UC Sampdoria\u2019s Blucerchiati jersey is widely regarded as one of football\u2019s most distinctive kits."
  },
  {
    id: "cur-trail-47",
    type: "club_trail",
    topic: "Ducali Cup Era",
    category: "Club",
    answer: "Parma",
    acceptedAliases: ["parma", "parma calcio"],
    clues: [
      "First named Verdi FC in honour of the town\u2019s legendary opera composer in 1913.",
      "Never played in Serie A until 1990, yet won two UEFA Cups (1995, 1999) and a Cup Winners\u2019 Cup (1993) in that decade.",
      "Fielded Gianluigi Buffon, Fabio Cannavaro, Lilian Thuram, and Hern\xE1n Crespo during the 1990s.",
      'Nicknamed I Crociati ("The Crusaders") wearing white shirts with a black cross.'
    ],
    explanation: "Parma\u2019s 1990s side became the most successful club in Italian football to win multiple European trophies without a Scudetto."
  },
  {
    id: "cur-trail-48",
    type: "club_trail",
    topic: "Italy\u2019s Oldest Club",
    category: "Club",
    answer: "Genoa",
    acceptedAliases: ["genoa", "genoa cfc"],
    clues: [
      "Founded in 1893 by British expatriates as Italy\u2019s oldest continuously active football club.",
      "Won the inaugural Italian Football Championship in 1898 and collected nine Scudetti by 1924.",
      "First Italian team to win a championship unbeaten (1922\u201323).",
      'Known as Il Grifone ("The Griffin") wearing red-and-navy halved shirts.'
    ],
    explanation: "Genoa CFC hold nine Italian titles\u2014fourth-most in Serie A history\u2014dating from football\u2019s dawn in Italy."
  },
  {
    id: "cur-trail-49",
    type: "club_trail",
    topic: "Friuli Zebrette",
    category: "Club",
    answer: "Udinese",
    acceptedAliases: ["udinese", "udinese calcio"],
    clues: [
      "Established in 1896 in northeastern Italy, second only to Genoa in age among Serie A regulars.",
      "Signed Brazilian superstar Zico in 1983 in a blockbuster transfer coup.",
      "Captained by all-time cult striker Antonio Di Natale, who won consecutive Serie A Capocannoniere awards (2010, 2011).",
      "Plays in black-and-white stripes in Udine near Italy\u2019s border with Slovenia."
    ],
    explanation: "Udinese\u2019s global scouting network launched stars such as Alexis S\xE1nchez, Samir Handanovi\u010D, and Bruno Fernandes."
  },
  {
    id: "cur-trail-50",
    type: "club_trail",
    topic: "Basque Txuri-Urdin",
    category: "Club",
    answer: "Real Sociedad",
    acceptedAliases: ["real sociedad", "la real", "sociedad"],
    clues: [
      "Originally formed by students and workers in San Sebasti\xE1n before winning the 1909 Copa del Rey.",
      "Won back-to-back La Liga championships in 1980\u201381 and 1981\u201382.",
      "Developed World Cup and Ballon d\u2019Or talents through Zubieta, including Antoine Griezmann and Xabi Alonso.",
      "Plays in blue-and-white stripes at Anoeta in the Basque Country."
    ],
    explanation: "Real Sociedad\u2019s Zubieta academy and stylish football have made La Real perpetual La Liga contenders."
  },
  {
    id: "cur-trail-51",
    type: "club_trail",
    topic: "Lions of San Mam\xE9s",
    category: "Club",
    answer: "Athletic Club",
    acceptedAliases: ["athletic club", "athletic bilbao", "bilbao"],
    clues: [
      "Maintains a strict century-old policy fielding only players born or trained in the Greater Basque region.",
      "Never relegated from La Liga alongside Real Madrid and Barcelona.",
      "Ended a 40-year wait for the Copa del Rey by beating Mallorca on penalties in 2024.",
      'Nicknamed Los Leones ("The Lions") and plays at San Mam\xE9s in Bilbao.'
    ],
    explanation: "Athletic Club boast 8 La Liga titles and 24 Copas del Rey while upholding their proud Basque-only policy."
  },
  {
    id: "cur-trail-52",
    type: "club_trail",
    topic: "Turia Bats",
    category: "Club",
    answer: "Valencia",
    acceptedAliases: ["valencia", "valencia cf"],
    clues: [
      "Founded in 1919 at Bar Torino in eastern Spain and bears a famous black bat atop its crest.",
      "Reached consecutive UEFA Champions League finals in 2000 and 2001 under H\xE9ctor C\xFAper.",
      "Won two La Liga titles (2002, 2004) and the 2004 UEFA Cup under Rafael Ben\xEDtez.",
      "Nicknamed Los Che and plays at the steep-terraced Mestalla Stadium."
    ],
    explanation: "Valencia CF are six-time La Liga champions whose Mestalla fortress has launched stars like David Villa and David Silva."
  },
  {
    id: "cur-trail-53",
    type: "club_trail",
    topic: "Yellow Submarine",
    category: "Club",
    answer: "Villarreal",
    acceptedAliases: ["villarreal", "villarreal cf", "yellow submarine"],
    clues: [
      "Representing a town of roughly 50,000 residents in eastern Spain, they first reached La Liga in 1998.",
      "Reached the 2006 Champions League semi-finals with Juan Rom\xE1n Riquelme and repeated the feat in 2022.",
      "Defeated Manchester United in an epic 11\u201310 penalty shootout to win the 2021 UEFA Europa League.",
      'Known worldwide as El Submarino Amarillo ("The Yellow Submarine") at El Madrigal / La Cer\xE1mica.'
    ],
    explanation: "Villarreal became the smallest town ever to win a major UEFA club competition in 2021."
  },
  {
    id: "cur-trail-54",
    type: "club_trail",
    topic: "Verdiblancos of Seville",
    category: "Club",
    answer: "Real Betis",
    acceptedAliases: ["real betis", "betis"],
    clues: [
      "Took their green-and-white stripes after a director brought back Celtic kits from Glasgow in the 1910s.",
      "Won their lone La Liga title in 1934\u201335 under Irish manager Patrick O\u2019Connell.",
      "Won the 2022 Copa del Rey at Seville\u2019s La Cartuja with club icon Joaqu\xEDn.",
      "Known as Los Verdiblancos and fights El Gran Derbi at the Benito Villamar\xEDn."
    ],
    explanation: "Real Betis enjoy one of Spain\u2019s largest supporter bases and won three Copas del Rey."
  },
  {
    id: "cur-trail-55",
    type: "club_trail",
    topic: "Galician Super Depor",
    category: "Club",
    answer: "Deportivo La Coru\xF1a",
    acceptedAliases: ["deportivo la coruna", "deportivo", "super depor", "deportivo de la coruna"],
    clues: [
      "Hailing from Galicia on Spain\u2019s Atlantic northwest coast, founded in 1906.",
      'Earned the nickname "Super Depor" in the 1990s with Bebeto and Mauro Silva.',
      "Won Spain\u2019s 1999\u20132000 La Liga title and famously overturned a 4\u20131 deficit to beat AC Milan 4\u20130 in 2004.",
      "Plays in blue-and-white vertical stripes at the Estadio Riazor."
    ],
    explanation: "Deportivo La Coru\xF1a are one of just nine clubs ever to lift the Spanish La Liga championship."
  },
  {
    id: "cur-trail-56",
    type: "club_trail",
    topic: "Galician Sky Blues",
    category: "Club",
    answer: "Celta Vigo",
    acceptedAliases: ["celta vigo", "celta", "rc celta"],
    clues: [
      "Formed in 1923 via the merger of Real Vigo Sporting and Real Fortuna FC to represent southern Galicia.",
      'Featured Alexander Mostovoi, Valeri Karpin, and Claude Mak\xE9l\xE9l\xE9 in a dazzling late-1990s "EuroCelta" side.',
      "Revered all-time top scorer and club legend Iago Aspas.",
      "Wears sky-blue shirts at the Estadio Abanca-Bala\xEDdos."
    ],
    explanation: "RC Celta de Vigo have reached three Copa del Rey finals and the 2017 UEFA Europa League semi-finals."
  },
  {
    id: "cur-trail-57",
    type: "club_trail",
    topic: "Barcelona\u2019s Periquitos",
    category: "Club",
    answer: "Espanyol",
    acceptedAliases: ["espanyol", "rcd espanyol"],
    clues: [
      "Founded in 1900 by university students as the first Spanish club created strictly by domestic founders.",
      "Won four Copas del Rey and reached two UEFA Cup finals (1988 and 2007), losing both on penalties.",
      "Counted Ra\xFAl Tamudo and goalkeeper Ricardo Zamora among their greatest icons.",
      'Nicknamed Los Periquitos ("The Budgerigars") wearing blue-and-white stripes in Cornell\xE0-El Prat.'
    ],
    explanation: "RCD Espanyol are founding La Liga members and contest the Derbi Barcelon\xED."
  },
  {
    id: "cur-trail-58",
    type: "club_trail",
    topic: "Principality Challengers",
    category: "Club",
    answer: "AS Monaco",
    acceptedAliases: ["as monaco", "monaco"],
    clues: [
      "Play in France\u2019s Ligue 1 despite representing a sovereign microstate on the French Riviera.",
      "Wears a distinctive red-and-white diagonal shirt designed by Princess Grace Kelly.",
      "Reached the 2004 Champions League final under Didier Deschamps and stunned PSG to win Ligue 1 in 2016\u201317.",
      "Plays atop an underground car park at the Stade Louis II."
    ],
    explanation: "AS Monaco have won eight French titles and launched Thierry Henry, David Trezeguet, and Kylian Mbapp\xE9."
  },
  {
    id: "cur-trail-59",
    type: "club_trail",
    topic: "Rh\xF4ne Dynasty",
    category: "Club",
    answer: "Olympique Lyonnais",
    acceptedAliases: ["olympique lyonnais", "lyon", "ol"],
    clues: [
      "Formally created as an independent football club in 1950 after splitting from Lyon Olympique Universitaire.",
      "Won seven consecutive French Ligue 1 titles between 2002 and 2008.",
      "Launched Ballon d\u2019Or winner Karim Benzema alongside free-kick wizard Juninho Pernambucano.",
      'Known as Les Gones ("The Kids") and plays at Groupama Stadium in D\xE9cines.'
    ],
    explanation: "Olympique Lyonnais remain the only club to win seven straight French men\u2019s championships."
  },
  {
    id: "cur-trail-60",
    type: "club_trail",
    topic: "Northern Mastiffs",
    category: "Club",
    answer: "Lille",
    acceptedAliases: ["lille", "losc lille", "losc"],
    clues: [
      "Born in 1944 from the wartime fusion of Olympique Lillois (France\u2019s first pro champions) and SC Fives.",
      "Completed a famous Ligue 1 and Coupe de France double in 2010\u201311 starring Eden Hazard.",
      "Shocked super-rich PSG to win the 2020\u201321 Ligue 1 title under Christophe Galtier.",
      'Nicknamed Les Dogues ("The Mastiffs") and plays at the Stade Pierre-Mauroy.'
    ],
    explanation: "LOSC Lille also nurtured stars including Victor Osimhen, Rafael Le\xE3o, and Mike Maignan."
  },
  {
    id: "cur-trail-61",
    type: "club_trail",
    topic: "C\xF4te d\u2019Azur Eagles",
    category: "Club",
    answer: "Nice",
    acceptedAliases: ["nice", "ogc nice"],
    clues: [
      "Founded in 1904 as a gymnastics club along France\u2019s Mediterranean coast.",
      "Enjoyed a golden 1950s era winning four French Division 1 championships and two Coupes de France.",
      "Captained in the 2020s by veteran Brazilian centre-back Dante.",
      'Nicknamed Les Aiglons ("The Eaglets") wearing red-and-black stripes at the Allianz Riviera.'
    ],
    explanation: "OGC Nice boast Just Fontaine\u2019s pre-Reims breakout years alongside four French league crowns."
  },
  {
    id: "cur-trail-62",
    type: "club_trail",
    topic: "Sang et Or",
    category: "Club",
    answer: "Lens",
    acceptedAliases: ["lens", "rc lens"],
    clues: [
      "Closely tied to northern France\u2019s historic coal-mining heritage, with a miner\u2019s lamp integrated into its crest.",
      "Lifted their lone French championship in 1997\u201398 before winning the 1999 Coupe de la Ligue.",
      "Finished one point behind PSG in 2022\u201323 under Franck Haise to return to the Champions League.",
      'Known as Les Sang et Or ("Blood and Gold") and plays at Stade Bollaert-Delelis.'
    ],
    explanation: "RC Lens regularly fill Stade Bollaert-Delelis despite the town\u2019s modest population of ~32,000."
  },
  {
    id: "cur-trail-63",
    type: "club_trail",
    topic: "Les Verts Tradition",
    category: "Club",
    answer: "Saint-\xC9tienne",
    acceptedAliases: ["saint-etienne", "saint etienne", "asse", "as saint-etienne"],
    clues: [
      "Originated in 1919 as the works team of the Casino grocery store chain, adopting their green shirts from the chain\u2019s livery.",
      "Reached the 1976 European Cup final against Bayern Munich, famously hitting square goalposts at Hampden Park.",
      "Held the outright record of 10 French league titles for over 40 years until 2023.",
      'Nicknamed Les Verts ("The Greens") and plays at Le Chaudron (Stade Geoffroy-Guichard).'
    ],
    explanation: "AS Saint-\xC9tienne launched Michel Platini\u2019s late-1970s French dominance before winning a record tenth title in 1981."
  },
  {
    id: "cur-trail-64",
    type: "club_trail",
    topic: "Breton Red & Blacks",
    category: "Club",
    answer: "Stade Rennais",
    acceptedAliases: ["stade rennais", "rennes"],
    clues: [
      "Founding members of French professional football in 1932 representing Brittany.",
      "Famed for their elite La Piverdi\xE8re academy producing Ousmane Demb\xE9l\xE9, Eduardo Camavinga, and D\xE9sir\xE9 Dou\xE9.",
      "Ended a 48-year trophy drought by beating PSG on penalties in the 2019 Coupe de France final.",
      "Plays in red and black at Roazhon Park in western France."
    ],
    explanation: "Stade Rennais\u2019 youth academy has produced a remarkable wave of French World Cup and Champions League talent."
  },
  {
    id: "cur-trail-65",
    type: "club_trail",
    topic: "Eindhoven Lightbulbs",
    category: "Club",
    answer: "PSV Eindhoven",
    acceptedAliases: ["psv eindhoven", "psv"],
    clues: [
      "Founded in 1913 as a sports club for workers at the Philips electronics factory.",
      "Won the 1978 UEFA Cup and lifted the 1988 European Cup on penalties in Stuttgart under Guus Hiddink.",
      "Launched early European careers of Rom\xE1rio, Ronaldo Naz\xE1rio, Ruud van Nistelrooy, and Arjen Robben.",
      "Plays in red-and-white stripes at the Philips Stadion in the Netherlands."
    ],
    explanation: "PSV Eindhoven are one of the Netherlands\u2019 traditional Big Three with over 25 Eredivisie titles."
  },
  {
    id: "cur-trail-66",
    type: "club_trail",
    topic: "Rotterdam Pride",
    category: "Club",
    answer: "Feyenoord",
    acceptedAliases: ["feyenoord", "feyenoord rotterdam"],
    clues: [
      "Founded in 1908 in the pub De Vereeniging and cycled through four club names before adopting their district\u2019s title.",
      "Became the first Dutch club to win the European Cup by defeating Celtic in 1970.",
      "Won two UEFA Cups (1974, 2002) and lifted the 2022\u201323 Eredivisie under Arne Slot.",
      "Plays at the iconic De Kuip stadium in Rotterdam."
    ],
    explanation: "Feyenoord won their 16th Dutch championship in 2023 and remain proud holders of the 1970 European Cup."
  },
  {
    id: "cur-trail-67",
    type: "club_trail",
    topic: "Cheese City Tacticians",
    category: "Club",
    answer: "AZ Alkmaar",
    acceptedAliases: ["az alkmaar", "az"],
    clues: [
      "Formed in 1967 from the merger of Alkmaar \u201954 and FC Zaanstreek.",
      "Reached the 1981 UEFA Cup final while winning their first Dutch Eredivisie championship the same year.",
      "Claimed a second Eredivisie crown in 2008\u201309 managed by Louis van Gaal.",
      "Plays in red-and-white north of Amsterdam at the AFAS Stadion."
    ],
    explanation: "AZ Alkmaar won the 2022\u201323 UEFA Youth League and regularly punch above their weight in Dutch football."
  },
  {
    id: "cur-trail-68",
    type: "club_trail",
    topic: "Lisbon Lions",
    category: "Club",
    answer: "Sporting CP",
    acceptedAliases: ["sporting cp", "sporting lisbon", "sporting"],
    clues: [
      "Formed in 1906 by aristocratic brothers Jos\xE9 Alvalade and backers aiming to build Europe\u2019s finest multisport club.",
      "Won the 1964 European Cup Winners\u2019 Cup and produced Ballon d\u2019Or winners Lu\xEDs Figo and Cristiano Ronaldo.",
      "Ended a 19-year league drought in 2021 and repeated in 2024\u201325 with striker Viktor Gy\xF6keres.",
      "Wears green-and-white horizontal hoops at Est\xE1dio Jos\xE9 Alvalade in Lisbon."
    ],
    explanation: "Sporting Clube de Portugal\u2019s Alcochete academy trained two Portuguese Ballon d\u2019Or winners plus Rafael Le\xE3o and Bruno Fernandes."
  },
  {
    id: "cur-trail-69",
    type: "club_trail",
    topic: "Glasgow Blue",
    category: "Club",
    answer: "Rangers",
    acceptedAliases: ["rangers", "rangers fc"],
    clues: [
      "Founded in 1872 by four teenage rowing enthusiasts in Glasgow\u2019s West End.",
      "Won the 1972 European Cup Winners\u2019 Cup in Barcelona and reached UEFA Cup/Europa League finals in 2008 and 2022.",
      "Rebuilt from Scotland\u2019s fourth tier in 2012 to lift an unbeaten 55th Scottish league title under Steven Gerrard in 2021.",
      "Known as The Gers / Teddy Bears and plays at Ibrox Stadium."
    ],
    explanation: "Rangers share the world-record tally of 55 top-flight Scottish championships and contest the Old Firm derby."
  },
  {
    id: "cur-trail-70",
    type: "club_trail",
    topic: "Granite City Dons",
    category: "Club",
    answer: "Aberdeen",
    acceptedAliases: ["aberdeen", "aberdeen fc", "the dons"],
    clues: [
      "Formed in 1903 from three local clubs in Scotland\u2019s northeast granite port.",
      "Ended the Old Firm\u2019s Scottish title stranglehold in 1980 under a young Sir Alex Ferguson.",
      "Beat Bayern Munich and stunned Real Madrid 2\u20131 in Gothenburg to lift the 1983 Cup Winners\u2019 Cup and European Super Cup.",
      "Nicknamed the Dons, wearing all-red at Pittodrie Stadium."
    ],
    explanation: "Aberdeen remain the last club outside Celtic and Rangers to win the Scottish top-flight league (1985) and won Europe\u2019s Super Cup."
  },
  {
    id: "cur-trail-71",
    type: "club_trail",
    topic: "Turkish European Pioneers",
    category: "Club",
    answer: "Galatasaray",
    acceptedAliases: ["galatasaray", "galatasaray sk", "gala"],
    clues: [
      "Founded in 1905 by students at an elite Istanbul high school, initially playing in red-and-white before adopting yellow-and-red.",
      "Still the only Turkish club to win a major UEFA trophy, beating Arsenal on penalties in the 2000 UEFA Cup final.",
      "Followed up months later by beating Real Madrid to win the 2000 UEFA Super Cup.",
      'Nicknamed Cimbom ("Aslanlar") and plays at RAMS Park on Istanbul\u2019s European side.'
    ],
    explanation: "Galatasaray hold Turkey\u2019s record for S\xFCper Lig championships and featured legends like Gheorghe Hagi and Hakan \u015E\xFCk\xFCr."
  },
  {
    id: "cur-trail-72",
    type: "club_trail",
    topic: "Asian-Side Canaries",
    category: "Club",
    answer: "Fenerbah\xE7e",
    acceptedAliases: ["fenerbahce", "fenerbahce sk"],
    clues: [
      "Founded secretly in Kad\u0131k\xF6y on Istanbul\u2019s Anatolian side in 1907 under Ottoman restrictions.",
      "Named after a historic lighthouse cape and represented by yellow-and-navy stripes.",
      "Coached in recent years by icons from Zico (2008 UCL quarters) to Jos\xE9 Mourinho.",
      'Nicknamed Sar\u0131 Kanaryalar ("Yellow Canaries") at \u015E\xFCkr\xFC Saraco\u011Flu Stadium.'
    ],
    explanation: "Fenerbah\xE7e boast 19 S\xFCper Lig titles (28 Turkish championships overall) and one of world football\u2019s fiercest rivalries."
  },
  {
    id: "cur-trail-73",
    type: "club_trail",
    topic: "Black Eagles of Istanbul",
    category: "Club",
    answer: "Be\u015Fikta\u015F",
    acceptedAliases: ["besiktas", "besiktas jk"],
    clues: [
      "Founded in 1903 as Turkey\u2019s oldest registered sports club and carries the Turkish national flag directly on its badge.",
      "Achieved the only unbeaten S\xFCper Lig season in Turkish football history in 1991\u201392.",
      "Rebuilt Vodafone Park / T\xFCpra\u015F Stadium overlooking the Bosphorus Strait.",
      'Nicknamed Kara Kartallar ("Black Eagles") wearing black-and-white stripes.'
    ],
    explanation: "Be\u015Fikta\u015F form Istanbul\u2019s historic Big Three alongside Galatasaray and Fenerbah\xE7e."
  },
  {
    id: "cur-trail-74",
    type: "club_trail",
    topic: "Piraeus Legend",
    category: "Club",
    answer: "Olympiacos",
    acceptedAliases: ["olympiacos", "olympiakos"],
    clues: [
      "Founded in 1925 in the port city of Piraeus with a laurel-crowned youth profile on its crest.",
      "Hold Greece\u2019s overwhelming record of more than 45 Super League titles.",
      "Became the first Greek club ever to win a senior UEFA club competition by lifting the 2024 Conference League in Athens.",
      'Nicknamed Thrylos ("The Legend") wearing red-and-white stripes.'
    ],
    explanation: "Olympiacos won both the UEFA Youth League and senior UEFA Europa Conference League in a historic 2024 double."
  },
  {
    id: "cur-trail-75",
    type: "club_trail",
    topic: "Athens Shamrock",
    category: "Club",
    answer: "Panathinaikos",
    acceptedAliases: ["panathinaikos", "pao"],
    clues: [
      "Founded in 1908 by Giorgos Kalafatis and carries a green shamrock crest.",
      "Remains the only Greek club ever to reach the European Cup / Champions League final, doing so at Wembley in 1971.",
      "Managed in that famous 1971 European run by Hungarian legend Ferenc Pusk\xE1s.",
      "Nicknamed The Greens (To Trifylli) and contests Greece\u2019s Derby of the Eternal Enemies."
    ],
    explanation: "Panathinaikos are 20-time Greek champions famous for their historic European campaigns."
  },
  {
    id: "cur-trail-76",
    type: "club_trail",
    topic: "Flanders Blues",
    category: "Club",
    answer: "Club Brugge",
    acceptedAliases: ["club brugge", "brugge"],
    clues: [
      'Founded in 1891 in West Flanders and nicknamed Blauw-Zwart ("Blue-Black").',
      "Coached by Ernst Happel in the late 1970s, losing both the 1976 UEFA Cup and 1978 European Cup finals to Liverpool.",
      "Remain the only Belgian club ever to play in a European Cup final.",
      "Plays at the Jan Breydel Stadium in the medieval canal city of Bruges."
    ],
    explanation: "Club Brugge dominate modern Belgian football with nearly 20 Pro League championships."
  },
  {
    id: "cur-trail-77",
    type: "club_trail",
    topic: "Brussels Mauves",
    category: "Club",
    answer: "Anderlecht",
    acceptedAliases: ["anderlecht", "rsc anderlecht"],
    clues: [
      "Founded in 1908 in a Brussels suburb and famous for its signature purple-and-white kits.",
      "Record 34-time Belgian First Division champions who won two Cup Winners\u2019 Cups (1976, 1978) and a UEFA Cup (1983).",
      "Neerpede academy developed Vincent Kompany, Romelu Lukaku, Youri Tielemans, and J\xE9r\xE9my Doku.",
      "Plays at Lotto Park in Brussels."
    ],
    explanation: "RSC Anderlecht remain Belgium\u2019s most decorated domestic and European club."
  },
  {
    id: "cur-trail-78",
    type: "club_trail",
    topic: "Alpine Talent Mill",
    category: "Club",
    answer: "Red Bull Salzburg",
    acceptedAliases: ["red bull salzburg", "rb salzburg", "salzburg"],
    clues: [
      "Originally established as Austria Salzburg in 1933 and reached the 1994 UEFA Cup final.",
      "Won ten consecutive Austrian Bundesliga titles from 2014 through 2023.",
      "Served as the European springboard for Sadio Man\xE9, Erling Haaland, and Dominik Szoboszlai.",
      "Plays in white-and-red in Mozart\u2019s birthplace city."
    ],
    explanation: "FC Red Bull Salzburg won the 2017 UEFA Youth League and became Europe\u2019s premier talent accelerator."
  },
  {
    id: "cur-trail-79",
    type: "club_trail",
    topic: "Donbas Miners",
    category: "Club",
    answer: "Shakhtar Donetsk",
    acceptedAliases: ["shakhtar donetsk", "shakhtar"],
    clues: [
      "Founded in 1936 as a coal miners\u2019 club in eastern Ukraine, featuring crossed hammers on its crest.",
      "Became the first\u2014and only\u2014Ukrainian club to win the UEFA Cup, defeating Werder Bremen in 2009.",
      "Built an iconic Brazilian pipeline featuring Fernandinho, Willian, Douglas Costa, and Fred.",
      "Plays in orange-and-black stripes despite spending years exiled from the Donbass Arena."
    ],
    explanation: "FC Shakhtar Donetsk won 15+ Ukrainian Premier League titles and famously beat Real Madrid home and away in 2020."
  },
  {
    id: "cur-trail-80",
    type: "club_trail",
    topic: "Kyiv European Pioneers",
    category: "Club",
    answer: "Dynamo Kyiv",
    acceptedAliases: ["dynamo kyiv", "dynamo kiev"],
    clues: [
      "Founded in 1927 and won 13 Soviet Top League titles\u2014more than any club in USSR history.",
      "Coached by tactical visionary Valeriy Lobanovskyi across three legendary spells.",
      "Won two European Cup Winners\u2019 Cups (1975, 1986) and produced Ballon d\u2019Or winners Oleh Blokhin, Ihor Belanov, and Andriy Shevchenko.",
      "Wears white-and-blue in Ukraine\u2019s capital city."
    ],
    explanation: "Dynamo Kyiv\u2019s Lobanovskyi teams revolutionized pressing and analytics decades before modern football caught up."
  },
  {
    id: "cur-trail-81",
    type: "club_trail",
    topic: "Belgrade Champions",
    category: "Club",
    answer: "Red Star Belgrade",
    acceptedAliases: ["red star belgrade", "red star", "crvena zvezda"],
    clues: [
      "Founded in 1945 by a youth anti-fascist sports society in Serbia\u2019s capital.",
      "Still the only Eastern European club besides Steaua Bucharest to win the European Cup.",
      "Beat Bayern Munich in the semi-finals and Marseille on penalties in Bari to win the 1991 European Cup.",
      "Nicknamed Crvena Zvezda and plays in front of the Delije at the Marakana."
    ],
    explanation: "Red Star Belgrade\u2019s 1991 golden generation starred Robert Prosine\u010Dki, Darko Pan\u010Dev, Dejan Savi\u0107evi\u0107, and Sini\u0161a Mihajlovi\u0107."
  },
  {
    id: "cur-trail-82",
    type: "club_trail",
    topic: "Zagreb Blues",
    category: "Club",
    answer: "Dinamo Zagreb",
    acceptedAliases: ["dinamo zagreb", "gnk dinamo zagreb"],
    clues: [
      "Founded in 1945 in Croatia\u2019s capital on the heritage of pre-war Gra\u0111anski.",
      "Developed World Cup finalists Luka Modri\u0107, Mateo Kova\u010Di\u0107, Jo\u0161ko Gvardiol, and Marcelo Brozovi\u0107.",
      "Staged a famous 3\u20130 comeback against Jos\xE9 Mourinho\u2019s Tottenham in 2021 via Mislav Or\u0161i\u0107\u2019s hat-trick.",
      'Nicknamed Plavi ("The Blues") and plays at Stadion Maksimir.'
    ],
    explanation: "GNK Dinamo Zagreb have dominated Croatian league football while running one of Europe\u2019s best academies."
  },
  {
    id: "cur-trail-83",
    type: "club_trail",
    topic: "Prague Iron",
    category: "Club",
    answer: "Sparta Prague",
    acceptedAliases: ["sparta prague", "ac sparta prague", "sparta praha"],
    clues: [
      "Founded in 1893 in Prague and wore dark maroon kits inspired by Arsenal since 1906.",
      'Nicknamed "Iron Sparta" during the interwar Mitropa Cup dynasty.',
      "Nurtured Pavel Nedv\u011Bd, Tom\xE1\u0161 Rosick\xFD, and Petr \u010Cech before their moves across Europe.",
      "Plays at Stadion Letn\xE1 across the Vltava River from city rivals Slavia."
    ],
    explanation: "AC Sparta Prague are the Czech Republic\u2019s most decorated club with over 35 combined Czechoslovak and Czech titles."
  },
  {
    id: "cur-trail-84",
    type: "club_trail",
    topic: "Seville Heroes of 1986",
    category: "Club",
    answer: "Steaua Bucharest",
    acceptedAliases: ["steaua bucharest", "fcsb", "steaua"],
    clues: [
      "Founded in 1947 as the sports club of the Romanian Army before entering the modern Liga I era.",
      "Went a European-record 104 league matches undefeated between 1986 and 1989.",
      "Stunned Barcelona in Seville to win the 1986 European Cup after Helmuth Duckadam saved all four shootout penalties.",
      "Represents Romania\u2019s capital city in red-and-blue."
    ],
    explanation: "Steaua Bucharest remain the first Eastern European club ever to lift the European Cup."
  },
  {
    id: "cur-trail-85",
    type: "club_trail",
    topic: "Budapest Greens",
    category: "Club",
    answer: "Ferencv\xE1ros",
    acceptedAliases: ["ferencvaros", "fradi", "ferencvarosi tc"],
    clues: [
      "Founded in 1899 in Budapest\u2019s 9th district and nicknamed Fradi.",
      "Produced Hungary\u2019s lone Ballon d\u2019Or winner Fl\xF3ri\xE1n Albert in 1967.",
      "Won the 1965 Inter-Cities Fairs Cup by beating Juventus in Turin.",
      "Wears green-and-white stripes at Groupama Ar\xE9na on the Danube."
    ],
    explanation: "Ferencv\xE1rosi TC hold over 35 Hungarian league championships\u2014comfortably the nation\u2019s all-time leaders."
  },
  {
    id: "cur-trail-86",
    type: "club_trail",
    topic: "Bundesliga Dinosaur",
    category: "Club",
    answer: "Hamburger SV",
    acceptedAliases: ["hamburger sv", "hamburg", "hsv"],
    clues: [
      "Traced to 1887 as Germany\u2019s oldest football institution carrying a blue-and-black diamond crest.",
      "Were the sole founding Bundesliga side never to suffer relegation until dropping down in 2018.",
      "Won the 1983 European Cup in Athens via Felix Magath\u2019s strike against Juventus.",
      "Nicknamed Der Dino and plays at the Volksparkstadion in northern Germany."
    ],
    explanation: "Hamburger SV won six German championships and signed Kevin Keegan during their golden 1970s\u201380s spell."
  },
  {
    id: "cur-trail-87",
    type: "club_trail",
    topic: "Weser River Greens",
    category: "Club",
    answer: "Werder Bremen",
    acceptedAliases: ["werder bremen", "bremen", "sv werder bremen"],
    clues: [
      "Founded in 1899 by 16-year-old students who won a football as a tug-of-war prize.",
      "Won the 1992 European Cup Winners\u2019 Cup under Otto Rehhagel.",
      "Completed a Bundesliga and DFB-Pokal double in 2003\u201304 under Thomas Schaaf with A\xEDlton and Micoud.",
      "Plays in green-and-white along the River Weser at the Weserstadion."
    ],
    explanation: "SV Werder Bremen are four-time German champions famed for miracle European nights at the Weserstadion."
  },
  {
    id: "cur-trail-88",
    type: "club_trail",
    topic: "Swabian Chest Stripe",
    category: "Club",
    answer: "VfB Stuttgart",
    acceptedAliases: ["vfb stuttgart", "stuttgart"],
    clues: [
      "Founded in 1893 as a rugby club before adding football in 1912 and adopting a bold red chest band in 1925.",
      "Won three Bundesliga titles (1984, 1992, 2007) alongside two earlier German championships.",
      "Finished runners-up ahead of Bayern Munich in 2023\u201324 under Sebastian Hoene\xDF and won the 2025 DFB-Pokal.",
      "Plays in Swabia at the MHPArena beside Germany\u2019s famed automotive plants."
    ],
    explanation: "VfB Stuttgart launched stars including J\xFCrgen Klinsmann, Mario G\xF3mez, Joshua Kimmich, and Antonio R\xFCdiger."
  },
  {
    id: "cur-trail-89",
    type: "club_trail",
    topic: "Main River Eagles",
    category: "Club",
    answer: "Eintracht Frankfurt",
    acceptedAliases: ["eintracht frankfurt", "frankfurt", "sge"],
    clues: [
      "Carries the crowned red eagle of its city coat of arms on its crest.",
      "Reached the 1960 European Cup final at Hampden Park, losing 7\u20133 to Real Madrid in one of football\u2019s greatest matches.",
      "Won the 1980 UEFA Cup and ended a 42-year European wait by winning the 2022 Europa League undefeated.",
      'Known as Die Adler ("The Eagles") and plays at Deutsche Bank Park.'
    ],
    explanation: "Eintracht Frankfurt conquered Barcelona\u2019s Camp Nou with 30,000 travelling fans en route to the 2022 Europa League title."
  },
  {
    id: "cur-trail-90",
    type: "club_trail",
    topic: "Ruhr Royal Blues",
    category: "Club",
    answer: "Schalke 04",
    acceptedAliases: ["schalke 04", "schalke", "fc schalke 04"],
    clues: [
      'Founded in 1904 by miners in Gelsenkirchen and nicknamed Die Knappen ("The Miners").',
      "Won seven German championships between 1934 and 1958, though none since the Bundesliga launched in 1963.",
      'Stunned Inter Milan on penalties to win the 1997 UEFA Cup as the "Eurofighters."',
      "Plays in royal blue at the Veltins-Arena in Germany\u2019s Ruhr region."
    ],
    explanation: "FC Schalke 04\u2019s Knappenschmiede academy developed Manuel Neuer, Mesut \xD6zil, Leroy San\xE9, and Julian Draxler."
  },
  {
    id: "cur-trail-91",
    type: "club_trail",
    topic: "Fohlenelf Legends",
    category: "Club",
    answer: "Borussia M\xF6nchengladbach",
    acceptedAliases: ["borussia monchengladbach", "monchengladbach", "gladbach", "bmg"],
    clues: [
      'Earned the nickname Die Fohlen ("The Foals") in the late 1960s for their fast, youthful attacking football.',
      "Won five Bundesliga titles in the 1970s powered by G\xFCnter Netzer, Jupp Heynckes, and Allan Simonsen.",
      "Captured two UEFA Cups (1975, 1979) and reached the 1977 European Cup final.",
      "Plays in green, black, and white at Borussia-Park."
    ],
    explanation: "Borussia M\xF6nchengladbach remain one of German football\u2019s most historic 1970s powerhouses."
  },
  {
    id: "cur-trail-92",
    type: "club_trail",
    topic: "Saxony Contenders",
    category: "Club",
    answer: "RB Leipzig",
    acceptedAliases: ["rb leipzig", "leipzig"],
    clues: [
      "Formed in 2009 after acquiring the fifth-tier playing licence of SSV Markranst\xE4dt.",
      "Earned four promotions in seven years to debut in the Bundesliga in 2016\u201317.",
      "Reached the 2020 UEFA Champions League semi-finals and lifted consecutive DFB-Pokals in 2022 and 2023.",
      "Known as Die Roten Bullen and plays at the Red Bull Arena in eastern Germany."
    ],
    explanation: "RB Leipzig\u2019s rapid rise transformed them into regular German Champions League contenders."
  },
  {
    id: "cur-trail-93",
    type: "club_trail",
    topic: "La Bombonera Giants",
    category: "Club",
    answer: "Boca Juniors",
    acceptedAliases: ["boca juniors", "boca"],
    clues: [
      "Chose their blue-and-gold colours after founders resolved to adopt the flag of the next ship entering Buenos Aires port\u2014a Swedish freighter.",
      "Nurtured Diego Maradona, Juan Rom\xE1n Riquelme, and Carlos Tevez.",
      "Won six Copa Libertadores trophies and three Intercontinental Cups (including beating Real Madrid in 2000).",
      "Nicknamed Los Xeneizes and plays inside the steep-walled La Bombonera."
    ],
    explanation: "Club Atl\xE9tico Boca Juniors contest the Supercl\xE1sico and rank among the most passionate clubs on Earth."
  },
  {
    id: "cur-trail-94",
    type: "club_trail",
    topic: "Buenos Aires Millionaires",
    category: "Club",
    answer: "River Plate",
    acceptedAliases: ["river plate", "ca river plate"],
    clues: [
      "Took their English-language name after co-founders saw crates stamped with their city\u2019s estuary title on the docks.",
      "Produced Alfredo Di St\xE9fano, Omar S\xEDvori, Hern\xE1n Crespo, Enzo Fern\xE1ndez, and Juli\xE1n \xC1lvarez.",
      "Defeated arch-rivals Boca Juniors in Madrid to lift the historic 2018 Copa Libertadores.",
      "Nicknamed Los Millonarios, wearing a red diagonal sash at El Monumental."
    ],
    explanation: "Club Atl\xE9tico River Plate hold the record for Argentine Primera Divisi\xF3n league championships."
  },
  {
    id: "cur-trail-95",
    type: "club_trail",
    topic: "Rio\u2019s Rubro-Negro",
    category: "Club",
    answer: "Flamengo",
    acceptedAliases: ["flamengo", "cr flamengo"],
    clues: [
      "Started in 1895 as a rowing club in Rio de Janeiro before adding football in 1911.",
      "Thrived in the early 1980s led by Zico, beating Liverpool 3\u20130 in the 1981 Intercontinental Cup.",
      "Boasts the largest domestic fanbase in Brazil and won Copa Libertadores titles in 2019 and 2022.",
      "Known as Meng\xE3o (Rubro-Negro) and shares the iconic Maracan\xE3 Stadium."
    ],
    explanation: "Clube de Regatas do Flamengo never dropped out of Brazil\u2019s top division and won three Copa Libertadores crowns."
  },
  {
    id: "cur-trail-96",
    type: "club_trail",
    topic: "S\xE3o Paulo Verd\xE3o",
    category: "Club",
    answer: "Palmeiras",
    acceptedAliases: ["palmeiras", "se palmeiras"],
    clues: [
      "Founded in 1914 as Palestra It\xE1lia by S\xE3o Paulo\u2019s Italian community before renaming during World War II.",
      "Named Brazil\u2019s greatest 20th-century domestic league winner and won the 2020 and 2021 Copas Libertadores back-to-back.",
      "Academy launched Gabriel Jesus, Endrick, and Est\xEAv\xE3o Willian.",
      'Known as O Verd\xE3o ("The Big Green") and plays at Allianz Parque.'
    ],
    explanation: "Sociedade Esportiva Palmeiras hold the all-time record for Brazilian S\xE9rie A league championships."
  },
  {
    id: "cur-trail-97",
    type: "club_trail",
    topic: "Pel\xE9\u2019s Port City",
    category: "Club",
    answer: "Santos",
    acceptedAliases: ["santos", "santos fc"],
    clues: [
      "Founded in 1912 on the coast of S\xE3o Paulo state and switched early to all-white uniforms.",
      "Became global legends in the 1960s behind Pel\xE9, winning two Copas Libertadores and two Intercontinental Cups.",
      "Later won the 2011 Copa Libertadores spearheaded by a teenage Neymar.",
      'Nicknamed Peixe ("The Fish") and plays at historic Vila Belmiro.'
    ],
    explanation: 'Santos FC famously fielded "Os Sant\xE1sticos," turning club friendlies worldwide into box-office tours.'
  },
  {
    id: "cur-trail-98",
    type: "club_trail",
    topic: "Tricolor Paulista",
    category: "Club",
    answer: "S\xE3o Paulo",
    acceptedAliases: ["sao paulo", "s\xE3o paulo", "sao paulo fc"],
    clues: [
      "Formed in 1930 and refounded in 1935, adopting black, white, and red stripes from the state\u2019s colours.",
      "Won back-to-back Copas Libertadores and Intercontinental Cups (1992, 1993) under Tel\xEA Santana.",
      "Won a third Intercontinental/Club World Cup in 2005 led by 131-goal goalkeeper Rog\xE9rio Ceni.",
      "Known as Tricolor Paulista and plays at the Est\xE1dio do Morumbi."
    ],
    explanation: "S\xE3o Paulo FC are the only Brazilian club to win three World Club championships (1992, 1993, 2005)."
  },
  {
    id: "cur-trail-99",
    type: "club_trail",
    topic: "King of Cups",
    category: "Club",
    answer: "Independiente",
    acceptedAliases: ["independiente", "ca independiente"],
    clues: [
      "Established in 1905 in Avellaneda after young clerks broke away from a department store team.",
      "Switched to bright red kits after watching touring Nottingham Forest in 1908.",
      "Won an all-time record seven Copa Libertadores titles, including four straight from 1972 to 1975.",
      'Known as El Rey de Copas ("The King of Cups") in Argentine football.'
    ],
    explanation: "Club Atl\xE9tico Independiente nurtured Sergio Ag\xFCero and lifted 18 major international trophies."
  },
  {
    id: "cur-trail-100",
    type: "club_trail",
    topic: "Montevideo Carboneros",
    category: "Club",
    answer: "Pe\xF1arol",
    acceptedAliases: ["penarol", "pe\xF1arol", "ca penarol"],
    clues: [
      "Roots trace to 1891 railway workers at the Central Uruguay Railway Cricket Club in Montevideo.",
      "Won the inaugural edition of the Copa Libertadores in 1960 and defended it in 1961.",
      "Collected five Copas Libertadores and three Intercontinental Cups (beating Real Madrid, Benfica, and Aston Villa).",
      'Nicknamed Los Carboneros ("The Coal Miners") wearing yellow-and-black stripes.'
    ],
    explanation: "Club Atl\xE9tico Pe\xF1arol contest Uruguay\u2019s Supercl\xE1sico against Nacional and rank among South America\u2019s founding giants."
  },
  {
    id: "cur-trail-101",
    type: "club_trail",
    topic: "Uruguayan Tricolores",
    category: "Club",
    answer: "Nacional",
    acceptedAliases: ["nacional", "club nacional de football"],
    clues: [
      "Founded in 1899 by Uruguayan university students as South America\u2019s first club formed strictly for local citizens rather than British expats.",
      "Plays at Gran Parque Central, which staged the first matches of the inaugural 1930 FIFA World Cup.",
      "Won three Copas Libertadores and three Intercontinental Cups (1971, 1980, 1988).",
      "Launched Luis Su\xE1rez and wears white, blue, and red in Montevideo."
    ],
    explanation: "Club Nacional de Football boast three undefeated Intercontinental Cup wins and over 45 Uruguayan league titles."
  },
  {
    id: "cur-trail-102",
    type: "club_trail",
    topic: "Azteca Eagles",
    category: "Club",
    answer: "Club Am\xE9rica",
    acceptedAliases: ["club america", "club am\xE9rica", "america"],
    clues: [
      "Founded on October 12, 1916\u2014Columbus Day\u2014inspired by two college teams combining across the Americas.",
      "Hold the all-time records for both Mexican Liga MX titles and CONCACAF Champions Cup trophies.",
      "Produced Mexican legends Cuauht\xE9moc Blanco, Guillermo Ochoa, and Ra\xFAl Jim\xE9nez.",
      'Nicknamed Las \xC1guilas ("The Eagles") and plays at the cavernous Estadio Azteca.'
    ],
    explanation: "Club Am\xE9rica dominate Mexican club honours and recently swept a rare Liga MX tricampeonato."
  },
  {
    id: "cur-trail-103",
    type: "club_trail",
    topic: "MLS Trailblazers",
    category: "Club",
    answer: "LA Galaxy",
    acceptedAliases: ["la galaxy", "los angeles galaxy", "galaxy"],
    clues: [
      "Charter member of Major League Soccer in 1996, named to evoke Hollywood stars.",
      "Triggered MLS\u2019s Designated Player rule in 2007 by signing global icon David Beckham.",
      "Fielded Landon Donovan, Robbie Keane, and Zlatan Ibrahimovi\u0107 while winning an MLS-record six MLS Cups.",
      "Plays in Carson near Los Angeles and won their sixth MLS Cup in 2024."
    ],
    explanation: "LA Galaxy lead all Major League Soccer franchises with six MLS Cup championships."
  },
  {
    id: "cur-trail-104",
    type: "club_trail",
    topic: "South Florida Herons",
    category: "Club",
    answer: "Inter Miami",
    acceptedAliases: ["inter miami", "inter miami cf"],
    clues: [
      "Co-owned by David Beckham and unveiled in South Florida before debuting in Major League Soccer in 2020.",
      "Crest depicts two white herons standing back-to-back with interlocked legs.",
      "Transformed global attention in 2023 by signing Lionel Messi alongside Sergio Busquets, Jordi Alba, and Luis Su\xE1rez.",
      "Wears distinctive pink shirts and won the 2024 MLS Supporters\u2019 Shield and 2025 MLS Cup."
    ],
    explanation: "Inter Miami CF captured the 2023 Leagues Cup, 2024 Supporters\u2019 Shield, and 2025 MLS Cup."
  },
  {
    id: "cur-trail-105",
    type: "club_trail",
    topic: "Riyadh Blue Waves",
    category: "Club",
    answer: "Al Hilal",
    acceptedAliases: ["al hilal", "al-hilal"],
    clues: [
      'Founded in Riyadh in 1957 as "Olympic Club" before King Saud renamed it to symbolize a crescent moon.',
      "Hold the all-time Asian Football Confederation record with four Asian Champions League titles.",
      "Set a Guinness World Record streak of 34 consecutive competitive wins during 2023\u201324 under Jorge Jesus.",
      "Plays in royal blue in Saudi Arabia\u2019s capital."
    ],
    explanation: "Al Hilal SFC are the most decorated club in Saudi Pro League and AFC Champions League history."
  },
  {
    id: "cur-trail-106",
    type: "club_trail",
    topic: "Cairo Red Devils",
    category: "Club",
    answer: "Al Ahly",
    acceptedAliases: ["al ahly", "al-ahly"],
    clues: [
      "Founded in Cairo in 1907 as a patriotic social club supporting Egyptian independence students.",
      "Voted CAF African Club of the Century in 2000.",
      "Hold the overwhelming all-time record for CAF Champions League titles (12) and Egyptian Premier League crowns (40+).",
      "Nicknamed the Red Devils in Cairo, playing in front of passionate fans at Cairo International Stadium."
    ],
    explanation: "Al Ahly SC of Egypt stand among the most trophy-laden football clubs anywhere on Earth."
  }
];

// src/data/rareCallBankPart1.ts
var RARE_CALL_ENTRIES_PART_1 = [
  // ==========================================
  // 1. PREMIER LEAGUE & ENGLISH FOOTBALL (12)
  // ==========================================
  {
    id: "cur-rare-11",
    topic: "English Top-Flight Champions",
    prompt: "Name any club that has won the English top-flight league title (First Division or Premier League, 1888\u20132026).",
    criteria: "Must be one of the 24 clubs to win England\u2019s top division in any season from 1888\u201389 through 2025\u201326.",
    hint: "Includes the 7 Premier League champions plus 17 historic First Division winners like Everton, Aston Villa, Leeds, Newcastle, Wolves, and Derby.",
    difficulty: 1,
    note: "Includes all 24 all-time English top-flight champions through Arsenal\u2019s 2025\u201326 title.",
    explanation: "Man Utd, Liverpool, and Arsenal are rapid shouts, while Portsmouth (1949, 1950), Ipswich Town (1962), and 1898 champions Sheffield United hit rare yardage.",
    acceptedAnswers: [
      ["Manchester United", 10, "20 titles", ["man utd", "manchester utd", "man united", "utd"]],
      ["Liverpool", 12, "20 titles (incl. 2024\u201325)"],
      ["Arsenal", 14, "14 titles (incl. 2025\u201326)"],
      ["Manchester City", 16, "10 titles"],
      ["Chelsea", 18, "6 titles"],
      ["Everton", 24, "9 titles (last 1986\u201387)"],
      ["Aston Villa", 28, "7 titles (last 1980\u201381)", ["villa"]],
      ["Leicester City", 34, "2015\u201316", ["leicester"]],
      ["Tottenham Hotspur", 36, "1950\u201351, 1960\u201361", ["tottenham", "spurs"]],
      ["Leeds United", 40, "3 titles (last 1991\u201392)", ["leeds"]],
      ["Newcastle United", 44, "4 titles (last 1926\u201327)", ["newcastle"]],
      ["Blackburn Rovers", 50, "1912, 1914, 1995", ["blackburn"]],
      ["Nottingham Forest", 54, "1977\u201378", ["forest"]],
      ["Sunderland", 58, "6 titles (last 1935\u201336)"],
      ["Wolverhampton Wanderers", 64, "3 titles (1950s)", ["wolves"]],
      ["Sheffield Wednesday", 70, "4 titles (last 1929\u201330)", ["wednesday"]],
      ["Derby County", 74, "1971\u201372, 1974\u201375", ["derby"]],
      ["Ipswich Town", 80, "1961\u201362", ["ipswich"]],
      ["Burnley", 84, "1920\u201321, 1959\u201360"],
      ["Preston North End", 88, "1888\u201389, 1889\u201390", ["preston"]],
      ["Portsmouth", 92, "1948\u201349, 1949\u201350", ["pompey"]],
      ["West Bromwich Albion", 95, "1919\u201320", ["west brom", "wba"]],
      ["Huddersfield Town", 97, "Three-peat 1923\u201326", ["huddersfield"]],
      ["Sheffield United", 100, "1897\u201398", ["sheff utd", "blades"]]
    ]
  },
  {
    id: "cur-rare-12",
    topic: "Golden Boot Strikers",
    prompt: "Name a player who won (or shared) the Premier League Golden Boot since 1992\u201393.",
    criteria: "Official Premier League top goalscorer in any single season from 1992\u201393 to 2025\u201326.",
    hint: "Think of iconic Arsenal, Man Utd, Liverpool, Spurs, Chelsea, and Blackburn goalscorers.",
    difficulty: 2,
    note: "Verified through Erling Haaland (2025\u201326, 27 goals) and Mohamed Salah (2024\u201325, 29 goals).",
    explanation: "Haaland, Salah, Kane, and Henry are common shouts, whereas Teddy Sheringham (1992\u201393) and Chris Sutton (1997\u201398) go the full distance.",
    acceptedAnswers: [
      ["Erling Haaland", 12, "2022\u201323, 2023\u201324, 2025\u201326", ["haaland"]],
      ["Mohamed Salah", 14, "4x winner (incl. 2024\u201325)", ["salah", "mo salah"]],
      ["Harry Kane", 16, "3x winner", ["kane"]],
      ["Thierry Henry", 20, "4x winner", ["henry"]],
      ["Alan Shearer", 22, "3x winner", ["shearer"]],
      ["Cristiano Ronaldo", 24, "2007\u201308", ["ronaldo", "cr7"]],
      ["Robin van Persie", 32, "2011\u201312, 2012\u201313", ["van persie", "rvp"]],
      ["Didier Drogba", 36, "2006\u201307, 2009\u201310", ["drogba"]],
      ["Sergio Aguero", 38, "2014\u201315", ["aguero"]],
      ["Luis Suarez", 40, "2013\u201314", ["suarez"]],
      ["Jamie Vardy", 44, "2019\u201320", ["vardy"]],
      ["Son Heung-min", 42, "2021\u201322 shared", ["son", "sonny"]],
      ["Pierre-Emerick Aubameyang", 52, "2018\u201319 shared", ["aubameyang"]],
      ["Sadio Mane", 54, "2018\u201319 shared", ["mane"]],
      ["Ruud van Nistelrooy", 56, "2002\u201303", ["van nistelrooy", "rvn"]],
      ["Michael Owen", 60, "1997\u201398, 1998\u201399 shared", ["owen"]],
      ["Dimitar Berbatov", 68, "2010\u201311 shared", ["berbatov"]],
      ["Carlos Tevez", 66, "2010\u201311 shared", ["tevez"]],
      ["Nicolas Anelka", 72, "2008\u201309", ["anelka"]],
      ["Jimmy Floyd Hasselbaink", 76, "1998\u201399, 2000\u201301", ["hasselbaink"]],
      ["Dwight Yorke", 80, "1998\u201399 shared", ["yorke"]],
      ["Andy Cole", 84, "1993\u201394", ["cole", "andrew cole"]],
      ["Kevin Phillips", 88, "1999\u20132000 (Sunderland)", ["phillips"]],
      ["Dion Dublin", 92, "1997\u201398 shared", ["dublin"]],
      ["Teddy Sheringham", 94, "1992\u201393 inaugural", ["sheringham"]],
      ["Chris Sutton", 100, "1997\u201398 shared (Blackburn)", ["sutton"]]
    ]
  },
  {
    id: "cur-rare-13",
    topic: "Pre-1992 Champions",
    prompt: "Name an English club that won the old First Division title before 1992, but has NEVER won the Premier League.",
    criteria: "Won the English top flight between 1888 and 1992 without winning a title in the Premier League era (1992\u20132026).",
    hint: "17 English clubs hold pre-1992 league crowns without a Premier League trophy.",
    difficulty: 3,
    note: "Verified against all 24 all-time English champions minus the 7 Premier League winners.",
    explanation: "Everton, Aston Villa, and Leeds United are familiar heritage champions, while Huddersfield Town, Portsmouth, and 1897\u201398 winners Sheffield United soar into the upper tiers.",
    acceptedAnswers: [
      ["Everton", 18, "9 titles (last 1986\u201387)"],
      ["Aston Villa", 22, "7 titles (last 1980\u201381)", ["villa"]],
      ["Tottenham Hotspur", 20, "2 titles (1950\u201351, 1960\u201361)", ["tottenham", "spurs"]],
      ["Leeds United", 28, "3 titles (last 1991\u201392)", ["leeds"]],
      ["Newcastle United", 30, "4 titles (last 1926\u201327)", ["newcastle"]],
      ["Nottingham Forest", 38, "1977\u201378", ["forest"]],
      ["Sunderland", 44, "6 titles (last 1935\u201336)"],
      ["Wolverhampton Wanderers", 52, "3 titles (1950s)", ["wolves"]],
      ["Sheffield Wednesday", 60, "4 titles (last 1929\u201330)", ["wednesday"]],
      ["Derby County", 64, "2 titles (1971\u201372, 1974\u201375)", ["derby"]],
      ["Ipswich Town", 72, "1961\u201362", ["ipswich"]],
      ["Burnley", 76, "2 titles (1920\u201321, 1959\u201360)"],
      ["Preston North End", 80, "Inaugural Invincibles 1888\u201390", ["preston"]],
      ["Portsmouth", 86, "1948\u201349, 1949\u201350", ["pompey"]],
      ["West Bromwich Albion", 90, "1919\u201320", ["west brom", "wba"]],
      ["Huddersfield Town", 94, "Three-peat 1923\u201326", ["huddersfield"]],
      ["Sheffield United", 100, "1897\u201398", ["sheff utd", "blades"]]
    ]
  },
  {
    id: "cur-rare-14",
    topic: "PFA Players\u2019 Player",
    prompt: "Name any winner of the PFA Men\u2019s Players\u2019 Player of the Year award in the Premier League era (1992\u201393 onward).",
    criteria: "Voted PFA Men\u2019s Players\u2019 Player of the Year for any season from 1992\u201393 through 2025\u201326.",
    hint: "Includes recent icons like Salah (3x), Bruno Fernandes, Foden, Haaland, and 1990s stars.",
    difficulty: 3,
    note: "Includes Mohamed Salah (2024\u201325) and Bruno Fernandes (2025\u201326).",
    explanation: "Salah, De Bruyne, and Henry are rapid picks, while David Ginola (1999) and Aston Villa\u2019s Paul McGrath (1993) hit the deepest corners.",
    acceptedAnswers: [
      ["Mohamed Salah", 14, "2017\u201318, 2021\u201322, 2024\u201325", ["salah", "mo salah"]],
      ["Kevin De Bruyne", 18, "2019\u201320, 2020\u201321", ["de bruyne", "kdb"]],
      ["Erling Haaland", 20, "2022\u201323", ["haaland"]],
      ["Bruno Fernandes", 24, "2025\u201326", ["bruno", "fernandes"]],
      ["Phil Foden", 26, "2023\u201324", ["foden"]],
      ["Cristiano Ronaldo", 22, "2006\u201307, 2007\u201308", ["ronaldo", "cr7"]],
      ["Thierry Henry", 26, "2002\u201303, 2003\u201304", ["henry"]],
      ["Virgil van Dijk", 34, "2018\u201319", ["van dijk", "vvd"]],
      ["Eden Hazard", 38, "2014\u201315", ["hazard"]],
      ["N\u2019Golo Kante", 40, "2016\u201317", ["kante", "ngolo kante"]],
      ["Riyad Mahrez", 44, "2015\u201316", ["mahrez"]],
      ["Gareth Bale", 46, "2010\u201311, 2012\u201313", ["bale"]],
      ["Luis Suarez", 48, "2013\u201314", ["suarez"]],
      ["Robin van Persie", 52, "2011\u201312", ["van persie", "rvp"]],
      ["Wayne Rooney", 50, "2009\u201310", ["rooney"]],
      ["Steven Gerrard", 56, "2005\u201306", ["gerrard"]],
      ["Alan Shearer", 58, "1994\u201395, 1996\u201397", ["shearer"]],
      ["Eric Cantona", 62, "1993\u201394", ["cantona"]],
      ["John Terry", 66, "2004\u201305", ["terry"]],
      ["Ryan Giggs", 68, "2008\u201309", ["giggs"]],
      ["Roy Keane", 72, "1999\u20132000", ["keane"]],
      ["Dennis Bergkamp", 74, "1997\u201398", ["bergkamp"]],
      ["Ruud van Nistelrooy", 78, "2001\u201302", ["van nistelrooy", "rvn"]],
      ["Teddy Sheringham", 84, "2000\u201301", ["sheringham"]],
      ["Les Ferdinand", 88, "1995\u201396", ["ferdinand"]],
      ["David Ginola", 92, "1998\u201399", ["ginola"]],
      ["Paul McGrath", 100, "1992\u201393 (Aston Villa)", ["mcgrath"]]
    ]
  },
  {
    id: "cur-rare-15",
    topic: "PL & UCL Double Stars",
    prompt: "Name a player who won BOTH the Premier League title AND the UEFA Champions League (with any clubs).",
    criteria: "Earned winners\u2019 medals in both the English Premier League (1992\u20132026) and the UEFA Champions League.",
    hint: "Think of title-winning Man Utd, Chelsea, Man City, and Liverpool squads, plus Arsenal/Leicester champs who won the UCL elsewhere.",
    difficulty: 2,
    note: "Covers players who won the PL and UCL either at the same club or with different clubs (e.g. Thierry Henry, Gerard Pique, Arjen Robben).",
    explanation: "Ronaldo, Salah, and De Bruyne are quick opens; 1999 Treble defender Wes Brown and Chelsea/Real Madrid wing-back Nicolas Anelka hit deep range.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "Man Utd PL & UCL; Real Madrid UCL", ["ronaldo", "cr7"]],
      ["Mohamed Salah", 14, "Liverpool PL & UCL", ["salah", "mo salah"]],
      ["Kevin De Bruyne", 16, "Man City PL & UCL", ["de bruyne", "kdb"]],
      ["Erling Haaland", 18, "Man City PL & UCL", ["haaland"]],
      ["Rodri", 20, "Man City PL & UCL"],
      ["Virgil van Dijk", 22, "Liverpool PL & UCL", ["van dijk", "vvd"]],
      ["Thierry Henry", 24, "Arsenal PL; Barcelona UCL", ["henry"]],
      ["Wayne Rooney", 26, "Man Utd PL & UCL", ["rooney"]],
      ["Didier Drogba", 28, "Chelsea PL & UCL", ["drogba"]],
      ["Frank Lampard", 30, "Chelsea PL & UCL", ["lampard"]],
      ["John Terry", 32, "Chelsea PL & UCL", ["terry"]],
      ["Petr Cech", 34, "Chelsea PL & UCL", ["cech"]],
      ["Ashley Cole", 36, "Arsenal/Chelsea PL; Chelsea UCL", ["cole"]],
      ["N\u2019Golo Kante", 38, "Leicester/Chelsea PL; Chelsea UCL", ["kante", "ngolo kante"]],
      ["Riyad Mahrez", 42, "Leicester/Man City PL; Man City UCL", ["mahrez"]],
      ["Ryan Giggs", 44, "Man Utd PL & UCL", ["giggs"]],
      ["Paul Scholes", 46, "Man Utd PL & UCL", ["scholes"]],
      ["Rio Ferdinand", 48, "Man Utd PL & UCL", ["ferdinand"]],
      ["Nemanja Vidic", 52, "Man Utd PL & UCL", ["vidic"]],
      ["Carlos Tevez", 54, "Man Utd/City PL; Man Utd UCL", ["tevez"]],
      ["Sadio Mane", 56, "Liverpool PL & UCL", ["mane"]],
      ["Trent Alexander-Arnold", 58, "Liverpool PL & UCL", ["alexander-arnold", "trent", "taa"]],
      ["Alisson", 60, "Liverpool PL & UCL", ["alisson becker"]],
      ["Gerard Pique", 64, "Man Utd PL; Man Utd/Barca UCL", ["pique"]],
      ["Arjen Robben", 68, "Chelsea PL; Bayern UCL", ["robben"]],
      ["David Beckham", 72, "Man Utd PL & UCL", ["beckham"]],
      ["Peter Schmeichel", 76, "Man Utd PL & UCL", ["schmeichel"]],
      ["Michael Carrick", 80, "Man Utd PL & UCL", ["carrick"]],
      ["Patrice Evra", 84, "Man Utd PL & UCL", ["evra"]],
      ["Nicolas Anelka", 88, "Arsenal/Chelsea PL; Real Madrid UCL", ["anelka"]],
      ["Jaap Stam", 94, "Man Utd PL & UCL", ["stam"]],
      ["Wes Brown", 100, "Man Utd PL & UCL (1999, 2008)", ["brown"]]
    ]
  },
  {
    id: "cur-rare-16",
    topic: "Wembley & Cardiff Silverware",
    prompt: "Name any club that has won the men\u2019s FA Cup since 1970 (1969\u201370 through 2025\u201326).",
    criteria: "Won the FA Cup final in any season from 1969\u201370 through 2025\u201326.",
    hint: "Includes the traditional giants plus classic underdog triumphs in 1973, 1976, 1978, 1987, 1988, 2008, 2013, 2021, and 2025.",
    difficulty: 2,
    note: "Includes all 18 winners from Chelsea (1970) through Crystal Palace (2025) and Man City (2026).",
    explanation: "Arsenal, Chelsea, and Man Utd dominate modern FA Cup finals, while Ipswich Town (1978), Coventry City (1987), and Wigan Athletic (2013) reach peak yardage.",
    acceptedAnswers: [
      ["Arsenal", 12, "11 wins since 1970"],
      ["Manchester United", 16, "10 wins since 1970", ["man utd", "manchester utd", "man united"]],
      ["Chelsea", 18, "8 wins since 1970"],
      ["Liverpool", 20, "7 wins since 1970"],
      ["Manchester City", 22, "2011, 2019, 2023, 2026", ["man city"]],
      ["Tottenham Hotspur", 30, "1981, 1982, 1991", ["tottenham", "spurs"]],
      ["Crystal Palace", 36, "2025 (first major trophy)", ["palace"]],
      ["Leicester City", 42, "2021", ["leicester"]],
      ["Everton", 48, "1984, 1995"],
      ["West Ham United", 56, "1975, 1980", ["west ham", "hammers"]],
      ["Portsmouth", 68, "2008", ["pompey"]],
      ["Wigan Athletic", 74, "2013 vs Man City", ["wigan"]],
      ["Leeds United", 78, "1972", ["leeds"]],
      ["Sunderland", 82, "1973 vs Leeds"],
      ["Southampton", 86, "1976 vs Man Utd", ["saints"]],
      ["Wimbledon", 92, "1988 Crazy Gang", ["wimbledon fc"]],
      ["Coventry City", 96, "1987 vs Spurs", ["coventry"]],
      ["Ipswich Town", 100, "1978 vs Arsenal", ["ipswich"]]
    ]
  },
  {
    id: "cur-rare-17",
    topic: "League Cup Champions",
    prompt: "Name any club that has won England\u2019s League Cup (Carabao / EFL Cup) since 1985.",
    criteria: "Lifted the League Cup in any final from 1984\u201385 through 2025\u201326.",
    hint: "Look beyond the Manchester/Liverpool/Chelsea winners to 1985\u20131996 shock heroes like Norwich, Oxford, Luton, Forest, Sheff Wed, and Aston Villa.",
    difficulty: 3,
    note: "Includes all 18 winners from Norwich City (1985) through Newcastle United (2025) and Man City (2026).",
    explanation: "Newcastle\u2019s 2025 trophy ended a long wait, while Luton Town (1988) and 1986 winners Oxford United claim top distance points.",
    acceptedAnswers: [
      ["Manchester City", 14, "6 wins since 2014 (incl. 2026)", ["man city"]],
      ["Liverpool", 16, "7 wins since 1995"],
      ["Manchester United", 20, "6 wins since 1992", ["man utd", "manchester utd", "man united"]],
      ["Chelsea", 24, "1998, 2005, 2007, 2015"],
      ["Arsenal", 28, "1987, 1993"],
      ["Newcastle United", 34, "2025", ["newcastle"]],
      ["Tottenham Hotspur", 38, "1999, 2008", ["tottenham", "spurs"]],
      ["Aston Villa", 48, "1994, 1996", ["villa"]],
      ["Leicester City", 54, "1997, 2000", ["leicester"]],
      ["Nottingham Forest", 62, "1989, 1990", ["forest"]],
      ["Blackburn Rovers", 68, "2002", ["blackburn"]],
      ["Swansea City", 76, "2013", ["swansea"]],
      ["Middlesbrough", 80, "2004", ["boro"]],
      ["Birmingham City", 84, "2011 vs Arsenal", ["birmingham"]],
      ["Sheffield Wednesday", 88, "1991 vs Man Utd", ["wednesday"]],
      ["Norwich City", 92, "1985 vs Sunderland", ["norwich"]],
      ["Luton Town", 96, "1988 vs Arsenal", ["luton"]],
      ["Oxford United", 100, "1986 vs QPR", ["oxford"]]
    ]
  },
  {
    id: "cur-rare-18",
    topic: "Four-Goal Hauls",
    prompt: "Name a player who scored 4 or more goals in a single Premier League match.",
    criteria: "Netted 4 or 5 goals in a single Premier League fixture (1992\u2013present).",
    hint: "Think of Man City, Chelsea, Spurs, Arsenal, and Liverpool forwards\u2014plus one 1993 Norwich icon.",
    difficulty: 4,
    note: "Includes five-goal hauls (Cole, Shearer, Defoe, Berbatov, Aguero) and four-goal blasts (Palmer, Haaland, Salah, Son, etc.).",
    explanation: "Haaland, Cole Palmer, and Aguero come straight to mind, while Georginio Wijnaldum (2015), Mark Viduka (2000), and Norwich\u2019s Efan Ekoku (1993) hit peak yardage.",
    acceptedAnswers: [
      ["Erling Haaland", 14, "4 vs Wolves (2024)", ["haaland"]],
      ["Cole Palmer", 18, "4 vs Everton & Brighton (2024)", ["palmer"]],
      ["Mohamed Salah", 22, "4 vs Watford (2018)", ["salah", "mo salah"]],
      ["Sergio Aguero", 26, "5 vs Newcastle (2015)", ["aguero"]],
      ["Harry Kane", 28, "4 vs Leicester (2017)", ["kane"]],
      ["Son Heung-min", 34, "4 vs Southampton (2020)", ["son", "sonny"]],
      ["Luis Suarez", 36, "4 vs Norwich (2013)", ["suarez"]],
      ["Thierry Henry", 40, "4 vs Leeds (2004)", ["henry"]],
      ["Alan Shearer", 42, "5 vs Sheff Wed (1999)", ["shearer"]],
      ["Wayne Rooney", 44, "4 vs Hull (2010)", ["rooney"]],
      ["Frank Lampard", 50, "4 vs Derby & Villa", ["lampard"]],
      ["Kevin De Bruyne", 48, "4 vs Wolves (2022)", ["de bruyne", "kdb"]],
      ["Andrey Arshavin", 58, "4 at Anfield (2009)", ["arshavin"]],
      ["Dimitar Berbatov", 62, "5 vs Blackburn (2010)", ["berbatov"]],
      ["Jermain Defoe", 64, "5 vs Wigan (2009)", ["defoe"]],
      ["Ole Gunnar Solskjaer", 68, "4 at Nottingham Forest (1999)", ["solskjaer"]],
      ["Robbie Fowler", 70, "4 vs Bolton (1995)", ["fowler"]],
      ["Andy Cole", 72, "5 vs Ipswich (1995)", ["cole"]],
      ["Gabriel Jesus", 74, "4 vs Watford (2022)", ["jesus"]],
      ["Michail Antonio", 78, "4 at Norwich (2020)", ["antonio"]],
      ["Georginio Wijnaldum", 82, "4 vs Norwich (2015)", ["wijnaldum", "gini"]],
      ["Edin Dzeko", 84, "4 at Spurs (2011)", ["dzeko"]],
      ["Mark Viduka", 88, "4 vs Liverpool (2000)", ["viduka"]],
      ["Louis Saha", 90, "4 vs Blackpool (2011)", ["saha"]],
      ["Yakubu", 93, "4 for Portsmouth & Blackburn", ["yakubu aiyegbeni"]],
      ["Efan Ekoku", 100, "4 for Norwich at Everton (1993)", ["ekoku"]]
    ]
  },
  {
    id: "cur-rare-19",
    topic: "Manchester Divide",
    prompt: "Name a player who made senior competitive appearances for BOTH Manchester United and Manchester City.",
    criteria: "Played official first-team football for both Manchester United and Manchester City.",
    hint: "Includes a World Cup-winning Argentine striker, a legendary Danish keeper, a Ballon d\u2019Or forward, and 1970s\u20131990s derby switchers.",
    difficulty: 3,
    note: "Verified senior competitive appearances across both Manchester clubs (youth-only spells excluded).",
    explanation: "Carlos Tevez and Peter Schmeichel are textbook picks, whereas 1980s winger Peter Barnes, John Gidman, and 1906 pioneer Sandy Turnbull carry huge yardage.",
    acceptedAnswers: [
      ["Carlos Tevez", 14, "Man Utd 2007\u201309, Man City 2009\u201313", ["tevez"]],
      ["Peter Schmeichel", 20, "Man Utd 1991\u201399, Man City 2002\u201303", ["schmeichel"]],
      ["Andy Cole", 30, "Man Utd 1995\u20132001, Man City 2005\u201306", ["cole", "andrew cole"]],
      ["Denis Law", 38, "Man City & Man Utd legend", ["law"]],
      ["Owen Hargreaves", 52, "Man Utd 2007\u201311, Man City 2011\u201312", ["hargreaves"]],
      ["Andrei Kanchelskis", 62, "Man Utd 1991\u201395, Man City 2001 loan", ["kanchelskis"]],
      ["Brian Kidd", 68, "Man Utd 1967\u201374, Man City 1976\u201379", ["kidd"]],
      ["Billy Meredith", 74, "Turn-of-the-century star for both", ["meredith"]],
      ["Sammy McIlroy", 78, "Man Utd 1971\u201382, Man City 1985\u201386", ["mcilroy"]],
      ["Mark Robins", 82, "Man Utd 1986\u201392, Man City 1999", ["robins"]],
      ["Terry Cooke", 86, "Man Utd 1994\u201399, Man City 1999\u20132002", ["cooke"]],
      ["Peter Barnes", 90, "Man City 1974\u201379, Man Utd 1985\u201387", ["barnes"]],
      ["John Gidman", 94, "Man Utd 1981\u201386, Man City 1986\u201388", ["gidman"]],
      ["Wyn Davies", 97, "Man City 1971\u201372, Man Utd 1972\u201373", ["davies"]],
      ["Sandy Turnbull", 100, "Man City 1902\u201306, Man Utd 1906\u201315", ["turnbull"]]
    ]
  },
  {
    id: "cur-rare-20",
    topic: "Southern Premier Clubs",
    prompt: "Name any club from Greater London OR Southern England (South East & South West) that has played in the Premier League since 1992.",
    criteria: "Club based in Greater London, South East England, or South West England (plus Home Counties) with at least one Premier League season (1992\u20132026).",
    hint: "Includes London\u2019s 10 PL sides alongside South Coast, Thames Valley, and Home Counties clubs like Brighton, Southampton, Bournemouth, Watford, Reading, and Swindon.",
    difficulty: 2,
    note: "Covers all 18 London, South East, South West, and immediate Home Counties PL sides.",
    explanation: "Arsenal, Chelsea, and Spurs are automatic, whereas Reading, Charlton Athletic, Wimbledon, and Swindon Town stretch the range.",
    acceptedAnswers: [
      ["Arsenal", 10, "North London (ever-present)"],
      ["Chelsea", 12, "West London (ever-present)"],
      ["Tottenham Hotspur", 14, "North London (ever-present)", ["tottenham", "spurs"]],
      ["West Ham United", 20, "East London", ["west ham", "hammers"]],
      ["Crystal Palace", 24, "South London", ["palace"]],
      ["Brighton & Hove Albion", 26, "Sussex South Coast", ["brighton"]],
      ["Fulham", 30, "West London"],
      ["Brentford", 34, "West London"],
      ["Bournemouth", 38, "Dorset South Coast", ["afc bournemouth"]],
      ["Southampton", 42, "Hampshire South Coast", ["saints"]],
      ["Watford", 54, "Hertfordshire"],
      ["Luton Town", 62, "2023\u201324", ["luton"]],
      ["Queens Park Rangers", 68, "1992\u201396, 2011\u201315", ["qpr"]],
      ["Portsmouth", 74, "2003\u201310", ["pompey"]],
      ["Charlton Athletic", 80, "1998\u20132007 spells", ["charlton"]],
      ["Reading", 86, "2006\u201308, 2012\u201313"],
      ["Wimbledon", 92, "1992\u20132000 Crazy Gang", ["wimbledon fc"]],
      ["Swindon Town", 100, "1993\u201394 (Wiltshire)", ["swindon"]]
    ]
  },
  {
    id: "cur-rare-21",
    topic: "Northern Powerhouses",
    prompt: "Name any club from Northern England (North West, Yorkshire, or North East) that has competed in the Premier League.",
    criteria: "Club based in North West England, Yorkshire, or North East England to appear in the Premier League (1992\u20132026).",
    hint: "Spans Manchester and Merseyside giants alongside Yorkshire, Lancashire, and North-East sides like Leeds, Newcastle, Blackburn, Burnley, Bolton, and Barnsley.",
    difficulty: 2,
    note: "Includes all 20 Premier League clubs across the North West, Yorkshire, and North East.",
    explanation: "Man Utd, Liverpool, and Newcastle are rapid picks, while Bradford City, Blackpool (2010\u201311), Oldham Athletic, and Barnsley sit at the summit.",
    acceptedAnswers: [
      ["Manchester United", 10, "Greater Manchester", ["man utd", "manchester utd", "man united"]],
      ["Liverpool", 12, "Merseyside"],
      ["Manchester City", 14, "Greater Manchester", ["man city"]],
      ["Everton", 18, "Merseyside"],
      ["Newcastle United", 22, "North East", ["newcastle"]],
      ["Leeds United", 26, "West Yorkshire", ["leeds"]],
      ["Sunderland", 32, "North East"],
      ["Burnley", 36, "Lancashire"],
      ["Blackburn Rovers", 42, "Lancashire (1995 champions)", ["blackburn"]],
      ["Sheffield United", 46, "South Yorkshire", ["sheff utd", "blades"]],
      ["Middlesbrough", 50, "Teesside / North East", ["boro"]],
      ["Bolton Wanderers", 58, "Greater Manchester / Lancashire", ["bolton"]],
      ["Wigan Athletic", 64, "2005\u201313", ["wigan"]],
      ["Sheffield Wednesday", 70, "South Yorkshire (1992\u20132000)", ["wednesday"]],
      ["Hull City", 76, "East Yorkshire", ["hull"]],
      ["Huddersfield Town", 82, "West Yorkshire (2017\u201319)", ["huddersfield"]],
      ["Blackpool", 88, "Lancashire (2010\u201311)"],
      ["Bradford City", 93, "West Yorkshire (1999\u20132001)", ["bradford"]],
      ["Oldham Athletic", 96, "1992\u201394 inaugural members", ["oldham"]],
      ["Barnsley", 100, "South Yorkshire (1997\u201398)"]
    ]
  },
  {
    id: "cur-rare-22",
    topic: "British, Irish & German at Real",
    prompt: "Name any British, Irish, OR German player who played senior competitive matches for Real Madrid.",
    criteria: "British (English, Welsh, Scottish, Northern Irish), Irish, or German international with official first-team appearances for Real Madrid.",
    hint: "Includes modern stars (Bellingham, Kroos, Rudiger, Trent, Bale, Ozil, Khedira) plus 1970s\u20132000s icons.",
    difficulty: 2,
    note: "Includes Jude Bellingham, Trent Alexander-Arnold (2025), Toni Kroos, Antonio Rudiger, Gareth Bale, Beckham, Ozil, Khedira, Breitner, and Schuster.",
    explanation: "Bellingham, Kroos, and Bale are household names, while 1970s German stars Gunter Netzer & Uli Stielike and 1979 English trailblazer Laurie Cunningham hit 90m\u2013100m.",
    acceptedAnswers: [
      ["Jude Bellingham", 12, "England (2023\u2013)", ["bellingham"]],
      ["Toni Kroos", 14, "Germany (2014\u201324)", ["kroos"]],
      ["Gareth Bale", 16, "Wales (2013\u201322)", ["bale"]],
      ["David Beckham", 20, "England (2003\u201307)", ["beckham"]],
      ["Antonio Rudiger", 22, "Germany (2022\u2013)", ["rudiger"]],
      ["Mesut Ozil", 26, "Germany (2010\u201313)", ["ozil"]],
      ["Trent Alexander-Arnold", 28, "England (2025\u2013)", ["alexander-arnold", "trent", "taa"]],
      ["Sami Khedira", 34, "Germany (2010\u201315)", ["khedira"]],
      ["Michael Owen", 42, "England (2004\u201305)", ["owen"]],
      ["Steve McManaman", 50, "England (1999\u20132003)", ["mcmanaman", "macca"]],
      ["Bernd Schuster", 62, "Germany (1988\u201390)", ["schuster"]],
      ["Bodo Illgner", 70, "Germany (1996\u20132001)", ["illgner"]],
      ["Jonathan Woodgate", 76, "England (2004\u201306)", ["woodgate"]],
      ["Paul Breitner", 82, "Germany (1974\u201377)", ["breitner"]],
      ["Christoph Metzelder", 88, "Germany (2007\u201310)", ["metzelder"]],
      ["Uli Stielike", 93, "Germany (1977\u201385)", ["stielike"]],
      ["Gunter Netzer", 97, "Germany (1973\u201376)", ["netzer"]],
      ["Laurie Cunningham", 100, "England (1979\u201384 pioneer)", ["cunningham"]]
    ]
  },
  // ==========================================
  // 2. UEFA CHAMPIONS LEAGUE & EUROPE (14)
  // ==========================================
  {
    id: "cur-rare-23",
    topic: "Champions League Dugouts",
    prompt: "Name any manager who has won the UEFA Champions League (1992\u201393 onward).",
    criteria: "Head coach who lifted the UEFA Champions League trophy from 1992\u201393 through 2025\u201326.",
    hint: "Spans from Marseille\u2019s 1993 winner to Luis Enrique\u2019s PSG dynasty (2025, 2026).",
    difficulty: 2,
    note: "Verified through Luis Enrique winning back-to-back titles with PSG in 2025 and 2026.",
    explanation: "Ancelotti and Guardiola dominate the modern bracket, while Roberto Di Matteo (2012) and Raymond Goethals (1993) push past 90m.",
    acceptedAnswers: [
      ["Carlo Ancelotti", 12, "5 UCL titles (record)", ["ancelotti"]],
      ["Pep Guardiola", 14, "2009, 2011, 2023", ["guardiola"]],
      ["Zinedine Zidane", 18, "2016\u201318 three-peat", ["zidane"]],
      ["Luis Enrique", 20, "Barcelona (2015), PSG (2025, 2026)", ["enrique"]],
      ["Jurgen Klopp", 22, "2019 (Liverpool)", ["klopp"]],
      ["Jose Mourinho", 26, "Porto (2004), Inter (2010)", ["mourinho"]],
      ["Alex Ferguson", 28, "1999, 2008 (Man Utd)", ["sir alex ferguson", "ferguson"]],
      ["Thomas Tuchel", 38, "2021 (Chelsea)", ["tuchel"]],
      ["Hansi Flick", 42, "2020 (Bayern Munich)", ["flick"]],
      ["Jupp Heynckes", 52, "1998, 2013", ["heynckes"]],
      ["Frank Rijkaard", 58, "2006 (Barcelona)", ["rijkaard"]],
      ["Rafael Benitez", 60, "2005 (Liverpool)", ["benitez"]],
      ["Vicente del Bosque", 64, "2000, 2002 (Real Madrid)", ["del bosque"]],
      ["Ottmar Hitzfeld", 72, "1997, 2001", ["hitzfeld"]],
      ["Marcello Lippi", 74, "1996 (Juventus)", ["lippi"]],
      ["Fabio Capello", 78, "1994 (AC Milan)", ["capello"]],
      ["Louis van Gaal", 80, "1995 (Ajax)", ["van gaal"]],
      ["Roberto Di Matteo", 88, "2012 (Chelsea)", ["di matteo"]],
      ["Raymond Goethals", 100, "1993 (Marseille)", ["goethals"]]
    ]
  },
  {
    id: "cur-rare-24",
    topic: "Repeat UCL Final Bosses",
    prompt: "Name any manager who reached AT LEAST TWO European Cup / UEFA Champions League finals as head coach (1956\u20132026).",
    criteria: "Managed a club in 2 or more European Cup / Champions League finals from 1956 through 2026.",
    hint: "Spans modern serial finalists (Ancelotti, Guardiola, Klopp, Zidane, Mourinho, Luis Enrique, Simeone, Allegri) and 1950s\u201390s legends.",
    difficulty: 3,
    note: "Luis Enrique reached his 2nd and 3rd UCL finals in 2025 and 2026 with PSG.",
    explanation: "Ancelotti and Guardiola are easy picks, whereas Valencia\u2019s two-time finalist Hector Cuper and 1960s Milan master Nereo Rocco reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Carlo Ancelotti", 10, "6 finals (5 wins)", ["ancelotti"]],
      ["Pep Guardiola", 12, "4 finals (3 wins)", ["guardiola"]],
      ["Jurgen Klopp", 16, "4 finals (1 win)", ["klopp"]],
      ["Zinedine Zidane", 18, "3 finals (3 wins)", ["zidane"]],
      ["Alex Ferguson", 20, "4 finals (2 wins)", ["sir alex ferguson", "ferguson"]],
      ["Luis Enrique", 22, "3 finals (2015, 2025, 2026)", ["enrique"]],
      ["Jose Mourinho", 26, "2 finals (2 wins)", ["mourinho"]],
      ["Diego Simeone", 32, "2 finals (2014, 2016)", ["simeone"]],
      ["Thomas Tuchel", 36, "2 finals (2020, 2021)", ["tuchel"]],
      ["Massimiliano Allegri", 42, "2 finals (2015, 2017)", ["allegri"]],
      ["Simone Inzaghi", 46, "2 finals (2023, 2025)", ["inzaghi"]],
      ["Marcello Lippi", 50, "4 finals (1996\u20132003)", ["lippi"]],
      ["Jupp Heynckes", 54, "3 finals (2 wins)", ["heynckes"]],
      ["Ottmar Hitzfeld", 58, "3 finals (2 wins)", ["hitzfeld"]],
      ["Louis van Gaal", 62, "3 finals (1 win)", ["van gaal"]],
      ["Fabio Capello", 66, "3 finals (1 win)", ["capello"]],
      ["Vicente del Bosque", 70, "2 finals (2 wins)", ["del bosque"]],
      ["Bob Paisley", 74, "3 finals (3 wins)", ["paisley"]],
      ["Brian Clough", 78, "2 finals (2 wins)", ["clough"]],
      ["Arrigo Sacchi", 80, "2 finals (2 wins)", ["sacchi"]],
      ["Giovanni Trapattoni", 84, "2 finals (1983, 1985)", ["trapattoni"]],
      ["Ernst Happel", 88, "3 finals (2 wins)", ["happel"]],
      ["Miguel Munoz", 90, "4 finals (2 wins)", ["munoz"]],
      ["Hector Cuper", 93, "2 finals (Valencia 2000, 2001)", ["cuper"]],
      ["Helenio Herrera", 96, "3 finals (Inter Milan 1964\u201367)", ["herrera"]],
      ["Bela Guttmann", 98, "2 finals (Benfica 1961, 1962)", ["guttmann"]],
      ["Nereo Rocco", 100, "3 finals (AC Milan 1963, 1969)", ["rocco"]]
    ]
  },
  {
    id: "cur-rare-25",
    topic: "Finalists Without the Cup",
    prompt: "Name a club that reached a European Cup / Champions League final WITHOUT ever winning the trophy.",
    criteria: "Reached at least one final (1956\u20132026) and holds zero European Cup / UCL titles.",
    hint: "Remember PSG won in 2025\u2014look instead to Madrid, North London, Rome, France, and Eastern Europe.",
    difficulty: 2,
    note: "PSG left this list in 2025; Arsenal reached the 2026 final and lost on penalties to PSG.",
    explanation: "Atletico Madrid and Arsenal are agonisingly familiar runners-up, while Stade de Reims, Panathinaikos, and Partizan Belgrade fly past 90m.",
    acceptedAnswers: [
      ["Atletico Madrid", 14, "1974, 2014, 2016 runners-up", ["atletico", "atleti"]],
      ["Arsenal", 16, "2006 & 2026 runners-up"],
      ["Tottenham Hotspur", 22, "2019 runner-up", ["tottenham", "spurs"]],
      ["Valencia", 34, "2000, 2001 runners-up"],
      ["Bayer Leverkusen", 42, "2002 runner-up", ["leverkusen"]],
      ["Monaco", 48, "2004 runner-up", ["as monaco"]],
      ["Roma", 52, "1984 runner-up", ["as roma"]],
      ["Leeds United", 64, "1975 runner-up", ["leeds"]],
      ["Eintracht Frankfurt", 70, "1960 runner-up", ["frankfurt"]],
      ["Fiorentina", 76, "1957 runner-up"],
      ["Sampdoria", 80, "1992 runner-up"],
      ["Saint-Etienne", 84, "1976 runner-up", ["st etienne"]],
      ["Club Brugge", 88, "1978 runner-up", ["brugge"]],
      ["Stade de Reims", 92, "1956, 1959 runner-up", ["reims"]],
      ["Malmo", 94, "1979 runner-up", ["malmo ff"]],
      ["Panathinaikos", 96, "1971 runner-up"],
      ["Partizan Belgrade", 100, "1966 runner-up", ["partizan"]]
    ]
  },
  {
    id: "cur-rare-26",
    topic: "UCL Final Goalscorers",
    prompt: "Name a player who scored in a UEFA Champions League final (excluding penalty shootouts) from 2000 onward.",
    criteria: "Scored in regular or extra time in any UCL final between 2000 and 2026.",
    hint: "Spans Real Madrid, Liverpool, Barca, Chelsea, Bayern, Man City, Inter, and 2025\u201326 stars.",
    difficulty: 3,
    note: "Includes Achraf Hakimi & Desire Doue (2025) plus Kai Havertz & Ousmane Dembele (2026).",
    explanation: "Bale, Zidane, and Drogba are iconic final scorers; Juliano Belletti (2006) and Porto\u2019s Dmitri Alenichev (2004) are top-tier archivist hits.",
    acceptedAnswers: [
      ["Gareth Bale", 14, "2014, 2018 (brace)", ["bale"]],
      ["Cristiano Ronaldo", 12, "2008, 2014, 2017 (brace)", ["ronaldo", "cr7"]],
      ["Lionel Messi", 16, "2009, 2011", ["messi"]],
      ["Zinedine Zidane", 18, "2002 volley", ["zidane"]],
      ["Didier Drogba", 20, "2012 header", ["drogba"]],
      ["Sergio Ramos", 24, "2014 (92:48), 2016", ["ramos"]],
      ["Vinicius Junior", 22, "2022, 2024", ["vinicius", "vini jr", "vini"]],
      ["Kai Havertz", 26, "2021 (Chelsea), 2026 (Arsenal)", ["havertz"]],
      ["Ousmane Dembele", 28, "2026 (PSG)", ["dembele"]],
      ["Rodri", 30, "2023 (Man City)"],
      ["Karim Benzema", 32, "2018", ["benzema"]],
      ["Desire Doue", 36, "2025 brace (PSG)", ["doue"]],
      ["Achraf Hakimi", 38, "2025 (PSG)", ["hakimi"]],
      ["Mohamed Salah", 34, "2019", ["salah", "mo salah"]],
      ["Steven Gerrard", 42, "2005", ["gerrard"]],
      ["Arjen Robben", 46, "2013", ["robben"]],
      ["Samuel Eto\u2019o", 48, "2006, 2009", ["etoo", "eto'o"]],
      ["Filippo Inzaghi", 52, "2007 brace", ["inzaghi"]],
      ["Diego Milito", 56, "2010 brace", ["milito"]],
      ["Divock Origi", 54, "2019", ["origi"]],
      ["Kingsley Coman", 60, "2020", ["coman"]],
      ["Dani Carvajal", 62, "2024", ["carvajal"]],
      ["Raul", 64, "2000, 2002", ["raul gonzalez"]],
      ["Ilkay Gundogan", 66, "2013", ["gundogan"]],
      ["Mario Mandzukic", 68, "2013, 2017", ["mandzukic"]],
      ["Hernan Crespo", 74, "2005 brace", ["crespo"]],
      ["Paolo Maldini", 76, "2005 (51 seconds)", ["maldini"]],
      ["Sol Campbell", 82, "2006", ["campbell"]],
      ["Juliano Belletti", 88, "2006 winner", ["belletti"]],
      ["Vladimir Smicer", 92, "2005", ["smicer"]],
      ["Dmitri Alenichev", 100, "2004 (Porto)", ["alenichev"]]
    ]
  },
  {
    id: "cur-rare-27",
    topic: "UEFA Trophy Nations",
    prompt: "Name any country whose domestic league clubs have won a major UEFA club trophy (UCL, UEL/UEFA Cup, CWC, or Conference League).",
    criteria: "Nation (or historical state) whose domestic clubs won at least one major UEFA competition.",
    hint: "18 countries qualify across Europe\u2019s four major UEFA tournaments\u2014think beyond the Big Five to Turkey, Greece, Sweden, Ukraine, Belgium, and Slovakia.",
    difficulty: 2,
    note: "Includes Greece (Olympiacos 2024 UECL), Turkey (Galatasaray 2000), Sweden (IFK Gothenburg), Belgium (Anderlecht/Mechelen), Georgia, and Slovakia.",
    explanation: "Spain, England, and Italy are quick opens, while Sweden (Gothenburg), Slovakia (Slovan Bratislava), and Georgia (Dinamo Tbilisi) soar to 100m.",
    acceptedAnswers: [
      ["Spain", 10, "UCL, UEL, CWC"],
      ["England", 12, "UCL, UEL, CWC, UECL"],
      ["Italy", 16, "UCL, UEL, CWC, UECL"],
      ["Germany", 18, "UCL, UEL, CWC"],
      ["France", 22, "UCL (Marseille, PSG), CWC"],
      ["Netherlands", 28, "UCL, UEFA Cup, CWC"],
      ["Portugal", 34, "UCL, UEL, CWC"],
      ["Scotland", 46, "Celtic (UCL), Rangers & Aberdeen (CWC)"],
      ["Turkey", 52, "Galatasaray (2000 UEFA Cup)"],
      ["Greece", 58, "Olympiacos (2024 UECL)"],
      ["Ukraine", 64, "Dynamo Kyiv (CWC), Shakhtar (UEL)"],
      ["Belgium", 70, "Anderlecht, Mechelen"],
      ["Russia", 74, "CSKA Moscow, Zenit (UEFA Cup)"],
      ["Romania", 80, "Steaua Bucharest (1986 European Cup)"],
      ["Serbia", 84, "Red Star Belgrade (1991)", ["yugoslavia"]],
      ["Sweden", 90, "IFK Gothenburg (1982, 1987 UEFA Cup)"],
      ["Slovakia", 95, "Slovan Bratislava (1969 CWC)", ["czechoslovakia"]],
      ["Georgia", 100, "Dinamo Tbilisi (1981 CWC)", ["soviet union", "ussr"]]
    ]
  },
  {
    id: "cur-rare-28",
    topic: "Europa League Roll of Honour",
    prompt: "Name any club that has won the UEFA Cup / UEFA Europa League since 2000.",
    criteria: "Won the UEFA Cup (2000\u20132009) or UEFA Europa League (2010\u20132026).",
    hint: "Includes Spanish specialists, English winners in 2001, 2013, 2017, 2019, 2025, and 2026, plus Eastern European champs.",
    difficulty: 2,
    note: "Includes Tottenham Hotspur (2025) and Aston Villa (2026).",
    explanation: "Sevilla\u2019s seven titles lead the era, while Aston Villa (2026), CSKA Moscow (2005), and Galatasaray (2000) push toward the top corner.",
    acceptedAnswers: [
      ["Sevilla", 12, "7 titles (2006\u20132023)"],
      ["Atletico Madrid", 18, "2010, 2012, 2018", ["atletico", "atleti"]],
      ["Chelsea", 20, "2013, 2019"],
      ["Manchester United", 22, "2017", ["man utd", "manchester utd", "man united"]],
      ["Tottenham Hotspur", 26, "2025 vs Man Utd", ["tottenham", "spurs"]],
      ["Aston Villa", 32, "2026 vs Freiburg", ["villa"]],
      ["Liverpool", 30, "2001"],
      ["Porto", 42, "2003, 2011", ["fc porto"]],
      ["Atalanta", 44, "2024"],
      ["Villarreal", 50, "2021"],
      ["Eintracht Frankfurt", 54, "2022", ["frankfurt"]],
      ["Valencia", 62, "2004"],
      ["Feyenoord", 70, "2002"],
      ["Galatasaray", 78, "2000"],
      ["Shakhtar Donetsk", 84, "2009", ["shakhtar"]],
      ["Zenit Saint Petersburg", 92, "2008", ["zenit"]],
      ["CSKA Moscow", 100, "2005", ["cska"]]
    ]
  },
  {
    id: "cur-rare-29",
    topic: "UEL & UECL Finalists",
    prompt: "Name any club that has reached a UEFA Europa League OR Conference League final (winner or runner-up) since 2010.",
    criteria: "Appeared in the Europa League (2010\u20132026) or Conference League (2022\u20132026) final match.",
    hint: "Includes English champions (Chelsea, Man Utd, Tottenham, West Ham, Aston Villa, Crystal Palace), Spanish specialists, plus 2026 finalists Freiburg and Rayo Vallecano.",
    difficulty: 2,
    note: "Includes 2025\u201326 finals: Aston Villa 3\u20130 Freiburg (UEL) and Crystal Palace 1\u20130 Rayo Vallecano (UECL).",
    explanation: "Sevilla, Chelsea, and Man Utd are immediate opens; Braga (2011), Dnipro (2015), SC Freiburg (2026), and Rayo Vallecano (2026) hit peak distance.",
    acceptedAnswers: [
      ["Sevilla", 10, "2014, 2015, 2016, 2020, 2023 winners"],
      ["Chelsea", 14, "2013 & 2019 UEL; 2025 UECL"],
      ["Manchester United", 16, "2017 UEL winner; 2021, 2025 finalist", ["man utd", "manchester utd", "man united"]],
      ["Atletico Madrid", 18, "2010, 2012, 2018 UEL winners", ["atletico", "atleti"]],
      ["Tottenham Hotspur", 22, "2025 UEL winners", ["tottenham", "spurs"]],
      ["Liverpool", 24, "2016 UEL finalist"],
      ["Arsenal", 26, "2019 UEL finalist"],
      ["Aston Villa", 28, "2026 UEL winners", ["villa"]],
      ["Crystal Palace", 30, "2026 UECL winners", ["palace"]],
      ["West Ham United", 32, "2023 UECL winners", ["west ham"]],
      ["Roma", 36, "2022 UECL winner; 2023 UEL finalist", ["as roma"]],
      ["Inter Milan", 40, "2020 UEL finalist", ["inter"]],
      ["Bayer Leverkusen", 42, "2024 UEL finalist", ["leverkusen"]],
      ["Atalanta", 44, "2024 UEL winners"],
      ["Villarreal", 48, "2021 UEL winners"],
      ["Eintracht Frankfurt", 50, "2022 UEL winners", ["frankfurt"]],
      ["Ajax", 52, "2017 UEL finalist"],
      ["Benfica", 56, "2013, 2014 UEL finalists"],
      ["Porto", 58, "2011 UEL winners", ["fc porto"]],
      ["Fiorentina", 62, "2023, 2024 UECL finalists"],
      ["Feyenoord", 64, "2022 UECL finalist"],
      ["Real Betis", 68, "2025 UECL finalist", ["betis"]],
      ["Olympiacos", 72, "2024 UECL winners"],
      ["Rangers", 74, "2022 UEL finalist"],
      ["Marseille", 76, "2018 UEL finalist", ["om"]],
      ["Athletic Club", 80, "2012 UEL finalist", ["athletic bilbao", "bilbao"]],
      ["Fulham", 84, "2010 UEL finalist"],
      ["SC Freiburg", 88, "2026 UEL finalist", ["freiburg"]],
      ["Rayo Vallecano", 92, "2026 UECL finalist", ["rayo"]],
      ["Braga", 96, "2011 UEL finalist", ["sc braga"]],
      ["Dnipro", 100, "2015 UEL finalist", ["dnipro dnipropetrovsk"]]
    ]
  },
  {
    id: "cur-rare-30",
    topic: "Transatlantic Champions",
    prompt: "Name a player who has won BOTH the UEFA Champions League and the Copa Libertadores.",
    criteria: "Earned winners\u2019 medals in both Europe\u2019s Champions League and South America\u2019s Copa Libertadores.",
    hint: "An exclusive club of Brazilian and Argentine stars across Milan, Madrid, Barcelona, Chelsea, Bayern, and Man City.",
    difficulty: 5,
    note: "All 14 verified double-continental winners.",
    explanation: "Neymar, Ronaldinho, and Cafu are superstar picks, while Roque Junior and pioneer Juan Pablo Sorin (who won both in 1995\u201396!) fly to 100m.",
    acceptedAnswers: [
      ["Neymar", 16, "Santos (2011), Barca (2015)"],
      ["Ronaldinho", 18, "Barca (2006), Atletico Mineiro (2013)"],
      ["Marcelo", 24, "Real Madrid (5x), Fluminense (2023)"],
      ["Cafu", 28, "Sao Paulo (1992\u201393), AC Milan (2007)"],
      ["Carlos Tevez", 34, "Boca (2003), Man Utd (2008)", ["tevez"]],
      ["Julian Alvarez", 38, "River Plate (2018), Man City (2023)", ["alvarez"]],
      ["David Luiz", 46, "Chelsea (2012), Flamengo (2022)", ["luiz"]],
      ["Dida", 58, "Cruzeiro (1997), AC Milan (2x)"],
      ["Danilo", 64, "Santos (2011), Real Madrid (2x)"],
      ["Ramires", 70, "Chelsea (2012), Palmeiras (2020)"],
      ["Walter Samuel", 76, "Boca (2000), Inter (2010)", ["samuel"]],
      ["Rafinha", 84, "Bayern (2013), Flamengo (2019)"],
      ["Roque Junior", 92, "Palmeiras (1999), AC Milan (2003)"],
      ["Juan Pablo Sorin", 100, "Juventus (1995\u201396), River Plate (1996)", ["sorin"]]
    ]
  },
  {
    id: "cur-rare-31",
    topic: "Champions League Top Scorers",
    prompt: "Name a player who finished as top scorer (or co-top scorer) of a UEFA Champions League season (1992\u201393 onward).",
    criteria: "Led the Champions League scoring charts in any season from 1992\u201393 through 2025\u201326.",
    hint: "Includes Ronaldo, Messi, Mbappe, Kane, Raphinha, Guirassy, and 1990s sharp-shooters.",
    difficulty: 3,
    note: "2024\u201325 was shared by Raphinha & Serhou Guirassy (13 goals); 2025\u201326 was won by Kylian Mbappe (15 goals).",
    explanation: "Messi and Ronaldo combined for over a decade of crowns, whereas Serhou Guirassy (2025), Mario Jardel (2000), and Jari Litmanen (1996) are huge strikes.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "7x top scorer", ["ronaldo", "cr7"]],
      ["Lionel Messi", 12, "6x top scorer", ["messi"]],
      ["Robert Lewandowski", 18, "2019\u201320", ["lewandowski"]],
      ["Kylian Mbappe", 20, "2023\u201324 co, 2025\u201326", ["mbappe"]],
      ["Erling Haaland", 22, "2020\u201321, 2022\u201323", ["haaland"]],
      ["Karim Benzema", 26, "2021\u201322", ["benzema"]],
      ["Harry Kane", 28, "2023\u201324 co", ["kane"]],
      ["Neymar", 34, "2014\u201315 co"],
      ["Raphinha", 40, "2024\u201325 co (Barcelona)"],
      ["Ruud van Nistelrooy", 44, "3x top scorer", ["van nistelrooy", "rvn"]],
      ["Kaka", 48, "2006\u201307"],
      ["Raul", 52, "1999\u20132000, 2000\u201301", ["raul gonzalez"]],
      ["Andriy Shevchenko", 56, "1998\u201399, 2005\u201306", ["shevchenko"]],
      ["Serhou Guirassy", 62, "2024\u201325 co (Dortmund)", ["guirassy"]],
      ["Fernando Morientes", 70, "2003\u201304 (Monaco)", ["morientes"]],
      ["Alessandro Del Piero", 74, "1997\u201398", ["del piero"]],
      ["Rivaldo", 76, "1999\u20132000 co"],
      ["Dwight Yorke", 80, "1998\u201399 co", ["yorke"]],
      ["Mario Jardel", 88, "1999\u20132000 co (Porto)", ["jardel"]],
      ["Jari Litmanen", 92, "1995\u201396 (Ajax)", ["litmanen"]],
      ["Romario", 94, "1992\u201393 (PSV)"],
      ["Jean-Pierre Papin", 100, "1991\u201392 & 1990\u201391 pre-rebrand / co-early era", ["papin"]]
    ]
  },
  {
    id: "cur-rare-32",
    topic: "UCL Final Four Clubs",
    prompt: "Name any club that has reached a UEFA Champions League SEMI-FINAL (top 4) since 2000 (1999\u20132000 through 2025\u201326).",
    criteria: "Appeared in at least the semi-finals of the UEFA Champions League in any season from 1999\u20132000 onward.",
    hint: "Spans regular contenders alongside surprise 2000s\u20132020s runs by Leeds, Deportivo, Monaco, Villarreal, Schalke, Lyon, RB Leipzig, and Ajax.",
    difficulty: 2,
    note: "Covers all verified UCL semi-finalists from 2000 through PSG & Arsenal\u2019s 2026 final.",
    explanation: "Real Madrid, Barcelona, and Bayern are fast picks, while 2004 surprise Deportivo La Coruna, 2011 Schalke 04, and 2001 semi-finalists Leeds United reach 90m\u2013100m.",
    acceptedAnswers: [
      ["Real Madrid", 10, "16+ semi-finals since 2000"],
      ["Barcelona", 12, "2000, 2002, 2006, 2008\u201312, 2015, 2019, 2025", ["fc barcelona", "barca"]],
      ["Bayern Munich", 14, "12+ semi-finals since 2000", ["bayern"]],
      ["Manchester City", 16, "2016, 2021\u201323", ["man city"]],
      ["Liverpool", 18, "2005, 2007\u201308, 2018\u201319, 2022"],
      ["Chelsea", 20, "8 semi-finals since 2004"],
      ["Arsenal", 22, "2006, 2009, 2025, 2026"],
      ["Paris Saint-Germain", 24, "2020, 2021, 2024, 2025, 2026", ["psg", "paris sg", "paris"]],
      ["Manchester United", 26, "2002, 2007\u201309, 2011", ["man utd", "manchester utd", "man united"]],
      ["Inter Milan", 30, "2003, 2010, 2023, 2025", ["inter"]],
      ["AC Milan", 32, "2003, 2005\u201307, 2023", ["milan"]],
      ["Juventus", 34, "2003, 2015, 2017"],
      ["Atletico Madrid", 38, "2014, 2016, 2017", ["atletico", "atleti"]],
      ["Borussia Dortmund", 42, "2013, 2024", ["dortmund", "bvb"]],
      ["Tottenham Hotspur", 48, "2019 finalists", ["tottenham", "spurs"]],
      ["Ajax", 54, "2019 semi-finals"],
      ["Valencia", 58, "2000, 2001 finalists"],
      ["Monaco", 62, "2004 finalists, 2017", ["as monaco"]],
      ["Porto", 66, "2004 champions", ["fc porto"]],
      ["Lyon", 70, "2010, 2020", ["olympique lyonnais", "ol"]],
      ["Roma", 74, "2018 semi-finals", ["as roma"]],
      ["Villarreal", 78, "2006, 2022"],
      ["Bayer Leverkusen", 82, "2002 finalists", ["leverkusen"]],
      ["RB Leipzig", 86, "2020 semi-finals", ["leipzig"]],
      ["PSV Eindhoven", 90, "2005 semi-finals", ["psv"]],
      ["Schalke 04", 94, "2011 semi-finals", ["schalke"]],
      ["Deportivo La Coruna", 97, "2004 semi-finals", ["deportivo", "depor"]],
      ["Leeds United", 100, "2001 semi-finals", ["leeds"]]
    ]
  },
  {
    id: "cur-rare-33",
    topic: "Final Host Cities",
    prompt: "Name any city that has hosted a UEFA Champions League final since 1992\u201393.",
    criteria: "Host city of any UCL final from 1993 through 2026.",
    hint: "Spans Munich (1993, 1997, 2012, 2025) and Budapest (2026) to London, Istanbul, Milan, Madrid, Glasgow, and Gelsenkirchen.",
    difficulty: 3,
    note: "Includes Munich (2025) and Budapest (2026).",
    explanation: "London, Paris, and Istanbul are instant recalls, while Gelsenkirchen (2004), Cardiff (2017), and Kyiv (2018) soar past 85m.",
    acceptedAnswers: [
      ["London", 12, "Wembley 2011, 2013, 2024"],
      ["Munich", 16, "1993, 1997, 2012, 2025"],
      ["Istanbul", 18, "2005, 2023"],
      ["Paris", 22, "2000, 2006, 2022 (Saint-Denis)", ["saint-denis"]],
      ["Madrid", 24, "2010, 2019"],
      ["Milan", 28, "2001, 2016"],
      ["Budapest", 32, "2026 Puskas Arena"],
      ["Lisbon", 36, "2014, 2020"],
      ["Berlin", 40, "2015"],
      ["Rome", 46, "1996, 2009"],
      ["Porto", 54, "2021"],
      ["Athens", 58, "1994, 2007"],
      ["Barcelona", 60, "1999"],
      ["Amsterdam", 64, "1998"],
      ["Manchester", 70, "2003 Old Trafford"],
      ["Glasgow", 76, "2002 Hampden Park"],
      ["Vienna", 82, "1995"],
      ["Moscow", 84, "2008 Luzhniki"],
      ["Cardiff", 88, "2017"],
      ["Kyiv", 94, "2018", ["kiev"]],
      ["Gelsenkirchen", 100, "2004 Arena AufSchalke"]
    ]
  },
  {
    id: "cur-rare-34",
    topic: "Cup Winners\u2019 Cup Heritage",
    prompt: "Name a club that won the defunct UEFA Cup Winners\u2019 Cup (1960\u20131999).",
    criteria: "Any of the 32 clubs that lifted the UEFA Cup Winners\u2019 Cup before it ended in 1999.",
    hint: "Think of Barcelona, Chelsea, Bayern, Juventus, PSG, West Ham, Aberdeen, and Eastern European giants.",
    difficulty: 4,
    note: "32 clubs won it from Fiorentina (1961) to Lazio (1999).",
    explanation: "Barcelona (4 titles) and Chelsea (2 titles) headline the trophy roll, while KV Mechelen (1988) and 1974 East German winners FC Magdeburg reach rare territory.",
    acceptedAnswers: [
      ["Barcelona", 14, "4 titles (record)", ["fc barcelona", "barca"]],
      ["Chelsea", 18, "1971, 1998"],
      ["AC Milan", 24, "1968, 1973", ["milan"]],
      ["Arsenal", 28, "1994"],
      ["Manchester United", 30, "1991", ["man utd", "manchester utd", "man united"]],
      ["Bayern Munich", 34, "1967", ["bayern"]],
      ["Juventus", 38, "1984"],
      ["Paris Saint-Germain", 40, "1996", ["psg", "paris sg", "paris"]],
      ["Tottenham Hotspur", 44, "1963", ["tottenham", "spurs"]],
      ["Atletico Madrid", 48, "1962", ["atletico", "atleti"]],
      ["Ajax", 50, "1987"],
      ["Borussia Dortmund", 54, "1966", ["dortmund", "bvb"]],
      ["Manchester City", 56, "1970", ["man city"]],
      ["West Ham United", 60, "1965", ["west ham"]],
      ["Everton", 64, "1985"],
      ["Lazio", 66, "1999 final winners"],
      ["Parma", 70, "1993"],
      ["Valencia", 72, "1980"],
      ["Anderlecht", 74, "1976, 1978"],
      ["Rangers", 76, "1972"],
      ["Dynamo Kyiv", 78, "1975, 1986", ["dynamo kiev"]],
      ["Aberdeen", 82, "1983 under Alex Ferguson"],
      ["Sampdoria", 84, "1990"],
      ["Fiorentina", 86, "1961 inaugural"],
      ["Sporting CP", 88, "1964", ["sporting", "sporting lisbon"]],
      ["Real Zaragoza", 90, "1995", ["zaragoza"]],
      ["Werder Bremen", 91, "1992"],
      ["Hamburger SV", 92, "1977", ["hamburger", "hsv", "hamburg"]],
      ["Dinamo Tbilisi", 94, "1981"],
      ["Slovan Bratislava", 96, "1969"],
      ["Mechelen", 97, "1988", ["kv mechelen"]],
      ["Magdeburg", 100, "1974 (East Germany)", ["fc magdeburg"]]
    ]
  },
  {
    id: "cur-rare-35",
    topic: "Champions League Keepers",
    prompt: "Name a goalkeeper who started and won a UEFA Champions League final (1993\u20132026).",
    criteria: "Starting goalkeeper for the winning side in any UCL final from 1993 through 2026 (plus 2002 injury replacement Iker Casillas).",
    hint: "Spans from Fabien Barthez (1993) and Stefan Klos (1997) to Gianluigi Donnarumma (2025) and Matvey Safonov (2026).",
    difficulty: 3,
    note: "Gianluigi Donnarumma started and won the 2025 final for PSG (5\u20130 vs Inter) before joining Man City; Matvey Safonov started and won the 2026 final for PSG (vs Arsenal on pens). Safonov did not start the 2025 final.",
    explanation: "Courtois, Neuer, and Casillas are immediate picks; Donnarumma (2025) and Safonov (2026) cover PSG\u2019s back-to-back titles, while 1997 Dortmund keeper Stefan Klos, 1994 Milan keeper Sebastiano Rossi, and 2002 Real Madrid starter Cesar Sanchez (inj. 68') are deep gold.",
    acceptedAnswers: [
      ["Thibaut Courtois", 14, "2022, 2024 (Real Madrid)", ["courtois"]],
      ["Gianluigi Donnarumma", 18, "2025 (PSG)", ["donnarumma"]],
      ["Manuel Neuer", 20, "2013, 2020 (Bayern)", ["neuer"]],
      ["Iker Casillas", 22, "2000, 2002 (68' sub), 2014", ["casillas"]],
      ["Alisson", 24, "2019 (Liverpool)", ["alisson becker"]],
      ["Ederson", 26, "2023 (Man City)"],
      ["Petr Cech", 28, "2012 (Chelsea)", ["cech"]],
      ["Edwin van der Sar", 34, "1995 (Ajax), 2008 (Man Utd)", ["van der sar"]],
      ["Keylor Navas", 38, "2016\u201318 (Real Madrid)", ["navas"]],
      ["Victor Valdes", 42, "2006, 2009, 2011", ["valdes"]],
      ["Edouard Mendy", 46, "2021 (Chelsea)", ["mendy"]],
      ["Oliver Kahn", 52, "2001 (Bayern)", ["kahn"]],
      ["Dida", 56, "2003, 2007 (AC Milan)"],
      ["Peter Schmeichel", 58, "1999 (Man Utd)", ["schmeichel"]],
      ["Jerzy Dudek", 64, "2005 (Liverpool)", ["dudek"]],
      ["Julio Cesar", 68, "2010 (Inter)", ["cesar"]],
      ["Marc-Andre ter Stegen", 62, "2015 (Barcelona)", ["ter stegen"]],
      ["Matvey Safonov", 72, "2026 (PSG)", ["safonov"]],
      ["Fabien Barthez", 76, "1993 (Marseille)", ["barthez"]],
      ["Vitor Baia", 82, "2004 (Porto)", ["baia"]],
      ["Angelo Peruzzi", 86, "1996 (Juventus)", ["peruzzi"]],
      ["Bodo Illgner", 90, "1998 (Real Madrid)", ["illgner"]],
      ["Sebastiano Rossi", 94, "1994 (AC Milan)", ["rossi"]],
      ["Cesar Sanchez", 98, "2002 starter (Real Madrid, inj. 68')", ["cesar sanchez"]],
      ["Stefan Klos", 100, "1997 (Dortmund)", ["klos"]]
    ]
  },
  {
    id: "cur-rare-36",
    topic: "European Treble Scorers",
    prompt: "Name a player who has scored a hat-trick (3+ goals) in a UEFA Champions League match.",
    criteria: "Scored 3 or more goals in a single UEFA Champions League match (group/league phase or knockouts, 1992\u20132026).",
    hint: "Superstars abound, plus memorable 4-goal bursts by Bafetimbi Gomis, Luiz Adriano, Dado Prso, and Yakubu.",
    difficulty: 4,
    note: "Includes recent league-phase hat-tricks (Raphinha, Vinicius Jr, Gyokeres) alongside historic four-goal nights.",
    explanation: "Messi and Ronaldo top eight UCL hat-tricks each, while Bafetimbi Gomis (7-minute Zagreb blitz) and Croatian striker Dado Prso (2003) deliver 95m+ range.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "8 UCL hat-tricks", ["messi"]],
      ["Cristiano Ronaldo", 12, "8 UCL hat-tricks", ["ronaldo", "cr7"]],
      ["Robert Lewandowski", 16, "6 UCL hat-tricks", ["lewandowski"]],
      ["Karim Benzema", 20, "4 UCL hat-tricks", ["benzema"]],
      ["Erling Haaland", 22, "incl. 5 vs RB Leipzig", ["haaland"]],
      ["Kylian Mbappe", 24, "Barca, Club Brugge, Kairat", ["mbappe"]],
      ["Harry Kane", 28, "incl. 4 vs Dinamo Zagreb", ["kane"]],
      ["Mohamed Salah", 30, "6-min hat-trick at Rangers", ["salah", "mo salah"]],
      ["Neymar", 32, "Celtic, Red Star, Basaksehir"],
      ["Vinicius Junior", 34, "vs Dortmund (2024)", ["vinicius", "vini jr", "vini"]],
      ["Raphinha", 38, "vs Bayern Munich (2024)"],
      ["Rodrygo", 42, "vs Galatasaray (2019)"],
      ["Viktor Gyokeres", 46, "vs Man City (2024)", ["gyokeres"]],
      ["Olivier Giroud", 52, "4 at Sevilla (2020)", ["giroud"]],
      ["Sergio Aguero", 50, "vs Bayern (2014)", ["aguero"]],
      ["Wayne Rooney", 54, "Debut vs Fenerbahce (2004)", ["rooney"]],
      ["Filippo Inzaghi", 58, "3 UCL hat-tricks", ["inzaghi"]],
      ["Andriy Shevchenko", 62, "at Camp Nou & Fenerbahce", ["shevchenko"]],
      ["Raul", 64, "vs Ferencvaros (1995)", ["raul gonzalez"]],
      ["Gareth Bale", 66, "at San Siro vs Inter (2010)", ["bale"]],
      ["Serge Gnabry", 68, "4 at Tottenham (2019)", ["gnabry"]],
      ["Sebastien Haller", 74, "4 at Sporting CP (2021)", ["haller"]],
      ["Mario Gomez", 78, "4 vs Basel (2012)", ["gomez"]],
      ["Luiz Adriano", 84, "5 vs BATE Borisov (2014)", ["adriano"]],
      ["Roy Makaay", 86, "vs Ajax (2004)", ["makaay"]],
      ["Bafetimbi Gomis", 90, "4 vs Dinamo Zagreb (2011)", ["gomis"]],
      ["Yakubu", 94, "vs Olympiacos (2002)", ["yakubu aiyegbeni"]],
      ["Dado Prso", 100, "4 for Monaco vs Deportivo (2003)", ["prso"]]
    ]
  },
  // ==========================================
  // 3. WORLD CUP & INTERNATIONAL TOURNAMENTS (14)
  // ==========================================
  {
    id: "cur-rare-37",
    topic: "World Cup Final Four",
    prompt: "Name any national team that has reached a men\u2019s FIFA World Cup SEMI-FINAL (top 4, 1930\u20132026).",
    criteria: "Finished in the top 4 (or reached the semi-final stage) of any men\u2019s World Cup tournament.",
    hint: "25 countries have reached the World Cup semi-finals\u2014remember 2022 pioneers Morocco, plus 2002 co-hosts South Korea, Turkey, Bulgaria, and Chile.",
    difficulty: 2,
    note: "All 25 verified semi-finalist nations through Spain & Argentina\u2019s 2026 final.",
    explanation: "Brazil, Argentina, and France are automatic opens, while 1962 hosts Chile, 1994 semi-finalists Bulgaria, and 1934/1954 Austria hit 90m\u2013100m.",
    acceptedAnswers: [
      ["Brazil", 10, "11 semi-finals"],
      ["Argentina", 12, "7 finals (incl. 2026)"],
      ["France", 14, "7 semi-finals"],
      ["Germany", 16, "13 semi-finals", ["west germany"]],
      ["Spain", 18, "2010 & 2026 champions"],
      ["Italy", 20, "8 semi-finals"],
      ["England", 24, "1966, 1990, 2018"],
      ["Netherlands", 28, "5 semi-finals", ["holland"]],
      ["Croatia", 32, "1998, 2018, 2022"],
      ["Uruguay", 36, "5 semi-finals"],
      ["Portugal", 40, "1966, 2006"],
      ["Belgium", 44, "1986, 2018"],
      ["Morocco", 48, "2022 semi-finals"],
      ["South Korea", 54, "2002 semi-finals", ["korea republic"]],
      ["Sweden", 60, "1938, 1950, 1958, 1994"],
      ["USA", 64, "1930 semi-finals", ["united states", "america"]],
      ["Turkey", 68, "2002 semi-finals"],
      ["Poland", 72, "1974, 1982"],
      ["Hungary", 76, "1938, 1954 finalists"],
      ["Bulgaria", 82, "1994 semi-finals"],
      ["Czechoslovakia", 86, "1934, 1962 finalists", ["czech republic"]],
      ["Soviet Union", 90, "1966 4th place", ["ussr", "russia"]],
      ["Yugoslavia", 94, "1930, 1962"],
      ["Chile", 97, "1962 hosts (3rd place)"],
      ["Austria", 100, "1934, 1954 (3rd place)"]
    ]
  },
  {
    id: "cur-rare-38",
    topic: "World Cup Final Keepers",
    prompt: "Name any goalkeeper who played in a men\u2019s FIFA World Cup Final (winner or runner-up, 1978\u20132022).",
    criteria: "Appeared as goalkeeper for either finalist in any men\u2019s World Cup Final from 1978 through 2022.",
    hint: "Spans Zoff, Schumacher, Goycochea, Taffarel, Kahn, Buffon, Casillas, Neuer, Lloris, and Emi Martinez.",
    difficulty: 3,
    note: "All 20 goalkeepers who featured in the 12 World Cup finals from 1978 through 2022.",
    explanation: "Emiliano Martinez, Neuer, and Buffon jump out fast, while 1990 Argentine penalty-stopper Sergio Goycochea and 1978 Dutch keeper Jan Jongbloed reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Emiliano Martinez", 12, "2022 Argentina", ["martinez", "emi martinez", "dibu"]],
      ["Hugo Lloris", 16, "2018, 2022 France", ["lloris"]],
      ["Manuel Neuer", 20, "2014 Germany", ["neuer"]],
      ["Gianluigi Buffon", 22, "2006 Italy", ["buffon"]],
      ["Iker Casillas", 26, "2010 Spain", ["casillas"]],
      ["Oliver Kahn", 32, "2002 Germany", ["kahn"]],
      ["Fabien Barthez", 40, "1998, 2006 France", ["barthez"]],
      ["Dino Zoff", 48, "1982 Italy", ["zoff"]],
      ["Claudio Taffarel", 54, "1994, 1998 Brazil", ["taffarel"]],
      ["Sergio Romero", 60, "2014 Argentina", ["romero"]],
      ["Danijel Subasic", 64, "2018 Croatia", ["subasic"]],
      ["Maarten Stekelenburg", 70, "2010 Netherlands", ["stekelenburg"]],
      ["Marcos", 74, "2002 Brazil"],
      ["Gianluca Pagliuca", 78, "1994 Italy", ["pagliuca"]],
      ["Bodo Illgner", 82, "1990 West Germany", ["illgner"]],
      ["Toni Schumacher", 86, "1982, 1986 West Germany", ["schumacher", "harald schumacher"]],
      ["Ubaldo Fillol", 90, "1978 Argentina", ["fillol"]],
      ["Nery Pumpido", 93, "1986 Argentina", ["pumpido"]],
      ["Sergio Goycochea", 96, "1990 Argentina", ["goycochea"]],
      ["Jan Jongbloed", 100, "1978 Netherlands", ["jongbloed"]]
    ]
  },
  {
    id: "cur-rare-39",
    topic: "World Cup Best Player Podium",
    prompt: "Name a player who won the FIFA World Cup Golden, Silver, OR Bronze Ball (Top 3 Players, 1982\u20132026).",
    criteria: "Finished 1st (Golden Ball), 2nd (Silver Ball), or 3rd (Bronze Ball) in official FIFA World Cup Best Player voting from 1982 onward.",
    hint: "Includes winners like Messi, Rodri, Modric, Zidane, Maradona, and Ronaldo\u2014plus podium stars like Mbappe, Griezmann, Sneijder, Baggio, and Hong Myung-bo.",
    difficulty: 3,
    note: "Covers all Golden, Silver, and Bronze Ball podium places 1982\u20132022 plus 2026 Golden Ball winner Rodri.",
    explanation: "Messi, Mbappe, and Modric come fast, while 2002 Bronze Ball captain Hong Myung-bo and 1986 Bronze Ball striker Preben Elkjaer soar to 95m\u2013100m.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "2014 & 2022 Golden Ball", ["messi"]],
      ["Kylian Mbappe", 14, "2022 Silver Ball", ["mbappe"]],
      ["Luka Modric", 16, "2018 Golden Ball, 2022 Bronze", ["modric"]],
      ["Rodri", 18, "2026 Golden Ball (Spain)"],
      ["Zinedine Zidane", 20, "2006 Golden Ball", ["zidane"]],
      ["Diego Maradona", 22, "1986 Golden Ball, 1990 Bronze", ["maradona"]],
      ["Ronaldo Nazario", 24, "1998 Golden Ball, 2002 Silver", ["ronaldo", "r9"]],
      ["Eden Hazard", 28, "2018 Silver Ball", ["hazard"]],
      ["Antoine Griezmann", 32, "2018 Bronze Ball", ["griezmann"]],
      ["Thomas Muller", 36, "2014 Silver Ball", ["muller"]],
      ["Arjen Robben", 40, "2014 Bronze Ball", ["robben"]],
      ["Romario", 44, "1994 Golden Ball"],
      ["Roberto Baggio", 48, "1994 Silver Ball", ["baggio"]],
      ["Fabio Cannavaro", 52, "2006 Silver Ball", ["cannavaro"]],
      ["Andrea Pirlo", 54, "2006 Bronze Ball", ["pirlo"]],
      ["Wesley Sneijder", 58, "2010 Silver Ball", ["sneijder"]],
      ["David Villa", 60, "2010 Bronze Ball", ["villa"]],
      ["Oliver Kahn", 64, "2002 Golden Ball", ["kahn"]],
      ["Diego Forlan", 68, "2010 Golden Ball", ["forlan"]],
      ["Lothar Matthaus", 72, "1990 Silver Ball", ["matthaus"]],
      ["Davor Suker", 76, "1998 Silver Ball", ["suker"]],
      ["Hristo Stoichkov", 80, "1994 Bronze Ball", ["stoichkov"]],
      ["Paolo Rossi", 82, "1982 Golden Ball", ["rossi"]],
      ["Salvatore Schillaci", 86, "1990 Golden Ball", ["schillaci", "toto schillaci"]],
      ["Lilian Thuram", 88, "1998 Bronze Ball", ["thuram"]],
      ["Karl-Heinz Rummenigge", 91, "1982 Bronze Ball", ["rummenigge"]],
      ["Falcao", 93, "1982 Silver Ball (Brazil)", ["paulo roberto falcao"]],
      ["Toni Schumacher", 95, "1986 Silver Ball", ["schumacher"]],
      ["Hong Myung-bo", 98, "2002 Bronze Ball (South Korea)"],
      ["Preben Elkjaer", 100, "1986 Bronze Ball (Denmark)", ["elkjaer"]]
    ]
  },
  {
    id: "cur-rare-40",
    topic: "UEFA Euro Semi-Finalists",
    prompt: "Name any national team that has reached a men\u2019s UEFA European Championship SEMI-FINAL (top 4, 1960\u20132024).",
    criteria: "Finished in the top 4 of any UEFA Euro tournament from 1960 through 2024.",
    hint: "17+ European nations have reached the semi-finals\u2014don\u2019t forget Wales (2016), Turkey (2008), Russia (2008), Greece (2004), Sweden (1992), and Hungary.",
    difficulty: 2,
    note: "Includes all verified Euro semi-finalist nations (both Czech Republic/Czechoslovakia and Russia/Soviet Union accepted).",
    explanation: "Spain, England, and France are automatic, while 2016 miracle side Wales, 1964/1972 semi-finalists Hungary, and Yugoslavia hit top distance.",
    acceptedAnswers: [
      ["Spain", 10, "4 titles (incl. 2024)"],
      ["Germany", 12, "3 titles, 9 semi-finals", ["west germany"]],
      ["France", 14, "1984, 2000 champions"],
      ["Italy", 18, "1968, 2020 champions"],
      ["England", 20, "2020 & 2024 finalists"],
      ["Portugal", 24, "2016 champions"],
      ["Netherlands", 28, "1988 champions, 2024 semis", ["holland"]],
      ["Denmark", 40, "1992 champions, 2020 semis"],
      ["Greece", 48, "2004 champions"],
      ["Wales", 54, "2016 semi-finals"],
      ["Belgium", 60, "1972, 1980"],
      ["Turkey", 66, "2008 semi-finals"],
      ["Sweden", 72, "1992 semi-finals"],
      ["Czech Republic", 78, "1996 finalists, 2004 semis", ["czechoslovakia"]],
      ["Russia", 84, "2008 semis; 1960 USSR title", ["soviet union", "ussr"]],
      ["Hungary", 92, "1964, 1972"],
      ["Yugoslavia", 100, "1960, 1968 finalists, 1976"]
    ]
  },
  {
    id: "cur-rare-41",
    topic: "Copa America Nations",
    prompt: "Name any national team that has EVER played in South America\u2019s Copa America (CONMEBOL members + invited guests).",
    criteria: "Competed in the Copa America / South American Championship tournament (1916\u20132024).",
    hint: "All 10 South American nations plus 10 invited guests from CONCACAF and Asia (Japan, Qatar, USA, Mexico, Canada, Panama, Costa Rica, Jamaica, Honduras, Haiti).",
    difficulty: 2,
    note: "Includes all 10 CONMEBOL members and all 10 guest nations through Copa America 2024.",
    explanation: "Argentina, Brazil, and USA are immediate calls, while 2001 bronze medallists Honduras, 2016 guests Haiti, and 2019 guests Qatar soar past 90m.",
    acceptedAnswers: [
      ["Argentina", 10, "16 titles (CONMEBOL)"],
      ["Brazil", 12, "9 titles (CONMEBOL)"],
      ["Uruguay", 16, "15 titles (CONMEBOL)"],
      ["Colombia", 22, "2001 champion (CONMEBOL)"],
      ["Chile", 26, "2015, 2016 champion (CONMEBOL)"],
      ["USA", 30, "1993, 1995, 2007, 2016, 2024 guest", ["united states", "america"]],
      ["Mexico", 34, "10 appearances as guest"],
      ["Ecuador", 42, "CONMEBOL"],
      ["Peru", 46, "1939, 1975 champion (CONMEBOL)"],
      ["Paraguay", 50, "1953, 1979 champion (CONMEBOL)"],
      ["Venezuela", 54, "CONMEBOL"],
      ["Bolivia", 58, "1963 champion (CONMEBOL)"],
      ["Canada", 64, "2024 semi-finalist guest"],
      ["Japan", 70, "1999 & 2019 guest"],
      ["Costa Rica", 74, "6 appearances as guest"],
      ["Panama", 80, "2016 & 2024 guest"],
      ["Jamaica", 84, "2015, 2016, 2024 guest"],
      ["Qatar", 90, "2019 guest"],
      ["Honduras", 95, "2001 3rd-place guest"],
      ["Haiti", 100, "2016 Centenario guest"]
    ]
  },
  {
    id: "cur-rare-42",
    topic: "AFCON Champions",
    prompt: "Name any national team that has won the Africa Cup of Nations (AFCON).",
    criteria: "Must have lifted the men\u2019s Africa Cup of Nations trophy (1957\u20132025).",
    hint: "15 nations have won AFCON, including Senegal (2021, 2025), Zambia (2012), and early winners Sudan & Ethiopia.",
    difficulty: 3,
    note: "Senegal won their second title in the 2025 edition.",
    explanation: "Egypt, Senegal, and Ivory Coast are recent front-runners, while Sudan (1970) and Congo (1972) are elite archivist shouts.",
    acceptedAnswers: [
      ["Egypt", 14, "7 titles (record)"],
      ["Senegal", 18, "2021, 2025"],
      ["Cameroon", 22, "5 titles"],
      ["Nigeria", 24, "3 titles"],
      ["Ivory Coast", 28, "1992, 2015, 2023", ["cote divoire"]],
      ["Ghana", 32, "4 titles"],
      ["Algeria", 40, "1990, 2019"],
      ["Morocco", 46, "1976"],
      ["Tunisia", 58, "2004"],
      ["South Africa", 64, "1996"],
      ["Zambia", 74, "2012"],
      ["DR Congo", 80, "1968, 1974", ["zaire", "democratic republic of congo"]],
      ["Ethiopia", 90, "1962"],
      ["Sudan", 95, "1970"],
      ["Congo", 100, "1972 (Congo-Brazzaville)", ["republic of the congo"]]
    ]
  },
  {
    id: "cur-rare-43",
    topic: "World Cup Host Nations",
    prompt: "Name any country that has hosted (or co-hosted) a men\u2019s FIFA World Cup.",
    criteria: "Official host nation of any men\u2019s World Cup tournament from 1930 through 2026.",
    hint: "Includes the 2026 North American trio alongside European, South American, African, and Asian hosts.",
    difficulty: 2,
    note: "Includes Canada\u2019s debut hosting role alongside USA and Mexico in 2026.",
    explanation: "USA, Brazil, and Qatar are easy opens, while 1954 hosts Switzerland and 1962 hosts Chile claim top distance points.",
    acceptedAnswers: [
      ["USA", 12, "1994, 2026", ["united states", "america"]],
      ["Brazil", 14, "1950, 2014"],
      ["Germany", 16, "1974, 2006", ["west germany"]],
      ["France", 18, "1938, 1998"],
      ["Qatar", 20, "2022"],
      ["Mexico", 24, "1970, 1986, 2026"],
      ["England", 26, "1966"],
      ["Russia", 28, "2018"],
      ["South Africa", 32, "2010"],
      ["Canada", 36, "2026 co-host"],
      ["Italy", 38, "1934, 1990"],
      ["Argentina", 42, "1978"],
      ["Spain", 46, "1982"],
      ["Japan", 52, "2002 co-host"],
      ["South Korea", 54, "2002 co-host", ["korea republic"]],
      ["Uruguay", 66, "1930 inaugural"],
      ["Sweden", 80, "1958"],
      ["Switzerland", 90, "1954"],
      ["Chile", 100, "1962"]
    ]
  },
  {
    id: "cur-rare-44",
    topic: "World Cup Final Scorers",
    prompt: "Name a player who scored in a men\u2019s FIFA World Cup final (excluding penalty shootouts) since 1966.",
    criteria: "Scored in normal or extra time of a World Cup final from 1966 through 2026.",
    hint: "Spans Geoff Hurst (1966) and Pele (1970) to Mbappe, Messi, and Spain\u2019s 2026 hero Ferran Torres.",
    difficulty: 3,
    note: "Ferran Torres scored Spain\u2019s 1\u20130 extra-time winner against Argentina in the 2026 final.",
    explanation: "Mbappe, Messi, and Zidane jump out, while 1978 Argentine forward Daniel Bertoni and 1966 German defender Wolfgang Weber reach 95m+.",
    acceptedAnswers: [
      ["Kylian Mbappe", 12, "2018, 2022 hat-trick", ["mbappe"]],
      ["Lionel Messi", 14, "2022 brace", ["messi"]],
      ["Zinedine Zidane", 18, "1998 brace, 2006", ["zidane"]],
      ["Ferran Torres", 22, "2026 extra-time winner", ["torres"]],
      ["Ronaldo Nazario", 24, "2002 brace", ["ronaldo", "r9"]],
      ["Mario Gotze", 28, "2014 extra-time winner", ["gotze"]],
      ["Andres Iniesta", 30, "2010 extra-time winner", ["iniesta"]],
      ["Geoff Hurst", 34, "1966 hat-trick", ["hurst"]],
      ["Pele", 32, "1970"],
      ["Angel Di Maria", 36, "2022", ["di maria"]],
      ["Antoine Griezmann", 42, "2018", ["griezmann"]],
      ["Paul Pogba", 44, "2018", ["pogba"]],
      ["Marco Materazzi", 48, "2006", ["materazzi"]],
      ["Mario Mandzukic", 54, "2018", ["mandzukic"]],
      ["Ivan Perisic", 56, "2018", ["perisic"]],
      ["Gerd Muller", 60, "1974 winner", ["muller"]],
      ["Carlos Alberto", 64, "1970 iconic strike", ["alberto"]],
      ["Jairzinho", 68, "1970"],
      ["Mario Kempes", 70, "1978 brace", ["kempes"]],
      ["Emmanuel Petit", 74, "1998", ["petit"]],
      ["Johan Neeskens", 78, "1974 penalty", ["neeskens"]],
      ["Paul Breitner", 82, "1974, 1982", ["breitner"]],
      ["Martin Peters", 86, "1966", ["peters"]],
      ["Marco Tardelli", 88, "1982 iconic celebration", ["tardelli"]],
      ["Helmut Haller", 94, "1966", ["haller"]],
      ["Daniel Bertoni", 96, "1978", ["bertoni"]],
      ["Wolfgang Weber", 100, "1966 89th-min equaliser", ["weber"]]
    ]
  },
  {
    id: "cur-rare-45",
    topic: "World Cup Winning Coaches",
    prompt: "Name any manager who coached a national team to a men\u2019s FIFA World Cup title.",
    criteria: "Head coach of a World Cup champion nation (1930\u20132026).",
    hint: "Includes Luis de la Fuente (2026), Scaloni, Deschamps, Del Bosque, Beckenbauer, and Vittorio Pozzo.",
    difficulty: 3,
    note: "Luis de la Fuente coached Spain to the 2026 crown after winning Euro 2024.",
    explanation: "Scaloni, Deschamps, and Luis de la Fuente are modern answers, while 1958 Brazil boss Vicente Feola and 1930 pioneer Alberto Suppici are supreme vintage pulls.",
    acceptedAnswers: [
      ["Lionel Scaloni", 14, "Argentina (2022)", ["scaloni"]],
      ["Didier Deschamps", 16, "France (2018)", ["deschamps"]],
      ["Luis de la Fuente", 20, "Spain (2026)", ["de la fuente"]],
      ["Joachim Low", 24, "Germany (2014)", ["low"]],
      ["Vicente del Bosque", 28, "Spain (2010)", ["del bosque"]],
      ["Marcello Lippi", 36, "Italy (2006)", ["lippi"]],
      ["Franz Beckenbauer", 44, "West Germany (1990)", ["beckenbauer"]],
      ["Luiz Felipe Scolari", 48, "Brazil (2002)", ["scolari", "felipao"]],
      ["Alf Ramsey", 54, "England (1966)", ["ramsey"]],
      ["Aime Jacquet", 62, "France (1998)", ["jacquet"]],
      ["Mario Zagallo", 64, "Brazil (1970)", ["zagallo"]],
      ["Carlos Bilardo", 70, "Argentina (1986)", ["bilardo"]],
      ["Cesar Luis Menotti", 74, "Argentina (1978)", ["menotti"]],
      ["Enzo Bearzot", 78, "Italy (1982)", ["bearzot"]],
      ["Carlos Alberto Parreira", 82, "Brazil (1994)", ["parreira"]],
      ["Vittorio Pozzo", 86, "Italy (1934, 1938)", ["pozzo"]],
      ["Helmut Schon", 88, "West Germany (1974)", ["schon"]],
      ["Sepp Herberger", 92, "West Germany (1954)", ["herberger"]],
      ["Vicente Feola", 95, "Brazil (1958)", ["feola"]],
      ["Juan Lopez", 97, "Uruguay (1950)", ["lopez"]],
      ["Alberto Suppici", 100, "Uruguay (1930)", ["suppici"]]
    ]
  },
  {
    id: "cur-rare-46",
    topic: "10+ World Cup Goals",
    prompt: "Name a player who has scored 10 or more career goals in men\u2019s FIFA World Cup tournaments.",
    criteria: "Career tally of 10+ goals across men\u2019s World Cup finals appearances (1930\u20132026).",
    hint: "Led by Mbappe (22), Messi (21), Klose (16), Ronaldo (15), Kane (14), and Gerd Muller\u2014plus legends from 1954, 1958, and 1974.",
    difficulty: 4,
    note: "Mbappe won back-to-back Golden Boots (2022 & 2026) reaching 22 goals, Messi hit 21, and Harry Kane moved to 14.",
    explanation: "Mbappe, Messi, and Klose are rapid instincts, while Peru\u2019s Teofilo Cubillas (10) and 1954 hero Helmut Rahn (10) soar past 90m.",
    acceptedAnswers: [
      ["Kylian Mbappe", 12, "22 goals (2018\u20132026)", ["mbappe"]],
      ["Lionel Messi", 14, "21 goals (2006\u20132026)", ["messi"]],
      ["Miroslav Klose", 16, "16 goals", ["klose"]],
      ["Ronaldo Nazario", 20, "15 goals", ["ronaldo", "r9"]],
      ["Harry Kane", 24, "14 goals (2018\u20132026)", ["kane"]],
      ["Gerd Muller", 28, "14 goals"],
      ["Pele", 26, "12 goals"],
      ["Just Fontaine", 40, "13 goals (all in 1958)", ["fontaine"]],
      ["Thomas Muller", 46, "10 goals"],
      ["Gary Lineker", 54, "10 goals", ["lineker"]],
      ["Gabriel Batistuta", 60, "10 goals", ["batistuta"]],
      ["Jurgen Klinsmann", 68, "11 goals", ["klinsmann"]],
      ["Sandor Kocsis", 82, "11 goals (all in 1954)", ["kocsis"]],
      ["Teofilo Cubillas", 88, "10 goals (Peru)", ["cubillas"]],
      ["Grzegorz Lato", 94, "10 goals (Poland)", ["lato"]],
      ["Helmut Rahn", 100, "10 goals (West Germany)", ["rahn"]]
    ]
  },
  {
    id: "cur-rare-47",
    topic: "Olympic Gold Medallists",
    prompt: "Name a national team that has won the men\u2019s Olympic football gold medal.",
    criteria: "Won Olympic gold in men\u2019s football (including 1900\u20132024 editions; Great Britain accepted for 1900/1908/1912).",
    hint: "Spans modern U23 eras (Brazil, Argentina, Spain, Nigeria, Cameroon, Mexico) and pre-WWII/Eastern Bloc powerhouses.",
    difficulty: 3,
    note: "Spain won Olympic men\u2019s gold at Paris 2024.",
    explanation: "Argentina, Brazil, and Spain are modern fixtures; 1952/1964/1968 champions Hungary and 1948 gold medallists Sweden hit rare altitude.",
    acceptedAnswers: [
      ["Argentina", 14, "2004, 2008"],
      ["Brazil", 16, "2016, 2020"],
      ["Spain", 18, "1992, 2024"],
      ["France", 28, "1984"],
      ["Uruguay", 34, "1924, 1928"],
      ["Nigeria", 42, "1996 Dream Team"],
      ["Cameroon", 46, "2000"],
      ["Mexico", 50, "2012"],
      ["Great Britain", 56, "1900, 1908, 1912", ["england", "uk"]],
      ["Italy", 60, "1936"],
      ["Hungary", 66, "1952, 1964, 1968"],
      ["Soviet Union", 72, "1956, 1988", ["ussr"]],
      ["Poland", 78, "1972"],
      ["Yugoslavia", 82, "1960"],
      ["East Germany", 86, "1976", ["germany"]],
      ["Sweden", 90, "1948"],
      ["Belgium", 93, "1920"],
      ["Czechoslovakia", 96, "1980"],
      ["Canada", 100, "1904 (Galt FC)"]
    ]
  },
  {
    id: "cur-rare-48",
    topic: "AFC Asian Cup Final Four",
    prompt: "Name any national team that has reached a men\u2019s AFC Asian Cup SEMI-FINAL (top 4, 1956\u20132023).",
    criteria: "Finished in the top 4 of any men\u2019s AFC Asian Cup tournament from 1956 through 2023.",
    hint: "Includes champions (Japan, South Korea, Saudi Arabia, Iran, Qatar, Australia, Iraq, Kuwait, Israel) plus finalists/semi-finalists like China, Jordan, UAE, Uzbekistan, and India.",
    difficulty: 3,
    note: "Covers all verified Asian Cup semi-finalists and early final-group top-4 sides.",
    explanation: "Japan and South Korea come fast, while 2023 runners-up Jordan, 1964 runners-up India, and 1968 runners-up Myanmar hit rarefied yardage.",
    acceptedAnswers: [
      ["Japan", 12, "4 titles (record)"],
      ["South Korea", 16, "2 titles, 4x runner-up", ["korea republic"]],
      ["Saudi Arabia", 22, "3 titles"],
      ["Qatar", 26, "2019, 2023 champions"],
      ["Australia", 32, "2015 champions"],
      ["Iran", 38, "3 titles"],
      ["Iraq", 46, "2007 champions"],
      ["Jordan", 54, "2023 runners-up"],
      ["China", 58, "1984, 2004 runners-up", ["china pr"]],
      ["UAE", 64, "1996 runners-up", ["united arab emirates"]],
      ["Kuwait", 72, "1980 champions"],
      ["Uzbekistan", 78, "2011 semi-finals"],
      ["Israel", 82, "1964 champions (while in AFC)"],
      ["North Korea", 86, "1980 4th place", ["dpr korea"]],
      ["India", 90, "1964 runners-up"],
      ["Thailand", 94, "1972 3rd place"],
      ["Myanmar", 97, "1968 runners-up", ["burma"]],
      ["Hong Kong", 100, "1956 3rd place"]
    ]
  },
  {
    id: "cur-rare-49",
    topic: "World Cup Captains",
    prompt: "Name any player who captained their country to lifting the men\u2019s FIFA World Cup trophy.",
    criteria: "Wore the armband as captain in the World Cup final triumph (or decisive final-round match in 1950) from 1930 to 2026.",
    hint: "Includes Rodri (2026), Messi (2022), Lloris, Lahm, Casillas, Cannavaro, Cafu, and Moore.",
    difficulty: 4,
    note: "Rodri captained Spain to victory in the 2026 final against Argentina.",
    explanation: "Messi, Lahm, and Bobby Moore are household captains, whereas 1934 Italy captain Gianpiero Combi and 1930 pioneer Jose Nasazzi reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Lionel Messi", 12, "Argentina (2022)", ["messi"]],
      ["Rodri", 18, "Spain (2026)"],
      ["Hugo Lloris", 22, "France (2018)", ["lloris"]],
      ["Philipp Lahm", 24, "Germany (2014)", ["lahm"]],
      ["Iker Casillas", 26, "Spain (2010)", ["casillas"]],
      ["Fabio Cannavaro", 30, "Italy (2006)", ["cannavaro"]],
      ["Cafu", 34, "Brazil (2002)"],
      ["Didier Deschamps", 38, "France (1998)", ["deschamps"]],
      ["Diego Maradona", 32, "Argentina (1986)", ["maradona"]],
      ["Bobby Moore", 42, "England (1966)", ["moore"]],
      ["Franz Beckenbauer", 48, "West Germany (1974)", ["beckenbauer"]],
      ["Lothar Matthaus", 54, "West Germany (1990)", ["matthaus"]],
      ["Dunga", 58, "Brazil (1994)"],
      ["Dino Zoff", 64, "Italy (1982)", ["zoff"]],
      ["Carlos Alberto", 62, "Brazil (1970)", ["alberto"]],
      ["Daniel Passarella", 72, "Argentina (1978)", ["passarella"]],
      ["Fritz Walter", 80, "West Germany (1954)", ["walter"]],
      ["Giuseppe Meazza", 84, "Italy (1938)", ["meazza"]],
      ["Obdulio Varela", 88, "Uruguay (1950)", ["varela"]],
      ["Hideraldo Bellini", 90, "Brazil (1958)", ["bellini"]],
      ["Mauro Ramos", 94, "Brazil (1962)", ["ramos"]],
      ["Gianpiero Combi", 97, "Italy (1934)", ["combi"]],
      ["Jose Nasazzi", 100, "Uruguay (1930)", ["nasazzi"]]
    ]
  },
  {
    id: "cur-rare-50",
    topic: "Four-Time World Cup Veterans",
    prompt: "Name a player who appeared in AT LEAST FOUR different men\u2019s FIFA World Cup tournaments (1930\u20132026).",
    criteria: "Played minutes in 4, 5, or 6 distinct FIFA World Cup editions.",
    hint: "Spans 5\u20136 tournament icons (Messi, Ronaldo, Modric, Matthaus, Buffon) and 4-tournament legends like Pele, Maradona, Klose, Neuer, Suarez, Ramos, and Cafu.",
    difficulty: 3,
    note: "Strictly counts players who took the pitch in 4+ tournaments (excludes unused-squad editions).",
    explanation: "Messi, Ronaldo, and Pele are instant picks, while 1958\u20131970 German stalwarts Uwe Seeler & Karl-Heinz Schnellinger and 1950 pioneer Antonio Carbajal reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "6 World Cups (2006\u20132026)", ["messi"]],
      ["Cristiano Ronaldo", 12, "6 World Cups (2006\u20132026)", ["ronaldo", "cr7"]],
      ["Luka Modric", 16, "5 World Cups (2006, 2014\u20132026)", ["modric"]],
      ["Pele", 18, "4 World Cups (1958\u20131970)"],
      ["Diego Maradona", 20, "4 World Cups (1982\u20131994)", ["maradona"]],
      ["Miroslav Klose", 24, "4 World Cups (2002\u20132014)", ["klose"]],
      ["Manuel Neuer", 28, "4 World Cups (2010\u20132022)", ["neuer"]],
      ["Thomas Muller", 30, "4 World Cups (2010\u20132022)", ["muller"]],
      ["Thierry Henry", 34, "4 World Cups (1998\u20132010)", ["henry"]],
      ["Luis Suarez", 36, "4 World Cups (2010\u20132022)", ["suarez"]],
      ["Angel Di Maria", 38, "4 World Cups (2010\u20132022)", ["di maria"]],
      ["Sergio Ramos", 42, "4 World Cups (2006\u20132018)", ["ramos"]],
      ["Iker Casillas", 44, "4 World Cups (2002\u20132014)", ["casillas"]],
      ["Xavi", 46, "4 World Cups (2002\u20132014)", ["xavi hernandez"]],
      ["Andres Iniesta", 48, "4 World Cups (2006\u20132018)", ["iniesta"]],
      ["Sergio Busquets", 52, "4 World Cups (2010\u20132022)", ["busquets"]],
      ["Gianluigi Buffon", 54, "5 World Cups (1998\u20132014)", ["buffon"]],
      ["Lothar Matthaus", 56, "5 World Cups (1982\u20131998)", ["matthaus"]],
      ["Hugo Lloris", 58, "4 World Cups (2010\u20132022)", ["lloris"]],
      ["Cafu", 62, "4 World Cups (1994\u20132006)"],
      ["Paolo Maldini", 64, "4 World Cups (1990\u20132002)", ["maldini"]],
      ["Fabio Cannavaro", 68, "4 World Cups (1998\u20132010)", ["cannavaro"]],
      ["Pepe", 70, "4 World Cups (2010\u20132022)"],
      ["Thiago Silva", 72, "4 World Cups (2010\u20132022)", ["silva"]],
      ["Edinson Cavani", 74, "4 World Cups (2010\u20132022)", ["cavani"]],
      ["Guillermo Ochoa", 76, "5 World Cups (2006\u20132022)", ["ochoa"]],
      ["Rafael Marquez", 78, "5 World Cups (2002\u20132018)", ["marquez"]],
      ["Samuel Eto\u2019o", 80, "4 World Cups (1998\u20132014)", ["etoo", "eto'o"]],
      ["Tim Cahill", 84, "4 World Cups (2006\u20132018)", ["cahill"]],
      ["Andres Guardado", 88, "5 World Cups (2006\u20132022)", ["guardado"]],
      ["Rigobert Song", 91, "4 World Cups (1994\u20132010)", ["song"]],
      ["Uwe Seeler", 94, "4 World Cups (1958\u20131970)", ["seeler"]],
      ["Karl-Heinz Schnellinger", 97, "4 World Cups (1958\u20131970)", ["schnellinger"]],
      ["Antonio Carbajal", 100, "5 World Cups (1950\u20131966)", ["carbajal"]]
    ]
  },
  // ==========================================
  // 4. MAJOR EUROPEAN LEAGUES (10 in Part 1)
  // ==========================================
  {
    id: "cur-rare-51",
    topic: "Spanish Champions & Cup Winners",
    prompt: "Name any Spanish club that has won EITHER La Liga OR the Copa del Rey.",
    criteria: "Won Spain\u2019s Primera Division championship or the official Copa del Rey trophy (1903\u20132026).",
    hint: "Includes the 9 La Liga winners plus cup champions like Zaragoza, Espanyol, Mallorca, Real Union, and Arenas Club.",
    difficulty: 2,
    note: "Includes Real Sociedad (2026 Copa del Rey) and Barcelona (2025\u201326 La Liga).",
    explanation: "Real Madrid, Barcelona, and Atletico Madrid dominate Spanish silverware, while 1919 Copa winners Arenas Club and Basque pioneers Real Union claim top distance.",
    acceptedAnswers: [
      ["Real Madrid", 10, "36 La Liga, 20 Copa del Rey"],
      ["Barcelona", 12, "29 La Liga, 32 Copa del Rey", ["fc barcelona", "barca"]],
      ["Atletico Madrid", 16, "11 La Liga, 10 Copa del Rey", ["atletico", "atleti"]],
      ["Athletic Club", 24, "8 La Liga, 24 Copa del Rey", ["athletic bilbao", "bilbao"]],
      ["Valencia", 30, "6 La Liga, 8 Copa del Rey"],
      ["Sevilla", 38, "1 La Liga, 5 Copa del Rey"],
      ["Real Sociedad", 44, "2 La Liga, 3 Copa del Rey", ["sociedad"]],
      ["Real Betis", 54, "1 La Liga, 3 Copa del Rey", ["betis"]],
      ["Deportivo La Coruna", 66, "1 La Liga, 2 Copa del Rey", ["deportivo", "depor"]],
      ["Real Zaragoza", 74, "6 Copa del Rey titles", ["zaragoza"]],
      ["Espanyol", 82, "4 Copa del Rey titles"],
      ["Mallorca", 88, "2003 Copa del Rey", ["rcd mallorca"]],
      ["Real Union", 95, "4 Copa del Rey titles (1913\u201327)", ["real union irun"]],
      ["Arenas Club", 100, "1919 Copa del Rey (Getxo)", ["arenas", "arenas de getxo"]]
    ]
  },
  {
    id: "cur-rare-52",
    topic: "Bundesliga Shield Winners",
    prompt: "Name any club that has won Germany\u2019s Bundesliga title since its launch in 1963\u201364.",
    criteria: "Won the Bundesliga championship in any season from 1963\u201364 through 2025\u201326.",
    hint: "13 clubs have won the Meisterschale since 1963, including unbeaten 2023\u201324 champions Leverkusen and 1967 surprise winners Braunschweig.",
    difficulty: 2,
    note: "Bayern Munich won 2024\u201325 and 2025\u201326 following Bayer Leverkusen\u2019s 2023\u201324 breakthrough.",
    explanation: "Bayern, Dortmund, and Leverkusen come fast, while 1. FC Nurnberg (1968) and 1967 champions Eintracht Braunschweig soar to the back wall.",
    acceptedAnswers: [
      ["Bayern Munich", 10, "33 Bundesliga titles", ["bayern", "fc bayern"]],
      ["Borussia Dortmund", 16, "5 titles", ["dortmund", "bvb"]],
      ["Bayer Leverkusen", 20, "2023\u201324 unbeaten", ["leverkusen"]],
      ["Borussia Monchengladbach", 36, "5 titles (1970s)", ["gladbach", "monchengladbach"]],
      ["Werder Bremen", 44, "4 titles", ["bremen"]],
      ["VfB Stuttgart", 50, "1984, 1992, 2007", ["stuttgart"]],
      ["Hamburger SV", 56, "1979, 1982, 1983", ["hamburg", "hsv"]],
      ["VfL Wolfsburg", 60, "2008\u201309", ["wolfsburg"]],
      ["Kaiserslautern", 70, "1991, 1998 as promoted club", ["1. fc kaiserslautern"]],
      ["1. FC Koln", 78, "1964, 1978", ["koln", "cologne", "fc koln"]],
      ["1860 Munich", 88, "1965\u201366", ["tsv 1860 munich"]],
      ["1. FC Nurnberg", 94, "1967\u201368", ["nurnberg", "nuremberg"]],
      ["Eintracht Braunschweig", 100, "1966\u201367", ["braunschweig"]]
    ]
  },
  {
    id: "cur-rare-53",
    topic: "French Ligue 1 Royalty",
    prompt: "Name any club that has won France\u2019s top-flight championship (Division 1 / Ligue 1, 1932\u20132026).",
    criteria: "Lifted the French top-flight title in any official season from 1932\u201333 through 2025\u201326.",
    hint: "19 clubs have won it across history\u2014from PSG, Marseille, Lyon, and Saint-Etienne to Nantes, Bordeaux, Lens, Auxerre, and Reims.",
    difficulty: 2,
    note: "Includes all 19 verified French Division 1 / Ligue 1 champions through PSG\u2019s 2025\u201326 crown.",
    explanation: "PSG, Lyon, and Marseille are routine opens, while 1949 winners Reims/RC Paris/Sochaux and 1945 champions Roubaix-Tourcoing hit 95m\u2013100m.",
    acceptedAnswers: [
      ["Paris Saint-Germain", 10, "14 titles (record)", ["psg", "paris sg", "paris"]],
      ["Marseille", 16, "9 titles", ["om", "olympique marseille"]],
      ["Lyon", 18, "7-in-a-row (2002\u201308)", ["olympique lyonnais", "ol"]],
      ["Monaco", 22, "8 titles", ["as monaco"]],
      ["Saint-Etienne", 28, "10 titles", ["st etienne", "asse"]],
      ["Lille", 34, "4 titles", ["losc"]],
      ["Nantes", 42, "8 titles", ["fc nantes"]],
      ["Bordeaux", 48, "6 titles", ["girondins bordeaux"]],
      ["Montpellier", 56, "2011\u201312"],
      ["Lens", 62, "1997\u201398", ["rc lens"]],
      ["Nice", 66, "4 titles (1950s)", ["ogc nice"]],
      ["Auxerre", 72, "1995\u201396"],
      ["Strasbourg", 76, "1978\u201379"],
      ["Stade de Reims", 80, "6 titles (1949\u201362)", ["reims"]],
      ["Sochaux", 86, "1935, 1938"],
      ["Sete", 91, "1934, 1939", ["fc sete"]],
      ["RC Paris", 94, "1935\u201336", ["racing paris", "racing club de france"]],
      ["Olympique Lillois", 97, "1932\u201333 inaugural"],
      ["CO Roubaix-Tourcoing", 100, "1946\u201347", ["roubaix"]]
    ]
  },
  {
    id: "cur-rare-54",
    topic: "Serie A Scudetto",
    prompt: "Name any club that has won Italy\u2019s Serie A Scudetto since 1960.",
    criteria: "Won the Serie A championship in any season from 1959\u201360 through 2025\u201326.",
    hint: "12 clubs have lifted the Scudetto since 1960\u2014think of Genoa, Verona, Sardinia, and Emilia-Romagna.",
    difficulty: 3,
    note: "Napoli won in 2024\u201325 and Inter Milan reclaimed it in 2025\u201326.",
    explanation: "Juventus, Inter, AC Milan, and Napoli are everyday calls, while Cagliari (1970) and 1964 play-off champions Bologna go 95m\u2013100m.",
    acceptedAnswers: [
      ["Juventus", 10, "26 titles since 1960", ["juve"]],
      ["Inter Milan", 14, "Incl. 2024 & 2026", ["inter", "internazionale"]],
      ["AC Milan", 16, "12 titles since 1960", ["milan"]],
      ["Napoli", 20, "1987, 1990, 2023, 2025", ["ssc napoli"]],
      ["Roma", 34, "1983, 2001", ["as roma"]],
      ["Lazio", 42, "1974, 2000"],
      ["Sampdoria", 62, "1990\u201391"],
      ["Fiorentina", 70, "1968\u201369"],
      ["Hellas Verona", 78, "1984\u201385", ["verona"]],
      ["Torino", 84, "1975\u201376"],
      ["Cagliari", 92, "1969\u201370 (Gigi Riva)"],
      ["Bologna", 100, "1963\u201364"]
    ]
  },
  {
    id: "cur-rare-55",
    topic: "Pichichi Trophy",
    prompt: "Name a player who won Spain\u2019s Pichichi Trophy (La Liga top scorer) from 1999\u20132000 onward.",
    criteria: "Finished as La Liga top scorer in any season from 1999\u20132000 through 2025\u201326.",
    hint: "Messi and Ronaldo dominated, yet Mbappe (2025, 2026), Dovbyk, Forlan, Makaay, and a 2000 Santander striker also won it.",
    difficulty: 3,
    note: "Kylian Mbappe won back-to-back Pichichi awards in 2024\u201325 (31) and 2025\u201326 (25).",
    explanation: "Messi, Mbappe, and Ronaldo jump out first, while Dani Guiza (2008) and 2000 Racing Santander winner Salva Ballesta touch 100m.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "8x winner (record)", ["messi"]],
      ["Cristiano Ronaldo", 12, "3x winner", ["ronaldo", "cr7"]],
      ["Kylian Mbappe", 16, "2024\u201325, 2025\u201326", ["mbappe"]],
      ["Robert Lewandowski", 20, "2022\u201323", ["lewandowski"]],
      ["Karim Benzema", 24, "2021\u201322", ["benzema"]],
      ["Luis Suarez", 28, "2015\u201316 (40 goals)", ["suarez"]],
      ["Artem Dovbyk", 44, "2023\u201324 (Girona)", ["dovbyk"]],
      ["Diego Forlan", 48, "2004\u201305, 2008\u201309", ["forlan"]],
      ["Ronaldo Nazario", 46, "2003\u201304", ["r9"]],
      ["Samuel Eto\u2019o", 52, "2005\u201306", ["etoo", "eto'o"]],
      ["Ruud van Nistelrooy", 56, "2006\u201307", ["van nistelrooy", "rvn"]],
      ["Raul", 60, "2000\u201301", ["raul gonzalez"]],
      ["Roy Makaay", 72, "2002\u201303 (Deportivo)", ["makaay"]],
      ["Diego Tristan", 82, "2001\u201302 (Deportivo)", ["tristan"]],
      ["Dani Guiza", 90, "2007\u201308 (Mallorca)", ["guiza"]],
      ["Salva Ballesta", 100, "1999\u20132000 (Racing Santander)", ["salva"]]
    ]
  },
  {
    id: "cur-rare-56",
    topic: "Capocannoniere",
    prompt: "Name a player who won Serie A\u2019s Capocannoniere (Golden Boot) from 2004\u201305 onward.",
    criteria: "Finished as official Serie A top goalscorer in any season from 2004\u201305 through 2025\u201326.",
    hint: "Includes Lautaro Martinez (2024, 2026), Mateo Retegui (2025), Osimhen, Immobile, and 2005 Livorno hero Cristiano Lucarelli.",
    difficulty: 3,
    note: "Mateo Retegui won in 2024\u201325 (25) and Lautaro Martinez claimed it again in 2025\u201326 (17).",
    explanation: "Lautaro, Osimhen, and Cristiano Ronaldo are modern staples, while 2005 Livorno cult hero Cristiano Lucarelli takes the 100m crown.",
    acceptedAnswers: [
      ["Lautaro Martinez", 16, "2023\u201324, 2025\u201326", ["lautaro", "martinez"]],
      ["Victor Osimhen", 20, "2022\u201323 (Napoli)", ["osimhen"]],
      ["Cristiano Ronaldo", 18, "2020\u201321 (Juventus)", ["ronaldo", "cr7"]],
      ["Ciro Immobile", 24, "2014, 2018, 2020, 2022", ["immobile"]],
      ["Mateo Retegui", 32, "2024\u201325 (Atalanta)", ["retegui"]],
      ["Zlatan Ibrahimovic", 30, "2008\u201309, 2011\u201312", ["zlatan", "ibrahimovic"]],
      ["Gonzalo Higuain", 38, "2015\u201316 (36 goals)", ["higuain"]],
      ["Edin Dzeko", 42, "2016\u201317", ["dzeko"]],
      ["Mauro Icardi", 46, "2014\u201315, 2017\u201318", ["icardi"]],
      ["Edinson Cavani", 48, "2012\u201313", ["cavani"]],
      ["Francesco Totti", 52, "2006\u201307", ["totti"]],
      ["Alessandro Del Piero", 56, "2007\u201308", ["del piero"]],
      ["Luca Toni", 60, "2005\u201306, 2014\u201315", ["toni"]],
      ["Antonio Di Natale", 68, "2009\u201310, 2010\u201311", ["di natale"]],
      ["Fabio Quagliarella", 76, "2018\u201319 (Sampdoria)", ["quagliarella"]],
      ["Cristiano Lucarelli", 100, "2004\u201305 (Livorno)", ["lucarelli"]]
    ]
  },
  {
    id: "cur-rare-57",
    topic: "Bundesliga Cannon Winners",
    prompt: "Name a player who won Germany\u2019s Torjagerkanone (Bundesliga top scorer) from 2004\u201305 onward.",
    criteria: "Finished as Bundesliga top goalscorer in any season from 2004\u201305 through 2025\u201326.",
    hint: "Harry Kane (3x) and Lewandowski dominate recently, yet Wolfsburg\u2019s 2009 duo and 2007 Bochum striker also claimed the cannon.",
    difficulty: 3,
    note: "Harry Kane won three straight awards in 2023\u201324, 2024\u201325 (26), and 2025\u201326 (36).",
    explanation: "Kane and Lewandowski are tap-ins; 2007 Bochum winner Theofanis Gekas and 2005 Nurnberg star Marek Mintal fly to the back of the stadium.",
    acceptedAnswers: [
      ["Harry Kane", 12, "2023\u201324, 2024\u201325, 2025\u201326", ["kane"]],
      ["Robert Lewandowski", 14, "7x winner", ["lewandowski"]],
      ["Pierre-Emerick Aubameyang", 28, "2016\u201317", ["aubameyang"]],
      ["Christopher Nkunku", 42, "2022\u201323 shared", ["nkunku"]],
      ["Niclas Fullkrug", 44, "2022\u201323 shared", ["fullkrug"]],
      ["Mario Gomez", 50, "2010\u201311", ["gomez"]],
      ["Miroslav Klose", 52, "2005\u201306", ["klose"]],
      ["Edin Dzeko", 56, "2009\u201310", ["dzeko"]],
      ["Luca Toni", 60, "2007\u201308", ["toni"]],
      ["Klaas-Jan Huntelaar", 66, "2011\u201312", ["huntelaar"]],
      ["Stefan Kiessling", 74, "2012\u201313", ["kiessling"]],
      ["Alexander Meier", 80, "2014\u201315 (Frankfurt)", ["meier"]],
      ["Grafite", 86, "2008\u201309 (Wolfsburg)"],
      ["Theofanis Gekas", 93, "2006\u201307 (Bochum)", ["gekas"]],
      ["Marek Mintal", 100, "2004\u201305 (Nurnberg)", ["mintal"]]
    ]
  },
  {
    id: "cur-rare-58",
    topic: "Atletico & El Clasico Crossovers",
    prompt: "Name a player who made senior competitive appearances for Atletico Madrid AND EITHER Real Madrid or FC Barcelona.",
    criteria: "Played first-team official football for Atletico Madrid and also played senior football for either Real Madrid or Barcelona.",
    hint: "Includes Courtois, Griezmann, Luis Suarez, Morata, David Villa, Marcos Llorente, Arda Turan, Joao Felix, and 1980s\u201390s icons.",
    difficulty: 2,
    note: "Strictly senior first-team appearances (youth-only spells excluded).",
    explanation: "Griezmann, Suarez, and Courtois are fast calls, while Clement Lenglet, Antonio Adan, and 1990s striker Juan Esnaider reach 90m\u2013100m.",
    acceptedAnswers: [
      ["Antoine Griezmann", 12, "Atletico & Barcelona", ["griezmann"]],
      ["Luis Suarez", 14, "Barcelona & Atletico", ["suarez"]],
      ["Thibaut Courtois", 16, "Atletico 2011\u201314, Real Madrid 2018\u2013", ["courtois"]],
      ["Alvaro Morata", 20, "Real Madrid & Atletico", ["morata"]],
      ["David Villa", 24, "Barcelona & Atletico", ["villa"]],
      ["Marcos Llorente", 28, "Real Madrid & Atletico", ["llorente"]],
      ["Joao Felix", 32, "Atletico & Barcelona", ["felix"]],
      ["Memphis Depay", 38, "Barcelona & Atletico", ["depay", "memphis"]],
      ["Arda Turan", 42, "Atletico & Barcelona", ["turan"]],
      ["Theo Hernandez", 48, "Atletico & Real Madrid", ["hernandez"]],
      ["Hugo Sanchez", 54, "Atletico & Real Madrid", ["sanchez"]],
      ["Juanfran", 60, "Real Madrid & Atletico", ["juanfran torres"]],
      ["Jose Antonio Reyes", 64, "Real Madrid & Atletico", ["reyes"]],
      ["Clement Lenglet", 68, "Barcelona & Atletico", ["lenglet"]],
      ["Bernd Schuster", 72, "Barcelona, Real Madrid & Atletico", ["schuster"]],
      ["Sergio Reguilon", 76, "Real Madrid & Atletico", ["reguilon"]],
      ["Thiago Motta", 80, "Barcelona & Atletico", ["motta"]],
      ["Simao Sabrosa", 84, "Barcelona & Atletico", ["simao"]],
      ["Santiago Solari", 88, "Atletico & Real Madrid", ["solari"]],
      ["Antonio Adan", 92, "Real Madrid & Atletico", ["adan"]],
      ["Julio Salinas", 96, "Barcelona & Atletico", ["salinas"]],
      ["Juan Esnaider", 100, "Real Madrid & Atletico", ["esnaider"]]
    ]
  },
  {
    id: "cur-rare-59",
    topic: "Der Klassiker Crossovers",
    prompt: "Name a player who made senior competitive appearances for BOTH Bayern Munich and Borussia Dortmund.",
    criteria: "Played official senior football for both FC Bayern Munich and Borussia Dortmund.",
    hint: "Numerous German internationals, Polish strikers, and Croatian/Portuguese stars made the move.",
    difficulty: 3,
    note: "Includes recent crossovers like Raphael Guerreiro (2023) and Marcel Sabitzer alongside 1990s defenders.",
    explanation: "Lewandowski, Hummels, and Gotze are instant calls, while 1990s midfielders Christian Nerlinger and Thomas Helmer touch 95m\u2013100m.",
    acceptedAnswers: [
      ["Robert Lewandowski", 12, "Dortmund 2010\u201314, Bayern 2014\u201322", ["lewandowski"]],
      ["Mats Hummels", 16, "Bayern & Dortmund spells", ["hummels"]],
      ["Mario Gotze", 20, "Dortmund & Bayern spells", ["gotze"]],
      ["Niklas Sule", 30, "Bayern 2017\u201322, Dortmund 2022\u2013", ["sule"]],
      ["Raphael Guerreiro", 34, "Dortmund 2016\u201323, Bayern 2023\u2013", ["guerreiro"]],
      ["Marcel Sabitzer", 40, "Bayern 2021\u201323, Dortmund 2023\u2013", ["sabitzer"]],
      ["Ivan Perisic", 46, "Dortmund 2011\u201313, Bayern 2019\u201320", ["perisic"]],
      ["Emre Can", 50, "Bayern 2012\u201313, Dortmund 2020\u2013", ["can"]],
      ["Torsten Frings", 66, "Dortmund 2002\u201304, Bayern 2004\u201305", ["frings"]],
      ["Sebastian Rode", 74, "Bayern 2014\u201316, Dortmund 2016\u201319", ["rode"]],
      ["Jurgen Kohler", 80, "Bayern 1989\u201391, Dortmund 1995\u20132002", ["kohler"]],
      ["Stefan Reuter", 86, "Bayern 1988\u201391, Dortmund 1992\u20132004", ["reuter"]],
      ["Thomas Helmer", 92, "Dortmund 1986\u201392, Bayern 1992\u201399", ["helmer"]],
      ["Christian Nerlinger", 100, "Bayern 1992\u201398, Dortmund 1998\u20132001", ["nerlinger"]]
    ]
  },
  {
    id: "cur-rare-60",
    topic: "Derby d\u2019Italia Switchers",
    prompt: "Name a player who played senior competitive football for BOTH Juventus and Inter Milan.",
    criteria: "Made first-team official appearances for both Juventus and Inter Milan.",
    hint: "Includes Ballon d\u2019Or icons, Italian defenders, Chilean midfielders, and Colombian wing-backs.",
    difficulty: 3,
    note: "Covers stars from Giuseppe Meazza (1942\u201343 at Juve) to Juan Cuadrado (2023\u201324 at Inter).",
    explanation: "Ibrahimovic, Pirlo, and Bonucci are famous switches, while Kwadwo Asamoah and 1980s striker Aldo Serena reach top range.",
    acceptedAnswers: [
      ["Zlatan Ibrahimovic", 14, "Juve 2004\u201306, Inter 2006\u201309", ["zlatan", "ibrahimovic"]],
      ["Andrea Pirlo", 18, "Inter 1998\u20132001, Juve 2011\u201315", ["pirlo"]],
      ["Leonardo Bonucci", 24, "Inter 2005\u201307, Juve 2010\u201323", ["bonucci"]],
      ["Juan Cuadrado", 28, "Juve 2015\u201323, Inter 2023\u201324", ["cuadrado"]],
      ["Arturo Vidal", 34, "Juve 2011\u201315, Inter 2020\u201322", ["vidal"]],
      ["Fabio Cannavaro", 38, "Inter 2002\u201304, Juve spells", ["cannavaro"]],
      ["Roberto Baggio", 42, "Juve 1990\u201395, Inter 1998\u20132000", ["baggio"]],
      ["Patrick Vieira", 50, "Juve 2005\u201306, Inter 2006\u201310", ["vieira"]],
      ["Edgar Davids", 54, "Juve 1997\u20132004, Inter 2004\u201305", ["davids"]],
      ["Christian Vieri", 58, "Juve 1996\u201397, Inter 1999\u20132005", ["vieri"]],
      ["Lucio", 70, "Inter 2009\u201312, Juve 2012"],
      ["Kwadwo Asamoah", 76, "Juve 2012\u201318, Inter 2018\u201320", ["asamoah"]],
      ["Felipe Melo", 80, "Juve 2009\u201311, Inter 2015\u201317", ["melo"]],
      ["Angelo Peruzzi", 86, "Juve 1991\u201399, Inter 1999\u20132000", ["peruzzi"]],
      ["Marco Tardelli", 90, "Juve 1975\u201385, Inter 1985\u201387", ["tardelli"]],
      ["Giuseppe Meazza", 94, "Inter icon, Juve 1942\u201343", ["meazza"]],
      ["Aldo Serena", 100, "Played for Inter, Juve, Milan & Torino", ["serena"]]
    ]
  }
];

// src/data/rareCallBankPart2.ts
var RARE_CALL_ENTRIES_PART_2 = [
  // ==========================================
  // 4B. EUROPEAN LEAGUES & DOMESTIC TITLES (2)
  // ==========================================
  {
    id: "cur-rare-61",
    topic: "Dutch Honours Roll",
    prompt: "Name any Dutch club that has won the Eredivisie title (since 1956) OR the KNVB Cup (since 1970).",
    criteria: "Won the Dutch Eredivisie championship (1956\u20132026) or the KNVB Beker (1970\u20132026).",
    hint: "Beyond Ajax, PSV, and Feyenoord, think of AZ Alkmaar, Twente, Utrecht, Heerenveen, Vitesse, Groningen, Go Ahead Eagles (2025), and PEC Zwolle.",
    difficulty: 3,
    note: "Includes Go Ahead Eagles (2025 KNVB Cup), AZ Alkmaar (2026 KNVB Cup), and all 8 Eredivisie champions.",
    explanation: "Ajax, PSV, and Feyenoord are fast shouts, whereas 2014 cup winners PEC Zwolle and 1964 champions DWS reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Ajax", 10, "Eredivisie & KNVB Cup"],
      ["PSV Eindhoven", 14, "Eredivisie & KNVB Cup", ["psv"]],
      ["Feyenoord", 18, "Eredivisie & KNVB Cup"],
      ["AZ Alkmaar", 28, "Eredivisie & 2026 KNVB Cup", ["az"]],
      ["FC Twente", 36, "2010 Eredivisie & 2001/2011 Cup", ["twente"]],
      ["FC Utrecht", 44, "1985, 2003, 2004 KNVB Cup", ["utrecht"]],
      ["Go Ahead Eagles", 50, "2025 KNVB Cup winners"],
      ["Vitesse", 58, "2017 KNVB Cup"],
      ["SC Heerenveen", 64, "2009 KNVB Cup", ["heerenveen"]],
      ["FC Groningen", 70, "2015 KNVB Cup", ["groningen"]],
      ["PEC Zwolle", 76, "2014 KNVB Cup", ["zwolle"]],
      ["Sparta Rotterdam", 80, "1958\u201359 Eredivisie", ["sparta"]],
      ["Roda JC", 84, "1997, 2000 KNVB Cup", ["roda"]],
      ["ADO Den Haag", 88, "1975 KNVB Cup", ["den haag"]],
      ["NAC Breda", 92, "1973 KNVB Cup", ["nac"]],
      ["DOS", 96, "1957\u201358 Eredivisie (Utrecht)", ["dos utrecht"]],
      ["DWS", 100, "1963\u201364 Eredivisie (Amsterdam)", ["dws amsterdam"]]
    ]
  },
  {
    id: "cur-rare-62",
    topic: "Outside the Top Five",
    prompt: "Name any club from OUTSIDE Europe\u2019s Top-5 leagues (England, Spain, Italy, Germany, France) to reach the Champions League knockout stage (R16+) since 2003\u201304.",
    criteria: "Played in the UEFA Champions League Round of 16 (or knockout rounds post-group/league phase) since 2003\u201304 while competing outside the Big Five.",
    hint: "Think of Portuguese, Dutch, Ukrainian, Turkish, Russian, Swiss, Greek, Belgian, Scottish, Danish, and Cypriot breakthrough sides.",
    difficulty: 3,
    note: "Includes 25 verified non-Top-5 clubs to advance to the R16+ since 2003\u201304.",
    explanation: "Porto, Benfica, and Ajax are rapid picks, while 2012 quarter-finalists APOEL Nicosia and 2004 R16 side Sparta Prague soar to 95m\u2013100m.",
    acceptedAnswers: [
      ["Porto", 12, "2004 champions + regular R16/QF", ["fc porto"]],
      ["Benfica", 16, "Regular R16 & QF"],
      ["Ajax", 18, "2019 semi-finals + R16"],
      ["PSV Eindhoven", 24, "2005 semis, 2007 QF, R16", ["psv"]],
      ["Sporting CP", 28, "R16 appearances", ["sporting", "sporting lisbon"]],
      ["Galatasaray", 34, "2013 QF, R16"],
      ["Celtic", 40, "2007, 2008, 2013 R16"],
      ["Shakhtar Donetsk", 44, "2011 QF, R16", ["shakhtar"]],
      ["Feyenoord", 48, "Knockout phase appearances"],
      ["Club Brugge", 54, "2023 R16+", ["brugge"]],
      ["Olympiacos", 58, "2008, 2014 R16"],
      ["Fenerbahce", 62, "2008 QF"],
      ["FC Copenhagen", 66, "2011, 2024 R16", ["copenhagen"]],
      ["Zenit Saint Petersburg", 70, "2012, 2014, 2016 R16", ["zenit"]],
      ["Besiktas", 74, "2018 R16"],
      ["Basel", 78, "2012, 2015, 2018 R16", ["fc basel"]],
      ["Red Bull Salzburg", 80, "2022 R16", ["salzburg", "rb salzburg"]],
      ["Dynamo Kyiv", 83, "2016 R16", ["dynamo kiev"]],
      ["Rangers", 86, "2006 R16"],
      ["CSKA Moscow", 89, "2010 QF, 2012 R16", ["cska"]],
      ["Panathinaikos", 92, "2009 R16"],
      ["Gent", 94, "2016 R16", ["kaa gent"]],
      ["Lokomotiv Moscow", 96, "2004 R16", ["lokomotiv"]],
      ["Sparta Prague", 98, "2004 R16"],
      ["APOEL Nicosia", 100, "2012 quarter-finals", ["apoel"]]
    ]
  },
  // ==========================================
  // 5. CROSS-LEAGUE & MULTI-CLUB JOURNEYS (12)
  // ==========================================
  {
    id: "cur-rare-63",
    topic: "Le Classique Switchers",
    prompt: "Name a player who made senior competitive appearances for BOTH Paris Saint-Germain and Marseille.",
    criteria: "Played official first-team football for both PSG and Olympique de Marseille.",
    hint: "Includes Adrien Rabiot (2024), Ballon d\u2019Or winner George Weah, Claude Makelele, Gabriel Heinze, and Lorik Cana.",
    difficulty: 5,
    note: "Verified senior crossovers from Jocelyn Angloma to Adrien Rabiot.",
    explanation: "Rabiot and George Weah stand out immediately, whereas 1990s defenders Bruno N\u2019Gotty and Jocelyn Angloma are deep French football trivia.",
    acceptedAnswers: [
      ["Adrien Rabiot", 18, "PSG 2012\u201319, Marseille 2024\u2013", ["rabiot"]],
      ["George Weah", 26, "PSG 1992\u201395, Marseille 2000\u201301", ["weah"]],
      ["Claude Makelele", 30, "Marseille 1997\u201398, PSG 2008\u201311", ["makelele"]],
      ["Hatem Ben Arfa", 36, "Marseille 2008\u201310, PSG 2016\u201318", ["ben arfa"]],
      ["Gabriel Heinze", 42, "PSG 2001\u201304, Marseille 2009\u201311", ["heinze"]],
      ["Lassana Diarra", 50, "Marseille 2015\u201317, PSG 2018\u201319", ["diarra", "lass"]],
      ["Lorik Cana", 64, "PSG 2003\u201305, Marseille 2005\u201309", ["cana"]],
      ["Edouard Cisse", 76, "PSG & Marseille", ["cisse"]],
      ["Frederic Dehu", 84, "PSG 2000\u201304, Marseille 2004\u201306", ["dehu"]],
      ["Modeste M\u2019Bami", 90, "PSG 2003\u201306, Marseille 2006\u201309", ["mbami"]],
      ["Bruno N\u2019Gotty", 94, "PSG 1995\u201398, Marseille 2000\u201301", ["ngotty"]],
      ["Jocelyn Angloma", 100, "PSG 1990\u201391, Marseille 1991\u201394", ["angloma"]]
    ]
  },
  {
    id: "cur-rare-64",
    topic: "Multi-League Champions",
    prompt: "Name a player who won domestic top-flight league titles in AT LEAST TWO different Top-5 European leagues (England, Spain, Italy, Germany, France).",
    criteria: "Won official league championships in 2 or more of England, Spain, Italy, Germany, and France.",
    hint: "Think of stars who conquered multiple major European leagues\u2014like Ronaldo, Messi, Henry, Zlatan, Kroos, Beckham, Coman, Lewandowski, and Cancelo.",
    difficulty: 2,
    note: "Covers players who won leagues in 2, 3, or 4 of Europe\u2019s Top-5 leagues.",
    explanation: "Cristiano Ronaldo, Lionel Messi, and Thierry Henry are easy calls, while 3-league midfielder Mark van Bommel and Didier Deschamps reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "England, Spain, Italy", ["ronaldo", "cr7"]],
      ["Lionel Messi", 12, "Spain, France", ["messi"]],
      ["Zlatan Ibrahimovic", 16, "Italy, Spain, France", ["zlatan", "ibrahimovic"]],
      ["Thierry Henry", 18, "France, England, Spain", ["henry"]],
      ["Robert Lewandowski", 20, "Germany, Spain", ["lewandowski"]],
      ["Karim Benzema", 22, "France, Spain", ["benzema"]],
      ["Toni Kroos", 24, "Germany, Spain", ["kroos"]],
      ["Eden Hazard", 26, "France, England, Spain", ["hazard"]],
      ["David Beckham", 28, "England, Spain, France", ["beckham"]],
      ["Kingsley Coman", 30, "France, Italy, Germany", ["coman"]],
      ["Joao Cancelo", 32, "Italy, England, Germany, Spain", ["cancelo"]],
      ["Thibaut Courtois", 34, "England, Spain", ["courtois"]],
      ["Zinedine Zidane", 36, "Italy, Spain", ["zidane"]],
      ["Luis Figo", 40, "Spain, Italy", ["figo"]],
      ["Arjen Robben", 42, "England, Spain, Germany", ["robben"]],
      ["Xabi Alonso", 44, "Spain, Germany", ["alonso"]],
      ["Patrick Vieira", 48, "England, Italy", ["vieira"]],
      ["Cesc Fabregas", 50, "England, Spain", ["fabregas"]],
      ["Samuel Eto\u2019o", 52, "Spain, Italy", ["etoo", "eto'o"]],
      ["Ilkay Gundogan", 54, "Germany, England", ["gundogan"]],
      ["Sadio Mane", 56, "England, Germany", ["mane"]],
      ["Achraf Hakimi", 58, "Italy, France", ["hakimi"]],
      ["David Alaba", 60, "Germany, Spain", ["alaba"]],
      ["Arturo Vidal", 64, "Italy, Germany, Spain", ["vidal"]],
      ["Angel Di Maria", 68, "Spain, France", ["di maria"]],
      ["Gianluigi Buffon", 72, "Italy, France", ["buffon"]],
      ["Thiago Silva", 74, "Italy, France", ["silva"]],
      ["Claude Makelele", 78, "France, Spain, England", ["makelele"]],
      ["Michel Platini", 82, "France, Italy", ["platini"]],
      ["Lothar Matthaus", 86, "Germany, Italy", ["matthaus"]],
      ["Clarence Seedorf", 90, "Spain, Italy", ["seedorf"]],
      ["Didier Deschamps", 95, "France, Italy", ["deschamps"]],
      ["Mark van Bommel", 100, "Spain, Germany, Italy", ["van bommel"]]
    ]
  },
  {
    id: "cur-rare-65",
    topic: "Anfield & El Clasico Giants",
    prompt: "Name a player who made senior competitive appearances for Liverpool AND EITHER Real Madrid or FC Barcelona.",
    criteria: "Played first-team official football for Liverpool FC and also made senior appearances for Real Madrid or Barcelona.",
    hint: "Includes Trent Alexander-Arnold, Luis Suarez, Coutinho, Xabi Alonso, Mascherano, Owen, Thiago, McManaman, Pepe Reina, and Istanbul heroes.",
    difficulty: 2,
    note: "Verified senior crossovers between Liverpool and Spain\u2019s Big Two.",
    explanation: "Alexander-Arnold, Suarez, and Coutinho are top picks, while Boudewijn Zenden, Nuri Sahin, and 2004 winger Antonio Nunez soar past 90m.",
    acceptedAnswers: [
      ["Luis Suarez", 12, "Liverpool & Barcelona", ["suarez"]],
      ["Philippe Coutinho", 14, "Liverpool & Barcelona", ["coutinho"]],
      ["Trent Alexander-Arnold", 16, "Liverpool 2016\u201325, Real Madrid 2025\u2013", ["alexander-arnold", "trent", "taa"]],
      ["Xabi Alonso", 18, "Liverpool & Real Madrid", ["alonso"]],
      ["Javier Mascherano", 22, "Liverpool & Barcelona", ["mascherano"]],
      ["Michael Owen", 24, "Liverpool & Real Madrid", ["owen"]],
      ["Thiago Alcantara", 28, "Barcelona & Liverpool", ["thiago"]],
      ["Steve McManaman", 34, "Liverpool & Real Madrid", ["mcmanaman"]],
      ["Fabinho", 38, "Real Madrid & Liverpool"],
      ["Pepe Reina", 44, "Barcelona & Liverpool", ["reina"]],
      ["Alvaro Arbeloa", 48, "Liverpool & Real Madrid", ["arbeloa"]],
      ["Fernando Morientes", 54, "Real Madrid & Liverpool", ["morientes"]],
      ["Nicolas Anelka", 60, "Real Madrid & Liverpool", ["anelka"]],
      ["Luis Garcia", 66, "Barcelona & Liverpool", ["garcia"]],
      ["Jerzy Dudek", 72, "Liverpool & Real Madrid", ["dudek"]],
      ["Jari Litmanen", 78, "Barcelona & Liverpool", ["litmanen"]],
      ["Boudewijn Zenden", 84, "Barcelona & Liverpool", ["zenden", "bolo zenden"]],
      ["Arthur Melo", 88, "Barcelona & Liverpool", ["arthur"]],
      ["Nuri Sahin", 94, "Real Madrid & Liverpool", ["sahin"]],
      ["Antonio Nunez", 100, "Real Madrid & Liverpool", ["nunez"]]
    ]
  },
  {
    id: "cur-rare-66",
    topic: "Old Trafford & El Clasico",
    prompt: "Name a player who played senior competitive football for Manchester United AND EITHER Real Madrid or FC Barcelona.",
    criteria: "Made official first-team appearances for Manchester United and also played senior football for either Real Madrid or Barcelona.",
    hint: "Spans Cristiano Ronaldo, Beckham, Zlatan, Pique, Casemiro, Rashford, Varane, Di Maria, Alexis Sanchez, Henrik Larsson, and Mark Hughes.",
    difficulty: 2,
    note: "Includes Marcus Rashford (2025\u201326 Barcelona loan) alongside all Man Utd / Real / Barca crossovers.",
    explanation: "Ronaldo, Beckham, and Zlatan jump out early, while Gabriel Heinze, Laurent Blanc, and 1979 pioneer Laurie Cunningham climb to 90m\u2013100m.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "Man Utd & Real Madrid", ["ronaldo", "cr7"]],
      ["David Beckham", 14, "Man Utd & Real Madrid", ["beckham"]],
      ["Zlatan Ibrahimovic", 16, "Barcelona & Man Utd", ["zlatan", "ibrahimovic"]],
      ["Gerard Pique", 18, "Man Utd & Barcelona", ["pique"]],
      ["Casemiro", 20, "Real Madrid & Man Utd"],
      ["Marcus Rashford", 24, "Man Utd & Barcelona (2025\u201326 loan)", ["rashford"]],
      ["Raphael Varane", 26, "Real Madrid & Man Utd", ["varane"]],
      ["Angel Di Maria", 30, "Real Madrid & Man Utd", ["di maria"]],
      ["Alexis Sanchez", 34, "Barcelona & Man Utd", ["alexis", "sanchez"]],
      ["Ruud van Nistelrooy", 38, "Man Utd & Real Madrid", ["van nistelrooy", "rvn"]],
      ["Michael Owen", 44, "Real Madrid & Man Utd", ["owen"]],
      ["Memphis Depay", 48, "Man Utd & Barcelona", ["depay", "memphis"]],
      ["Javier Hernandez", 54, "Man Utd & Real Madrid", ["chicharito", "hernandez"]],
      ["Henrik Larsson", 62, "Barcelona & Man Utd", ["larsson"]],
      ["Mark Hughes", 68, "Man Utd & Barcelona", ["hughes"]],
      ["Victor Valdes", 74, "Barcelona & Man Utd", ["valdes"]],
      ["Gabriel Heinze", 80, "Man Utd & Real Madrid", ["heinze"]],
      ["Laurent Blanc", 86, "Barcelona & Man Utd", ["blanc"]],
      ["Jordi Cruyff", 92, "Barcelona & Man Utd", ["cruyff"]],
      ["Laurie Cunningham", 100, "Real Madrid & Man Utd", ["cunningham"]]
    ]
  },
  {
    id: "cur-rare-67",
    topic: "North London to Camp Nou",
    prompt: "Name a player who played senior competitive matches for BOTH Arsenal and FC Barcelona.",
    criteria: "Made first-team official appearances for both Arsenal and Barcelona.",
    hint: "Think of Invincibles legends, Dutch wingers/full-backs, Gabonese/Chilean forwards, and Polish keepers.",
    difficulty: 2,
    note: "Includes Wojciech Szczesny (Arsenal 2009\u201317, Barcelona 2024\u2013) alongside Henry, Fabregas, and Alexis.",
    explanation: "Thierry Henry and Cesc Fabregas are automatic picks, whereas Sylvinho and 2019 loanee Denis Suarez soar past 90m.",
    acceptedAnswers: [
      ["Thierry Henry", 12, "Arsenal 1999\u201307, Barca 2007\u201310", ["henry"]],
      ["Cesc Fabregas", 16, "Arsenal 2003\u201311, Barca 2011\u201314", ["fabregas"]],
      ["Alexis Sanchez", 22, "Barca 2011\u201314, Arsenal 2014\u201318", ["alexis", "sanchez"]],
      ["Pierre-Emerick Aubameyang", 28, "Arsenal 2018\u201322, Barca 2022", ["aubameyang"]],
      ["Wojciech Szczesny", 34, "Arsenal 2009\u201317, Barca 2024\u2013", ["szczesny"]],
      ["Hector Bellerin", 42, "Arsenal 2011\u201322, Barca 2022\u201323", ["bellerin"]],
      ["Marc Overmars", 50, "Arsenal 1997\u201300, Barca 2000\u201304", ["overmars"]],
      ["Emmanuel Petit", 56, "Arsenal 1997\u201300, Barca 2000\u201301", ["petit"]],
      ["Thomas Vermaelen", 64, "Arsenal 2009\u201314, Barca 2014\u201319", ["vermaelen"]],
      ["Alex Song", 68, "Arsenal 2006\u201312, Barca 2012\u201316", ["song"]],
      ["Giovanni van Bronckhorst", 78, "Arsenal 2001\u201303, Barca 2003\u201307", ["van bronckhorst", "gio"]],
      ["Sylvinho", 90, "Arsenal 1999\u201301, Barca 2004\u201309"],
      ["Denis Suarez", 100, "Barca 2016\u201319, Arsenal 2019 loan", ["suarez"]]
    ]
  },
  {
    id: "cur-rare-68",
    topic: "West London to Madrid",
    prompt: "Name a player who appeared in senior competitive matches for BOTH Chelsea and Real Madrid.",
    criteria: "Played official first-team football for both Chelsea FC and Real Madrid CF.",
    hint: "A deep pipeline of Belgian, Croatian, German, Dutch, French, and Spanish internationals.",
    difficulty: 2,
    note: "Verified senior crossovers including Kepa, Rudiger, Kovacic, Hazard, Courtois, Makelele, and Carvalho.",
    explanation: "Hazard, Courtois, and Rudiger sit in the front row, while Geremi and 1990s defender Christian Panucci hit peak yardage.",
    acceptedAnswers: [
      ["Eden Hazard", 14, "Chelsea 2012\u201319, Real Madrid 2019\u201323", ["hazard"]],
      ["Thibaut Courtois", 16, "Chelsea 2011\u201318, Real Madrid 2018\u2013", ["courtois"]],
      ["Antonio Rudiger", 20, "Chelsea 2017\u201322, Real Madrid 2022\u2013", ["rudiger"]],
      ["Mateo Kovacic", 26, "Real Madrid 2015\u201319, Chelsea 2018\u201323", ["kovacic"]],
      ["Claude Makelele", 30, "Real Madrid 2000\u201303, Chelsea 2003\u201308", ["makelele"]],
      ["Arjen Robben", 36, "Chelsea 2004\u201307, Real Madrid 2007\u201309", ["robben"]],
      ["Alvaro Morata", 40, "Real Madrid & Chelsea", ["morata"]],
      ["Kepa Arrizabalaga", 46, "Chelsea & Real Madrid 2023\u201324 loan", ["kepa"]],
      ["Ricardo Carvalho", 52, "Chelsea 2004\u201310, Real Madrid 2010\u201313", ["carvalho"]],
      ["Marcos Alonso", 58, "Real Madrid 2010, Chelsea 2016\u201322", ["alonso"]],
      ["Michael Essien", 62, "Chelsea 2005\u201314, Real Madrid 2012\u201313 loan", ["essien"]],
      ["Gonzalo Higuain", 66, "Real Madrid 2007\u201313, Chelsea 2019 loan", ["higuain"]],
      ["Nicolas Anelka", 72, "Real Madrid 1999\u201300, Chelsea 2008\u201312", ["anelka"]],
      ["Lassana Diarra", 82, "Chelsea 2005\u201307, Real Madrid 2009\u201312", ["diarra", "lass"]],
      ["Geremi", 90, "Real Madrid 1999\u201303, Chelsea 2003\u201307"],
      ["Christian Panucci", 100, "Real Madrid 1996\u201399, Chelsea 2000 loan", ["panucci"]]
    ]
  },
  {
    id: "cur-rare-69",
    topic: "Total Football Pipeline",
    prompt: "Name a player who played senior competitive matches for BOTH Ajax and FC Barcelona.",
    criteria: "Made first-team official appearances for both AFC Ajax and FC Barcelona.",
    hint: "From Johan Cruyff and Ronald Koeman to Luis Suarez, Zlatan, and Frenkie de Jong.",
    difficulty: 3,
    note: "One of football\u2019s most historic tactical pipelines across five decades.",
    explanation: "Cruyff, Suarez, and Frenkie de Jong are obvious links; defenders Winston Bogarde and Gabri stretch the tape to 100m.",
    acceptedAnswers: [
      ["Johan Cruyff", 12, "Ajax & Barcelona icon", ["cruyff"]],
      ["Frenkie de Jong", 16, "Ajax 2016\u201319, Barca 2019\u2013", ["de jong", "frenkie"]],
      ["Luis Suarez", 20, "Ajax 2007\u201311, Barca 2014\u201320", ["suarez"]],
      ["Zlatan Ibrahimovic", 26, "Ajax 2001\u201304, Barca 2009\u201310", ["zlatan", "ibrahimovic"]],
      ["Ronald Koeman", 30, "Ajax 1983\u201386, Barca 1989\u201395", ["koeman"]],
      ["Patrick Kluivert", 36, "Ajax 1994\u201397, Barca 1998\u201304", ["kluivert"]],
      ["Frank de Boer", 42, "Ajax 1988\u201399, Barca 1999\u201303", ["de boer"]],
      ["Edgar Davids", 48, "Ajax, Barca 2004 loan", ["davids"]],
      ["Marc Overmars", 54, "Ajax 1992\u201397, Barca 2000\u201304", ["overmars"]],
      ["Johan Neeskens", 60, "Ajax 1970\u201374, Barca 1974\u201379", ["neeskens"]],
      ["Jari Litmanen", 66, "Ajax legend, Barca 1999\u201301", ["litmanen"]],
      ["Jasper Cillessen", 70, "Ajax 2011\u201316, Barca 2016\u201319", ["cillessen"]],
      ["Sergino Dest", 74, "Ajax 2019\u201320, Barca 2020\u201324", ["dest"]],
      ["Maxwell", 78, "Ajax 2001\u201306, Barca 2009\u201312"],
      ["Ronald de Boer", 82, "Ajax 1987\u201399, Barca 1999\u201300"],
      ["Michael Reiziger", 86, "Ajax 1990\u201396, Barca 1997\u201304", ["reiziger"]],
      ["Bojan Krkic", 90, "Barca 2007\u201311, Ajax 2013\u201314 loan", ["bojan"]],
      ["Winston Bogarde", 95, "Ajax 1994\u201397, Barca 1998\u201300", ["bogarde"]],
      ["Gabri", 100, "Barca 1999\u201306, Ajax 2006\u201310", ["gabri garcia"]]
    ]
  },
  {
    id: "cur-rare-70",
    topic: "Stamford Bridge & San Siro",
    prompt: "Name a player who made senior competitive appearances for BOTH Chelsea and AC Milan.",
    criteria: "Appeared in official first-team matches for both Chelsea FC and AC Milan.",
    hint: "Over 20 players crossed between West London and Milan\u2014including Shevchenko, Thiago Silva, Giroud, Pulisic, Torres, Loftus-Cheek, Tomori, Desailly, and George Weah.",
    difficulty: 2,
    note: "Covers all verified Chelsea & AC Milan senior crossovers through 2026.",
    explanation: "Thiago Silva, Giroud, and Pulisic are rapid opens, while 1990s keeper Carlo Cudicini, Winston Bogarde, and 1961 striker Jimmy Greaves hit 90m\u2013100m.",
    acceptedAnswers: [
      ["Thiago Silva", 12, "AC Milan & Chelsea", ["silva"]],
      ["Olivier Giroud", 16, "Chelsea & AC Milan", ["giroud"]],
      ["Christian Pulisic", 18, "Chelsea & AC Milan", ["pulisic"]],
      ["Andriy Shevchenko", 22, "AC Milan & Chelsea", ["shevchenko"]],
      ["Fernando Torres", 26, "Chelsea & AC Milan", ["torres"]],
      ["Fikayo Tomori", 30, "Chelsea & AC Milan", ["tomori"]],
      ["Ruben Loftus-Cheek", 34, "Chelsea & AC Milan", ["loftus-cheek", "rlc"]],
      ["Alvaro Morata", 38, "Chelsea & AC Milan", ["morata"]],
      ["Joao Felix", 42, "Chelsea & AC Milan (2025 loan)", ["felix"]],
      ["Tammy Abraham", 46, "Chelsea & AC Milan", ["abraham"]],
      ["Marcel Desailly", 52, "AC Milan & Chelsea", ["desailly"]],
      ["George Weah", 56, "AC Milan & Chelsea", ["weah"]],
      ["Hernan Crespo", 60, "Chelsea & AC Milan", ["crespo"]],
      ["Michael Essien", 64, "Chelsea & AC Milan", ["essien"]],
      ["Gonzalo Higuain", 68, "AC Milan & Chelsea", ["higuain"]],
      ["Tiemoue Bakayoko", 72, "Chelsea & AC Milan", ["bakayoko"]],
      ["Alexandre Pato", 76, "AC Milan & Chelsea", ["pato"]],
      ["Alex", 80, "Chelsea & AC Milan (2014\u201316)"],
      ["Christian Panucci", 84, "AC Milan & Chelsea", ["panucci"]],
      ["Asmir Begovic", 87, "Chelsea & AC Milan", ["begovic"]],
      ["Ray Wilkins", 90, "Chelsea & AC Milan", ["wilkins"]],
      ["Carlo Cudicini", 93, "AC Milan & Chelsea", ["cudicini"]],
      ["Winston Bogarde", 97, "AC Milan & Chelsea", ["bogarde"]],
      ["Jimmy Greaves", 100, "Chelsea & AC Milan (1961)", ["greaves"]]
    ]
  },
  {
    id: "cur-rare-71",
    topic: "South American UCL Kings",
    prompt: "Name a South American player who won the UEFA Champions League (1992\u201393 onward).",
    criteria: "Born/capped for a CONMEBOL nation and won a UEFA Champions League winners\u2019 medal (1993\u20132026).",
    hint: "Includes Argentine and Brazilian superstars, plus PSG\u2019s 2025/2026 South American backbone.",
    difficulty: 2,
    note: "Includes Marquinhos & Willian Pacho (PSG 2025, 2026) alongside legends from Barca, Real Madrid, Milan, Inter, and Liverpool.",
    explanation: "Messi, Neymar, and Vinicius Jr are immediate picks, while 2003 Milan centre-back Roque Junior and PSG\u2019s Ecuadorian defender Willian Pacho stretch the scale.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "4x winner (Barca)", ["messi"]],
      ["Neymar", 14, "2015 (Barca)"],
      ["Vinicius Junior", 16, "2022, 2024 (Real Madrid)", ["vinicius", "vini jr", "vini"]],
      ["Marcelo", 18, "5x winner (Real Madrid)"],
      ["Casemiro", 20, "5x winner (Real Madrid)"],
      ["Rodrygo", 24, "2022, 2024 (Real Madrid)"],
      ["Ronaldinho", 22, "2006 (Barca)"],
      ["Kaka", 26, "2007 (AC Milan)"],
      ["Roberto Carlos", 28, "1998, 2000, 2002", ["carlos"]],
      ["Angel Di Maria", 30, "2014 (Real Madrid)", ["di maria"]],
      ["Alisson", 32, "2019 (Liverpool)", ["alisson becker"]],
      ["Luis Suarez", 34, "2015 (Barca)", ["suarez"]],
      ["Marquinhos", 36, "2025, 2026 (PSG)"],
      ["Federico Valverde", 38, "2022, 2024 (Real Madrid)", ["valverde"]],
      ["Julian Alvarez", 42, "2023 (Man City)", ["alvarez"]],
      ["Dani Alves", 40, "2009, 2011, 2015", ["alves"]],
      ["Cafu", 46, "2007 (AC Milan)"],
      ["Rivaldo", 48, "2003 (AC Milan)"],
      ["Javier Mascherano", 52, "2011, 2015 (Barca)", ["mascherano"]],
      ["Diego Milito", 58, "2010 (Inter Milan)", ["milito"]],
      ["Carlos Tevez", 56, "2008 (Man Utd)", ["tevez"]],
      ["Willian Pacho", 68, "2025, 2026 (PSG / Ecuador)", ["pacho"]],
      ["Esteban Cambiasso", 72, "2010 (Inter Milan)", ["cambiasso"]],
      ["Walter Samuel", 76, "2010 (Inter Milan)", ["samuel"]],
      ["Dida", 78, "2003, 2007 (AC Milan)"],
      ["Lucio", 82, "2010 (Inter Milan)"],
      ["Juliano Belletti", 88, "2006 (Barca)", ["belletti"]],
      ["Fernando Redondo", 92, "1998, 2000, 2003", ["redondo"]],
      ["Roque Junior", 100, "2003 (AC Milan)"]
    ]
  },
  {
    id: "cur-rare-72",
    topic: "African UCL Champions",
    prompt: "Name an African international player who won the UEFA Champions League (1992\u201393 onward).",
    criteria: "Represented an African (CAF) national team and won the UEFA Champions League from 1992\u201393 through 2025\u201326.",
    hint: "From Abedi Pele (1993) and Ajax\u2019s 1995 Nigerian wingers to Salah, Drogba, Eto\u2019o, and Achraf Hakimi.",
    difficulty: 3,
    note: "Includes Achraf Hakimi (Real Madrid 2018; PSG 2025, 2026) and pioneers like Abedi Pele & Nwankwo Kanu.",
    explanation: "Salah, Drogba, and Eto\u2019o are rapid selections, whereas 1995 Ajax champion Finidi George and 2004 Porto striker Benni McCarthy soar past 90m.",
    acceptedAnswers: [
      ["Mohamed Salah", 12, "2019 (Liverpool)", ["salah", "mo salah"]],
      ["Didier Drogba", 14, "2012 (Chelsea)", ["drogba"]],
      ["Samuel Eto\u2019o", 16, "2006, 2009, 2010", ["etoo", "eto'o"]],
      ["Sadio Mane", 20, "2019 (Liverpool)", ["mane"]],
      ["Achraf Hakimi", 24, "2018, 2025, 2026", ["hakimi"]],
      ["Yaya Toure", 28, "2009 (Barcelona)", ["toure"]],
      ["Riyad Mahrez", 32, "2023 (Man City)", ["mahrez"]],
      ["Michael Essien", 40, "2012 (Chelsea)", ["essien"]],
      ["Edouard Mendy", 44, "2021 (Chelsea)", ["mendy"]],
      ["John Obi Mikel", 50, "2012 (Chelsea)", ["mikel", "obi mikel"]],
      ["Joel Matip", 54, "2019 (Liverpool)", ["matip"]],
      ["Naby Keita", 62, "2019 (Liverpool)"],
      ["Nwankwo Kanu", 68, "1995 (Ajax)", ["kanu"]],
      ["Salomon Kalou", 72, "2012 (Chelsea)", ["kalou"]],
      ["Sulley Muntari", 78, "2010 (Inter Milan)", ["muntari"]],
      ["Seydou Keita", 82, "2009, 2011 (Barca)"],
      ["Geremi", 86, "2000, 2002 (Real Madrid)"],
      ["Abedi Pele", 90, "1993 (Marseille)"],
      ["Finidi George", 95, "1995 (Ajax)", ["finidi"]],
      ["Benni McCarthy", 100, "2004 (Porto)", ["mccarthy"]]
    ]
  },
  {
    id: "cur-rare-73",
    topic: "Asian Stars in Europe",
    prompt: "Name an Asian (AFC) international player who played in the English Premier League OR won a major UEFA club trophy.",
    criteria: "Capped by an Asian Football Confederation nation and featured in the Premier League or lifted a major UEFA club trophy.",
    hint: "Includes Son Heung-min, Park Ji-sung, Kaoru Mitoma, Wataru Endo, Takehiro Tomiyasu, Hwang Hee-chan, Shinji Kagawa, Takumi Minamino, and Lee Kang-in.",
    difficulty: 3,
    note: "Includes current stars (Mitoma, Endo, Khusanov, Hwang) alongside pioneers like Cha Bum-kun, Sun Jihai, and Ali Al-Habsi.",
    explanation: "Son Heung-min and Kaoru Mitoma are instant calls, whereas Bolton/Wigan keeper Ali Al-Habsi and 2008 Zenit winner Kim Dong-jin reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Son Heung-min", 12, "Tottenham (2025 UEL)", ["son", "sonny"]],
      ["Park Ji-sung", 16, "Man Utd (2008 UCL)", ["park"]],
      ["Kaoru Mitoma", 20, "Brighton (Japan)", ["mitoma"]],
      ["Wataru Endo", 24, "Liverpool (Japan)", ["endo"]],
      ["Takehiro Tomiyasu", 28, "Arsenal (Japan)", ["tomiyasu"]],
      ["Hwang Hee-chan", 32, "Wolves (South Korea)", ["hwang"]],
      ["Lee Kang-in", 34, "PSG 2025/2026 UCL (South Korea)", ["kang-in lee"]],
      ["Shinji Kagawa", 38, "Man Utd (Japan)", ["kagawa"]],
      ["Takumi Minamino", 42, "Liverpool & Southampton (Japan)", ["minamino"]],
      ["Shinji Okazaki", 46, "Leicester City (Japan)", ["okazaki"]],
      ["Abdukodir Khusanov", 50, "Man City (Uzbekistan)", ["khusanov"]],
      ["Maya Yoshida", 54, "Southampton (Japan)", ["yoshida"]],
      ["Ki Sung-yueng", 58, "Swansea, Sunderland, Newcastle", ["ki"]],
      ["Daichi Kamada", 62, "Crystal Palace & Frankfurt (2022 UEL)", ["kamada"]],
      ["Alireza Jahanbakhsh", 66, "Brighton (Iran)", ["jahanbakhsh"]],
      ["Hidetoshi Nakata", 70, "Bolton Wanderers (Japan)", ["nakata"]],
      ["Sun Jihai", 74, "Man City (China)"],
      ["Makoto Hasebe", 78, "Frankfurt 2022 UEL (Japan)", ["hasebe"]],
      ["Cha Bum-kun", 82, "Frankfurt/Leverkusen UEFA Cup", ["cha"]],
      ["Lee Chung-yong", 85, "Bolton & Crystal Palace", ["lee"]],
      ["Junichi Inamoto", 88, "Fulham & West Brom (Japan)", ["inamoto"]],
      ["Shinji Ono", 91, "Feyenoord 2002 UEFA Cup", ["ono"]],
      ["Ali Al-Habsi", 94, "Bolton & Wigan (Oman)", ["al-habsi"]],
      ["Saman Ghoddos", 97, "Brentford (Iran)", ["ghoddos"]],
      ["Kim Dong-jin", 100, "Zenit 2008 UEFA Cup"]
    ]
  },
  {
    id: "cur-rare-74",
    topic: "World & Europe Double",
    prompt: "Name a player who won BOTH the men\u2019s FIFA World Cup and the UEFA Champions League (1992\u201393 onward).",
    criteria: "Lifted both the World Cup with their nation and a UEFA Champions League trophy (1993\u20132026).",
    hint: "Spans French 1998/2018 icons, Brazilian 2002 stars, Spanish 2010/2026 champions, German 2014 heroes, and Italian 2006 legends.",
    difficulty: 3,
    note: "Includes Rodri (2023 UCL, 2026 WC) and Julian Alvarez (2022 WC, 2023 UCL) alongside 2010\u20132018 winners.",
    explanation: "Messi, Zidane, and Kroos are effortless picks, while 2006/2007 Milan hero Alberto Gilardino and 1998/2003 winner Roque Junior reach 95m+.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "4x UCL, 2022 WC", ["messi"]],
      ["Zinedine Zidane", 14, "2002 UCL, 1998 WC", ["zidane"]],
      ["Toni Kroos", 16, "6x UCL, 2014 WC", ["kroos"]],
      ["Rodri", 18, "2023 UCL, 2026 WC"],
      ["Andres Iniesta", 20, "4x UCL, 2010 WC", ["iniesta"]],
      ["Xavi", 22, "4x UCL, 2010 WC", ["xavi hernandez"]],
      ["Sergio Ramos", 24, "4x UCL, 2010 WC", ["ramos"]],
      ["Iker Casillas", 26, "3x UCL, 2010 WC", ["casillas"]],
      ["Manuel Neuer", 28, "2x UCL, 2014 WC", ["neuer"]],
      ["Andrea Pirlo", 32, "2x UCL, 2006 WC", ["pirlo"]],
      ["Ronaldinho", 30, "2006 UCL, 2002 WC"],
      ["Ousmane Dembele", 34, "2025/2026 UCL, 2018 WC", ["dembele"]],
      ["Julian Alvarez", 38, "2023 UCL, 2022 WC", ["alvarez"]],
      ["Angel Di Maria", 40, "2014 UCL, 2022 WC", ["di maria"]],
      ["Lucas Hernandez", 44, "2020/25/26 UCL, 2018 WC", ["hernandez"]],
      ["Raphael Varane", 42, "4x UCL, 2018 WC", ["varane"]],
      ["Philipp Lahm", 46, "2013 UCL, 2014 WC", ["lahm"]],
      ["Bastian Schweinsteiger", 50, "2013 UCL, 2014 WC", ["schweinsteiger"]],
      ["Cafu", 54, "2007 UCL, 1994 & 2002 WC"],
      ["Roberto Carlos", 52, "3x UCL, 2002 WC", ["carlos"]],
      ["Kaka", 56, "2007 UCL, 2002 WC"],
      ["Alessandro Nesta", 62, "2x UCL, 2006 WC", ["nesta"]],
      ["Filippo Inzaghi", 64, "2x UCL, 2006 WC", ["inzaghi"]],
      ["Didier Deschamps", 68, "1993/96 UCL, 1998 WC", ["deschamps"]],
      ["Marcel Desailly", 70, "1993/94 UCL, 1998 WC", ["desailly"]],
      ["Sami Khedira", 76, "2014 UCL, 2014 WC", ["khedira"]],
      ["Christian Karembeu", 86, "1998/2000 UCL, 1998 WC", ["karembeu"]],
      ["Alberto Gilardino", 94, "2007 UCL, 2006 WC", ["gilardino"]],
      ["Roque Junior", 100, "2003 UCL, 2002 WC"]
    ]
  },
  // ==========================================
  // 6. INDIVIDUAL AWARDS, CAPTAINS & MANAGERS (10)
  // ==========================================
  {
    id: "cur-rare-75",
    topic: "Golden Boy Heritage",
    prompt: "Name any winner of the European Golden Boy award (best U21 player in Europe, 2003\u20132026).",
    criteria: "Awarded Tuttosport\u2019s annual Golden Boy trophy from 2003 through 2026.",
    hint: "Includes Messi, Rooney, Mbappe, Haaland, Bellingham, Yamal, Desire Doue (2025), and Pau Cubarsi (2026).",
    difficulty: 2,
    note: "Verified through Desire Doue (2025) and Pau Cubarsi (2026).",
    explanation: "Messi, Mbappe, and Bellingham come quickly; 2008 winner Anderson and 2003 inaugural recipient Rafael van der Vaart hit 90m+.",
    acceptedAnswers: [
      ["Lionel Messi", 12, "2005", ["messi"]],
      ["Kylian Mbappe", 14, "2017", ["mbappe"]],
      ["Erling Haaland", 16, "2020", ["haaland"]],
      ["Jude Bellingham", 18, "2023", ["bellingham"]],
      ["Lamine Yamal", 20, "2024", ["yamal"]],
      ["Wayne Rooney", 24, "2004", ["rooney"]],
      ["Pau Cubarsi", 28, "2026", ["cubarsi"]],
      ["Desire Doue", 30, "2025", ["doue"]],
      ["Pedri", 32, "2021"],
      ["Gavi", 34, "2022"],
      ["Sergio Aguero", 38, "2007", ["aguero"]],
      ["Cesc Fabregas", 42, "2006", ["fabregas"]],
      ["Paul Pogba", 46, "2013", ["pogba"]],
      ["Matthijs de Ligt", 50, "2018", ["de ligt"]],
      ["Joao Felix", 54, "2019", ["felix"]],
      ["Raheem Sterling", 58, "2014", ["sterling"]],
      ["Mario Gotze", 62, "2011", ["gotze"]],
      ["Isco", 66, "2012"],
      ["Mario Balotelli", 68, "2010", ["balotelli"]],
      ["Anthony Martial", 74, "2015", ["martial"]],
      ["Renato Sanches", 80, "2016", ["sanches"]],
      ["Alexandre Pato", 86, "2009", ["pato"]],
      ["Rafael van der Vaart", 92, "2003 inaugural", ["van der vaart"]],
      ["Anderson", 100, "2008 (Man Utd)"]
    ]
  },
  {
    id: "cur-rare-76",
    topic: "Ballon d\u2019Or Podium Elite",
    prompt: "Name a player who finished in the TOP 3 (Podium) of the men\u2019s Ballon d\u2019Or since 2000 (2000\u20132026).",
    criteria: "Placed 1st, 2nd, or 3rd in official Ballon d\u2019Or voting in any edition from 2000 through 2026.",
    hint: "Outside Messi and Ronaldo, remember 2020s podium stars (Kane, Dembele, Yamal, Rodri, Vinicius Jr, Haaland, Bellingham) and 2000s icons like Deco, Raul, Lampard, Gerrard, and Maldini.",
    difficulty: 2,
    note: "Includes winners, runners-up, and 3rd-place podium finishers from 2000 through 2026.",
    explanation: "Messi, Ronaldo, and Mbappe are fast calls, whereas 2004 runner-up Deco and 2001 runner-up Raul claim top distance points.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "8x winner + 5x 2nd", ["messi"]],
      ["Cristiano Ronaldo", 12, "5x winner + 6x 2nd", ["ronaldo", "cr7"]],
      ["Kylian Mbappe", 16, "3rd in 2023", ["mbappe"]],
      ["Harry Kane", 18, "2026 winner", ["kane"]],
      ["Ousmane Dembele", 20, "2025 winner", ["dembele"]],
      ["Lamine Yamal", 22, "2025 2nd", ["yamal"]],
      ["Rodri", 24, "2024 winner"],
      ["Vinicius Junior", 26, "2024 2nd", ["vinicius", "vini jr", "vini"]],
      ["Erling Haaland", 28, "2023 2nd", ["haaland"]],
      ["Jude Bellingham", 30, "2023 3rd", ["bellingham"]],
      ["Karim Benzema", 32, "2022 winner", ["benzema"]],
      ["Luka Modric", 34, "2018 winner", ["modric"]],
      ["Robert Lewandowski", 36, "2021 2nd", ["lewandowski"]],
      ["Kevin De Bruyne", 38, "2022 3rd", ["de bruyne", "kdb"]],
      ["Virgil van Dijk", 42, "2019 2nd", ["van dijk", "vvd"]],
      ["Neymar", 44, "2015, 2017 3rd"],
      ["Sadio Mane", 48, "2022 2nd", ["mane"]],
      ["Ronaldinho", 50, "2005 winner, 2004 3rd"],
      ["Kaka", 52, "2007 winner"],
      ["Zinedine Zidane", 54, "2000 2nd", ["zidane"]],
      ["Ronaldo Nazario", 56, "2002 winner", ["r9"]],
      ["Thierry Henry", 58, "2003 2nd, 2006 3rd", ["henry"]],
      ["Andres Iniesta", 60, "2010 2nd, 2012 3rd", ["iniesta"]],
      ["Xavi", 64, "2009\u20132011 3rd", ["xavi hernandez"]],
      ["Antoine Griezmann", 66, "2016, 2018 3rd", ["griezmann"]],
      ["Franck Ribery", 68, "2013 3rd", ["ribery"]],
      ["Manuel Neuer", 70, "2014 3rd", ["neuer"]],
      ["Jorginho", 72, "2021 3rd"],
      ["Frank Lampard", 74, "2005 2nd", ["lampard"]],
      ["Steven Gerrard", 76, "2005 3rd", ["gerrard"]],
      ["Fabio Cannavaro", 78, "2006 winner", ["cannavaro"]],
      ["Gianluigi Buffon", 80, "2006 2nd", ["buffon"]],
      ["Fernando Torres", 82, "2008 3rd", ["torres"]],
      ["Andriy Shevchenko", 84, "2004 winner", ["shevchenko"]],
      ["Pavel Nedved", 86, "2003 winner", ["nedved"]],
      ["Michael Owen", 88, "2001 winner", ["owen"]],
      ["Luis Figo", 90, "2000 winner", ["figo"]],
      ["Paolo Maldini", 92, "2003 3rd", ["maldini"]],
      ["Oliver Kahn", 94, "2001, 2002 3rd", ["kahn"]],
      ["Roberto Carlos", 96, "2002 2nd", ["carlos"]],
      ["Raul", 98, "2001 2nd", ["raul gonzalez"]],
      ["Deco", 100, "2004 2nd"]
    ]
  },
  {
    id: "cur-rare-77",
    topic: "Puskas Wonder Goals",
    prompt: "Name any winner of the FIFA Puskas Award (Goal of the Year, 2009\u20132025).",
    criteria: "Awarded the official FIFA Puskas Award from its 2009 launch through 2025.",
    hint: "Features superstars (Ronaldo, Neymar, Zlatan, Salah, Son, Garnacho) plus viral cult hits from Malaysia, Hungary, Brazil, and Argentina.",
    difficulty: 4,
    note: "Includes Alejandro Garnacho (2024) and Santiago Montiel (2025).",
    explanation: "Ronaldo, Salah, and Garnacho come first; Slovak winger Miroslav Stoch (2012) and Polish amputee footballer Marcin Oleksy (2022) hit 100m.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 12, "2009 inaugural (vs Porto)", ["ronaldo", "cr7"]],
      ["Mohamed Salah", 16, "2018 (vs Everton)", ["salah", "mo salah"]],
      ["Alejandro Garnacho", 20, "2024 bicycle kick vs Everton", ["garnacho"]],
      ["Son Heung-min", 24, "2020 solo run vs Burnley", ["son", "sonny"]],
      ["Zlatan Ibrahimovic", 26, "2013 overhead vs England", ["zlatan", "ibrahimovic"]],
      ["Neymar", 28, "2011 (Santos vs Flamengo)"],
      ["Olivier Giroud", 34, "2017 scorpion kick", ["giroud"]],
      ["James Rodriguez", 38, "2014 World Cup volley", ["james"]],
      ["Erik Lamela", 48, "2021 rabona vs Arsenal", ["lamela"]],
      ["Hamit Altintop", 66, "2010 volley vs Kazakhstan", ["altintop"]],
      ["Santiago Montiel", 74, "2025 (Independiente)", ["montiel"]],
      ["Daniel Zsori", 82, "2019 (Debrecen)", ["zsori"]],
      ["Wendell Lira", 88, "2015 (Goianesia)", ["lira"]],
      ["Mohd Faiz Subri", 92, "2016 knuckleball free-kick", ["faiz subri"]],
      ["Guilherme Madruga", 94, "2023 bicycle kick", ["madruga"]],
      ["Miroslav Stoch", 97, "2012 (Fenerbahce)", ["stoch"]],
      ["Marcin Oleksy", 100, "2022 (Warta Poznan)", ["oleksy"]]
    ]
  },
  {
    id: "cur-rare-78",
    topic: "British & Irish Greats",
    prompt: "Name a British or Irish player who won the Ballon d\u2019Or OR the PFA Men\u2019s Players\u2019 Player of the Year award (1974\u20132026).",
    criteria: "English, Scottish, Welsh, Northern Irish, or Republic of Ireland winner of the Ballon d\u2019Or (1956\u20132026) or PFA Players\u2019 Player of the Year.",
    hint: "Includes Harry Kane, Phil Foden, Gareth Bale, Wayne Rooney, Steven Gerrard, Alan Shearer, Ryan Giggs, Michael Owen, Roy Keane, Kenny Dalglish, George Best, and 1970s\u201380s PFA icons.",
    difficulty: 2,
    note: "Includes Harry Kane (2026 Ballon d\u2019Or) alongside all British & Irish PFA Players\u2019 Player winners.",
    explanation: "Kane, Rooney, and Gerrard are effortless recalls, while 1974 inaugural PFA winner Norman Hunter and 1975 winner Colin Todd claim 95m\u2013100m.",
    acceptedAnswers: [
      ["Harry Kane", 12, "2026 Ballon d\u2019Or", ["kane"]],
      ["Wayne Rooney", 16, "2010 PFA", ["rooney"]],
      ["Steven Gerrard", 18, "2006 PFA", ["gerrard"]],
      ["Gareth Bale", 22, "2011, 2013 PFA", ["bale"]],
      ["Phil Foden", 24, "2024 PFA", ["foden"]],
      ["Alan Shearer", 28, "1995, 1997 PFA", ["shearer"]],
      ["Michael Owen", 30, "2001 Ballon d\u2019Or", ["owen"]],
      ["Ryan Giggs", 34, "2009 PFA", ["giggs"]],
      ["Roy Keane", 38, "2000 PFA", ["keane"]],
      ["Bobby Charlton", 42, "1966 Ballon d\u2019Or", ["charlton"]],
      ["George Best", 46, "1968 Ballon d\u2019Or", ["best"]],
      ["Gary Lineker", 50, "1986 PFA", ["lineker"]],
      ["Kenny Dalglish", 54, "1983 PFA", ["dalglish"]],
      ["Ian Rush", 58, "1984 PFA", ["rush"]],
      ["Teddy Sheringham", 62, "2001 PFA", ["sheringham"]],
      ["Kevin Keegan", 66, "1978, 1979 Ballon d\u2019Or & 1982 PFA", ["keegan"]],
      ["Stanley Matthews", 70, "1956 Ballon d\u2019Or", ["matthews"]],
      ["Denis Law", 72, "1964 Ballon d\u2019Or", ["law"]],
      ["Mark Hughes", 75, "1989, 1991 PFA", ["hughes"]],
      ["John Barnes", 78, "1988 PFA", ["barnes"]],
      ["Les Ferdinand", 80, "1996 PFA", ["ferdinand"]],
      ["Paul McGrath", 82, "1993 PFA", ["mcgrath"]],
      ["Gary Pallister", 85, "1992 PFA", ["pallister"]],
      ["Liam Brady", 88, "1979 PFA", ["brady"]],
      ["Peter Shilton", 90, "1978 PFA", ["shilton"]],
      ["Pat Jennings", 92, "1976 PFA", ["jennings"]],
      ["David Platt", 94, "1990 PFA", ["platt"]],
      ["Peter Reid", 96, "1985 PFA", ["reid"]],
      ["Andy Gray", 97, "1977 PFA", ["gray"]],
      ["Colin Todd", 99, "1975 PFA", ["todd"]],
      ["Norman Hunter", 100, "1974 inaugural PFA", ["hunter"]]
    ]
  },
  {
    id: "cur-rare-79",
    topic: "French, German & Italian Golden Balls",
    prompt: "Name any French, German, OR Italian player who has won the men\u2019s Ballon d\u2019Or (1956\u20132026).",
    criteria: "Represented France, Germany/West Germany, or Italy and won the official Ballon d\u2019Or.",
    hint: "16 legends across the three nations\u2014from Raymond Kopa (1958), Omar Sivori (1961), and Gianni Rivera (1969) to Zidane, Cannavaro, Benzema, and Dembele.",
    difficulty: 3,
    note: "Includes France (6), Germany (5), and Italy (5: Sivori, Rivera, Rossi, Baggio, Cannavaro).",
    explanation: "Zidane, Benzema, and Dembele jump out quickly, while 1958 pioneer Raymond Kopa and 1961 winner Omar Sivori reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Zinedine Zidane", 12, "1998 (France)", ["zidane"]],
      ["Karim Benzema", 16, "2022 (France)", ["benzema"]],
      ["Ousmane Dembele", 20, "2025 (France)", ["dembele"]],
      ["Fabio Cannavaro", 26, "2006 (Italy)", ["cannavaro"]],
      ["Franz Beckenbauer", 30, "1972, 1976 (West Germany)", ["beckenbauer"]],
      ["Michel Platini", 34, "1983\u201385 (France)", ["platini"]],
      ["Roberto Baggio", 38, "1993 (Italy)", ["baggio"]],
      ["Gerd Muller", 44, "1970 (West Germany)", ["muller"]],
      ["Lothar Matthaus", 50, "1990 (West Germany)", ["matthaus"]],
      ["Paolo Rossi", 58, "1982 (Italy)", ["rossi"]],
      ["Karl-Heinz Rummenigge", 66, "1980, 1981 (West Germany)", ["rummenigge"]],
      ["Jean-Pierre Papin", 74, "1991 (France)", ["papin"]],
      ["Matthias Sammer", 82, "1996 (Germany)", ["sammer"]],
      ["Gianni Rivera", 88, "1969 (Italy)", ["rivera"]],
      ["Raymond Kopa", 94, "1958 (France)", ["kopa"]],
      ["Omar Sivori", 100, "1961 (Italy)", ["sivori"]]
    ]
  },
  {
    id: "cur-rare-80",
    topic: "Player & Coach League Winners",
    prompt: "Name a former player who won a Top-5 European league title (England, Spain, Italy, Germany, France) as BOTH a player AND a manager.",
    criteria: "Lifted a domestic top-flight league championship in England, Spain, Italy, Germany, or France both on the pitch as a player and in the dugout as head coach.",
    hint: "Think of Guardiola, Ancelotti, Zidane, Conte, Xabi Alonso, Deschamps, Luis Enrique, Simeone, Mancini, Dalglish, and Beckenbauer.",
    difficulty: 3,
    note: "Verified double-role league champions across Europe\u2019s Big Five.",
    explanation: "Guardiola, Ancelotti, and Zidane are rapid picks, while 1986 player / 2022 Milan coach Stefano Pioli and Everton legend Howard Kendall hit 95m\u2013100m.",
    acceptedAnswers: [
      ["Pep Guardiola", 10, "La Liga player & coach (+ Bayern/Man City)", ["guardiola"]],
      ["Carlo Ancelotti", 12, "Serie A player & 5-country coach", ["ancelotti"]],
      ["Zinedine Zidane", 16, "Serie A/La Liga player; La Liga coach", ["zidane"]],
      ["Xabi Alonso", 20, "La Liga/Bundesliga player; Bundesliga coach", ["alonso"]],
      ["Antonio Conte", 24, "Serie A player & Serie A/PL coach", ["conte"]],
      ["Luis Enrique", 28, "La Liga player & Barca/PSG coach", ["enrique"]],
      ["Diego Simeone", 32, "La Liga/Serie A player; La Liga coach", ["simeone"]],
      ["Didier Deschamps", 36, "Ligue 1/Serie A player; Ligue 1 coach", ["deschamps"]],
      ["Roberto Mancini", 40, "Serie A player; Serie A/PL coach", ["mancini"]],
      ["Kenny Dalglish", 44, "First Div player; Liverpool/Blackburn coach", ["dalglish"]],
      ["Simone Inzaghi", 48, "Serie A player; Serie A coach", ["inzaghi"]],
      ["Franz Beckenbauer", 52, "Bundesliga player & coach", ["beckenbauer"]],
      ["Hansi Flick", 56, "Bundesliga player & Bayern/Barca coach", ["flick"]],
      ["Fabio Capello", 60, "Serie A player & coach", ["capello"]],
      ["Frank Rijkaard", 64, "Serie A player; La Liga coach", ["rijkaard"]],
      ["Johan Cruyff", 68, "La Liga player & coach", ["cruyff"]],
      ["Laurent Blanc", 72, "Ligue 1 player & coach", ["blanc"]],
      ["Jupp Heynckes", 76, "Bundesliga player & coach", ["heynckes"]],
      ["George Graham", 80, "First Div player & coach", ["graham"]],
      ["Vicente del Bosque", 83, "La Liga player & coach", ["del bosque"]],
      ["Giovanni Trapattoni", 86, "Serie A player & coach", ["trapattoni"]],
      ["Stefano Pioli", 89, "Serie A player (Juve) & coach (Milan)", ["pioli"]],
      ["Felix Magath", 92, "Bundesliga player & coach", ["magath"]],
      ["Matthias Sammer", 94, "Bundesliga player & coach", ["sammer"]],
      ["Bernd Schuster", 96, "La Liga player & coach", ["schuster"]],
      ["Bob Paisley", 98, "First Div player & coach (Liverpool)", ["paisley"]],
      ["Howard Kendall", 100, "First Div player & coach (Everton)", ["kendall"]]
    ]
  },
  {
    id: "cur-rare-81",
    topic: "Premier League Dugout Veterans",
    prompt: "Name a manager who took charge of AT LEAST TWO different Premier League clubs (permanent or caretaker spells, 1992\u20132026).",
    criteria: "Served as first-team manager/head coach for 2+ separate clubs in the Premier League.",
    hint: "Spans Jose Mourinho, Antonio Conte, Ancelotti, Emery, Ranieri, Pochettino, Brendan Rodgers, David Moyes, Harry Redknapp, and Roy Hodgson.",
    difficulty: 2,
    note: "Includes all verified multi-club Premier League managers.",
    explanation: "Mourinho, Conte, and Emery come rapidly, while Gerry Francis and 1990s Coventry/Southampton boss Gordon Strachan hit 95m\u2013100m.",
    acceptedAnswers: [
      ["Jose Mourinho", 10, "Chelsea, Man Utd, Tottenham", ["mourinho"]],
      ["Antonio Conte", 14, "Chelsea, Tottenham", ["conte"]],
      ["Unai Emery", 16, "Arsenal, Aston Villa", ["emery"]],
      ["David Moyes", 18, "Everton, Man Utd, Sunderland, West Ham", ["moyes"]],
      ["Mauricio Pochettino", 20, "Southampton, Tottenham, Chelsea", ["pochettino"]],
      ["Carlo Ancelotti", 22, "Chelsea, Everton", ["ancelotti"]],
      ["Claudio Ranieri", 26, "Chelsea, Leicester, Fulham, Watford", ["ranieri"]],
      ["Rafael Benitez", 28, "Liverpool, Chelsea, Newcastle, Everton", ["benitez"]],
      ["Brendan Rodgers", 30, "Swansea, Liverpool, Leicester", ["rodgers"]],
      ["Graham Potter", 34, "Brighton, Chelsea, West Ham", ["potter"]],
      ["Eddie Howe", 36, "Bournemouth, Newcastle", ["howe"]],
      ["Nuno Espirito Santo", 38, "Wolves, Tottenham, Nottingham Forest", ["nuno"]],
      ["Marco Silva", 42, "Hull, Watford, Everton, Fulham", ["silva"]],
      ["Manuel Pellegrini", 44, "Man City, West Ham", ["pellegrini"]],
      ["Harry Redknapp", 48, "West Ham, Portsmouth, Spurs, Southampton, QPR", ["redknapp"]],
      ["Sam Allardyce", 50, "Bolton, Newcastle, West Ham, Palace, Everton, etc.", ["allardyce", "big sam"]],
      ["Roy Hodgson", 54, "Blackburn, Fulham, Liverpool, Palace, Watford", ["hodgson"]],
      ["Sean Dyche", 56, "Burnley, Everton", ["dyche"]],
      ["Frank Lampard", 58, "Chelsea, Everton", ["lampard"]],
      ["Roberto Martinez", 62, "Wigan, Everton", ["martinez"]],
      ["Ronald Koeman", 64, "Southampton, Everton", ["koeman"]],
      ["Steve Bruce", 68, "Birmingham, Wigan, Sunderland, Hull, Newcastle", ["bruce"]],
      ["Mark Hughes", 72, "Blackburn, Man City, Fulham, QPR, Stoke, Saints", ["hughes"]],
      ["Martin O\u2019Neill", 74, "Leicester, Aston Villa, Sunderland", ["oneill", "o'neill"]],
      ["Alan Pardew", 78, "West Ham, Charlton, Newcastle, Palace, West Brom", ["pardew"]],
      ["Tony Pulis", 80, "Stoke, Crystal Palace, West Brom", ["pulis"]],
      ["Andre Villas-Boas", 84, "Chelsea, Tottenham", ["villas-boas", "avb"]],
      ["George Graham", 86, "Arsenal, Leeds, Tottenham", ["graham"]],
      ["Kevin Keegan", 88, "Newcastle, Fulham, Man City", ["keegan"]],
      ["Glenn Hoddle", 91, "Chelsea, Southampton, Tottenham", ["hoddle"]],
      ["Chris Hughton", 94, "Newcastle, Norwich, Brighton", ["hughton"]],
      ["Peter Reid", 97, "Man City, Sunderland, Leeds", ["reid"]],
      ["Gordon Strachan", 100, "Coventry, Southampton", ["strachan"]]
    ]
  },
  {
    id: "cur-rare-82",
    topic: "Premier League Hall of Fame",
    prompt: "Name any player inducted into the official Premier League Hall of Fame (2021\u20132026 classes).",
    criteria: "Inducted as a player into the Premier League Hall of Fame from 2021 through 2026.",
    hint: "Includes inaugural icons Shearer & Henry alongside stars like Rooney, Gerrard, Lampard, Drogba, Aguero, Hazard, Fabregas, and Terry.",
    difficulty: 2,
    note: "Includes all 26 player inductees from 2021 through 2026 (including 2025 inductees Hazard & Neville and 2026 inductees Campbell & Fabregas).",
    explanation: "Henry, Shearer, and Rooney are automatic calls, while Tony Adams and 5-time champion Andrew Cole claim top distance points.",
    acceptedAnswers: [
      ["Alan Shearer", 12, "2021 inaugural class", ["shearer"]],
      ["Thierry Henry", 14, "2021 inaugural class", ["henry"]],
      ["Wayne Rooney", 16, "2022 class", ["rooney"]],
      ["Eden Hazard", 18, "2025 class", ["hazard"]],
      ["Steven Gerrard", 22, "2021 class", ["gerrard"]],
      ["Frank Lampard", 24, "2021 class", ["lampard"]],
      ["Didier Drogba", 26, "2022 class", ["drogba"]],
      ["Sergio Aguero", 28, "2022 class", ["aguero"]],
      ["Eric Cantona", 32, "2021 class", ["cantona"]],
      ["Roy Keane", 34, "2021 class", ["keane"]],
      ["Patrick Vieira", 38, "2022 class", ["vieira"]],
      ["Paul Scholes", 40, "2022 class", ["scholes"]],
      ["David Beckham", 42, "2021 class", ["beckham"]],
      ["Cesc Fabregas", 44, "2026 class", ["fabregas"]],
      ["Dennis Bergkamp", 48, "2021 class", ["bergkamp"]],
      ["John Terry", 50, "2024 class", ["terry"]],
      ["Rio Ferdinand", 52, "2023 class", ["ferdinand"]],
      ["Petr Cech", 56, "2023 class", ["cech"]],
      ["Gary Neville", 58, "2025 class", ["neville"]],
      ["Vincent Kompany", 64, "2022 class", ["kompany"]],
      ["Ashley Cole", 68, "2024 class"],
      ["Sol Campbell", 74, "2026 class", ["campbell"]],
      ["Peter Schmeichel", 78, "2022 class", ["schmeichel"]],
      ["Ian Wright", 84, "2022 class", ["wright"]],
      ["Tony Adams", 92, "2023 class", ["adams"]],
      ["Andrew Cole", 100, "2024 class (187 PL goals)", ["andy cole"]]
    ]
  },
  {
    id: "cur-rare-83",
    topic: "Passport Trophy Managers",
    prompt: "Name a manager who won a major domestic top-flight league OR primary domestic cup in AT LEAST TWO different European countries.",
    criteria: "Won top-flight league or primary national cup silverware in 2+ distinct European nations.",
    hint: "Think of Ancelotti, Guardiola, Mourinho, Klopp? (only Germany & England!), Wenger, Conte, Luis Enrique, Slot, Pellegrini, Capello, Van Gaal, and Trapattoni.",
    difficulty: 3,
    note: "Verified winners of league titles or primary domestic cups across 2+ European countries.",
    explanation: "Guardiola, Ancelotti, and Mourinho lead the cosmopolitan bench, while Mircea Lucescu and Austrian pioneer Ernst Happel reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Carlo Ancelotti", 10, "Italy, England, France, Spain, Germany", ["ancelotti"]],
      ["Pep Guardiola", 12, "Spain, Germany, England", ["guardiola"]],
      ["Jose Mourinho", 14, "Portugal, England, Italy, Spain", ["mourinho"]],
      ["Jurgen Klopp", 18, "Germany & England", ["klopp"]],
      ["Arsene Wenger", 22, "France & England", ["wenger"]],
      ["Antonio Conte", 26, "Italy & England", ["conte"]],
      ["Luis Enrique", 30, "Spain & France", ["enrique"]],
      ["Arne Slot", 34, "Netherlands & England", ["slot"]],
      ["Thomas Tuchel", 38, "Germany & France", ["tuchel"]],
      ["Roberto Mancini", 42, "Italy, England, Turkey", ["mancini"]],
      ["Fabio Capello", 46, "Italy & Spain", ["capello"]],
      ["Louis van Gaal", 50, "Netherlands, Spain, Germany, England", ["van gaal"]],
      ["Rafael Benitez", 54, "Spain, England, Italy", ["benitez", "rafa benitez"]],
      ["Manuel Pellegrini", 58, "England & Spain (Copa del Rey)", ["pellegrini"]],
      ["Erik ten Hag", 62, "Netherlands & England (FA Cup)", ["ten hag"]],
      ["Brendan Rodgers", 66, "Scotland & England (FA Cup)", ["rodgers"]],
      ["Claudio Ranieri", 70, "Italy, Spain, England", ["ranieri"]],
      ["Luciano Spalletti", 74, "Russia & Italy", ["spalletti"]],
      ["Guus Hiddink", 78, "Netherlands & England (FA Cup)", ["hiddink"]],
      ["Giovanni Trapattoni", 82, "Italy, Germany, Portugal, Austria", ["trapattoni"]],
      ["Bobby Robson", 86, "England, Netherlands, Portugal, Spain", ["robson", "sir bobby robson"]],
      ["Andre Villas-Boas", 90, "Portugal & Russia", ["villas-boas", "avb"]],
      ["Sven-Goran Eriksson", 93, "Sweden, Portugal, Italy", ["eriksson"]],
      ["Mircea Lucescu", 96, "Romania, Turkey, Ukraine, Russia", ["lucescu"]],
      ["Ernst Happel", 100, "Netherlands, Belgium, Germany, Austria", ["happel"]]
    ]
  },
  {
    id: "cur-rare-84",
    topic: "South American World Stars",
    prompt: "Name a South American player who won or made the Ballon d\u2019Or Top 3, won FIFA World Player / The Best, OR won World Cup / Copa America Best Player.",
    criteria: "Represented a CONMEBOL nation (or Di Stefano/Sivori) and won/podiumed in Ballon d\u2019Or, FIFA Player, World Cup Golden Ball, or Copa America MVP awards.",
    hint: "Spans Messi, Pele, Maradona, Ronaldo, Ronaldinho, Neymar, Kaka, Rivaldo, Vinicius Jr, James Rodriguez, Luis Suarez, Dani Alves, and Forlan.",
    difficulty: 2,
    note: "Includes 2024 Copa MVP James Rodriguez, 2024 FIFA The Best Vinicius Jr, and historic icons.",
    explanation: "Messi, Neymar, and Ronaldo are instant picks, whereas 1987 Copa MVP Carlos Valderrama and 1993 MVP keeper Sergio Goycochea reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "8x Ballon d\u2019Or, 2x WC Golden Ball", ["messi"]],
      ["Ronaldo Nazario", 14, "2x Ballon d\u2019Or, 1998 WC Golden Ball", ["ronaldo", "r9"]],
      ["Pele", 16, "1970 World Cup Best Player"],
      ["Diego Maradona", 18, "1986 World Cup Golden Ball", ["maradona"]],
      ["Ronaldinho", 20, "2005 Ballon d\u2019Or"],
      ["Neymar", 22, "Ballon d\u2019Or 3rd (2015, 2017)"],
      ["Vinicius Junior", 24, "2024 FIFA The Best & 2nd Ballon d\u2019Or", ["vinicius", "vini jr", "vini"]],
      ["Kaka", 28, "2007 Ballon d\u2019Or"],
      ["Luis Suarez", 32, "2011 Copa America MVP", ["suarez"]],
      ["James Rodriguez", 36, "2024 Copa America MVP", ["james", "rodriguez"]],
      ["Rivaldo", 40, "1999 Ballon d\u2019Or & Copa MVP"],
      ["Alexis Sanchez", 44, "2016 Copa America MVP", ["alexis", "sanchez"]],
      ["Romario", 48, "1994 FIFA World Player & WC Golden Ball"],
      ["Dani Alves", 54, "2019 Copa America MVP", ["alves"]],
      ["Roberto Carlos", 58, "2002 Ballon d\u2019Or 2nd", ["carlos"]],
      ["Diego Forlan", 62, "2010 World Cup Golden Ball", ["forlan"]],
      ["Adriano", 68, "2004 Copa America MVP"],
      ["Mario Kempes", 72, "1978 World Cup Best Player", ["kempes"]],
      ["Robinho", 76, "2007 Copa America MVP"],
      ["Garrincha", 80, "1962 World Cup Best Player"],
      ["Alfredo Di Stefano", 84, "1957, 1959 Ballon d\u2019Or", ["di stefano"]],
      ["Enzo Francescoli", 88, "1983, 1995 Copa America MVP", ["francescoli"]],
      ["Carlos Valderrama", 92, "1987 Copa America MVP", ["valderrama"]],
      ["Omar Sivori", 96, "1961 Ballon d\u2019Or", ["sivori"]],
      ["Sergio Goycochea", 100, "1993 Copa America MVP", ["goycochea"]]
    ]
  },
  // ==========================================
  // 7. ICONIC CLUBS, STADIUMS & HERITAGE (12)
  // ==========================================
  {
    id: "cur-rare-85",
    topic: "World Cup Final Cathedrals",
    prompt: "Name any stadium that has hosted a men\u2019s FIFA World Cup final.",
    criteria: "Venue of the final match (or decisive 1950 final-round match) of any men\u2019s FIFA World Cup (1930\u20132026).",
    hint: "From Montevideo\u2019s Centenario (1930) and Rio\u2019s Maracana to Wembley, Azteca, Lusail, and 2026 host MetLife Stadium.",
    difficulty: 3,
    note: "MetLife Stadium (East Rutherford, New Jersey) hosted the 2026 FIFA World Cup final.",
    explanation: "Wembley, Maracana, and MetLife Stadium are headline calls, while 1954 venue Wankdorf (Bern) and 1938 stadium Colombes reach 100m.",
    acceptedAnswers: [
      ["Wembley Stadium", 14, "1966", ["wembley"]],
      ["Maracana", 16, "1950, 2014", ["estadio do maracana"]],
      ["MetLife Stadium", 20, "2026 (New Jersey)", ["metlife"]],
      ["Lusail Stadium", 24, "2022 (Qatar)", ["lusail"]],
      ["Stade de France", 28, "1998"],
      ["Estadio Azteca", 30, "1970, 1986", ["azteca"]],
      ["Luzhniki Stadium", 34, "2018 (Moscow)", ["luzhniki"]],
      ["Rose Bowl", 40, "1994 (Pasadena)"],
      ["Olympiastadion Berlin", 44, "2006", ["olympiastadion"]],
      ["Soccer City", 48, "2010 (FNB Stadium, Johannesburg)", ["fnb stadium"]],
      ["Stadio Olimpico", 52, "1990 (Rome)", ["olimpico"]],
      ["Santiago Bernabeu", 54, "1982 (Madrid)", ["bernabeu"]],
      ["Estadio Centenario", 60, "1930 (Montevideo)", ["centenario"]],
      ["Estadio Monumental", 66, "1978 (Buenos Aires)", ["monumental"]],
      ["International Stadium Yokohama", 70, "2002 (Yokohama)", ["yokohama"]],
      ["Olympiastadion Munich", 76, "1974"],
      ["Estadio Nacional", 82, "1962 (Santiago)"],
      ["Rasunda Stadium", 88, "1958 (Stockholm)", ["rasunda"]],
      ["Stadio Nazionale PNF", 93, "1934 (Rome)"],
      ["Wankdorf Stadium", 96, "1954 (Bern)", ["wankdorf"]],
      ["Stade Olympique de Colombes", 100, "1938 (Paris)", ["colombes"]]
    ]
  },
  {
    id: "cur-rare-86",
    topic: "Copa Libertadores Royalty",
    prompt: "Name any club that has won South America\u2019s Copa Libertadores.",
    criteria: "Must have lifted the Copa Libertadores trophy (1960\u20132026).",
    hint: "27 clubs across Argentina, Brazil, Uruguay, Colombia, Chile, Paraguay, and Ecuador\u2014incl. Botafogo (2024), Flamengo (2025), Palmeiras (2026).",
    difficulty: 3,
    note: "Includes Botafogo (2024), Flamengo (2025), and Palmeiras (2026).",
    explanation: "Boca Juniors, River Plate, and Flamengo come quickly, whereas 1985 Argentine winners Argentinos Juniors and Colombia\u2019s Once Caldas (2004) go 95m+.",
    acceptedAnswers: [
      ["Boca Juniors", 12, "6 titles", ["boca"]],
      ["River Plate", 14, "4 titles", ["river"]],
      ["Flamengo", 16, "4 titles (incl. 2025)"],
      ["Palmeiras", 18, "4 titles (incl. 2026)"],
      ["Santos", 22, "3 titles"],
      ["Sao Paulo", 26, "3 titles"],
      ["Independiente", 30, "7 titles (record)"],
      ["Penarol", 34, "5 titles"],
      ["Nacional", 38, "3 titles (Uruguay)"],
      ["Botafogo", 42, "2024"],
      ["Fluminense", 44, "2023"],
      ["Gremio", 48, "3 titles"],
      ["Corinthians", 50, "2012"],
      ["Cruzeiro", 54, "1976, 1997"],
      ["Internacional", 56, "2006, 2010"],
      ["Atletico Mineiro", 60, "2013"],
      ["Estudiantes", 62, "4 titles"],
      ["Racing Club", 68, "1967", ["racing"]],
      ["Atletico Nacional", 70, "1989, 2016"],
      ["Olimpia", 74, "3 titles (Paraguay)"],
      ["Colo-Colo", 78, "1991 (Chile)"],
      ["San Lorenzo", 82, "2014"],
      ["Velez Sarsfield", 86, "1994", ["velez"]],
      ["Vasco da Gama", 90, "1998", ["vasco"]],
      ["LDU Quito", 93, "2008", ["liga de quito"]],
      ["Argentinos Juniors", 96, "1985"],
      ["Once Caldas", 100, "2004 (Colombia)"]
    ]
  },
  {
    id: "cur-rare-87",
    topic: "World Club Champions",
    prompt: "Name any club that has won the FIFA Club World Cup (2000\u20132025).",
    criteria: "Lifted the FIFA Club World Cup trophy from its 2000 debut through Chelsea\u2019s 2025 32-team triumph.",
    hint: "Only European and Brazilian clubs have ever won it\u2014including Corinthians twice and Chelsea twice.",
    difficulty: 2,
    note: "Chelsea won the inaugural 32-team FIFA Club World Cup in 2025, defeating PSG 3\u20130.",
    explanation: "Real Madrid, Barcelona, and Chelsea are modern champions, while Brazilian trio Corinthians, Sao Paulo, and Internacional deliver big yardage.",
    acceptedAnswers: [
      ["Real Madrid", 10, "5 titles (record)"],
      ["Barcelona", 14, "3 titles", ["fc barcelona", "barca"]],
      ["Chelsea", 18, "2021, 2025"],
      ["Bayern Munich", 20, "2013, 2020", ["bayern"]],
      ["Manchester City", 24, "2023", ["man city"]],
      ["Liverpool", 26, "2019"],
      ["Manchester United", 28, "2008", ["man utd", "manchester utd", "man united"]],
      ["AC Milan", 36, "2007", ["milan"]],
      ["Inter Milan", 42, "2010", ["inter"]],
      ["Corinthians", 62, "2000, 2012"],
      ["Sao Paulo", 82, "2005"],
      ["Internacional", 100, "2006"]
    ]
  },
  {
    id: "cur-rare-88",
    topic: "Beyond the Big Five",
    prompt: "Name a club from OUTSIDE England, Spain, Italy, Germany, and France that has won a major UEFA club trophy (UCL, UEL/UEFA Cup, CWC, or Conference League).",
    criteria: "Won a major European club competition while playing outside Europe\u2019s Top-5 countries.",
    hint: "Think of Dutch, Portuguese, Scottish, Belgian, Ukrainian, Russian, Turkish, Greek, Swedish, Romanian, and Serbian clubs.",
    difficulty: 3,
    note: "Includes 2024 Conference League winners Olympiacos alongside historic giants.",
    explanation: "Ajax, Porto, and Celtic come early; 1982 & 1987 UEFA Cup winners IFK Gothenburg and 1988 CWC winners Mechelen reach 95m+.",
    acceptedAnswers: [
      ["Ajax", 12, "4x UCL, UEL, CWC"],
      ["Porto", 16, "2x UCL, 2x UEL", ["fc porto"]],
      ["Benfica", 20, "2x European Cup"],
      ["PSV Eindhoven", 24, "1988 European Cup, 1978 UEFA Cup", ["psv"]],
      ["Celtic", 26, "1967 European Cup"],
      ["Feyenoord", 30, "1970 European Cup, 2x UEFA Cup"],
      ["Rangers", 36, "1972 Cup Winners\u2019 Cup"],
      ["Sporting CP", 42, "1964 Cup Winners\u2019 Cup", ["sporting"]],
      ["Galatasaray", 46, "2000 UEFA Cup"],
      ["Olympiacos", 50, "2024 Conference League"],
      ["Shakhtar Donetsk", 56, "2009 UEFA Cup", ["shakhtar"]],
      ["Steaua Bucharest", 62, "1986 European Cup", ["steaua"]],
      ["Red Star Belgrade", 66, "1991 European Cup", ["red star"]],
      ["Dynamo Kyiv", 70, "1975, 1986 Cup Winners\u2019 Cup"],
      ["Anderlecht", 74, "2x CWC, 1983 UEFA Cup"],
      ["Aberdeen", 78, "1983 Cup Winners\u2019 Cup"],
      ["Zenit Saint Petersburg", 82, "2008 UEFA Cup", ["zenit"]],
      ["CSKA Moscow", 86, "2005 UEFA Cup", ["cska"]],
      ["IFK Gothenburg", 90, "1982, 1987 UEFA Cup", ["gothenburg"]],
      ["Dinamo Tbilisi", 94, "1981 Cup Winners\u2019 Cup"],
      ["Slovan Bratislava", 97, "1969 Cup Winners\u2019 Cup"],
      ["Mechelen", 100, "1988 Cup Winners\u2019 Cup", ["kv mechelen"]]
    ]
  },
  {
    id: "cur-rare-89",
    topic: "1800s Football Pioneers",
    prompt: "Name an English club founded BEFORE 1880 that has played in the Premier League (since 1992).",
    criteria: "Founded in 1879 or earlier and appeared in at least one Premier League season.",
    hint: "Includes Stoke (1863), Forest (1865), Sheff Wed (1867), Villa, Blackburn, Everton, Man Utd (1878), Sunderland (1879), and Swindon.",
    difficulty: 5,
    note: "Notts County (founded 1862) have never played in the Premier League, so they are excluded.",
    explanation: "Man Utd, Everton, and Aston Villa are quick calls, whereas Bolton (1874) and 1879 founders Swindon Town soar to 100m.",
    acceptedAnswers: [
      ["Manchester United", 14, "Founded 1878 (Newton Heath)", ["man utd", "manchester utd", "man united"]],
      ["Everton", 18, "Founded 1878"],
      ["Aston Villa", 22, "Founded 1874", ["villa"]],
      ["Nottingham Forest", 26, "Founded 1865", ["forest"]],
      ["Sunderland", 32, "Founded 1879"],
      ["Wolverhampton Wanderers", 36, "Founded 1877", ["wolves"]],
      ["Fulham", 42, "Founded 1879"],
      ["Blackburn Rovers", 50, "Founded 1875", ["blackburn"]],
      ["Stoke City", 54, "Founded 1863", ["stoke"]],
      ["Sheffield Wednesday", 60, "Founded 1867", ["wednesday"]],
      ["West Bromwich Albion", 68, "Founded 1878", ["west brom", "wba"]],
      ["Ipswich Town", 72, "Founded 1878", ["ipswich"]],
      ["Middlesbrough", 76, "Founded 1876", ["boro"]],
      ["Birmingham City", 82, "Founded 1875", ["birmingham"]],
      ["Bolton Wanderers", 88, "Founded 1874", ["bolton"]],
      ["Swindon Town", 100, "Founded 1879 (PL 1993\u201394)", ["swindon"]]
    ]
  },
  {
    id: "cur-rare-90",
    topic: "MLS Cup Champions",
    prompt: "Name any club that has won North America\u2019s MLS Cup.",
    criteria: "Official MLS Cup champion in any season from 1996 through 2025.",
    hint: "Includes Inter Miami (2025), LA Galaxy (6x), Columbus Crew, Seattle Sounders, Atlanta, and original 1990s teams.",
    difficulty: 3,
    note: "Inter Miami CF won the 2025 MLS Cup; 2026 final takes place December 18, 2026.",
    explanation: "LA Galaxy and Inter Miami are familiar headlines, whereas 2010 champs Colorado Rapids and 2009 winners Real Salt Lake fly past 90m.",
    acceptedAnswers: [
      ["LA Galaxy", 12, "6 titles (incl. 2024)", ["los angeles galaxy", "galaxy"]],
      ["Inter Miami", 16, "2025 champions", ["inter miami cf", "miami"]],
      ["Columbus Crew", 24, "2008, 2020, 2023", ["columbus"]],
      ["Seattle Sounders", 28, "2016, 2019", ["seattle"]],
      ["LAFC", 32, "2022", ["los angeles fc"]],
      ["Atlanta United", 38, "2018", ["atlanta"]],
      ["DC United", 42, "4 titles (1996\u20132004)"],
      ["New York City FC", 48, "2021", ["nycfc"]],
      ["Toronto FC", 54, "2017", ["toronto"]],
      ["Portland Timbers", 62, "2015", ["portland"]],
      ["Sporting Kansas City", 68, "2000, 2013", ["kansas city"]],
      ["Houston Dynamo", 74, "2006, 2007", ["houston"]],
      ["Chicago Fire", 80, "1998", ["chicago"]],
      ["San Jose Earthquakes", 86, "2001, 2003", ["san jose"]],
      ["Real Salt Lake", 92, "2009", ["salt lake"]],
      ["Colorado Rapids", 100, "2010", ["colorado"]]
    ]
  },
  {
    id: "cur-rare-91",
    topic: "UEFA Euro Host Countries",
    prompt: "Name any country that has hosted (or co-hosted) matches at a men\u2019s UEFA European Championship (1960\u20132024).",
    criteria: "Official host nation of any Euro final tournament (including all 11 host countries of pan-European Euro 2020).",
    hint: "Spans solo hosts like Germany (1988, 2024) and France (3x) to Euro 2020\u2019s 11-city spread (Azerbaijan, Romania, Denmark, Hungary...).",
    difficulty: 3,
    note: "Includes Euro 2024 host Germany plus the 1960\u20132020 host nations.",
    explanation: "Germany, France, and England are easy answers, while 1976 hosts Yugoslavia and Euro 2020 host Azerbaijan sit at the far edge.",
    acceptedAnswers: [
      ["Germany", 12, "1988, 2020, 2024", ["west germany"]],
      ["France", 14, "1960, 1984, 2016"],
      ["England", 18, "1996, 2020"],
      ["Spain", 22, "1964, 2020"],
      ["Italy", 24, "1968, 1980, 2020"],
      ["Portugal", 30, "2004"],
      ["Netherlands", 34, "2000, 2020", ["holland"]],
      ["Belgium", 40, "1972, 2000"],
      ["Austria", 48, "2008 co-host"],
      ["Switzerland", 50, "2008 co-host"],
      ["Poland", 54, "2012 co-host"],
      ["Ukraine", 58, "2012 co-host"],
      ["Sweden", 64, "1992"],
      ["Denmark", 70, "2020 co-host"],
      ["Scotland", 74, "2020 co-host"],
      ["Russia", 78, "2020 co-host"],
      ["Hungary", 84, "2020 co-host"],
      ["Romania", 88, "2020 co-host"],
      ["Yugoslavia", 94, "1976 (Belgrade & Zagreb)"],
      ["Azerbaijan", 100, "2020 co-host (Baku)"]
    ]
  },
  {
    id: "cur-rare-92",
    topic: "FA Cup & League Cup Winners",
    prompt: "Name any English club that has won BOTH the FA Cup AND the League Cup (EFL / Carabao Cup) at least once.",
    criteria: "Lifted both the FA Cup and the English League Cup in any seasons from 1872 through 2026.",
    hint: "15 clubs have won both major English domestic knockout cups\u2014remember Newcastle (2025 League Cup!), Leicester, Forest, Leeds, Blackburn, Wolves, West Brom, and Sheff Wed.",
    difficulty: 3,
    note: "Includes Newcastle United (2025 League Cup + 6 FA Cups); excludes clubs with only one (e.g. Everton, West Ham, Birmingham, Middlesbrough).",
    explanation: "Man Utd, Arsenal, and Liverpool come quickly, while 1960s/70s double-cup winners West Bromwich Albion and Sheffield Wednesday reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Manchester United", 12, "13 FA Cups, 6 League Cups", ["man utd", "manchester utd", "man united"]],
      ["Liverpool", 14, "8 FA Cups, 10 League Cups"],
      ["Arsenal", 16, "14 FA Cups, 2 League Cups"],
      ["Chelsea", 18, "8 FA Cups, 5 League Cups"],
      ["Manchester City", 20, "8 FA Cups, 9 League Cups", ["man city"]],
      ["Tottenham Hotspur", 26, "8 FA Cups, 4 League Cups", ["tottenham", "spurs"]],
      ["Newcastle United", 32, "6 FA Cups, 2025 League Cup", ["newcastle"]],
      ["Aston Villa", 38, "7 FA Cups, 5 League Cups", ["villa"]],
      ["Leicester City", 46, "1 FA Cup, 3 League Cups", ["leicester"]],
      ["Nottingham Forest", 56, "2 FA Cups, 4 League Cups", ["forest"]],
      ["Leeds United", 64, "1972 FA Cup, 1968 League Cup", ["leeds"]],
      ["Blackburn Rovers", 74, "6 FA Cups, 2002 League Cup", ["blackburn"]],
      ["Wolverhampton Wanderers", 82, "4 FA Cups, 2 League Cups", ["wolves"]],
      ["West Bromwich Albion", 92, "5 FA Cups, 1966 League Cup", ["west brom", "wba"]],
      ["Sheffield Wednesday", 100, "3 FA Cups, 1991 League Cup", ["wednesday"]]
    ]
  },
  {
    id: "cur-rare-93",
    topic: "International Trophy Winners",
    prompt: "Name any national team that has won a senior men\u2019s FIFA World Cup, UEFA Euro, Copa America, AFCON, AFC Asian Cup, OR CONCACAF Gold Cup.",
    criteria: "Lifted at least one senior World Cup or primary continental championship (UEFA, CONMEBOL, CAF, AFC, or CONCACAF).",
    hint: "Over 40 nations qualify worldwide\u2014from Brazil, Spain, and Egypt to Senegal, Japan, Mexico, Canada, Zambia, Iraq, and Bolivia.",
    difficulty: 1,
    note: "Covers all verified senior World Cup and major confederation champions.",
    explanation: "Brazil, Argentina, and Spain are tap-ins, while 1972 AFCON champions Congo, 1970 champs Sudan, and 1964 winners Israel hit peak yardage.",
    acceptedAnswers: [
      ["Brazil", 10, "5 World Cups, 9 Copa America"],
      ["Argentina", 12, "3 World Cups, 16 Copa America"],
      ["Spain", 14, "2 World Cups, 4 Euros"],
      ["France", 16, "2 World Cups, 2 Euros"],
      ["Germany", 18, "4 World Cups, 3 Euros", ["west germany"]],
      ["Italy", 20, "4 World Cups, 2 Euros"],
      ["England", 22, "1966 World Cup"],
      ["Portugal", 24, "Euro 2016"],
      ["Netherlands", 28, "Euro 1988", ["holland"]],
      ["Uruguay", 30, "2 World Cups, 15 Copa America"],
      ["Mexico", 32, "CONCACAF Gold Cup record"],
      ["USA", 34, "7 CONCACAF Gold Cups", ["united states", "america"]],
      ["Egypt", 38, "7 AFCON titles"],
      ["Senegal", 40, "2021, 2025 AFCON"],
      ["Japan", 42, "4 Asian Cups"],
      ["Colombia", 46, "2001 Copa America"],
      ["Chile", 48, "2015, 2016 Copa America"],
      ["Nigeria", 50, "3 AFCON titles"],
      ["Cameroon", 52, "5 AFCON titles"],
      ["Ivory Coast", 54, "3 AFCON titles", ["cote divoire"]],
      ["Morocco", 56, "1976 AFCON"],
      ["South Korea", 58, "1956, 1960 Asian Cup", ["korea republic"]],
      ["Denmark", 62, "Euro 1992"],
      ["Greece", 64, "Euro 2004"],
      ["Ghana", 66, "4 AFCON titles"],
      ["Algeria", 68, "1990, 2019 AFCON"],
      ["Australia", 70, "2015 Asian Cup"],
      ["Qatar", 72, "2019, 2023 Asian Cup"],
      ["Saudi Arabia", 74, "3 Asian Cups"],
      ["Canada", 76, "2000 Gold Cup"],
      ["Iran", 78, "3 Asian Cups"],
      ["Peru", 80, "1939, 1975 Copa America"],
      ["Paraguay", 82, "1953, 1979 Copa America"],
      ["South Africa", 84, "1996 AFCON"],
      ["Tunisia", 86, "2004 AFCON"],
      ["Zambia", 88, "2012 AFCON"],
      ["Iraq", 90, "2007 Asian Cup"],
      ["DR Congo", 91, "1968, 1974 AFCON", ["zaire"]],
      ["Czech Republic", 92, "1976 Euro (Czechoslovakia)", ["czechoslovakia"]],
      ["Russia", 93, "1960 Euro (USSR)", ["soviet union", "ussr"]],
      ["Bolivia", 94, "1963 Copa America"],
      ["Kuwait", 95, "1980 Asian Cup"],
      ["Ethiopia", 96, "1962 AFCON"],
      ["Israel", 98, "1964 Asian Cup"],
      ["Sudan", 99, "1970 AFCON"],
      ["Congo", 100, "1972 AFCON", ["republic of the congo"]]
    ]
  },
  {
    id: "cur-rare-94",
    topic: "Copa del Rey Champions",
    prompt: "Name any club that has won Spain\u2019s Copa del Rey since 1990.",
    criteria: "Won the Copa del Rey final in any season from 1989\u201390 through 2025\u201326.",
    hint: "Includes Real Sociedad (2026), Athletic Club (2024), Betis, Valencia, Sevilla, plus early-2000s winners Zaragoza, Mallorca, and Espanyol.",
    difficulty: 3,
    note: "Real Sociedad won the 2026 Copa del Rey final against Atletico Madrid on penalties.",
    explanation: "Barcelona and Real Madrid are routine shouts, while Espanyol (2000, 2006) and 2003 champions Mallorca hit top yardage.",
    acceptedAnswers: [
      ["Barcelona", 12, "10 titles since 1990 (incl. 2025)", ["fc barcelona", "barca"]],
      ["Real Madrid", 16, "1993, 2011, 2014, 2023"],
      ["Atletico Madrid", 22, "1991, 1992, 1996, 2013", ["atletico", "atleti"]],
      ["Real Sociedad", 28, "2020, 2026", ["sociedad"]],
      ["Athletic Club", 32, "2024", ["athletic bilbao", "bilbao"]],
      ["Valencia", 40, "1999, 2008, 2019"],
      ["Sevilla", 48, "2007, 2010"],
      ["Real Betis", 54, "2005, 2022", ["betis"]],
      ["Deportivo La Coruna", 72, "1995, 2002", ["deportivo", "depor"]],
      ["Real Zaragoza", 82, "1994, 2001, 2004", ["zaragoza"]],
      ["Espanyol", 92, "2000, 2006"],
      ["Mallorca", 100, "2003 (Samuel Eto\u2019o)", ["rcd mallorca"]]
    ]
  },
  {
    id: "cur-rare-95",
    topic: "Scottish Trophy Roll",
    prompt: "Name any Scottish club that has won EITHER the Scottish top-flight league championship OR the Scottish Cup.",
    criteria: "Won the Scottish League Division One/Premiership (1891\u20132026) or the Scottish Cup (1874\u20132026).",
    hint: "Beyond Celtic, Rangers, Aberdeen, Hearts, and Hibs, think of Dundee United, Kilmarnock, Motherwell, St Mirren, St Johnstone, Inverness, Falkirk, and Queen\u2019s Park.",
    difficulty: 3,
    note: "Covers all 11 Scottish top-flight champions plus Scottish Cup winners.",
    explanation: "Celtic and Rangers are automatic, while 1924 winners Airdrieonians and 1938 champions East Fife reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Celtic", 12, "50+ titles & 40+ Scottish Cups"],
      ["Rangers", 14, "55 titles & 34 Scottish Cups"],
      ["Aberdeen", 26, "4 leagues & Scottish Cups"],
      ["Hearts", 36, "4 leagues & 8 Scottish Cups", ["heart of midlothian"]],
      ["Hibernian", 42, "4 leagues & 3 Scottish Cups", ["hibs"]],
      ["Dundee United", 50, "1982\u201383 league, 1994 & 2010 Cups"],
      ["Kilmarnock", 58, "1965 league, 3 Scottish Cups"],
      ["Motherwell", 62, "1932 league, 1952 & 1991 Cups"],
      ["St Johnstone", 68, "2014 & 2021 Scottish Cups"],
      ["St Mirren", 72, "1926, 1959, 1987 Scottish Cups"],
      ["Inverness Caledonian Thistle", 76, "2015 Scottish Cup", ["inverness", "ict"]],
      ["Dundee", 80, "1962 league, 1910 Cup"],
      ["Dunfermline Athletic", 83, "1961, 1968 Scottish Cups", ["dunfermline"]],
      ["Falkirk", 86, "1913, 1957 Scottish Cups"],
      ["Queen\u2019s Park", 89, "10 Scottish Cups (1874\u201393)", ["queens park"]],
      ["Partick Thistle", 91, "1921 Scottish Cup"],
      ["Clyde", 93, "1939, 1955, 1958 Scottish Cups"],
      ["Dumbarton", 95, "1891 & 1892 leagues, 1883 Cup"],
      ["Third Lanark", 97, "1904 league, 2 Cups"],
      ["Airdrieonians", 99, "1924 Scottish Cup", ["airdrie"]],
      ["East Fife", 100, "1938 Scottish Cup"]
    ]
  },
  {
    id: "cur-rare-96",
    topic: "Portuguese Trophy Winners",
    prompt: "Name any Portuguese club that has won EITHER Portugal\u2019s Primeira Liga OR the Ta\xE7a de Portugal (Portuguese Cup).",
    criteria: "Won Portugal\u2019s top-flight championship (1934\u20132026) or the Ta\xE7a de Portugal (1938\u20132026).",
    hint: "Includes the Big Three (Benfica, Porto, Sporting), Braga, Boavista, Belenenses, Guimaraes, Setubal, Academica, Aves, and 2026 Cup shock winners Torreense.",
    difficulty: 3,
    note: "Includes SCU Torreense\u2019s historic 2025\u201326 Ta\xE7a de Portugal victory over Sporting CP.",
    explanation: "Benfica, Porto, and Sporting are instant opens, while 1961 cup winners Leixoes and 1999 champions Beira-Mar hit 95m\u2013100m.",
    acceptedAnswers: [
      ["Benfica", 12, "38 leagues, 26+ Cups"],
      ["Porto", 16, "30 leagues, 20 Cups", ["fc porto"]],
      ["Sporting CP", 20, "20+ leagues, 17 Cups", ["sporting", "sporting lisbon"]],
      ["Braga", 36, "3x Ta\xE7a de Portugal", ["sc braga"]],
      ["Boavista", 48, "2000\u201301 league, 5 Cups"],
      ["Belenenses", 58, "1945\u201346 league, 3 Cups"],
      ["Vitoria de Guimaraes", 66, "2013 Ta\xE7a de Portugal", ["guimaraes", "vitoria sc"]],
      ["Academica de Coimbra", 74, "1939 & 2012 Cups", ["academica"]],
      ["Vitoria de Setubal", 80, "1965, 1967, 2005 Cups", ["setubal", "vitoria fc"]],
      ["SCU Torreense", 84, "2026 Ta\xE7a de Portugal", ["torreense"]],
      ["Desportivo das Aves", 88, "2018 Ta\xE7a de Portugal", ["aves"]],
      ["Estrela da Amadora", 92, "1990 Ta\xE7a de Portugal", ["estrela"]],
      ["Leixoes", 96, "1961 Ta\xE7a de Portugal"],
      ["Beira-Mar", 100, "1999 Ta\xE7a de Portugal"]
    ]
  },
  // ==========================================
  // 8. CULT PICKS, RECORDS & MILESTONES (14)
  // ==========================================
  {
    id: "cur-rare-97",
    topic: "50+ International Goals",
    prompt: "Name a men\u2019s player who has scored 50 or more senior international goals for their country.",
    criteria: "Official tally of 50+ goals in full senior international matches (through December 2026).",
    hint: "Includes Ronaldo, Messi, Harry Kane, Erling Haaland, Kylian Mbappe, Sunil Chhetri, Ali Daei, and Trinidad\u2019s Stern John.",
    difficulty: 2,
    note: "Verified through 2026: Kane (93), Haaland (68), Mbappe (67), plus historic 50+ club members.",
    explanation: "Ronaldo, Messi, and Kane are effortless picks; 70-goal Trinidad & Tobago striker Stern John and 53-goal Denmark icon Poul Nielsen soar to 100m.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "130+ international goals", ["ronaldo", "cr7"]],
      ["Lionel Messi", 12, "115+ goals", ["messi"]],
      ["Harry Kane", 14, "93 goals (England)", ["kane"]],
      ["Kylian Mbappe", 16, "67 goals (France)", ["mbappe"]],
      ["Erling Haaland", 18, "68 goals (Norway)", ["haaland"]],
      ["Neymar", 20, "79 goals (Brazil)"],
      ["Robert Lewandowski", 22, "80+ goals (Poland)", ["lewandowski"]],
      ["Romelu Lukaku", 24, "85+ goals (Belgium)", ["lukaku"]],
      ["Luis Suarez", 26, "69 goals (Uruguay)", ["suarez"]],
      ["Mohamed Salah", 28, "55+ goals (Egypt)", ["salah", "mo salah"]],
      ["Pele", 30, "77 goals (Brazil)"],
      ["Ferenc Puskas", 34, "84 goals (Hungary)", ["puskas"]],
      ["Miroslav Klose", 36, "71 goals (Germany)", ["klose"]],
      ["Gerd Muller", 40, "68 goals (West Germany)", ["muller"]],
      ["Ali Daei", 42, "108 goals (Iran)", ["daei"]],
      ["Sunil Chhetri", 46, "94 goals (India)", ["chhetri"]],
      ["Olivier Giroud", 48, "57 goals (France)", ["giroud"]],
      ["Didier Drogba", 50, "65 goals (Ivory Coast)", ["drogba"]],
      ["Edin Dzeko", 52, "65+ goals (Bosnia)", ["dzeko"]],
      ["Zlatan Ibrahimovic", 54, "62 goals (Sweden)", ["zlatan", "ibrahimovic"]],
      ["David Villa", 56, "59 goals (Spain)", ["villa"]],
      ["Edinson Cavani", 58, "58 goals (Uruguay)", ["cavani"]],
      ["Gabriel Batistuta", 62, "54 goals (Argentina)", ["batistuta"]],
      ["Wayne Rooney", 60, "53 goals (England)", ["rooney"]],
      ["Alexis Sanchez", 66, "51 goals (Chile)", ["alexis", "sanchez"]],
      ["Thierry Henry", 64, "51 goals (France)", ["henry"]],
      ["Landon Donovan", 72, "57 goals (USA)", ["donovan"]],
      ["Clint Dempsey", 74, "57 goals (USA)", ["dempsey"]],
      ["Hakan Sukur", 80, "51 goals (Turkey)", ["sukur"]],
      ["Jan Koller", 86, "55 goals (Czech Republic)", ["koller"]],
      ["Stern John", 94, "70 goals (Trinidad & Tobago)", ["john"]],
      ["Poul Nielsen", 100, "52 goals (Denmark, 1910\u201325)", ["nielsen"]]
    ]
  },
  {
    id: "cur-rare-98",
    topic: "150+ International Caps",
    prompt: "Name a men\u2019s player who earned 150 or more official senior international caps.",
    criteria: "Appeared in 150+ FIFA-recognised senior A internationals for their country (through 2026).",
    hint: "Spans Ronaldo, Messi, Modric, Buffon, Ramos, and Casillas to record-holders Bader Al-Mutawa and Soh Chin Ann.",
    difficulty: 3,
    note: "Includes Modric, Messi, Cristiano Ronaldo, and historic centurions.",
    explanation: "Ronaldo, Messi, and Modric are easy calls, whereas 195-cap Malaysia defender Soh Chin Ann and Mexico\u2019s Claudio Suarez hit rarefied ground.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "215+ caps (Portugal)", ["ronaldo", "cr7"]],
      ["Lionel Messi", 12, "190+ caps (Argentina)", ["messi"]],
      ["Luka Modric", 16, "185+ caps (Croatia)", ["modric"]],
      ["Sergio Ramos", 22, "180 caps (Spain)", ["ramos"]],
      ["Gianluigi Buffon", 26, "176 caps (Italy)", ["buffon"]],
      ["Iker Casillas", 28, "167 caps (Spain)", ["casillas"]],
      ["Lothar Matthaus", 44, "150 caps (Germany)", ["matthaus"]],
      ["Alexis Sanchez", 52, "160+ caps (Chile)", ["alexis", "sanchez"]],
      ["Diego Godin", 58, "161 caps (Uruguay)", ["godin"]],
      ["Jan Vertonghen", 62, "157 caps (Belgium)", ["vertonghen"]],
      ["Andres Guardado", 66, "180+ caps (Mexico)", ["guardado"]],
      ["Guillermo Ochoa", 64, "150+ caps (Mexico)", ["ochoa"]],
      ["Landon Donovan", 70, "157 caps (USA)", ["donovan"]],
      ["Bader Al-Mutawa", 76, "196 caps (Kuwait)", ["al-mutawa"]],
      ["Ahmed Hassan", 82, "184 caps (Egypt)", ["hassan"]],
      ["Mohamed Al-Deayea", 88, "173 caps (Saudi Arabia)", ["al-deayea"]],
      ["Claudio Suarez", 94, "177 caps (Mexico)", ["suarez"]],
      ["Soh Chin Ann", 100, "195 FIFA caps (Malaysia)"]
    ]
  },
  {
    id: "cur-rare-99",
    topic: "Goalscoring Goalkeepers",
    prompt: "Name a goalkeeper who scored at least one official senior competitive goal.",
    criteria: "Scored a non-shootout goal in a competitive senior club or international match as a goalkeeper.",
    hint: "Includes dead-ball specialists Ceni and Chilavert, Premier League scorers (Alisson, Schmeichel, Howard, Robinson), and UCL heroes.",
    difficulty: 3,
    note: "Includes Alisson Becker (2021), Ivan Provedel (2023 UCL), and cult lower-league miracle Jimmy Glass (1999).",
    explanation: "Rogerio Ceni (131 goals) and Alisson\u2019s West Brom header are iconic, while Carlisle\u2019s last-gasp 1999 saviour Jimmy Glass flies to 100m.",
    acceptedAnswers: [
      ["Rogerio Ceni", 14, "131 official goals (Sao Paulo)", ["ceni"]],
      ["Alisson", 18, "2021 header vs West Brom", ["alisson becker"]],
      ["Jose Luis Chilavert", 28, "67 official goals (Paraguay)", ["chilavert"]],
      ["Hans-Jorg Butt", 42, "3 UCL penalties vs Juventus", ["butt"]],
      ["Peter Schmeichel", 46, "11 career goals incl. Aston Villa", ["schmeichel"]],
      ["Tim Howard", 52, "2012 wind-assisted goal vs Bolton", ["howard"]],
      ["Paul Robinson", 56, "2007 vs Watford", ["robinson"]],
      ["Asmir Begovic", 60, "13-second strike (2013)", ["begovic"]],
      ["Jorge Campos", 64, "40+ goals (also played forward)", ["campos"]],
      ["Rene Higuita", 68, "43 career goals", ["higuita"]],
      ["Ivan Provedel", 72, "2023 UCL header vs Atletico", ["provedel"]],
      ["Brad Friedel", 78, "2004 for Blackburn vs Charlton", ["friedel"]],
      ["Mart Poom", 84, "2003 header for Sunderland vs Derby", ["poom"]],
      ["Marco Amelia", 88, "2006 UEFA Cup for Livorno", ["amelia"]],
      ["Sinan Bolat", 92, "2009 UCL header for Standard Liege", ["bolat"]],
      ["Jens Lehmann", 95, "1997 Ruhr derby equaliser for Schalke", ["lehmann"]],
      ["Jimmy Glass", 100, "1999 Carlisle survival volley", ["glass"]]
    ]
  },
  {
    id: "cur-rare-100",
    topic: "One-Club Legends",
    prompt: "Name a player who spent their ENTIRE senior professional club career at a single club.",
    criteria: "Played official senior club football for strictly ONE club across their entire retired/career-complete timeline (excluding short youth/international only).",
    hint: "Think of Maldini, Totti, Puyol, Giggs, Scholes, Neville, Carragher, Baresi, Tony Adams, and Lev Yashin.",
    difficulty: 3,
    note: "Strictly verified one-club men (excludes Zanetti, Gerrard, Lampard, Casillas, Thomas Muller).",
    explanation: "Maldini, Totti, and Puyol come rapidly, while Bayern keeper Sepp Maier and 20-year Inter sweeper Giuseppe Bergomi score deep distance.",
    acceptedAnswers: [
      ["Paolo Maldini", 12, "AC Milan (1985\u20132009)", ["maldini"]],
      ["Francesco Totti", 14, "Roma (1992\u20132017)", ["totti"]],
      ["Carles Puyol", 18, "Barcelona (1999\u20132014)", ["puyol"]],
      ["Ryan Giggs", 22, "Man Utd (1990\u20132014)", ["giggs"]],
      ["Paul Scholes", 24, "Man Utd (1993\u20132013)", ["scholes"]],
      ["Gary Neville", 28, "Man Utd (1992\u20132011)", ["neville"]],
      ["Jamie Carragher", 32, "Liverpool (1996\u20132013)", ["carragher"]],
      ["Tony Adams", 38, "Arsenal (1983\u20132002)", ["adams"]],
      ["Franco Baresi", 46, "AC Milan (1977\u20131997)", ["baresi"]],
      ["Matt Le Tissier", 56, "Southampton (1986\u20132002)", ["le tissier"]],
      ["Lev Yashin", 70, "Dynamo Moscow (1950\u20131970)", ["yashin"]],
      ["Giuseppe Bergomi", 80, "Inter Milan (1979\u20131999)", ["bergomi"]],
      ["Giacinto Facchetti", 86, "Inter Milan (1960\u20131978)", ["facchetti"]],
      ["Sepp Maier", 92, "Bayern Munich (1962\u20131979)", ["maier"]],
      ["Jack Charlton", 100, "Leeds United (1952\u20131973)", ["charlton"]]
    ]
  },
  {
    id: "cur-rare-101",
    topic: "World Cup Hat-Tricks",
    prompt: "Name a player who scored a hat-trick (3+ goals) in a single men\u2019s FIFA World Cup finals match.",
    criteria: "Scored 3 or more goals in a single World Cup tournament match (1930\u20132026).",
    hint: "Includes Mbappe (2022 final), Harry Kane (2018), Cristiano Ronaldo (2018), Goncalo Ramos (2022), Hurst (1966), and Oleg Salenko (5 in 1994!).",
    difficulty: 3,
    note: "Verified World Cup hat-trick scorers from 1930 through 2026 (including Lionel Messi, Jonathan David, Ousmane Dembele, and Bukayo Saka in 2026).",
    explanation: "Messi, Mbappe, Kane, and Ronaldo are instant shouts, whereas Czechoslovakia\u2019s Tomas Skuhravy (1990) and 1930 pioneer Guillermo Stabile hit 95m+.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "2026 vs Algeria", ["messi"]],
      ["Kylian Mbappe", 12, "2022 final vs Argentina", ["mbappe"]],
      ["Cristiano Ronaldo", 16, "2018 vs Spain", ["ronaldo", "cr7"]],
      ["Harry Kane", 18, "2018 vs Panama", ["kane"]],
      ["Geoff Hurst", 24, "1966 final vs West Germany", ["hurst"]],
      ["Ousmane Dembele", 26, "2026 vs Norway", ["dembele"]],
      ["Bukayo Saka", 30, "2026 vs France (3rd-place playoff)", ["saka"]],
      ["Goncalo Ramos", 32, "2022 vs Switzerland", ["ramos"]],
      ["Gabriel Batistuta", 40, "1994 & 1998 (only player at 2 WCs)", ["batistuta"]],
      ["Miroslav Klose", 44, "2002 vs Saudi Arabia", ["klose"]],
      ["Pele", 42, "1958 semi-final vs France"],
      ["Gary Lineker", 48, "1986 vs Poland", ["lineker"]],
      ["Xherdan Shaqiri", 54, "2014 vs Honduras", ["shaqiri"]],
      ["Thomas Muller", 56, "2014 vs Portugal"],
      ["Jonathan David", 58, "2026 vs Qatar", ["david"]],
      ["Paolo Rossi", 60, "1982 vs Brazil", ["rossi"]],
      ["Gerd Muller", 62, "1970 (twice)"],
      ["Eusebio", 68, "4 vs North Korea (1966)"],
      ["Oleg Salenko", 72, "5 vs Cameroon (1994)", ["salenko"]],
      ["Just Fontaine", 76, "3 vs Paraguay, 4 vs West Germany (1958)", ["fontaine"]],
      ["Emilio Butragueno", 82, "4 vs Denmark (1986)", ["butragueno"]],
      ["Sandor Kocsis", 86, "1954 (twice)", ["kocsis"]],
      ["Preben Elkjaer", 90, "1986 vs Uruguay", ["elkjaer"]],
      ["Tomas Skuhravy", 94, "1990 vs Costa Rica", ["skuhravy"]],
      ["Michel", 97, "1990 vs South Korea"],
      ["Guillermo Stabile", 100, "1930 vs Mexico", ["stabile"]]
    ]
  },
  {
    id: "cur-rare-102",
    topic: "Four-Goal UCL Nights",
    prompt: "Name a player who scored 4 or more goals in a single UEFA Champions League / European Cup match.",
    criteria: "Scored 4 or 5 goals in a single European Cup or Champions League match (1955\u20132026).",
    hint: "Includes five-goal blasts (Messi, Haaland, Luiz Adriano) plus 4-goal showcases by Lewandowski, Kane, Gnabry, Giroud, Haller, and Prso.",
    difficulty: 4,
    note: "Covers all modern UCL four-goal hauls alongside European Cup classics like Van Basten and Ferenc Puskas.",
    explanation: "Messi, Haaland, and Lewandowski jump out immediately, while 1992 pioneer Marco van Basten and 2000 hero Simone Inzaghi soar past 90m.",
    acceptedAnswers: [
      ["Lionel Messi", 12, "5 vs Bayer Leverkusen (2012)", ["messi"]],
      ["Erling Haaland", 14, "5 vs RB Leipzig (2023)", ["haaland"]],
      ["Robert Lewandowski", 18, "4 vs Real Madrid (2013) & Red Star", ["lewandowski"]],
      ["Harry Kane", 22, "4 vs Dinamo Zagreb (2024)", ["kane"]],
      ["Cristiano Ronaldo", 24, "4 vs Malmo (2015)", ["ronaldo", "cr7"]],
      ["Olivier Giroud", 38, "4 at Sevilla (2020)", ["giroud"]],
      ["Serge Gnabry", 42, "4 at Tottenham (2019)", ["gnabry"]],
      ["Sebastien Haller", 50, "4 at Sporting CP (2021)", ["haller"]],
      ["Zlatan Ibrahimovic", 46, "4 at Anderlecht (2013)", ["zlatan", "ibrahimovic"]],
      ["Josip Ilicic", 60, "4 at Valencia (2020)", ["ilicic"]],
      ["Luiz Adriano", 66, "5 vs BATE Borisov (2014)", ["adriano"]],
      ["Mario Gomez", 70, "4 vs Basel (2012)", ["gomez"]],
      ["Bafetimbi Gomis", 76, "4 at Dinamo Zagreb (2011)", ["gomis"]],
      ["Andriy Shevchenko", 78, "4 at Fenerbahce (2005)", ["shevchenko"]],
      ["Ruud van Nistelrooy", 82, "4 vs Sparta Prague (2004)", ["van nistelrooy", "rvn"]],
      ["Dado Prso", 86, "4 vs Deportivo (2003)", ["prso"]],
      ["Simone Inzaghi", 90, "4 vs Marseille (2000)", ["inzaghi"]],
      ["Marco van Basten", 94, "4 vs Gothenburg (1992)", ["van basten"]],
      ["Ferenc Puskas", 100, "4 in 1960 European Cup Final", ["puskas"]]
    ]
  },
  {
    id: "cur-rare-103",
    topic: "World Cup & Euro Teen Scorers",
    prompt: "Name a player who scored a goal at a men\u2019s FIFA World Cup OR UEFA European Championship while still a teenager (under age 20).",
    criteria: "Scored a finals goal at a men\u2019s World Cup or UEFA Euro before turning 20 years old.",
    hint: "Headlined by Pele (17), Lamine Yamal (16!), Mbappe (19), Cristiano Ronaldo (19), Wayne Rooney (18), Bellingham (19), Messi (18), Owen (18), and Arda Guler (19).",
    difficulty: 3,
    note: "Covers all verified teenage goalscorers across World Cup and Euro history.",
    explanation: "Pele, Lamine Yamal, and Mbappe are fast calls, whereas 1964 Hungary teen Ferenc Bene and 1930 Mexican scorer Manuel Rosas soar to 95m\u2013100m.",
    acceptedAnswers: [
      ["Pele", 12, "17 yrs (6 goals at 1958 WC)"],
      ["Lamine Yamal", 14, "16 yrs (Euro 2024 vs France)", ["yamal"]],
      ["Kylian Mbappe", 16, "19 yrs (4 goals at 2018 WC)", ["mbappe"]],
      ["Cristiano Ronaldo", 18, "19 yrs (Euro 2004)", ["ronaldo", "cr7"]],
      ["Wayne Rooney", 20, "18 yrs (4 goals at Euro 2004)", ["rooney"]],
      ["Jude Bellingham", 22, "19 yrs (2022 WC vs Iran)", ["bellingham"]],
      ["Lionel Messi", 24, "18 yrs (2006 WC vs Serbia)", ["messi"]],
      ["Michael Owen", 28, "18 yrs (1998 WC)", ["owen"]],
      ["Arda Guler", 32, "19 yrs (Euro 2024 vs Georgia)", ["guler"]],
      ["Gavi", 36, "18 yrs (2022 WC vs Costa Rica)"],
      ["Renato Sanches", 44, "18 yrs (Euro 2016 vs Poland)", ["sanches"]],
      ["Patrick Kluivert", 52, "19 yrs (Euro 1996 vs England)", ["kluivert"]],
      ["Divock Origi", 60, "19 yrs (2014 WC vs Russia)", ["origi"]],
      ["Julian Green", 68, "19 yrs (2014 WC vs Belgium)", ["green"]],
      ["Johan Vonlanthen", 76, "18 yrs (Euro 2004 vs France)", ["vonlanthen"]],
      ["Dmitry Sychev", 82, "18 yrs (2002 WC vs Belgium)", ["sychev"]],
      ["Dragan Stojkovic", 88, "19 yrs (Euro 1984)", ["stojkovic"]],
      ["Ferenc Bene", 92, "19 yrs (Euro 1964)", ["bene"]],
      ["Nicolae Kovacs", 96, "18 yrs (1930 WC vs Peru)", ["kovacs"]],
      ["Manuel Rosas", 100, "18 yrs (1930 WC vs Argentina)", ["rosas"]]
    ]
  },
  {
    id: "cur-rare-104",
    topic: "\u20AC100m+ Mega Transfers",
    prompt: "Name a player whose reported transfer fee exceeded \u20AC100 million.",
    criteria: "Moved clubs for an official/widely reported fee above \u20AC100m (or \xA3100m).",
    hint: "Includes 2025\u20132026 nine-figure Premier League, La Liga, and Ligue 1 blockbusters alongside classic \u20AC100m+ deals.",
    difficulty: 2,
    note: "Verified >\u20AC100m transfer deals across world football through Summer 2026.",
    explanation: "Neymar (\u20AC222m), Mbappe (\u20AC180m), Alexander Isak, Florian Wirtz, and Morgan Rogers (\xA3117m) are headline picks, while Yan Diomande, Mateus Fernandes, and Ayyoub Bouaddi soar past 80m.",
    acceptedAnswers: [
      ["Neymar", 10, "\u20AC222m (Barcelona to PSG)", ["neymar jr"]],
      ["Kylian Mbappe", 12, "\u20AC180m (Monaco to PSG)", ["mbappe"]],
      ["Philippe Coutinho", 18, "\u20AC135m+ (Liverpool to Barca)", ["coutinho"]],
      ["Jude Bellingham", 20, "\u20AC103m+ (Dortmund to Real Madrid)", ["bellingham"]],
      ["Ousmane Dembele", 22, "\u20AC105m+ (Dortmund to Barca)", ["dembele"]],
      ["Declan Rice", 24, "\xA3105m (West Ham to Arsenal)", ["rice"]],
      ["Alexander Isak", 25, "\xA3125m / \u20AC145m (Newcastle to Liverpool, 2025)", ["isak"]],
      ["Jack Grealish", 26, "\xA3100m (Villa to Man City)", ["grealish"]],
      ["Florian Wirtz", 27, "\u20AC125m+ / \xA3116m (Leverkusen to Liverpool, 2025)", ["wirtz"]],
      ["Enzo Fernandez", 28, "\u20AC121m to Chelsea; \xA3125m to Man City (2026)", ["enzo", "fernandez"]],
      ["Moises Caicedo", 30, "\xA3115m (Brighton to Chelsea)", ["caicedo"]],
      ["Cristiano Ronaldo", 32, "\u20AC100m+ (Real Madrid to Juventus)", ["ronaldo", "cr7"]],
      ["Eden Hazard", 34, "\u20AC100m+ (Chelsea to Real Madrid)", ["hazard"]],
      ["Morgan Rogers", 35, "\xA3117m / \u20AC138m (Aston Villa to Chelsea, 2026)", ["rogers", "morgan rogers"]],
      ["Antoine Griezmann", 36, "\u20AC120m (Atletico to Barca)", ["griezmann"]],
      ["Joao Felix", 40, "\u20AC126m (Benfica to Atletico)", ["felix"]],
      ["Paul Pogba", 42, "\u20AC105m (Juventus to Man Utd)", ["pogba"]],
      ["Romelu Lukaku", 48, "\u20AC113m (Inter to Chelsea)", ["lukaku"]],
      ["Gareth Bale", 50, "\u20AC100.8m (Spurs to Real Madrid)", ["bale"]],
      ["Harry Kane", 54, "\u20AC100m+ (Spurs to Bayern)", ["kane"]],
      ["Bradley Barcola", 58, "\xA3123m / \u20AC145m (PSG to Liverpool, 2026)", ["barcola"]],
      ["Elliot Anderson", 62, "\xA3116m / \u20AC135m (Forest to Man City, 2026)", ["anderson", "elliot anderson"]],
      ["Bruno Guimaraes", 68, "\xA3101m / \u20AC115m+ (Newcastle to Arsenal, 2026)", ["guimaraes", "bruno guimaraes"]],
      ["Sandro Tonali", 72, "\xA3100m / \u20AC115m+ (Newcastle to Tottenham, 2026)", ["tonali"]],
      ["Savinho", 78, "\xA3101m / \u20AC115m+ (Man City to Tottenham, 2026)", ["savio"]],
      ["Yan Diomande", 84, "\u20AC125m (RB Leipzig to Real Madrid, 2026)", ["diomande", "yan diomande"]],
      ["Mateus Fernandes", 92, "\xA3100m+ / \u20AC115m (West Ham to Tottenham, 2026)", ["mateus fernandes", "fernandes"]],
      ["Ayyoub Bouaddi", 100, "\u20AC110m (Lille to Man City, 2026)", ["bouaddi"]]
    ]
  },
  {
    id: "cur-rare-105",
    topic: "Copa & Champions Double",
    prompt: "Name a player who won BOTH South America\u2019s Copa America AND the UEFA Champions League.",
    criteria: "Won a senior Copa America title and a UEFA Champions League winners\u2019 medal.",
    hint: "Spans Argentine 2021/2024 stars and Brazilian 1997\u20132019 champions across Milan, Madrid, Barcelona, Liverpool, Man City, Chelsea, and PSG.",
    difficulty: 3,
    note: "Includes Marquinhos (2019 Copa, 2025/2026 UCL) alongside Messi, Di Maria, Julian Alvarez, Alisson, and Casemiro (Neymar never won Copa America).",
    explanation: "Messi, Di Maria, and Alisson come early; 2010 Inter treble keepers/defenders Julio Cesar and Ivan Cordoba (2001 Colombia captain) fly past 90m.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "2021, 2024 Copa; 4x UCL", ["messi"]],
      ["Angel Di Maria", 16, "2021, 2024 Copa; 2014 UCL", ["di maria"]],
      ["Julian Alvarez", 20, "2021, 2024 Copa; 2023 UCL", ["alvarez"]],
      ["Ronaldinho", 24, "1999 Copa; 2006 UCL"],
      ["Alisson", 28, "2019 Copa; 2019 UCL", ["alisson becker"]],
      ["Casemiro", 30, "2019 Copa; 5x UCL"],
      ["Dani Alves", 34, "2007, 2019 Copa; 3x UCL", ["alves"]],
      ["Roberto Carlos", 38, "1997, 1999 Copa; 3x UCL", ["carlos"]],
      ["Marquinhos", 42, "2019 Copa; 2025, 2026 UCL"],
      ["Thiago Silva", 46, "2019 Copa; 2021 UCL", ["silva"]],
      ["Ederson", 50, "2019 Copa; 2023 UCL"],
      ["Roberto Firmino", 54, "2019 Copa; 2019 UCL", ["firmino"]],
      ["Fabinho", 58, "2019 Copa; 2019 UCL"],
      ["Philippe Coutinho", 62, "2019 Copa; 2020 UCL", ["coutinho"]],
      ["Eder Militao", 66, "2019 Copa; 2022, 2024 UCL", ["militao"]],
      ["Cafu", 70, "1997, 1999 Copa; 2007 UCL"],
      ["Rivaldo", 74, "1999 Copa; 2003 UCL"],
      ["Maicon", 80, "2004, 2007 Copa; 2010 UCL"],
      ["Dida", 84, "1999 Copa; 2003, 2007 UCL"],
      ["Julio Cesar", 90, "2004 Copa; 2010 UCL", ["cesar"]],
      ["Ivan Cordoba", 100, "2001 Copa (Colombia); 2010 UCL", ["cordoba"]]
    ]
  },
  {
    id: "cur-rare-106",
    topic: "Pre-2000 UEFA Cup Kings",
    prompt: "Name a club that won the UEFA Cup BEFORE the year 2000 (1972\u20131999).",
    criteria: "Lifted the UEFA Cup trophy in any season from 1971\u201372 through 1998\u201399.",
    hint: "Think of Italian dominance in the 1990s (Inter, Juve, Parma, Napoli), German/Dutch clubs, Tottenham, Liverpool, and Ipswich Town.",
    difficulty: 3,
    note: "All 18 pre-2000 UEFA Cup winners (Parma won the last of that era in 1999).",
    explanation: "Liverpool, Juventus, and Inter Milan lead the era; 1981 winners Ipswich Town and 1982/1987 champs IFK Gothenburg hit the outer wall.",
    acceptedAnswers: [
      ["Liverpool", 14, "1973, 1976"],
      ["Juventus", 18, "1977, 1990, 1993", ["juve"]],
      ["Inter Milan", 20, "1991, 1994, 1998", ["inter"]],
      ["Real Madrid", 24, "1985, 1986"],
      ["Tottenham Hotspur", 28, "1972 inaugural, 1984", ["tottenham", "spurs"]],
      ["Bayern Munich", 30, "1996", ["bayern"]],
      ["Ajax", 36, "1992"],
      ["Napoli", 42, "1989 (Maradona)", ["ssc napoli"]],
      ["Parma", 48, "1995, 1999"],
      ["Feyenoord", 52, "1974"],
      ["PSV Eindhoven", 56, "1978", ["psv"]],
      ["Bayer Leverkusen", 60, "1988", ["leverkusen"]],
      ["Schalke 04", 66, "1997", ["schalke"]],
      ["Borussia Monchengladbach", 72, "1975, 1979", ["gladbach", "monchengladbach"]],
      ["Eintracht Frankfurt", 76, "1980", ["frankfurt"]],
      ["Anderlecht", 82, "1983"],
      ["IFK Gothenburg", 90, "1982, 1987", ["gothenburg"]],
      ["Ipswich Town", 100, "1981 under Bobby Robson", ["ipswich"]]
    ]
  },
  {
    id: "cur-rare-107",
    topic: "Euro Top Scorers & MVPs",
    prompt: "Name a player who won the UEFA Euro Golden Boot (top/co-top scorer) OR Player of the Tournament (1960\u20132024).",
    criteria: "Finished top/co-top scorer at any UEFA European Championship (1960\u20132024) or won Player of the Tournament (1996\u20132024).",
    hint: "Includes Rodri, Ronaldo, Harry Kane, Dani Olmo, Gakpo, Musiala, Griezmann, Torres, Villa, Shearer, Van Basten, and Platini.",
    difficulty: 3,
    note: "Includes all 6 Euro 2024 co-top scorers (Kane, Olmo, Gakpo, Musiala, Mikautadze, Schranz) plus MVPs.",
    explanation: "Ronaldo, Kane, and Rodri are easy calls, while 1992 Denmark co-scorer Henrik Larsen and 2024 Slovakian scorer Ivan Schranz reach 95m\u2013100m.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "Euro 2020 Golden Boot", ["ronaldo", "cr7"]],
      ["Rodri", 14, "Euro 2024 Player of Tournament"],
      ["Harry Kane", 16, "Euro 2024 co-top scorer", ["kane"]],
      ["Gianluigi Donnarumma", 20, "Euro 2020 Player of Tournament", ["donnarumma"]],
      ["Antoine Griezmann", 24, "Euro 2016 MVP & Golden Boot", ["griezmann"]],
      ["Andres Iniesta", 26, "Euro 2012 Player of Tournament", ["iniesta"]],
      ["Zinedine Zidane", 28, "Euro 2000 Player of Tournament", ["zidane"]],
      ["Dani Olmo", 32, "Euro 2024 co-top scorer", ["olmo"]],
      ["Cody Gakpo", 34, "Euro 2024 co-top scorer", ["gakpo"]],
      ["Jamal Musiala", 36, "Euro 2024 co-top scorer", ["musiala"]],
      ["Fernando Torres", 40, "Euro 2012 Golden Boot", ["torres"]],
      ["David Villa", 42, "Euro 2008 Golden Boot", ["villa"]],
      ["Xavi", 44, "Euro 2008 Player of Tournament", ["xavi hernandez"]],
      ["Alan Shearer", 48, "Euro 1996 Golden Boot", ["shearer"]],
      ["Marco van Basten", 52, "Euro 1988 Golden Boot", ["van basten"]],
      ["Michel Platini", 56, "Euro 1984 Golden Boot (9 goals)", ["platini"]],
      ["Patrik Schick", 60, "Euro 2020 co-top scorer (5 goals)", ["schick"]],
      ["Patrick Kluivert", 64, "Euro 2000 co-top scorer", ["kluivert"]],
      ["Dennis Bergkamp", 68, "Euro 1992 co-top scorer", ["bergkamp"]],
      ["Milan Baros", 72, "Euro 2004 Golden Boot", ["baros"]],
      ["Gerd Muller", 76, "Euro 1972 Golden Boot", ["muller"]],
      ["Georges Mikautadze", 78, "Euro 2024 co-top scorer", ["mikautadze"]],
      ["Matthias Sammer", 80, "Euro 1996 Player of Tournament", ["sammer"]],
      ["Theodoros Zagorakis", 84, "Euro 2004 Player of Tournament", ["zagorakis"]],
      ["Savo Milosevic", 88, "Euro 2000 co-top scorer", ["milosevic"]],
      ["Karl-Heinz Riedle", 90, "Euro 1992 co-top scorer", ["riedle"]],
      ["Tomas Brolin", 92, "Euro 1992 co-top scorer", ["brolin"]],
      ["Ivan Schranz", 95, "Euro 2024 co-top scorer (Slovakia)", ["schranz"]],
      ["Klaus Allofs", 97, "Euro 1980 Golden Boot", ["allofs"]],
      ["Henrik Larsen", 100, "Euro 1992 co-top scorer (Denmark)", ["larsen"]]
    ]
  },
  {
    id: "cur-rare-108",
    topic: "World Cup Trailblazers",
    prompt: "Name a national team from Africa, Asia, CONCACAF, or Oceania that has reached a men\u2019s FIFA World Cup knockout round (Round of 16 or better, 1930\u20132022).",
    criteria: "CAF, AFC, CONCACAF, or OFC nation to advance from the group stage (or win a knockout tie / reach Last 8+) at a men\u2019s World Cup.",
    hint: "15 nations fit\u2014including Morocco, South Korea, Japan, Senegal, Cameroon, Ghana, Nigeria, Australia, USA, Mexico, Costa Rica, Algeria, Saudi Arabia, North Korea, and Cuba.",
    difficulty: 3,
    note: "All 15 verified non-UEFA/non-CONMEBOL World Cup knockout sides through Qatar 2022.",
    explanation: "Morocco, Japan, and USA are fast picks, while 1994 R16 qualifiers Saudi Arabia, 1966 shock side North Korea, and 1938 quarter-finalists Cuba hit 90m\u2013100m.",
    acceptedAnswers: [
      ["Morocco", 14, "2022 semi-finals; 1986 R16"],
      ["South Korea", 18, "2002 semi-finals; 2010 & 2022 R16", ["korea republic"]],
      ["Japan", 20, "2002, 2010, 2018, 2022 R16"],
      ["USA", 24, "1930 semis; 2002 QF; R16", ["united states", "america"]],
      ["Mexico", 28, "1970 & 1986 QF; R16"],
      ["Senegal", 34, "2002 QF; 2022 R16"],
      ["Cameroon", 38, "1990 quarter-finals"],
      ["Ghana", 42, "2006 R16; 2010 QF"],
      ["Nigeria", 48, "1994, 1998, 2014 R16"],
      ["Australia", 54, "2006, 2022 R16"],
      ["Costa Rica", 64, "1990 R16; 2014 QF"],
      ["Algeria", 74, "2014 R16"],
      ["Saudi Arabia", 82, "1994 R16"],
      ["North Korea", 90, "1966 quarter-finals", ["dpr korea"]],
      ["Cuba", 100, "1938 quarter-finals"]
    ]
  },
  {
    id: "cur-rare-109",
    topic: "Premier League Clean Sheet Kings",
    prompt: "Name a goalkeeper who has won the Premier League Golden Glove (2004\u20132026) OR kept 100+ career Premier League clean sheets.",
    criteria: "Won/shared the PL Golden Glove award OR reached 100+ official Premier League clean sheets.",
    hint: "Includes Raya, Alisson, Ederson, Cech, De Gea, Joe Hart, Van der Sar, Schmeichel, David Seaman, David James, Mark Schwarzer, and Matz Sels.",
    difficulty: 2,
    note: "Includes David Raya (2024\u201326), Matz Sels (2025 shared), and all 100+ PL clean-sheet centurions.",
    explanation: "Alisson, Cech, and Raya come fast, whereas 100-sheet keepers Jussi Jaaskelainen and Aston Villa/Stoke stopper Thomas Sorensen soar to 95m\u2013100m.",
    acceptedAnswers: [
      ["Petr Cech", 12, "202 PL clean sheets; 4x Golden Glove", ["cech"]],
      ["David Raya", 14, "2023\u201324, 2024\u201325, 2025\u201326 Golden Glove", ["raya"]],
      ["Alisson", 16, "2x Golden Glove; 100+ clean sheets", ["alisson becker"]],
      ["Ederson", 18, "3x Golden Glove; 100+ clean sheets"],
      ["David de Gea", 20, "2x Golden Glove; 147 clean sheets", ["de gea"]],
      ["Edwin van der Sar", 26, "132 clean sheets; 2008\u201309 Golden Glove", ["van der sar"]],
      ["Peter Schmeichel", 30, "128 PL clean sheets", ["schmeichel"]],
      ["Joe Hart", 34, "127 clean sheets; 4x Golden Glove", ["hart"]],
      ["David Seaman", 40, "141 PL clean sheets", ["seaman"]],
      ["Thibaut Courtois", 44, "2016\u201317 Golden Glove", ["courtois"]],
      ["Hugo Lloris", 48, "127 PL clean sheets", ["lloris"]],
      ["Pepe Reina", 54, "136 clean sheets; 3x Golden Glove", ["reina"]],
      ["David James", 60, "169 PL clean sheets", ["james"]],
      ["Tim Howard", 64, "132 PL clean sheets", ["howard"]],
      ["Mark Schwarzer", 70, "151 PL clean sheets", ["schwarzer"]],
      ["Shay Given", 74, "113 PL clean sheets", ["given"]],
      ["Brad Friedel", 78, "132 PL clean sheets", ["friedel"]],
      ["Wojciech Szczesny", 82, "2013\u201314 Golden Glove", ["szczesny"]],
      ["Matz Sels", 86, "2024\u201325 shared Golden Glove", ["sels"]],
      ["Nigel Martyn", 90, "137 PL clean sheets", ["martyn"]],
      ["Jussi Jaaskelainen", 95, "108 PL clean sheets", ["jaaskelainen"]],
      ["Thomas Sorensen", 100, "107 PL clean sheets", ["sorensen"]]
    ]
  },
  {
    id: "cur-rare-110",
    topic: "Premier League Mainstays",
    prompt: "Name any club that has competed in AT LEAST 15 seasons of the English Premier League (1992\u201393 through 2026\u201327).",
    criteria: "Appeared in 15 or more distinct Premier League seasons since the 1992\u201393 launch.",
    hint: "18 clubs hit 15+ seasons\u2014the Big Six, Everton, Villa, Newcastle, West Ham, Southampton, Fulham, Palace, Leicester, Blackburn, Sunderland, Leeds, and Middlesbrough.",
    difficulty: 1,
    note: "Verified 15+ season tally through 2026\u201327 (18 clubs; West Brom, Bolton, and Stoke sit on 10\u201313 seasons).",
    explanation: "Arsenal, Man Utd, and Liverpool are quick opens, while Blackburn Rovers (18 seasons), Leeds United (17), and 15-season Middlesbrough top the meter.",
    acceptedAnswers: [
      ["Arsenal", 10, "35 seasons (ever-present)"],
      ["Manchester United", 12, "35 seasons (ever-present)", ["man utd", "manchester utd", "man united"]],
      ["Liverpool", 14, "35 seasons (ever-present)"],
      ["Chelsea", 16, "35 seasons (ever-present)"],
      ["Tottenham Hotspur", 18, "35 seasons (ever-present)", ["tottenham", "spurs"]],
      ["Everton", 22, "35 seasons (ever-present)"],
      ["Newcastle United", 26, "32 seasons", ["newcastle"]],
      ["Aston Villa", 28, "32 seasons", ["villa"]],
      ["Manchester City", 30, "30 seasons", ["man city"]],
      ["West Ham United", 36, "30 seasons", ["west ham", "hammers"]],
      ["Crystal Palace", 44, "18 seasons", ["palace"]],
      ["Fulham", 50, "20 seasons"],
      ["Southampton", 58, "25 seasons", ["saints"]],
      ["Leicester City", 66, "18 seasons", ["leicester"]],
      ["Sunderland", 74, "18 seasons"],
      ["Leeds United", 82, "17 seasons", ["leeds"]],
      ["Blackburn Rovers", 90, "18 seasons", ["blackburn"]],
      ["Middlesbrough", 100, "15 seasons", ["boro"]]
    ]
  }
];

// src/data/rareCallBankPart3.ts
var RARE_CALL_ENTRIES_PART_3 = [
  {
    id: "cur-rare-111",
    topic: "Real Madrid Official Matches",
    prompt: "Name any player who has played for Real Madrid in an official match (2000\u20132026).",
    criteria: "Made at least one official first-team competitive appearance for Real Madrid from 2000\u201301 through 2026\u201327.",
    hint: "From Gal\xE1cticos and three-peat icons to current stars and deep-cut loan spells like Julien Faubert, Thomas Gravesen, and Fabinho.",
    difficulty: 1,
    note: "Verified senior official match appearances across La Liga, Copa del Rey, UCL, and cups (2000\u20132026).",
    explanation: "Superstars like Cristiano Ronaldo, Karim Benzema, and Kylian Mbapp\xE9 sit inside 20m, while cult/short-spell picks such as Royston Drenthe, Hamit Alt\u0131ntop, Julien Faubert, and Fabinho (1 La Liga app) soar to the top.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "2009\u20132018", ["cr7", "cristiano"]],
      ["Karim Benzema", 12, "2009\u20132023", ["benzema"]],
      ["Kylian Mbapp\xE9", 12, "2024\u2013present", ["mbappe", "kylian mbappe"]],
      ["Vin\xEDcius J\xFAnior", 14, "2018\u2013present", ["vinicius", "vini jr", "vinicius jr"]],
      ["Jude Bellingham", 14, "2023\u2013present", ["bellingham"]],
      ["Luka Modri\u0107", 16, "2012\u20132025", ["modric", "luka modric"]],
      ["Toni Kroos", 16, "2014\u20132024", ["kroos"]],
      ["Sergio Ramos", 18, "2005\u20132021", ["ramos"]],
      ["Zinedine Zidane", 18, "2001\u20132006", ["zidane", "zizou"]],
      ["Iker Casillas", 20, "1999\u20132015", ["casillas"]],
      ["Ra\xFAl Gonz\xE1lez", 22, "1994\u20132010", ["raul", "raul gonzalez"]],
      ["Ronaldo Naz\xE1rio", 22, "2002\u20132007", ["r9", "ronaldo nazario"]],
      ["Gareth Bale", 24, "2013\u20132022", ["bale"]],
      ["David Beckham", 24, "2003\u20132007", ["beckham"]],
      ["Lu\xEDs Figo", 26, "2000\u20132005", ["figo", "luis figo"]],
      ["Roberto Carlos", 26, "1996\u20132007", ["roberto carlos"]],
      ["Marcelo", 26, "2007\u20132022", ["marcelo vieira"]],
      ["Thibaut Courtois", 26, "2018\u2013present", ["courtois"]],
      ["Federico Valverde", 28, "2018\u2013present", ["valverde", "fede valverde"]],
      ["Rodrygo", 28, "2019\u2013present", ["rodrygo goes"]],
      ["Casemiro", 30, "2013\u20132022"],
      ["Eduardo Camavinga", 32, "2021\u2013present", ["camavinga"]],
      ["Aur\xE9lien Tchouam\xE9ni", 32, "2022\u2013present", ["tchouameni", "aurelien tchouameni"]],
      ["Antonio R\xFCdiger", 34, "2022\u2013present", ["rudiger", "antonio rudiger"]],
      ["Dani Carvajal", 34, "2013\u2013present", ["carvajal"]],
      ["\xC9der Milit\xE3o", 36, "2019\u2013present", ["militao", "eder militao"]],
      ["Rapha\xEBl Varane", 36, "2011\u20132021", ["varane", "raphael varane"]],
      ["\xC1ngel Di Mar\xEDa", 38, "2010\u20132014", ["di maria", "angel di maria"]],
      ["Mesut \xD6zil", 38, "2010\u20132013", ["ozil", "mesut ozil"]],
      ["Xabi Alonso", 40, "2009\u20132014"],
      ["Pepe", 40, "2007\u20132017"],
      ["Kak\xE1", 42, "2009\u20132013", ["kaka"]],
      ["Ruud van Nistelrooy", 42, "2006\u20132010", ["van nistelrooy", "rvn"]],
      ["David Alaba", 44, "2021\u2013present", ["alaba"]],
      ["Isco", 44, "2013\u20132022"],
      ["James Rodr\xEDguez", 46, "2014\u20132020", ["james rodriguez"]],
      ["Gonzalo Higua\xEDn", 46, "2007\u20132013", ["higuain", "gonzalo higuain"]],
      ["Arda G\xFCler", 46, "2023\u2013present", ["arda guler", "guler"]],
      ["Endrick", 48, "2024\u2013present"],
      ["Brahim D\xEDaz", 48, "2019\u2013present", ["brahim diaz"]],
      ["Eden Hazard", 48, "2019\u20132023", ["hazard"]],
      ["Keylor Navas", 50, "2014\u20132019", ["navas"]],
      ["Ferland Mendy", 50, "2019\u2013present", ["ferland mendy"]],
      ["Lucas V\xE1zquez", 50, "2015\u20132025", ["lucas vazquez"]],
      ["Nacho Fern\xE1ndez", 52, "2011\u20132024", ["nacho", "nacho fernandez"]],
      ["Arjen Robben", 52, "2007\u20132009", ["robben"]],
      ["Wesley Sneijder", 54, "2007\u20132009", ["sneijder"]],
      ["Michael Owen", 54, "2004\u20132005"],
      ["Claude Mak\xE9l\xE9l\xE9", 56, "2000\u20132003", ["makelele", "claude makelele"]],
      ["Guti", 56, "1995\u20132010"],
      ["Fernando Hierro", 58, "1989\u20132003", ["hierro"]],
      ["Fernando Morientes", 58, "1997\u20132005", ["morientes"]],
      ["M\xEDchel Salgado", 60, "1999\u20132009", ["salgado", "michel salgado"]],
      ["Iv\xE1n Helguera", 60, "1999\u20132007", ["helguera", "ivan helguera"]],
      ["Sami Khedira", 60, "2010\u20132015", ["khedira"]],
      ["Mateo Kova\u010Di\u0107", 62, "2015\u20132018", ["kovacic", "mateo kovacic"]],
      ["Dani Ceballos", 62, "2017\u2013present", ["ceballos"]],
      ["Andriy Lunin", 62, "2018\u2013present", ["lunin"]],
      ["Trent Alexander-Arnold", 36, "2025\u2013present", ["taa", "alexander arnold"]],
      ["Dean Huijsen", 52, "2025\u2013present", ["huijsen"]],
      ["\xC1lvaro Carreras", 58, "2025\u2013present", ["alvaro carreras"]],
      ["Fran Garc\xEDa", 64, "2023\u2013present", ["fran garcia"]],
      ["\xC1lvaro Arbeloa", 64, "2009\u20132016", ["arbeloa", "alvaro arbeloa"]],
      ["Fabio Cannavaro", 64, "2006\u20132009", ["cannavaro"]],
      ["Ricardo Carvalho", 66, "2010\u20132013", ["carvalho"]],
      ["Ra\xFAl Albiol", 66, "2009\u20132013", ["albiol", "raul albiol"]],
      ["Rafael van der Vaart", 66, "2008\u20132010", ["van der vaart"]],
      ["Klaas-Jan Huntelaar", 68, "2009", ["huntelaar"]],
      ["Robinho", 68, "2005\u20132008"],
      ["Santiago Solari", 68, "2000\u20132005", ["solari"]],
      ["Esteban Cambiasso", 70, "2002\u20132004", ["cambiasso"]],
      ["Walter Samuel", 70, "2004\u20132005", ["walter samuel"]],
      ["Steve McManaman", 70, "1999\u20132003", ["mcmanaman"]],
      ["Joselu", 70, "2011 & 2023\u20132024"],
      ["Kepa Arrizabalaga", 72, "2023\u20132024", ["kepa"]],
      ["Luka Jovi\u0107", 72, "2019\u20132022", ["jovic", "luka jovic"]],
      ["Mariano D\xEDaz", 74, "2016\u20132023", ["mariano", "mariano diaz"]],
      ["\xC1lvaro Odriozola", 74, "2018\u20132023", ["odriozola", "alvaro odriozola"]],
      ["F\xE1bio Coentr\xE3o", 74, "2011\u20132018", ["coentrao", "fabio coentrao"]],
      ["Chicharito", 74, "2014\u20132015 loan", ["javier hernandez"]],
      ["Emmanuel Adebayor", 76, "2011 loan", ["adebayor"]],
      ["Michael Essien", 76, "2012\u20132013 loan", ["essien"]],
      ["Lassana Diarra", 78, "2009\u20132012", ["lass", "lassana diarra"]],
      ["Mahamadou Diarra", 78, "2006\u20132011", ["mahamadou diarra"]],
      ["Fernando Gago", 78, "2007\u20132011", ["gago"]],
      ["Gabriel Heinze", 80, "2007\u20132009", ["heinze"]],
      ["J\xFAlio Baptista", 80, "2005\u20132008", ["julio baptista", "baptista"]],
      ["Cicinho", 82, "2005\u20132007"],
      ["Diego L\xF3pez", 82, "2013\u20132014", ["diego lopez"]],
      ["Jerzy Dudek", 84, "2007\u20132011", ["dudek"]],
      ["Christoph Metzelder", 84, "2007\u20132010", ["metzelder"]],
      ["Nuri \u015Eahin", 86, "2011\u20132012", ["nuri sahin", "sahin"]],
      ["Jos\xE9 Callej\xF3n", 86, "2011\u20132013", ["callejon", "jose callejon"]],
      ["Esteban Granero", 86, "2009\u20132012", ["granero"]],
      ["Jes\xE9 Rodr\xEDguez", 86, "2011\u20132016", ["jese", "jese rodriguez"]],
      ["Jonathan Woodgate", 88, "2004\u20132006", ["woodgate"]],
      ["Royston Drenthe", 88, "2007\u20132010", ["drenthe"]],
      ["Thomas Gravesen", 90, "2005\u20132006", ["gravesen"]],
      ["Emerson", 90, "2006\u20132007"],
      ["Antonio Cassano", 90, "2006\u20132007", ["cassano"]],
      ["Pedro Le\xF3n", 92, "2010\u20132011", ["pedro leon"]],
      ["Sergio Canales", 92, "2010\u20132011", ["canales"]],
      ["Lucas Silva", 92, "2015"],
      ["Albert Celades", 94, "2000\u20132005", ["celades"]],
      ["Fl\xE1vio Concei\xE7\xE3o", 94, "2000\u20132003", ["flavio conceicao"]],
      ["Javier Saviola", 94, "2007\u20132009", ["saviola"]],
      ["Hamit Alt\u0131ntop", 95, "2011\u20132012", ["altintop", "hamit altintop"]],
      ["Pablo Garc\xEDa", 95, "2005\u20132006", ["pablo garcia"]],
      ["Carlos Diogo", 96, "2005\u20132006", ["carlos diogo"]],
      ["Javier Portillo", 96, "2002\u20132004", ["portillo"]],
      ["Rub\xE9n de la Red", 96, "2004\u20132008", ["de la red", "ruben de la red"]],
      ["Javier Balboa", 97, "2005\u20132008", ["balboa"]],
      ["Julien Faubert", 97, "2009 loan (2 La Liga apps)", ["faubert"]],
      ["Fabinho", 100, "2013 (1 La Liga app vs M\xE1laga)"]
    ]
  },
  {
    id: "cur-rare-112",
    topic: "Barcelona & PSG Crossovers",
    prompt: "Name any player who has played for both Barcelona and Paris Saint-Germain.",
    criteria: "Must have made official senior first-team competitive appearances for BOTH FC Barcelona and Paris Saint-Germain.",
    hint: "Global icons headline the list, but 1990s/2000s French defenders and keepers like Fr\xE9d\xE9ric D\xE9hu, Crist\xF3bal Parralo, and Richard Dutruel unlock huge distance.",
    difficulty: 2,
    note: "Complete verified senior first-team list (15 players). Excludes youth/B-team-only crossovers such as Mikel Arteta, Xavi Simons, Mauro Icardi, and Arnau Tenas.",
    explanation: "Messi, Neymar, Demb\xE9l\xE9, and Ronaldinho are quick opens; Juan Pablo Sor\xEDn, Fr\xE9d\xE9ric D\xE9hu, Richard Dutruel, and Crist\xF3bal Parralo are elite archivist shouts.",
    acceptedAnswers: [
      ["Lionel Messi", 10, "Bar\xE7a 2004\u201321, PSG 2021\u201323", ["messi"]],
      ["Neymar", 12, "Bar\xE7a 2013\u201317, PSG 2017\u201323", ["neymar jr"]],
      ["Ousmane Demb\xE9l\xE9", 16, "Bar\xE7a 2017\u201323, PSG 2023\u2013present", ["dembele", "ousmane dembele"]],
      ["Ronaldinho", 20, "PSG 2001\u201303, Bar\xE7a 2003\u201308"],
      ["Zlatan Ibrahimovi\u0107", 24, "Bar\xE7a 2009\u201310, PSG 2012\u201316", ["zlatan", "ibrahimovic"]],
      ["Dani Alves", 34, "Bar\xE7a 2008\u201316 & 2021\u201322, PSG 2017\u201319", ["alves"]],
      ["Thiago Motta", 46, "Bar\xE7a 2001\u201307, PSG 2012\u201318", ["motta"]],
      ["Maxwell", 54, "Bar\xE7a 2009\u201312, PSG 2012\u201317"],
      ["Rafinha Alc\xE2ntara", 62, "Bar\xE7a 2011\u201320, PSG 2020\u201322", ["rafinha", "rafinha alcantara"]],
      ["Lucas Digne", 68, "PSG 2013\u201316, Bar\xE7a 2016\u201318", ["digne"]],
      ["Ludovic Giuly", 76, "Bar\xE7a 2004\u201307, PSG 2008\u201311", ["giuly"]],
      ["Juan Pablo Sor\xEDn", 86, "Bar\xE7a 2003 loan, PSG 2003\u201304", ["sorin", "juan pablo sorin"]],
      ["Fr\xE9d\xE9ric D\xE9hu", 92, "Bar\xE7a 1999\u20132000, PSG 2000\u201304", ["dehu", "frederic dehu"]],
      ["Richard Dutruel", 96, "PSG 1991\u201396, Bar\xE7a 2000\u201302", ["dutruel"]],
      ["Crist\xF3bal Parralo", 100, "Bar\xE7a 1987\u201388 & 1991\u201392, PSG 2001\u201303", ["cristobal", "parralo"]]
    ]
  },
  {
    id: "cur-rare-113",
    topic: "Man United & Real Madrid",
    prompt: "Name any player who has played for both Manchester United and Real Madrid.",
    criteria: "Must have made official senior competitive appearances for BOTH Manchester United and Real Madrid.",
    hint: "Only 11 players in history have played senior official matches for both clubs\u2014spanning 1979 through 2026.",
    difficulty: 2,
    note: "Complete verified senior first-team list (11 players). Excludes Castilla/youth-only players such as Juan Mata and \xC1lvaro Carreras.",
    explanation: "Ronaldo, Beckham, Casemiro, and Varane are headline crossovers, while Gabriel Heinze, Sergio Reguil\xF3n, and 1983 loanee Laurie Cunningham top the rarity scale.",
    acceptedAnswers: [
      ["Cristiano Ronaldo", 10, "Man Utd 2003\u201309 & 2021\u201322, Real Madrid 2009\u201318", ["cr7", "cristiano"]],
      ["David Beckham", 18, "Man Utd 1992\u20132003, Real Madrid 2003\u201307", ["beckham"]],
      ["Casemiro", 26, "Real Madrid 2013\u201322, Man Utd 2022\u2013present"],
      ["Rapha\xEBl Varane", 30, "Real Madrid 2011\u201321, Man Utd 2021\u201324", ["varane", "raphael varane"]],
      ["\xC1ngel Di Mar\xEDa", 34, "Real Madrid 2010\u201314, Man Utd 2014\u201315", ["di maria", "angel di maria"]],
      ["Ruud van Nistelrooy", 42, "Man Utd 2001\u201306, Real Madrid 2006\u201310", ["van nistelrooy", "rvn"]],
      ["Michael Owen", 58, "Real Madrid 2004\u201305, Man Utd 2009\u201312"],
      ["Chicharito", 68, "Man Utd 2010\u201315, Real Madrid 2014\u201315 loan", ["javier hernandez"]],
      ["Gabriel Heinze", 82, "Man Utd 2004\u201307, Real Madrid 2007\u201309", ["heinze"]],
      ["Sergio Reguil\xF3n", 90, "Real Madrid 2018\u201320, Man Utd 2023\u201324 loan", ["reguilon", "sergio reguilon"]],
      ["Laurie Cunningham", 100, "Real Madrid 1979\u201384, Man Utd 1983 loan", ["cunningham"]]
    ]
  },
  {
    id: "cur-rare-114",
    topic: "Brazilians in the Premier League",
    prompt: "Name any Brazilian player who has played in the Premier League.",
    criteria: "Brazilian player with at least one official Premier League appearance (1992\u201393 through 2026\u201327).",
    hint: "Think of current stars across Liverpool, Arsenal, Man City, Chelsea, and Newcastle alongside 1990s\u20132010s cult heroes like Juninho Paulista, Afonso Alves, Roque J\xFAnior, and Mineiro.",
    difficulty: 1,
    note: "Verified Premier League Brazilian appearances (excludes players representing Spain/Italy such as Diego Costa, Jorginho, and Emerson Palmieri).",
    explanation: "Alisson, Ederson, Firmino, and Casemiro sit in the opening range, while Afonso Alves, Roque J\xFAnior, Doni, and 1-appearance Chelsea midfielder Mineiro deliver maximum rarity.",
    acceptedAnswers: [
      ["Alisson Becker", 12, "Liverpool (2018\u2013present)", ["alisson"]],
      ["Ederson", 14, "Man City (2017\u20132025)"],
      ["Roberto Firmino", 16, "Liverpool (2015\u20132023)", ["firmino"]],
      ["Casemiro", 16, "Man Utd (2022\u2013present)"],
      ["Gabriel Jesus", 18, "Man City, Arsenal", ["jesus"]],
      ["Philippe Coutinho", 20, "Liverpool, Aston Villa", ["coutinho"]],
      ["Fernandinho", 22, "Man City (2013\u20132022)"],
      ["Thiago Silva", 22, "Chelsea (2020\u20132024)"],
      ["Gabriel Magalh\xE3es", 24, "Arsenal (2020\u2013present)", ["gabriel magalhaes"]],
      ["Gabriel Martinelli", 24, "Arsenal (2019\u2013present)", ["martinelli"]],
      ["Bruno Guimar\xE3es", 26, "Newcastle, Arsenal", ["bruno guimaraes"]],
      ["Richarlison", 26, "Watford, Everton, Tottenham"],
      ["Fabinho", 28, "Liverpool (2018\u20132023)"],
      ["Willian", 28, "Chelsea, Arsenal, Fulham"],
      ["David Luiz", 30, "Chelsea, Arsenal"],
      ["Raphinha", 30, "Leeds United (2020\u20132022)"],
      ["Lucas Paquet\xE1", 32, "West Ham (2022\u2013present)", ["paqueta", "lucas paqueta"]],
      ["Antony", 34, "Man Utd (2022\u20132025)"],
      ["Joelinton", 34, "Newcastle (2019\u2013present)"],
      ["Oscar", 36, "Chelsea (2012\u20132017)"],
      ["Ramires", 38, "Chelsea (2010\u20132016)"],
      ["Lucas Moura", 38, "Tottenham (2018\u20132023)"],
      ["Matheus Cunha", 38, "Wolves, Man Utd", ["cunha"]],
      ["Gilberto Silva", 40, "Arsenal (2002\u20132008)"],
      ["Fred", 40, "Man Utd (2018\u20132023)"],
      ["Douglas Luiz", 42, "Aston Villa (2019\u20132024)"],
      ["Jo\xE3o Pedro", 42, "Brighton, Chelsea", ["joao pedro"]],
      ["Savinho", 44, "Man City (2024\u2013present)"],
      ["Est\xEAv\xE3o Willian", 44, "Chelsea (2025\u2013present)", ["estevao", "estevao willian"]],
      ["Andrey Santos", 46, "Chelsea, Man Utd"],
      ["Robinho", 46, "Man City (2008\u20132010)"],
      ["Danilo", 48, "Man City (2017\u20132019)"],
      ["Lucas Leiva", 48, "Liverpool (2007\u20132017)"],
      ["Murillo", 50, "Nottingham Forest (2023\u2013present)"],
      ["Juninho Paulista", 52, "Middlesbrough (1995\u20132004)", ["juninho"]],
      ["Edu", 54, "Arsenal (2001\u20132005)"],
      ["Filipe Lu\xEDs", 56, "Chelsea (2014\u20132015)", ["filipe luis"]],
      ["Emerson Royal", 56, "Tottenham (2021\u20132024)"],
      ["Andreas Pereira", 58, "Man Utd, Fulham"],
      ["Rodrigo Muniz", 58, "Fulham (2021\u2013present)"],
      ["Felipe Anderson", 60, "West Ham (2018\u20132021)"],
      ["Jo\xE3o Gomes", 60, "Wolves (2023\u2013present)", ["joao gomes"]],
      ["Heurelho Gomes", 62, "Tottenham, Watford", ["heurelho gomes"]],
      ["Alex", 64, "Chelsea (2007\u20132012)"],
      ["Paulinho", 64, "Tottenham (2013\u20132015)"],
      ["Sandro", 66, "Tottenham, QPR, West Brom"],
      ["Rafael da Silva", 66, "Man Utd (2008\u20132015)", ["rafael"]],
      ["F\xE1bio da Silva", 68, "Man Utd, QPR, Cardiff, Middlesbrough", ["fabio"]],
      ["Anderson", 68, "Man Utd (2007\u20132015)"],
      ["Sylvinho", 70, "Arsenal, Man City"],
      ["Elano", 70, "Man City (2007\u20132009)"],
      ["J\xF4", 72, "Man City, Everton", ["jo"]],
      ["Alexandre Pato", 74, "Chelsea (2016 loan)", ["pato"]],
      ["Juliano Belletti", 74, "Chelsea (2007\u20132010)", ["belletti"]],
      ["F\xE1bio Aur\xE9lio", 76, "Liverpool (2006\u20132012)", ["fabio aurelio"]],
      ["J\xFAlio Baptista", 76, "Arsenal (2006\u20132007 loan)", ["julio baptista", "baptista"]],
      ["Kl\xE9berson", 78, "Man Utd (2003\u20132005)", ["kleberson"]],
      ["Alex Telles", 78, "Man Utd (2020\u20132022)"],
      ["Bernard", 78, "Everton (2018\u20132021)"],
      ["Allan", 78, "Everton, Man City"],
      ["Den\xEDlson", 80, "Arsenal (2006\u20132011)", ["denilson"]],
      ["Andr\xE9 Santos", 80, "Arsenal (2011\u20132013)", ["andre santos"]],
      ["Gabriel Paulista", 80, "Arsenal (2015\u20132017)"],
      ["Neto", 80, "Bournemouth, Arsenal"],
      ["Fernando", 82, "Man City (2014\u20132017)"],
      ["Maicon", 82, "Man City (2012\u20132013)"],
      ["Kenedy", 82, "Chelsea, Newcastle"],
      ["Evanilson", 82, "Bournemouth (2024\u2013present)"],
      ["Igor Thiago", 84, "Brentford (2024\u2013present)"],
      ["Carlos Vin\xEDcius", 84, "Tottenham, Fulham", ["carlos vinicius"]],
      ["Afonso Alves", 86, "Middlesbrough (2008\u20132009)"],
      ["J\xFAlio C\xE9sar", 86, "QPR (2012\u20132013)", ["julio cesar"]],
      ["Geovanni", 88, "Man City, Hull City"],
      ["F\xE1bio Rochemback", 88, "Middlesbrough (2005\u20132008)", ["rochemback"]],
      ["Renan Lodi", 88, "Nottingham Forest (2022\u20132023)"],
      ["Danilo dos Santos", 90, "Nottingham Forest (2023\u2013present)", ["danilo forest"]],
      ["Felipe", 90, "Nottingham Forest (2023\u20132024)"],
      ["Igor Julio", 90, "Brighton (2023\u2013present)"],
      ["Lyanco", 92, "Southampton (2021\u20132023)"],
      ["Marquinhos", 92, "Arsenal (2022\u20132023)"],
      ["Lucas Piazon", 94, "Chelsea (2012, 1 PL app)", ["piazon"]],
      ["Roque J\xFAnior", 94, "Leeds United (2003 loan)", ["roque junior"]],
      ["Emerson", 95, "Middlesbrough (1996\u20131998)"],
      ["Branco", 96, "Middlesbrough (1996)"],
      ["Doriva", 96, "Middlesbrough (2003\u20132006)"],
      ["Doni", 97, "Liverpool (2011\u20132012)"],
      ["Nen\xE9", 97, "West Ham (2015)", ["nene"]],
      ["Mineiro", 100, "Chelsea (2008\u20132009, 1 PL app)"]
    ]
  },
  {
    id: "cur-rare-115",
    topic: "French Players in La Liga",
    prompt: "Name any French player who has played in La Liga.",
    criteria: "French player with at least one official appearance in Spain\u2019s top-flight La Liga (Primera Divisi\xF3n).",
    hint: "Real Madrid, Barcelona, Atl\xE9tico, and Sevilla have fielded dozens of French stars\u2014plus cult cuts like Julien Faubert, David Trezeguet (H\xE9rcules), Bixente Lizarazu (Athletic), and Alain Boghossian.",
    difficulty: 1,
    note: "Verified official La Liga appearances through 2026\u201327 (excludes French-born Spain/Morocco internationals such as Aymeric Laporte and Robin Le Normand).",
    explanation: "Benzema, Griezmann, Mbapp\xE9, and Zidane open the range, while Hatem Ben Arfa (Valladolid), David Trezeguet (H\xE9rcules), Bixente Lizarazu (Athletic Club), and Alain Boghossian (Espanyol) lead the deep tiers.",
    acceptedAnswers: [
      ["Karim Benzema", 10, "Real Madrid (2009\u20132023)", ["benzema"]],
      ["Kylian Mbapp\xE9", 12, "Real Madrid (2024\u2013present)", ["mbappe", "kylian mbappe"]],
      ["Antoine Griezmann", 12, "Real Sociedad, Atl\xE9tico, Bar\xE7a", ["griezmann"]],
      ["Zinedine Zidane", 14, "Real Madrid (2001\u20132006)", ["zidane", "zizou"]],
      ["Ousmane Demb\xE9l\xE9", 16, "Barcelona (2017\u20132023)", ["dembele", "ousmane dembele"]],
      ["Thierry Henry", 18, "Barcelona (2007\u20132010)", ["henry"]],
      ["Rapha\xEBl Varane", 20, "Real Madrid (2011\u20132021)", ["varane", "raphael varane"]],
      ["Jules Kound\xE9", 22, "Sevilla, Barcelona", ["kounde", "jules kounde"]],
      ["Aur\xE9lien Tchouam\xE9ni", 24, "Real Madrid (2022\u2013present)", ["tchouameni", "aurelien tchouameni"]],
      ["Eduardo Camavinga", 24, "Real Madrid (2021\u2013present)", ["camavinga"]],
      ["\xC9ric Abidal", 30, "Barcelona (2007\u20132013)", ["abidal", "eric abidal"]],
      ["Claude Mak\xE9l\xE9l\xE9", 32, "Celta Vigo, Real Madrid", ["makelele", "claude makelele"]],
      ["Cl\xE9ment Lenglet", 34, "Sevilla, Barcelona, Atl\xE9tico", ["lenglet", "clement lenglet"]],
      ["Samuel Umtiti", 36, "Barcelona (2016\u20132022)", ["umtiti"]],
      ["Ferland Mendy", 38, "Real Madrid (2019\u2013present)"],
      ["Lucas Hernandez", 40, "Atl\xE9tico Madrid (2014\u20132019)"],
      ["Theo Hernandez", 42, "Alav\xE9s, Real Madrid, Real Sociedad"],
      ["Lilian Thuram", 44, "Barcelona (2006\u20132008)", ["thuram"]],
      ["Nicolas Anelka", 46, "Real Madrid (1999\u20132000)", ["anelka"]],
      ["Ludovic Giuly", 48, "Barcelona (2004\u20132007)", ["giuly"]],
      ["Thomas Lemar", 48, "Atl\xE9tico Madrid (2018\u2013present)", ["lemar"]],
      ["Nabil Fekir", 50, "Real Betis (2019\u20132024)", ["fekir"]],
      ["Ibrahima Konat\xE9", 50, "Real Madrid (2026\u2013present)", ["konate", "ibrahima konate"]],
      ["Wissam Ben Yedder", 52, "Sevilla (2016\u20132019)", ["ben yedder"]],
      ["Kevin Gameiro", 52, "Sevilla, Atl\xE9tico, Valencia", ["gameiro"]],
      ["Samir Nasri", 54, "Sevilla (2016\u20132017 loan)", ["nasri"]],
      ["Steven Nzonzi", 56, "Sevilla (2015\u20132018)", ["nzonzi"]],
      ["Emmanuel Petit", 58, "Barcelona (2000\u20132001)", ["petit"]],
      ["Robert Pir\xE8s", 58, "Villarreal (2006\u20132010)", ["pires", "robert pires"]],
      ["David Trezeguet", 60, "H\xE9rcules (2010\u20132011)", ["trezeguet"]],
      ["Lucas Digne", 60, "Barcelona (2016\u20132018)", ["digne"]],
      ["J\xE9r\xE9my Mathieu", 62, "Valencia, Barcelona", ["mathieu", "jeremy mathieu"]],
      ["Lassana Diarra", 64, "Real Madrid (2009\u20132012)", ["lass", "lassana diarra"]],
      ["Christian Karembeu", 64, "Real Madrid (1997\u20132000)", ["karembeu"]],
      ["Laurent Blanc", 66, "Barcelona (1996\u20131997)", ["blanc"]],
      ["Christophe Dugarry", 68, "Barcelona (1997\u20131998)", ["dugarry"]],
      ["Anthony Martial", 68, "Sevilla (2022 loan)", ["martial"]],
      ["Moussa Demb\xE9l\xE9", 70, "Atl\xE9tico Madrid (2021 loan)", ["moussa dembele"]],
      ["Alphonse Areola", 70, "Villarreal, Real Madrid", ["areola"]],
      ["Lo\xEFc R\xE9my", 72, "Las Palmas, Getafe (2017\u20132018)", ["loic remy", "remy"]],
      ["Adil Rami", 72, "Valencia, Sevilla", ["rami"]],
      ["Bixente Lizarazu", 74, "Athletic Club (1996\u20131997)", ["lizarazu"]],
      ["J\xE9r\xE9my Toulalan", 74, "M\xE1laga (2011\u20132013)", ["toulalan"]],
      ["Jean-Clair Todibo", 76, "Barcelona (2019\u20132020)", ["todibo"]],
      ["Lo\xEFc Bad\xE9", 76, "Sevilla (2023\u2013present)", ["loic bade", "bade"]],
      ["Tanguy Nianzou", 76, "Sevilla (2022\u2013present)", ["nianzou"]],
      ["Francis Coquelin", 78, "Valencia, Villarreal", ["coquelin"]],
      ["Etienne Capoue", 78, "Villarreal (2021\u20132024)", ["capoue"]],
      ["Eliaquim Mangala", 78, "Valencia (2016\u20132017 & 2019\u20132021)", ["mangala"]],
      ["Hatem Ben Arfa", 80, "Real Valladolid (2020)", ["ben arfa"]],
      ["Mathieu Flamini", 80, "Getafe (2018)", ["flamini"]],
      ["Julien Faubert", 82, "Real Madrid (2009 loan)", ["faubert"]],
      ["Fr\xE9d\xE9ric D\xE9hu", 84, "Barcelona (1999\u20132000)", ["dehu", "frederic dehu"]],
      ["Richard Dutruel", 84, "Celta Vigo, Barcelona, Alav\xE9s", ["dutruel"]],
      ["Philippe Christanval", 86, "Barcelona (2001\u20132003)", ["christanval"]],
      ["S\xE9bastien Squillaci", 86, "Sevilla (2008\u20132010)", ["squillaci"]],
      ["Julien Escud\xE9", 88, "Sevilla (2006\u20132012)", ["escude", "julien escude"]],
      ["Gr\xE9gory Coupet", 88, "Atl\xE9tico Madrid (2008\u20132009)", ["coupet"]],
      ["Aly Cissokho", 88, "Valencia (2012\u20132013)", ["cissokho"]],
      ["Florian Lejeune", 90, "Eibar, Alav\xE9s, Rayo Vallecano", ["lejeune"]],
      ["Beno\xEEt Tr\xE9moulinas", 90, "Sevilla (2014\u20132017)", ["tremoulinas"]],
      ["Florent Sinama-Pongolle", 92, "Recreativo, Atl\xE9tico, Zaragoza", ["sinama pongolle"]],
      ["Anthony R\xE9veill\xE8re", 92, "Valencia (2003 loan)", ["reveillere"]],
      ["Peter Luccin", 93, "Celta Vigo, Atl\xE9tico, Zaragoza", ["luccin"]],
      ["Cl\xE9ment Grenier", 94, "Mallorca (2022\u20132023)", ["grenier"]],
      ["Timoth\xE9e Kolodziejczak", 94, "Sevilla (2014\u20132017)", ["kolodziejczak"]],
      ["S\xE9bastien Corchia", 95, "Sevilla, Espanyol", ["corchia"]],
      ["St\xE9phane Dalmat", 96, "Racing Santander (2005\u20132006)", ["dalmat"]],
      ["Olivier Kapo", 96, "Levante (2006\u20132007)", ["kapo"]],
      ["Ludovic Butelle", 97, "Valencia, Valladolid", ["butelle"]],
      ["Alain Boghossian", 100, "Espanyol (2002\u20132003)", ["boghossian"]]
    ]
  },
  {
    id: "cur-rare-116",
    topic: "Premier League 100-Goal Club",
    prompt: "Name any player who has scored 100 or more Premier League goals.",
    criteria: "Official total of 100+ goals in the English Premier League (1992\u201393 through 2025\u201326).",
    hint: "All 35 verified members of the 100-goal club\u2014including Haaland\u2019s climb past 100 and classic 1990s/2000s finishers like Dion Dublin, Darren Bent, and Matt Le Tissier.",
    difficulty: 2,
    note: "Complete verified Premier League 100-goal club (35 players through 2025\u201326).",
    explanation: "Shearer, Kane, Rooney, and Salah sit in the tap-in zone, while Emile Heskey, Peter Crouch, Darren Bent, and 100-goal Southampton legend Matt Le Tissier claim the top rarity points.",
    acceptedAnswers: [
      ["Alan Shearer", 10, "260 PL goals (Blackburn, Newcastle)", ["shearer"]],
      ["Harry Kane", 12, "213 PL goals (Tottenham)", ["kane"]],
      ["Wayne Rooney", 14, "208 PL goals (Everton, Man Utd)", ["rooney"]],
      ["Mohamed Salah", 16, "186+ PL goals (Chelsea, Liverpool)", ["salah", "mo salah"]],
      ["Erling Haaland", 18, "100+ PL goals (Man City)", ["haaland"]],
      ["Sergio Ag\xFCero", 20, "184 PL goals (Man City)", ["aguero", "sergio aguero"]],
      ["Thierry Henry", 22, "175 PL goals (Arsenal)", ["henry"]],
      ["Frank Lampard", 24, "177 PL goals (West Ham, Chelsea, Man City)", ["lampard"]],
      ["Cristiano Ronaldo", 26, "103 PL goals (Man Utd)", ["cr7", "cristiano"]],
      ["Didier Drogba", 28, "104 PL goals (Chelsea)", ["drogba"]],
      ["Jamie Vardy", 32, "145 PL goals (Leicester)", ["vardy"]],
      ["Steven Gerrard", 34, "120 PL goals (Liverpool)", ["gerrard"]],
      ["Andy Cole", 38, "187 PL goals (Newcastle, Man Utd, Blackburn+)", ["andrew cole", "andy cole"]],
      ["Robin van Persie", 40, "144 PL goals (Arsenal, Man Utd)", ["van persie", "rvp"]],
      ["Robbie Fowler", 44, "163 PL goals (Liverpool, Leeds, Man City)", ["fowler"]],
      ["Michael Owen", 46, "150 PL goals (Liverpool, Newcastle, Man Utd, Stoke)"],
      ["Son Heung-min", 48, "127 PL goals (Tottenham)", ["son", "heung min son", "sonny"]],
      ["Raheem Sterling", 50, "123 PL goals (Liverpool, Man City, Chelsea)", ["sterling"]],
      ["Sadio Man\xE9", 54, "111 PL goals (Southampton, Liverpool)", ["mane", "sadio mane"]],
      ["Ian Wright", 56, "113 PL goals (Arsenal, West Ham)", ["wright"]],
      ["Ryan Giggs", 58, "109 PL goals (Man Utd)", ["giggs"]],
      ["Paul Scholes", 60, "107 PL goals (Man Utd)", ["scholes"]],
      ["Romelu Lukaku", 62, "121 PL goals (West Brom, Everton, Man Utd, Chelsea)", ["lukaku"]],
      ["Jermain Defoe", 64, "162 PL goals (West Ham, Tottenham, Portsmouth, Sunderland+)", ["defoe"]],
      ["Nicolas Anelka", 66, "125 PL goals (Arsenal, Liverpool, Man City, Bolton, Chelsea+)", ["anelka"]],
      ["Teddy Sheringham", 70, "146 PL goals (Forest, Tottenham, Man Utd, Portsmouth+)", ["sheringham"]],
      ["Peter Crouch", 72, "108 PL goals (Villa, Southampton, Liverpool, Tottenham, Stoke+)", ["crouch"]],
      ["Robbie Keane", 76, "126 PL goals (Coventry, Leeds, Tottenham, Liverpool, West Ham+)", ["robbie keane"]],
      ["Dwight Yorke", 80, "123 PL goals (Aston Villa, Man Utd, Blackburn, Birmingham+)", ["yorke"]],
      ["Jimmy Floyd Hasselbaink", 82, "127 PL goals (Leeds, Chelsea, Middlesbrough, Charlton)", ["hasselbaink"]],
      ["Les Ferdinand", 86, "149 PL goals (QPR, Newcastle, Tottenham, West Ham, Leicester+)", ["les ferdinand"]],
      ["Emile Heskey", 88, "110 PL goals (Leicester, Liverpool, Birmingham, Wigan, Villa)", ["heskey"]],
      ["Darren Bent", 92, "106 PL goals (Ipswich, Charlton, Tottenham, Sunderland, Villa+)", ["bent"]],
      ["Dion Dublin", 96, "111 PL goals (Man Utd, Coventry, Aston Villa)", ["dublin"]],
      ["Matt Le Tissier", 100, "100 PL goals (Southampton)", ["le tissier", "matthew le tissier"]]
    ]
  },
  {
    id: "cur-rare-117",
    topic: "Man City PL Title Winners",
    prompt: "Name any player who has won the Premier League title with Manchester City (2012\u20132026).",
    criteria: "Verified Premier League title-winning squad member with Manchester City (minimum 5+ league appearances in a title season: 2012, 2014, 2018, 2019, 2021, 2022, 2023, or 2024).",
    hint: "Think across Mancini\u2019s 2012 pioneers, Pellegrini\u2019s 2014 squad, and Guardiola\u2019s six champions\u2014including deep-cut medal winners like Stefan Savi\u0107, Jack Rodwell, Costel Pantilimon, and Matija Nastasi\u0107.",
    difficulty: 2,
    note: "Verified 5+ PL appearance title winners across Man City\u2019s 8 Premier League crowns (2012\u20132024).",
    explanation: "Ag\xFCero, De Bruyne, Haaland, and David Silva headline the list, while early-era winners like Javi Garc\xEDa, Matija Nastasi\u0107, Costel Pantilimon, Stefan Savi\u0107, and Jack Rodwell unlock elite rarity scores.",
    acceptedAnswers: [
      ["Sergio Ag\xFCero", 10, "5 titles (2012\u20132021)", ["aguero", "sergio aguero"]],
      ["Kevin De Bruyne", 12, "6 titles (2018\u20132024)", ["kdb", "de bruyne"]],
      ["Erling Haaland", 14, "2 titles (2023, 2024)", ["haaland"]],
      ["David Silva", 16, "4 titles (2012\u20132019)", ["david silva"]],
      ["Vincent Kompany", 18, "4 titles (2012\u20132019)", ["kompany"]],
      ["Yaya Tour\xE9", 20, "3 titles (2012, 2014, 2018)", ["yaya toure", "toure"]],
      ["Phil Foden", 22, "6 titles (2018\u20132024)", ["foden"]],
      ["Bernardo Silva", 24, "6 titles (2018\u20132024)", ["bernardo"]],
      ["Ederson", 26, "6 titles (2018\u20132024)"],
      ["Rodri", 26, "4 titles (2021\u20132024)"],
      ["Fernandinho", 28, "5 titles (2014\u20132022)"],
      ["\u0130lkay G\xFCndo\u011Fan", 30, "5 titles (2018\u20132023)", ["gundogan", "ilkay gundogan"]],
      ["Kyle Walker", 32, "6 titles (2018\u20132024)", ["walker"]],
      ["John Stones", 34, "6 titles (2018\u20132024)", ["stones"]],
      ["R\xFAben Dias", 36, "4 titles (2021\u20132024)", ["ruben dias", "dias"]],
      ["Raheem Sterling", 36, "4 titles (2018\u20132022)", ["sterling"]],
      ["Riyad Mahrez", 38, "4 titles (2019\u20132023)", ["mahrez"]],
      ["Jack Grealish", 40, "3 titles (2022\u20132024)", ["grealish"]],
      ["Gabriel Jesus", 42, "4 titles (2018\u20132022)", ["jesus"]],
      ["Joe Hart", 44, "2 titles (2012, 2014)", ["hart"]],
      ["Carlos T\xE9vez", 46, "2012", ["tevez", "carlos tevez"]],
      ["Mario Balotelli", 48, "2012", ["balotelli"]],
      ["Leroy San\xE9", 50, "2 titles (2018, 2019)", ["sane", "leroy sane"]],
      ["Jo\xE3o Cancelo", 52, "3 titles (2021\u20132023)", ["cancelo", "joao cancelo"]],
      ["Aymeric Laporte", 52, "5 titles (2018\u20132023)", ["laporte"]],
      ["Nathan Ak\xE9", 54, "4 titles (2021\u20132024)", ["ake", "nathan ake"]],
      ["Manuel Akanji", 54, "2 titles (2023, 2024)", ["akanji"]],
      ["Jo\u0161ko Gvardiol", 56, "2024", ["gvardiol", "josko gvardiol"]],
      ["J\xE9r\xE9my Doku", 56, "2024", ["doku", "jeremy doku"]],
      ["Juli\xE1n \xC1lvarez", 58, "2 titles (2023, 2024)", ["julian alvarez", "alvarez"]],
      ["Mateo Kova\u010Di\u0107", 58, "2024", ["kovacic", "mateo kovacic"]],
      ["Matheus Nunes", 60, "2024", ["matheus nunes"]],
      ["Cole Palmer", 60, "2023 (14 PL apps)", ["palmer"]],
      ["Rico Lewis", 62, "2 titles (2023, 2024)", ["rico lewis"]],
      ["Edin D\u017Eeko", 62, "2 titles (2012, 2014)", ["dzeko", "edin dzeko"]],
      ["Pablo Zabaleta", 64, "2 titles (2012, 2014)", ["zabaleta"]],
      ["Samir Nasri", 64, "2 titles (2012, 2014)", ["nasri"]],
      ["James Milner", 66, "2 titles (2012, 2014)", ["milner"]],
      ["Oleksandr Zinchenko", 68, "4 titles (2018\u20132022)", ["zinchenko"]],
      ["Nicol\xE1s Otamendi", 68, "2 titles (2018, 2019)", ["otamendi"]],
      ["Ferran Torres", 70, "2021", ["ferran torres"]],
      ["Benjamin Mendy", 70, "3 titles (2018, 2019, 2021)", ["benjamin mendy"]],
      ["Gareth Barry", 72, "2012", ["barry"]],
      ["Aleksandar Kolarov", 72, "2 titles (2012, 2014)", ["kolarov"]],
      ["Ga\xEBl Clichy", 74, "2 titles (2012, 2014)", ["clichy", "gael clichy"]],
      ["Joleon Lescott", 74, "2 titles (2012, 2014)", ["lescott"]],
      ["Micah Richards", 76, "2012", ["richards"]],
      ["Nigel de Jong", 76, "2012", ["de jong"]],
      ["Kolo Tour\xE9", 78, "2012", ["kolo toure"]],
      ["Fabian Delph", 78, "2 titles (2018, 2019)", ["delph"]],
      ["Danilo", 80, "2 titles (2018, 2019)"],
      ["Jes\xFAs Navas", 80, "2014", ["jesus navas"]],
      ["\xC1lvaro Negredo", 82, "2014", ["negredo", "alvaro negredo"]],
      ["Mart\xEDn Demichelis", 82, "2014", ["demichelis"]],
      ["Brahim D\xEDaz", 84, "2018 (5 PL apps)", ["brahim diaz"]],
      ["Oscar Bobb", 84, "2024 (14 PL apps)", ["bobb"]],
      ["Stefan Ortega", 86, "2024 (9 PL apps)", ["ortega"]],
      ["Kalvin Phillips", 86, "2023 (12 PL apps)", ["kalvin phillips"]],
      ["Sergio G\xF3mez", 88, "2023 (12 PL apps)", ["sergio gomez"]],
      ["Adam Johnson", 88, "2012", ["adam johnson"]],
      ["Stevan Joveti\u0107", 90, "2014", ["jovetic", "stevan jovetic"]],
      ["Eric Garc\xEDa", 90, "2021", ["eric garcia"]],
      ["Eliaquim Mangala", 92, "2018 (9 PL apps)", ["mangala"]],
      ["Javi Garc\xEDa", 94, "2014 (29 PL apps)", ["javi garcia"]],
      ["Matija Nastasi\u0107", 95, "2014 (13 PL apps)", ["nastasic", "matija nastasic"]],
      ["Costel Pantilimon", 96, "2014 (7 PL apps)", ["pantilimon"]],
      ["Stefan Savi\u0107", 97, "2012 (11 PL apps)", ["savic", "stefan savic"]],
      ["Jack Rodwell", 100, "2014 (5 PL apps)", ["rodwell"]]
    ]
  },
  {
    id: "cur-rare-118",
    topic: "UCL Group & League Phase Clubs",
    prompt: "Name any club that has played in the UEFA Champions League group stage / league phase (2010\u20132026).",
    criteria: "Appeared in the main UCL group stage or league phase proper in any season from 2010\u201311 through 2025\u201326.",
    hint: "Go past Real Madrid, Bayern, and Man City to rare qualifiers like Sheriff Tiraspol, FC Astana, O\u021Belul Gala\u021Bi, Bursaspor, Nordsj\xE6lland, and Stade Brestois.",
    difficulty: 1,
    note: "Verified UCL group-stage / league-phase participants from 2010\u201311 through 2025\u201326.",
    explanation: "European giants sit under 25m, while one-off qualifiers such as Sheriff Tiraspol (2021\u201322), FC Astana (2015\u201316), Nordsj\xE6lland (2012\u201313), and O\u021Belul Gala\u021Bi (2011\u201312) carry elite points.",
    acceptedAnswers: [
      ["Real Madrid", 10, "Spain"],
      ["Barcelona", 12, "Spain", ["fc barcelona", "barca"]],
      ["Bayern Munich", 14, "Germany", ["bayern", "fc bayern"]],
      ["Manchester City", 16, "England", ["man city"]],
      ["Paris Saint-Germain", 16, "France", ["psg", "paris sg"]],
      ["Liverpool", 18, "England"],
      ["Chelsea", 18, "England"],
      ["Arsenal", 20, "England"],
      ["Manchester United", 20, "England", ["man utd", "man united"]],
      ["Juventus", 22, "Italy", ["juve"]],
      ["Inter Milan", 22, "Italy", ["inter", "internazionale"]],
      ["AC Milan", 24, "Italy", ["milan"]],
      ["Borussia Dortmund", 24, "Germany", ["dortmund", "bvb"]],
      ["Atl\xE9tico Madrid", 26, "Spain", ["atletico", "atleti"]],
      ["Tottenham Hotspur", 28, "England", ["tottenham", "spurs"]],
      ["Napoli", 30, "Italy"],
      ["Benfica", 32, "Portugal"],
      ["Porto", 32, "Portugal", ["fc porto"]],
      ["Ajax", 34, "Netherlands"],
      ["Sevilla", 36, "Spain"],
      ["RB Leipzig", 38, "Germany", ["leipzig"]],
      ["Bayer Leverkusen", 38, "Germany", ["leverkusen"]],
      ["AS Roma", 40, "Italy", ["roma"]],
      ["Atalanta", 42, "Italy"],
      ["Valencia", 44, "Spain"],
      ["Villarreal", 44, "Spain"],
      ["Sporting CP", 46, "Portugal", ["sporting", "sporting lisbon"]],
      ["PSV Eindhoven", 46, "Netherlands", ["psv"]],
      ["Feyenoord", 48, "Netherlands"],
      ["AS Monaco", 48, "France", ["monaco"]],
      ["Olympique Lyonnais", 50, "France", ["lyon", "ol"]],
      ["Olympique de Marseille", 50, "France", ["marseille", "om"]],
      ["Newcastle United", 52, "England", ["newcastle"]],
      ["Aston Villa", 52, "England", ["villa"]],
      ["Leicester City", 54, "England", ["leicester"]],
      ["Lazio", 54, "Italy"],
      ["Real Sociedad", 56, "Spain", ["la real"]],
      ["Athletic Club", 56, "Spain", ["athletic bilbao"]],
      ["Lille", 58, "France", ["losc"]],
      ["Celtic", 58, "Scotland"],
      ["Rangers", 60, "Scotland"],
      ["Galatasaray", 60, "Turkey"],
      ["Club Brugge", 62, "Belgium"],
      ["Shakhtar Donetsk", 62, "Ukraine", ["shakhtar"]],
      ["Dynamo Kyiv", 64, "Ukraine"],
      ["Olympiacos", 64, "Greece"],
      ["Red Bull Salzburg", 64, "Austria", ["salzburg"]],
      ["Schalke 04", 66, "Germany", ["schalke"]],
      ["Eintracht Frankfurt", 66, "Germany", ["frankfurt"]],
      ["VfB Stuttgart", 68, "Germany", ["stuttgart"]],
      ["Borussia M\xF6nchengladbach", 68, "Germany", ["gladbach", "monchengladbach"]],
      ["VfL Wolfsburg", 70, "Germany", ["wolfsburg"]],
      ["Union Berlin", 72, "Germany (2023\u201324)"],
      ["Girona", 72, "Spain (2024\u201325)"],
      ["Bologna", 72, "Italy (2024\u201325)"],
      ["Stade Brestois", 74, "France (2024\u201325)", ["brest"]],
      ["RC Lens", 74, "France (2023\u201324)", ["lens"]],
      ["Stade Rennais", 74, "France (2020\u201321)", ["rennes"]],
      ["M\xE1laga", 76, "Spain (2012\u201313)", ["malaga"]],
      ["Werder Bremen", 76, "Germany (2010\u201311)", ["werder"]],
      ["TSG Hoffenheim", 76, "Germany (2018\u201319)", ["hoffenheim"]],
      ["SC Braga", 78, "Portugal", ["braga"]],
      ["Anderlecht", 78, "Belgium"],
      ["Zenit Saint Petersburg", 78, "Russia", ["zenit"]],
      ["CSKA Moscow", 80, "Russia", ["cska"]],
      ["Spartak Moscow", 80, "Russia", ["spartak"]],
      ["Be\u015Fikta\u015F", 80, "Turkey", ["besiktas"]],
      ["FC Basel", 80, "Switzerland", ["basel"]],
      ["Young Boys", 82, "Switzerland"],
      ["FC Copenhagen", 82, "Denmark", ["copenhagen", "fck"]],
      ["Dinamo Zagreb", 82, "Croatia"],
      ["Red Star Belgrade", 82, "Serbia", ["crvena zvezda", "red star"]],
      ["Montpellier", 84, "France (2012\u201313)"],
      ["AJ Auxerre", 84, "France (2010\u201311)", ["auxerre"]],
      ["FC Twente", 84, "Netherlands (2010\u201311)", ["twente"]],
      ["KRC Genk", 84, "Belgium", ["genk"]],
      ["KAA Gent", 86, "Belgium (2015\u201316)", ["gent"]],
      ["Royal Antwerp", 86, "Belgium (2023\u201324)", ["antwerp"]],
      ["Panathinaikos", 86, "Greece (2010\u201311)"],
      ["AEK Athens", 86, "Greece (2018\u201319)", ["aek"]],
      ["Lokomotiv Moscow", 88, "Russia"],
      ["Krasnodar", 88, "Russia (2020\u201321)"],
      ["FC Rostov", 88, "Russia (2016\u201317)", ["rostov"]],
      ["Rubin Kazan", 88, "Russia (2010\u201311)"],
      ["Sturm Graz", 90, "Austria (2024\u201325)"],
      ["Austria Wien", 90, "Austria (2013\u201314)"],
      ["Malm\xF6 FF", 90, "Sweden", ["malmo"]],
      ["Viktoria Plze\u0148", 90, "Czechia", ["plzen"]],
      ["Slavia Prague", 91, "Czechia"],
      ["Sparta Prague", 91, "Czechia (2024\u201325)"],
      ["Slovan Bratislava", 92, "Slovakia (2024\u201325)"],
      ["Legia Warsaw", 92, "Poland (2016\u201317)"],
      ["Ludogorets Razgrad", 92, "Bulgaria", ["ludogorets"]],
      ["Qaraba\u011F", 93, "Azerbaijan (2017\u201318)", ["qarabag"]],
      ["APOEL", 93, "Cyprus", ["apoel nicosia"]],
      ["BATE Borisov", 94, "Belarus", ["bate"]],
      ["Ferencv\xE1ros", 94, "Hungary (2020\u201321)", ["ferencvaros"]],
      ["FCSB", 94, "Romania (2013\u201314)", ["steaua bucharest", "steaua"]],
      ["CFR Cluj", 95, "Romania (2010\u201311, 2012\u201313)"],
      ["\u0130stanbul Ba\u015Fak\u015Fehir", 95, "Turkey (2020\u201321)", ["basaksehir"]],
      ["Bursaspor", 95, "Turkey (2010\u201311)"],
      ["Partizan", 96, "Serbia (2010\u201311)", ["partizan belgrade"]],
      ["NK Maribor", 96, "Slovenia", ["maribor"]],
      ["FC Midtjylland", 96, "Denmark (2020\u201321)", ["midtjylland"]],
      ["Maccabi Tel Aviv", 96, "Israel (2015\u201316)"],
      ["Maccabi Haifa", 97, "Israel (2022\u201323)"],
      ["Hapoel Tel Aviv", 97, "Israel (2010\u201311)"],
      ["Sheriff Tiraspol", 97, "Moldova (2021\u201322)", ["sheriff"]],
      ["FC Astana", 97, "Kazakhstan (2015\u201316)", ["astana"]],
      ["FC Nordsj\xE6lland", 98, "Denmark (2012\u201313)", ["nordsjaelland"]],
      ["O\u021Belul Gala\u021Bi", 100, "Romania (2011\u201312)", ["otelul galati", "otelul"]]
    ]
  },
  {
    id: "cur-rare-119",
    topic: "Argentines in Serie A",
    prompt: "Name any Argentine player who has played in Serie A.",
    criteria: "Argentine player with at least one official appearance in Italy\u2019s Serie A.",
    hint: "Inter, Napoli, Roma, Fiorentina, and Juventus have rich Argentine traditions\u2014dig deep for Catania, Palermo, Genoa, and Chievo cult heroes like Nicol\xE1s Spolli, Sergio Almir\xF3n, and Mariano And\xFAjar.",
    difficulty: 1,
    note: "Verified official Serie A appearances (excludes Italy-capped oriundi such as Mauro Camoranesi, Daniel Osvaldo, Gabriel Paletta, and Mateo Retegui).",
    explanation: "Maradona, Batistuta, Zanetti, Lautaro, and Dybala open the range; Julio Cruz, Germ\xE1n Denis, Sergio Almir\xF3n, and Nicol\xE1s Spolli claim top rarity points.",
    acceptedAnswers: [
      ["Diego Maradona", 10, "Napoli (1984\u20131991)", ["maradona"]],
      ["Gabriel Batistuta", 12, "Fiorentina, Roma, Inter", ["batistuta", "batigol"]],
      ["Lautaro Mart\xEDnez", 14, "Inter Milan (2018\u2013present)", ["lautaro", "lautaro martinez"]],
      ["Paulo Dybala", 16, "Palermo, Juventus, Roma", ["dybala"]],
      ["Javier Zanetti", 18, "Inter Milan (1995\u20132014)", ["zanetti"]],
      ["Gonzalo Higua\xEDn", 20, "Napoli, Juventus, AC Milan", ["higuain", "gonzalo higuain"]],
      ["Hern\xE1n Crespo", 22, "Parma, Lazio, Inter, Milan, Genoa", ["crespo", "hernan crespo"]],
      ["\xC1ngel Di Mar\xEDa", 24, "Juventus (2022\u20132023)", ["di maria", "angel di maria"]],
      ["Carlos T\xE9vez", 26, "Juventus (2013\u20132015)", ["tevez", "carlos tevez"]],
      ["Mauro Icardi", 28, "Sampdoria, Inter Milan", ["icardi"]],
      ["Diego Milito", 32, "Genoa, Inter Milan", ["milito", "diego milito"]],
      ["Esteban Cambiasso", 34, "Inter Milan (2004\u20132014)", ["cambiasso"]],
      ["Walter Samuel", 36, "AS Roma, Inter Milan", ["walter samuel"]],
      ["Juan Sebasti\xE1n Ver\xF3n", 38, "Sampdoria, Parma, Lazio, Inter", ["veron", "juan sebastian veron"]],
      ["Papu G\xF3mez", 40, "Catania, Atalanta, Monza", ["alejandro gomez", "papu gomez"]],
      ["Leandro Paredes", 42, "Chievo, Roma, Empoli, Juventus", ["paredes"]],
      ["Rodrigo De Paul", 44, "Udinese (2016\u20132021)", ["de paul"]],
      ["Ezequiel Lavezzi", 46, "Napoli (2007\u20132012)", ["lavezzi"]],
      ["Diego Simeone", 48, "Pisa, Inter, Lazio", ["simeone", "cholo"]],
      ["Fernando Redondo", 50, "AC Milan (2000\u20132004)", ["redondo"]],
      ["Claudio Caniggia", 52, "Verona, Atalanta, Roma", ["caniggia"]],
      ["Daniel Passarella", 54, "Fiorentina, Inter", ["passarella"]],
      ["Roberto Ayala", 56, "Napoli, AC Milan", ["ayala"]],
      ["Nicol\xE1s Gonz\xE1lez", 56, "Fiorentina, Juventus", ["nicolas gonzalez", "nico gonzalez"]],
      ["Giovanni Simeone", 58, "Genoa, Fiorentina, Cagliari, Verona, Napoli", ["cholito"]],
      ["Joaqu\xEDn Correa", 58, "Sampdoria, Lazio, Inter", ["tucu correa", "joaquin correa"]],
      ["Rodrigo Palacio", 60, "Genoa, Inter, Bologna", ["palacio"]],
      ["Julio Cruz", 62, "Bologna, Inter, Lazio", ["julio cruz"]],
      ["Javier Pastore", 64, "Palermo, Roma", ["pastore"]],
      ["Erik Lamela", 64, "AS Roma (2011\u20132013)", ["lamela"]],
      ["\xC9ver Banega", 66, "Inter Milan (2016\u20132017)", ["banega"]],
      ["Lucas Biglia", 66, "Lazio, AC Milan", ["biglia"]],
      ["Santiago Solari", 68, "Inter Milan (2005\u20132008)", ["solari"]],
      ["Mat\xEDas Almeyda", 68, "Lazio, Parma, Inter, Brescia", ["almeyda"]],
      ["Abel Balbo", 70, "Udinese, Roma, Parma, Fiorentina", ["balbo"]],
      ["Roberto Sensini", 70, "Udinese, Parma, Lazio", ["sensini"]],
      ["Nicol\xE1s Burdisso", 72, "Inter, Roma, Genoa, Torino", ["burdisso"]],
      ["Juan Pablo Sor\xEDn", 72, "Juventus, Lazio", ["sorin", "juan pablo sorin"]],
      ["Kily Gonz\xE1lez", 74, "Inter Milan (2003\u20132006)", ["kily gonzalez"]],
      ["Mauro Z\xE1rate", 74, "Lazio, Inter, Fiorentina", ["zarate", "mauro zarate"]],
      ["Germ\xE1n Denis", 76, "Napoli, Udinese, Atalanta", ["german denis"]],
      ["Maxi L\xF3pez", 76, "Catania, Milan, Sampdoria, Chievo, Torino, Udinese", ["maxi lopez"]],
      ["Nahuel Molina", 76, "Udinese (2020\u20132022)", ["molina"]],
      ["Cristian Romero", 76, "Genoa, Atalanta", ["cuti romero", "cristian romero"]],
      ["Valent\xEDn Castellanos", 78, "Lazio (2023\u2013present)", ["taty castellanos", "castellanos"]],
      ["Lucas Beltr\xE1n", 78, "Fiorentina (2023\u2013present)", ["beltran"]],
      ["Mat\xEDas Soul\xE9", 78, "Juventus, Frosinone, Roma", ["soule", "matias soule"]],
      ["Sergio Romero", 80, "Sampdoria, Venezia", ["sergio romero"]],
      ["Juan Musso", 80, "Udinese, Atalanta", ["musso"]],
      ["Diego Perotti", 82, "Genoa, Roma", ["perotti"]],
      ["Lucas Ocampos", 82, "Genoa, AC Milan", ["ocampos"]],
      ["Roberto Pereyra", 82, "Udinese, Juventus", ["tucu pereyra", "roberto pereyra"]],
      ["Federico Fazio", 84, "AS Roma, Salernitana", ["fazio"]],
      ["Gonzalo Rodr\xEDguez", 84, "Fiorentina (2012\u20132017)", ["gonzalo rodriguez"]],
      ["Germ\xE1n Pezzella", 84, "Fiorentina (2017\u20132021)", ["pezzella"]],
      ["Lucas Mart\xEDnez Quarta", 84, "Fiorentina (2020\u20132025)", ["martinez quarta"]],
      ["Ram\xF3n D\xEDaz", 86, "Napoli, Avellino, Fiorentina, Inter", ["ramon diaz"]],
      ["Jos\xE9 Chamot", 86, "Pisa, Lazio, AC Milan", ["chamot"]],
      ["Hugo Campagnaro", 88, "Piacenza, Sampdoria, Napoli, Inter", ["campagnaro"]],
      ["Cristian Ansaldi", 88, "Genoa, Inter, Torino", ["ansaldi"]],
      ["Ricky \xC1lvarez", 90, "Inter Milan, Sampdoria", ["ricky alvarez"]],
      ["Franco V\xE1zquez", 90, "Palermo, Parma, Cremonese", ["franco vazquez"]],
      ["Nehu\xE9n P\xE9rez", 90, "Udinese (2021\u20132024)", ["nehuen perez"]],
      ["Ignacio Pussetto", 92, "Udinese, Sampdoria", ["pussetto"]],
      ["Cristian Ledesma", 92, "Lecce, Lazio", ["ledesma"]],
      ["Facundo Roncaglia", 94, "Fiorentina, Genoa", ["roncaglia"]],
      ["Mat\xEDas Silvestre", 94, "Catania, Palermo, Inter, Milan, Sampdoria, Empoli", ["silvestre"]],
      ["Mariano And\xFAjar", 95, "Palermo, Catania, Napoli", ["andujar"]],
      ["Ezequiel Mu\xF1oz", 96, "Palermo, Sampdoria, Genoa", ["ezequiel munoz"]],
      ["Nicol\xE1s Spolli", 97, "Catania, Roma, Carpi, Chievo, Genoa, Crotone", ["spolli"]],
      ["Sergio Almir\xF3n", 100, "Udinese, Empoli, Juventus, Fiorentina, Bari, Catania", ["almiron", "sergio almiron"]]
    ]
  },
  {
    id: "cur-rare-120",
    topic: "Bayern Munich Bundesliga (2000\u20132026)",
    prompt: "Name any player who has played for Bayern Munich in the Bundesliga (2000\u20132026).",
    criteria: "Made at least one official Bundesliga appearance for FC Bayern Munich from 2000\u201301 through 2026\u201327.",
    hint: "Beyond Lewandowski, Robben, Rib\xE9ry, and Kane, deep cuts like Jan Kirchhoff, Breno, Edson Braafheid, Landon Donovan, Serdar Tasci, and Alexander Baumjohann score massive distance.",
    difficulty: 1,
    note: "Verified official Bundesliga appearances for Bayern Munich (excludes 0-app squad members such as Fiete Arp and Julian Green).",
    explanation: "Lewandowski, M\xFCller, Neuer, and Kane are easy taps; Edson Braafheid, Landon Donovan (2009 loan), Serdar Tasci, Sinan Kurt, and Jan Kirchhoff unlock the upper stratosphere.",
    acceptedAnswers: [
      ["Robert Lewandowski", 10, "2014\u20132022", ["lewandowski", "lewy"]],
      ["Thomas M\xFCller", 12, "2008\u20132025", ["thomas muller"]],
      ["Manuel Neuer", 14, "2011\u2013present", ["neuer"]],
      ["Harry Kane", 14, "2023\u2013present", ["kane"]],
      ["Arjen Robben", 16, "2009\u20132019", ["robben"]],
      ["Franck Rib\xE9ry", 18, "2007\u20132019", ["ribery", "franck ribery"]],
      ["Philipp Lahm", 20, "2005\u20132017", ["lahm"]],
      ["Bastian Schweinsteiger", 22, "2002\u20132015", ["schweinsteiger"]],
      ["Joshua Kimmich", 24, "2015\u2013present", ["kimmich"]],
      ["Jamal Musiala", 24, "2020\u2013present", ["musiala"]],
      ["Toni Kroos", 26, "2007\u20132014", ["kroos"]],
      ["Oliver Kahn", 26, "1994\u20132008", ["kahn"]],
      ["David Alaba", 28, "2010\u20132021", ["alaba"]],
      ["Alphonso Davies", 30, "2019\u2013present", ["davies"]],
      ["J\xE9r\xF4me Boateng", 32, "2011\u20132021", ["boateng", "jerome boateng"]],
      ["Mats Hummels", 34, "2007 & 2016\u20132019", ["hummels"]],
      ["Serge Gnabry", 36, "2018\u2013present", ["gnabry"]],
      ["Leroy San\xE9", 36, "2020\u20132025", ["sane", "leroy sane"]],
      ["Kingsley Coman", 38, "2015\u20132025", ["coman"]],
      ["Leon Goretzka", 38, "2018\u2013present", ["goretzka"]],
      ["Michael Ballack", 40, "2002\u20132006", ["ballack"]],
      ["Thiago Alc\xE2ntara", 42, "2013\u20132020", ["thiago", "thiago alcantara"]],
      ["Xabi Alonso", 42, "2014\u20132017"],
      ["Mario G\xF3mez", 44, "2009\u20132013", ["mario gomez"]],
      ["Miroslav Klose", 46, "2007\u20132011", ["klose"]],
      ["Michael Olise", 46, "2024\u2013present", ["olise"]],
      ["Dayot Upamecano", 48, "2021\u2013present", ["upamecano"]],
      ["Kim Min-jae", 48, "2023\u2013present", ["min jae kim"]],
      ["Luis D\xEDaz", 46, "2025\u2013present", ["luis diaz"]],
      ["Jonathan Tah", 48, "2025\u2013present", ["tah"]],
      ["Matthijs de Ligt", 50, "2022\u20132024", ["de ligt"]],
      ["Sadio Man\xE9", 50, "2022\u20132023", ["mane", "sadio mane"]],
      ["Arturo Vidal", 52, "2015\u20132018", ["vidal"]],
      ["James Rodr\xEDguez", 52, "2017\u20132019 loan", ["james rodriguez"]],
      ["Philippe Coutinho", 54, "2019\u20132020 loan", ["coutinho"]],
      ["Mario Mand\u017Euki\u0107", 54, "2012\u20132014", ["mandzukic"]],
      ["Javi Mart\xEDnez", 56, "2012\u20132021", ["javi martinez"]],
      ["Mario G\xF6tze", 56, "2013\u20132016", ["gotze", "mario gotze"]],
      ["Lukas Podolski", 58, "2006\u20132009", ["podolski"]],
      ["Luca Toni", 58, "2007\u20132009", ["luca toni"]],
      ["Roy Makaay", 60, "2003\u20132007", ["makaay"]],
      ["Giovane \xC9lber", 60, "1997\u20132003", ["elber", "giovane elber"]],
      ["Claudio Pizarro", 62, "2001\u20132007 & 2012\u20132015", ["pizarro"]],
      ["Niklas S\xFCle", 62, "2017\u20132022", ["sule", "niklas sule"]],
      ["Benjamin Pavard", 62, "2019\u20132023", ["pavard"]],
      ["Lucas Hernandez", 64, "2019\u20132023"],
      ["Jo\xE3o Cancelo", 64, "2023 loan", ["cancelo", "joao cancelo"]],
      ["Eric Dier", 64, "2024\u20132025", ["dier"]],
      ["Konrad Laimer", 66, "2023\u2013present", ["laimer"]],
      ["Rapha\xEBl Guerreiro", 66, "2023\u2013present", ["guerreiro"]],
      ["Aleksandar Pavlovi\u0107", 66, "2023\u2013present", ["pavlovic", "aleksandar pavlovic"]],
      ["Josip Stani\u0161i\u0107", 68, "2021\u2013present", ["stanisic"]],
      ["Yann Sommer", 68, "2023", ["sommer"]],
      ["Sven Ulreich", 68, "2015\u2013present", ["ulreich"]],
      ["Jo\xE3o Palhinha", 68, "2024\u20132025", ["palhinha"]],
      ["Stefan Effenberg", 70, "1998\u20132002", ["effenberg"]],
      ["L\xFAcio", 70, "2004\u20132009", ["lucio"]],
      ["Z\xE9 Roberto", 70, "2002\u20132009", ["ze roberto"]],
      ["Bixente Lizarazu", 72, "1997\u20132006", ["lizarazu"]],
      ["Willy Sagnol", 72, "2000\u20132009", ["sagnol"]],
      ["Hasan Salihamid\u017Ei\u0107", 72, "1998\u20132007", ["brazzo", "salihamidzic"]],
      ["Mehmet Scholl", 74, "1992\u20132007", ["scholl"]],
      ["Mart\xEDn Demichelis", 74, "2003\u20132010", ["demichelis"]],
      ["Ivan Peri\u0161i\u0107", 74, "2019\u20132020 loan", ["perisic"]],
      ["Douglas Costa", 76, "2015\u20132017 & 2020\u20132021", ["douglas costa"]],
      ["Corentin Tolisso", 76, "2017\u20132022", ["tolisso"]],
      ["Dante", 76, "2012\u20132015"],
      ["Rafinha", 78, "2011\u20132019"],
      ["Luiz Gustavo", 78, "2011\u20132013"],
      ["Xherdan Shaqiri", 78, "2012\u20132015", ["shaqiri"]],
      ["Ryan Gravenberch", 78, "2022\u20132023", ["gravenberch"]],
      ["Noussair Mazraoui", 78, "2022\u20132024", ["mazraoui"]],
      ["Mathys Tel", 80, "2022\u20132025", ["tel"]],
      ["Marcel Sabitzer", 80, "2021\u20132023", ["sabitzer"]],
      ["Renato Sanches", 80, "2016\u20132019", ["renato sanches"]],
      ["Owen Hargreaves", 82, "2000\u20132007", ["hargreaves"]],
      ["Mark van Bommel", 82, "2006\u20132011", ["van bommel"]],
      ["Holger Badstuber", 82, "2009\u20132016", ["badstuber"]],
      ["Juan Bernat", 82, "2014\u20132018", ["bernat"]],
      ["Mehdi Benatia", 84, "2014\u20132016", ["benatia"]],
      ["Anatoliy Tymoshchuk", 84, "2009\u20132013", ["tymoshchuk"]],
      ["Hamit Alt\u0131ntop", 84, "2007\u20132011", ["altintop", "hamit altintop"]],
      ["Sebastian Deisler", 86, "2002\u20132007", ["deisler"]],
      ["Roque Santa Cruz", 86, "1999\u20132007", ["santa cruz"]],
      ["Jens Jeremies", 86, "1998\u20132006", ["jeremies"]],
      ["Samuel Kuffour", 86, "1994\u20132005", ["kuffour"]],
      ["Sandro Wagner", 88, "2007 & 2018\u20132019", ["sandro wagner"]],
      ["Pepe Reina", 88, "2014\u20132015", ["pepe reina"]],
      ["Hans-J\xF6rg Butt", 88, "2008\u20132012", ["butt", "hans jorg butt"]],
      ["Tom Starke", 88, "2012\u20132017", ["starke"]],
      ["Michael Rensing", 90, "2003\u20132010", ["rensing"]],
      ["Diego Contento", 90, "2010\u20132014", ["contento"]],
      ["Sebastian Rode", 90, "2014\u20132016", ["rode"]],
      ["Sebastian Rudy", 90, "2017\u20132018", ["rudy"]],
      ["Danijel Pranji\u0107", 91, "2009\u20132012", ["pranjic"]],
      ["Bouna Sarr", 91, "2020\u20132024", ["bouna sarr"]],
      ["Daley Blind", 91, "2023", ["blind"]],
      ["\xC1lvaro Odriozola", 92, "2020 loan", ["odriozola", "alvaro odriozola"]],
      ["Bryan Zaragoza", 92, "2024", ["zaragoza"]],
      ["Marc Roca", 92, "2020\u20132022", ["marc roca"]],
      ["Sacha Boey", 92, "2024\u2013present", ["boey"]],
      ["Tanguy Nianzou", 93, "2020\u20132022", ["nianzou"]],
      ["Andreas Ottl", 93, "2005\u20132011", ["ottl"]],
      ["Christian Lell", 93, "2003\u20132010", ["lell"]],
      ["Nils Petersen", 93, "2011\u20132012", ["petersen"]],
      ["Jos\xE9 Sosa", 94, "2007\u20132010", ["jose sosa"]],
      ["Ali Karimi", 94, "2005\u20132007", ["karimi"]],
      ["Torsten Frings", 94, "2004\u20132005", ["frings"]],
      ["Robert Kova\u010D", 94, "2001\u20132005", ["robert kovac"]],
      ["Niko Kova\u010D", 94, "2001\u20132003", ["niko kovac"]],
      ["Carsten Jancker", 95, "1996\u20132002", ["jancker"]],
      ["Alexander Zickler", 95, "1993\u20132005", ["zickler"]],
      ["Thomas Linke", 95, "1998\u20132005", ["linke"]],
      ["Paulo S\xE9rgio", 95, "1999\u20132002", ["paulo sergio"]],
      ["Val\xE9rien Isma\xEBl", 95, "2005\u20132007", ["ismael"]],
      ["Breno", 96, "2008\u20132011"],
      ["Edson Braafheid", 96, "2009\u20132010", ["braafheid"]],
      ["Massimo Oddo", 96, "2008\u20132009 loan", ["oddo"]],
      ["Landon Donovan", 96, "2009 loan (6 BL apps)", ["donovan"]],
      ["Jan Schlaudraff", 96, "2007\u20132008", ["schlaudraff"]],
      ["Jan Kirchhoff", 97, "2013\u20132015", ["kirchhoff"]],
      ["Serdar Tasci", 97, "2016 loan", ["tasci"]],
      ["Takashi Usami", 97, "2011\u20132012", ["usami"]],
      ["Alexander Baumjohann", 97, "2009\u20132010", ["baumjohann"]],
      ["Vahid Hashemian", 97, "2004\u20132005", ["hashemian"]],
      ["Sinan Kurt", 100, "2015 (1 BL app)"]
    ]
  },
  {
    id: "cur-rare-121",
    topic: "Top 5 League Champions (Since 1990)",
    prompt: "Name any club that has won one of Europe's Top 5 leagues (Premier League, La Liga, Serie A, Bundesliga, Ligue 1) since 1990.",
    criteria: "Won the top-flight title in England, Spain, Italy, Germany, or France in any season from 1989\u201390 through 2025\u201326.",
    hint: "37 clubs have lifted a Top 5 crown since 1989\u201390\u2014from usual giants to shock champions like Blackburn Rovers, Leicester City, Deportivo La Coru\xF1a, Sampdoria, Kaiserslautern, Montpellier, and RC Lens.",
    difficulty: 1,
    note: "Complete verified list of all 37 clubs (1989\u201390 through 2025\u201326). Excludes Hellas Verona (1984\u201385).",
    explanation: "Real Madrid, Man City, Bayern, and PSG are quick openers, while Deportivo La Coru\xF1a (2000), VfL Wolfsburg (2009), Montpellier (2012), RC Lens (1998), and 1. FC Kaiserslautern (1991, 1998) soar past 85m.",
    acceptedAnswers: [
      ["Real Madrid", 10, "La Liga (multiple)", ["real"]],
      ["Barcelona", 12, "La Liga (multiple)", ["fc barcelona", "barca"]],
      ["Bayern Munich", 14, "Bundesliga (incl. 2025, 2026)", ["bayern", "fc bayern"]],
      ["Manchester City", 16, "Premier League (8 titles)", ["man city"]],
      ["Manchester United", 16, "Premier League (13 titles)", ["man utd", "man united"]],
      ["Liverpool", 18, "First Div / PL (1990, 2020, 2025)"],
      ["Arsenal", 18, "First Div / PL (incl. 2004, 2026)"],
      ["Chelsea", 20, "Premier League (5 titles)"],
      ["Paris Saint-Germain", 20, "Ligue 1 (incl. 2025, 2026)", ["psg", "paris sg"]],
      ["Juventus", 24, "Serie A (multiple)", ["juve"]],
      ["AC Milan", 26, "Serie A (incl. 2011, 2022)", ["milan"]],
      ["Inter Milan", 26, "Serie A (incl. 2024, 2026)", ["inter", "internazionale"]],
      ["Atl\xE9tico Madrid", 30, "La Liga (1996, 2014, 2021)", ["atletico", "atleti"]],
      ["Borussia Dortmund", 32, "Bundesliga (1995, 1996, 2002, 2011, 2012)", ["dortmund", "bvb"]],
      ["Napoli", 34, "Serie A (1990, 2023, 2025)"],
      ["Bayer Leverkusen", 36, "Bundesliga (2024 unbeaten)", ["leverkusen"]],
      ["Leicester City", 40, "Premier League (2016)", ["leicester"]],
      ["AS Monaco", 44, "Ligue 1 (1997, 2000, 2017)", ["monaco"]],
      ["Olympique Lyonnais", 46, "Ligue 1 (2002\u20132008)", ["lyon", "ol"]],
      ["AS Roma", 50, "Serie A (2001)", ["roma"]],
      ["Lazio", 54, "Serie A (2000)"],
      ["Valencia", 56, "La Liga (2002, 2004)"],
      ["Olympique de Marseille", 58, "Ligue 1 (1990, 1991, 1992)", ["marseille", "om"]],
      ["Lille OSC", 62, "Ligue 1 (2011, 2021)", ["lille", "losc"]],
      ["Blackburn Rovers", 66, "Premier League (1995)", ["blackburn"]],
      ["Leeds United", 70, "First Division (1992)", ["leeds"]],
      ["Werder Bremen", 74, "Bundesliga (1993, 2004)", ["werder"]],
      ["VfB Stuttgart", 76, "Bundesliga (1992, 2007)", ["stuttgart"]],
      ["VfL Wolfsburg", 80, "Bundesliga (2009)", ["wolfsburg"]],
      ["Girondins de Bordeaux", 82, "Ligue 1 (1999, 2009)", ["bordeaux"]],
      ["Deportivo La Coru\xF1a", 84, "La Liga (2000)", ["deportivo", "depor"]],
      ["Sampdoria", 86, "Serie A (1991)"],
      ["FC Nantes", 88, "Ligue 1 (1995, 2001)", ["nantes"]],
      ["Montpellier HSC", 90, "Ligue 1 (2012)", ["montpellier"]],
      ["RC Lens", 93, "Ligue 1 (1998)", ["lens"]],
      ["AJ Auxerre", 96, "Ligue 1 (1996)", ["auxerre"]],
      ["1. FC Kaiserslautern", 100, "Bundesliga (1991, 1998)", ["kaiserslautern"]]
    ]
  }
];

// src/data/rareCallBank.ts
var RARE_CALL_BANK_ENTRIES = [
  ...RARE_CALL_ENTRIES_PART_1,
  ...RARE_CALL_ENTRIES_PART_2,
  ...RARE_CALL_ENTRIES_PART_3
];
var RARE_CALL_BANK = RARE_CALL_BANK_ENTRIES.map(buildRareCallQuestion);

// src/data/trueFalseBank.ts
var EXTRA_TRUE_FALSE_BANK = [
  {
    id: "cur-tf-17",
    type: "true_false",
    topic: "World Cup Scoring",
    statement: "Miroslav Klose scored all 16 of his men\u2019s FIFA World Cup goals across four separate tournaments.",
    isTrue: true,
    explanation: "True! Klose scored 5 in 2002, 5 in 2006, 4 in 2010, and 2 in 2014 to finish with 16 World Cup goals."
  },
  {
    id: "cur-tf-18",
    type: "true_false",
    topic: "Premier League History",
    statement: "Manchester United have won more Premier League titles (since 1992) than all London clubs combined.",
    isTrue: true,
    explanation: "True! Manchester United have 13 Premier League titles; Chelsea (5) and Arsenal (4 including 2025\u201326) combine for 9."
  },
  {
    id: "cur-tf-19",
    type: "true_false",
    topic: "European Cup Lore",
    statement: "AC Milan have won more UEFA Champions League / European Cup titles than any other Italian club.",
    isTrue: true,
    explanation: "True! AC Milan lead Italy with 7 European Cups/Champions Leagues, ahead of Inter Milan (3) and Juventus (2)."
  },
  {
    id: "cur-tf-20",
    type: "true_false",
    topic: "Ballon d\u2019Or Firsts",
    statement: "Stanley Matthews won the inaugural Ballon d\u2019Or award in 1956 at the age of 41.",
    isTrue: true,
    explanation: "True! Blackpool and England winger Stanley Matthews won the very first Ballon d\u2019Or in 1956."
  },
  {
    id: "cur-tf-21",
    type: "true_false",
    topic: "Champions League Hat-Tricks",
    statement: "Cristiano Ronaldo scored at least one hat-trick in every UEFA Champions League campaign he played with Real Madrid.",
    isTrue: false,
    explanation: "Myth! Ronaldo scored seven Champions League hat-tricks for Real Madrid, but did not record one in every single season (for example, 2009\u201310 through 2011\u201312 and 2017\u201318)."
  },
  {
    id: "cur-tf-22",
    type: "true_false",
    topic: "English Domestic Cups",
    statement: "Arsenal hold the all-time record for the most men\u2019s FA Cup titles won.",
    isTrue: true,
    explanation: "True! Arsenal have lifted the FA Cup 14 times, ahead of Manchester United on 13."
  },
  {
    id: "cur-tf-23",
    type: "true_false",
    topic: "World Cup Hosts",
    statement: "Brazil is the only nation to have played in every single men\u2019s FIFA World Cup tournament since 1930.",
    isTrue: true,
    explanation: "True! Brazil have qualified for and competed in every edition of the men\u2019s FIFA World Cup."
  },
  {
    id: "cur-tf-24",
    type: "true_false",
    topic: "Premier League Numbers",
    statement: "Ryan Giggs scored in every single season of the Premier League from 1992\u201393 through 2012\u201313.",
    isTrue: true,
    explanation: "True! Giggs scored in 21 consecutive Premier League campaigns before retiring in 2014."
  },
  {
    id: "cur-tf-25",
    type: "true_false",
    topic: "World Cup Finals",
    statement: "The 1994 FIFA World Cup final between Brazil and Italy was the first final decided by a penalty shootout.",
    isTrue: true,
    explanation: "True! After a 0\u20130 draw after extra time at the Rose Bowl in Pasadena, Brazil prevailed 3\u20132 on penalties."
  },
  {
    id: "cur-tf-26",
    type: "true_false",
    topic: "Transfer History",
    statement: "Gareth Bale\u2019s 2013 move from Tottenham to Real Madrid was the first transfer in history to surpass \u20AC100 million.",
    isTrue: true,
    explanation: "True! Real Madrid paid around \u20AC100.8M to Tottenham in September 2013, breaking Cristiano Ronaldo\u2019s \u20AC94M record."
  },
  {
    id: "cur-tf-27",
    type: "true_false",
    topic: "European Championship",
    statement: "Spain are the only nation to have won back-to-back men\u2019s UEFA European Championships.",
    isTrue: true,
    explanation: "True! Spain lifted Euro 2008 and retained the trophy at Euro 2012 (and later won a record fourth Euro in 2024)."
  },
  {
    id: "cur-tf-28",
    type: "true_false",
    topic: "Bundesliga Lore",
    statement: "Robert Lewandowski scored five goals in nine minutes as a substitute for Bayern Munich against Wolfsburg in 2015.",
    isTrue: true,
    explanation: "True! Coming on at half-time, Lewandowski struck five times between the 51st and 60th minutes."
  },
  {
    id: "cur-tf-29",
    type: "true_false",
    topic: "Champions League Origins",
    statement: "Liverpool won the UEFA Champions League trophy during the 1990s.",
    isTrue: false,
    explanation: "Myth! Liverpool won four European Cups between 1977 and 1984, then waited 21 years until Istanbul 2005."
  },
  {
    id: "cur-tf-30",
    type: "true_false",
    topic: "Serie A Records",
    statement: "Gianluigi Buffon made more than 650 career appearances in Italy\u2019s Serie A.",
    isTrue: true,
    explanation: "True! Buffon set the all-time Serie A appearance record with 657 top-flight matches for Parma and Juventus."
  },
  {
    id: "cur-tf-31",
    type: "true_false",
    topic: "World Cup Discipline",
    statement: "Zinedine Zidane was sent off in both the 1998 and 2006 men\u2019s FIFA World Cup tournaments.",
    isTrue: true,
    explanation: "True! Zidane received a red card vs Saudi Arabia in 1998 and another in the 2006 final against Italy."
  },
  {
    id: "cur-tf-32",
    type: "true_false",
    topic: "Club Crossovers",
    statement: "Clarence Seedorf won the UEFA Champions League with three different clubs.",
    isTrue: true,
    explanation: "True! Seedorf lifted the trophy with Ajax (1995), Real Madrid (1998), and AC Milan (2003, 2007)."
  },
  {
    id: "cur-tf-33",
    type: "true_false",
    topic: "Premier League Golden Boot",
    statement: "Thierry Henry won more Premier League Golden Boot awards than Harry Kane.",
    isTrue: true,
    explanation: "True! Thierry Henry won four Premier League Golden Boots (2001\u201302, 2003\u201304, 2004\u201305, 2005\u201306), while Harry Kane won three."
  },
  {
    id: "cur-tf-34",
    type: "true_false",
    topic: "World Cup History",
    statement: "England reached the semi-finals of the FIFA World Cup in 1966, 1990, and 2018.",
    isTrue: true,
    explanation: "True! Those three tournaments represent England\u2019s three men\u2019s World Cup semi-final appearances."
  },
  {
    id: "cur-tf-35",
    type: "true_false",
    topic: "Champions League Records",
    statement: "Real Madrid defeated Juventus in the 2017 Champions League final in Cardiff by a 4\u20131 scoreline.",
    isTrue: true,
    explanation: "True! Cristiano Ronaldo scored twice as Real Madrid retained the trophy in Cardiff."
  },
  {
    id: "cur-tf-36",
    type: "true_false",
    topic: "Premier League Defences",
    statement: "Chelsea conceded just 15 goals across the entire 38-match 2004\u201305 Premier League season.",
    isTrue: true,
    explanation: "True! Jose Mourinho\u2019s first Chelsea title side set an all-time Premier League defensive record of 15 goals conceded."
  },
  {
    id: "cur-tf-37",
    type: "true_false",
    topic: "South American Football",
    statement: "Pel\xE9 played club football for a European club late in his career.",
    isTrue: false,
    explanation: "Myth! Pel\xE9 played exclusively for Santos in Brazil and New York Cosmos in the NASL, never signing for a European club."
  },
  {
    id: "cur-tf-38",
    type: "true_false",
    topic: "International Football",
    statement: "Lothar Matth\xE4us played in five different men\u2019s FIFA World Cup tournaments.",
    isTrue: true,
    explanation: "True! Matth\xE4us competed at 1982, 1986, 1990, 1994, and 1998\u2014the first outfield player to reach five World Cups."
  },
  {
    id: "cur-tf-39",
    type: "true_false",
    topic: "Champions League Finals",
    statement: "Bayern Munich have lost more Champions League / European Cup finals than they have won.",
    isTrue: false,
    explanation: "Myth! Bayern Munich have won 6 titles (1974, 1975, 1976, 2001, 2013, 2020) and lost 5 finals (1982, 1987, 1999, 2010, 2012)."
  },
  {
    id: "cur-tf-40",
    type: "true_false",
    topic: "Olympic Football",
    statement: "Lionel Messi won an Olympic gold medal with Argentina at the 2008 Beijing Games.",
    isTrue: true,
    explanation: "True! Messi assisted \xC1ngel Di Mar\xEDa\u2019s winner against Nigeria in the 2008 Olympic final."
  },
  {
    id: "cur-tf-41",
    type: "true_false",
    topic: "Scottish Football",
    statement: "Celtic\u2019s 1967 European Cup-winning starting XI were all born within 30 miles of Celtic Park.",
    isTrue: true,
    explanation: "True! Jock Stein\u2019s Lisbon Lions famously hailed from Glasgow and the surrounding towns within a 30-mile radius."
  },
  {
    id: "cur-tf-42",
    type: "true_false",
    topic: "World Cup Curiosities",
    statement: "France failed to score a single goal across three group matches at the 2002 FIFA World Cup.",
    isTrue: true,
    explanation: "True! Defending champions France lost to Senegal and Denmark and drew 0\u20130 with Uruguay without scoring."
  },
  {
    id: "cur-tf-43",
    type: "true_false",
    topic: "La Liga Records",
    statement: "Lionel Messi finished as Pichichi (La Liga top scorer) eight times during his Barcelona career.",
    isTrue: true,
    explanation: "True! Messi won eight Pichichi trophies, surpassing Telmo Zarra\u2019s long-standing mark of six."
  },
  {
    id: "cur-tf-44",
    type: "true_false",
    topic: "Ballon d\u2019Or Rules",
    statement: "Non-European players became eligible for the Ballon d\u2019Or for the first time in 1995.",
    isTrue: true,
    explanation: "True! Before 1995, the award was restricted to European players; Liberia\u2019s George Weah won immediately in 1995."
  },
  {
    id: "cur-tf-45",
    type: "true_false",
    topic: "UEFA Europa League",
    statement: "Sevilla won the UEFA Cup / Europa League seven times before any other club reached four titles.",
    isTrue: true,
    explanation: "True! Sevilla lifted the trophy in 2006, 2007, 2014, 2015, 2016, 2020, and 2023; Inter, Juventus, Liverpool, and Atl\xE9tico Madrid sit on 3."
  },
  {
    id: "cur-tf-46",
    type: "true_false",
    topic: "Premier League Red Cards",
    statement: "Duncan Ferguson and Patrick Vieira share the all-time Premier League record with 8 red cards each (alongside Richard Dunne).",
    isTrue: true,
    explanation: "True! Richard Dunne, Patrick Vieira, and Duncan Ferguson all were sent off eight times in the Premier League."
  },
  {
    id: "cur-tf-47",
    type: "true_false",
    topic: "World Cup Finalists",
    statement: "The Netherlands have reached three men\u2019s FIFA World Cup finals without ever winning the trophy.",
    isTrue: true,
    explanation: "True! Oranje finished runners-up in 1974, 1978, and 2010\u2014the most final appearances without a title."
  },
  {
    id: "cur-tf-48",
    type: "true_false",
    topic: "Italian League Titles",
    statement: "Inter Milan completed Italy\u2019s first-ever continental treble in 2010 under Jos\xE9 Mourinho.",
    isTrue: true,
    explanation: "True! Inter won Serie A, the Coppa Italia, and the UEFA Champions League in 2009\u201310."
  },
  {
    id: "cur-tf-49",
    type: "true_false",
    topic: "Champions League Goalkeepers",
    statement: "Iker Casillas was older than 25 when he won his first UEFA Champions League medal with Real Madrid.",
    isTrue: false,
    explanation: "Myth! Casillas won his first Champions League in 2000 aged just 19 years and 4 days against Valencia."
  },
  {
    id: "cur-tf-50",
    type: "true_false",
    topic: "Bundesliga Top Scorers",
    statement: "Gerd M\xFCller\u2019s single-season Bundesliga scoring record of 40 goals stood for nearly 50 years until 2021.",
    isTrue: true,
    explanation: "True! M\xFCller set 40 goals in 1971\u201372 before Robert Lewandowski scored 41 goals in 2020\u201321."
  },
  {
    id: "cur-tf-51",
    type: "true_false",
    topic: "Premier League Transfers",
    statement: "Alan Shearer\u2019s \xA315M transfer to Newcastle United in 1996 broke the world transfer fee record.",
    isTrue: true,
    explanation: "True! Newcastle signed Shearer from Blackburn Rovers for a world-record \xA315 million in July 1996."
  },
  {
    id: "cur-tf-52",
    type: "true_false",
    topic: "World Cup Knockouts",
    statement: "Morocco beat both Spain and Portugal in the knockout rounds of the 2022 FIFA World Cup.",
    isTrue: true,
    explanation: "True! Morocco eliminated Spain on penalties in the Round of 16 and defeated Portugal 1\u20130 in the quarter-finals."
  },
  {
    id: "cur-tf-53",
    type: "true_false",
    topic: "Managerial Longevity",
    statement: "Guy Roux managed French club Auxerre for more than 40 years across his legendary coaching spell.",
    isTrue: true,
    explanation: "True! Guy Roux took charge of AJ Auxerre in 1961 and led the club until 2005 (bar brief breaks)."
  },
  {
    id: "cur-tf-54",
    type: "true_false",
    topic: "Champions League Venues",
    statement: "Barcelona won the 1992 European Cup final at Wembley Stadium via a Ronald Koeman free-kick.",
    isTrue: true,
    explanation: "True! Koeman\u2019s extra-time strike against Sampdoria secured Barcelona\u2019s first European Cup in London."
  },
  {
    id: "cur-tf-55",
    type: "true_false",
    topic: "International Scorers",
    statement: "Ferenc Pusk\xE1s scored more official international goals for Spain than he did for Hungary.",
    isTrue: false,
    explanation: "Myth! Pusk\xE1s scored 84 goals in 85 caps for Hungary and failed to score in his 4 appearances for Spain."
  },
  {
    id: "cur-tf-56",
    type: "true_false",
    topic: "Premier League Promotion",
    statement: "Ipswich Town, Nottingham Forest, and Newcastle United all qualified for the UEFA Champions League / UEFA Cup immediately after promotion.",
    isTrue: false,
    explanation: "Myth! While Ipswich (2000\u201301) and Forest (1994\u201395) reached the UEFA Cup after promotion and Newcastle finished 3rd in 1993\u201394, none played Champions League football in the following season."
  },
  {
    id: "cur-tf-57",
    type: "true_false",
    topic: "World Cup Curiosities",
    statement: "Brazil\u2019s 1970 World Cup-winning squad had won the tournament only once before.",
    isTrue: false,
    explanation: "Myth! Brazil had already won two World Cups (1958 and 1962), making 1970 their third triumph."
  },
  {
    id: "cur-tf-58",
    type: "true_false",
    topic: "Ligue 1 History",
    statement: "Olympique Lyonnais won seven consecutive French Ligue 1 titles between 2002 and 2008.",
    isTrue: true,
    explanation: "True! Lyon dominated French football with seven straight league crowns from 2001\u201302 to 2007\u201308."
  },
  {
    id: "cur-tf-59",
    type: "true_false",
    topic: "Euro Records",
    statement: "Cristiano Ronaldo is the all-time leading men\u2019s goalscorer in UEFA European Championship finals history.",
    isTrue: true,
    explanation: "True! Ronaldo holds the men\u2019s Euro finals record with 14 goals across five tournaments."
  },
  {
    id: "cur-tf-60",
    type: "true_false",
    topic: "Champions League Trebles",
    statement: "Manchester City became the second English club to complete the continental treble in 2022\u201323.",
    isTrue: true,
    explanation: "True! City followed Manchester United (1998\u201399) by winning the Premier League, FA Cup, and Champions League."
  },
  {
    id: "cur-tf-61",
    type: "true_false",
    topic: "Ballon d\u2019Or Winners",
    statement: "Karim Benzema became the oldest Ballon d\u2019Or winner since Stanley Matthews when he won in 2022.",
    isTrue: true,
    explanation: "True! Benzema won the 2022 award at 34 years and 302 days, trailing only Matthews (41 in 1956)."
  },
  {
    id: "cur-tf-62",
    type: "true_false",
    topic: "Dutch Eredivisie",
    statement: "PSV Eindhoven won the European Cup in 1988 under manager Guus Hiddink.",
    isTrue: true,
    explanation: "True! PSV defeated Benfica on penalties in Stuttgart to seal an iconic 1987\u201388 European treble."
  },
  {
    id: "cur-tf-63",
    type: "true_false",
    topic: "Premier League Numbers",
    statement: "Peter Schmeichel scored a Premier League goal from open play for Aston Villa in 2001.",
    isTrue: true,
    explanation: "True! Schmeichel volleyed home against Everton in October 2001, becoming the first goalkeeper to score in the Premier League."
  },
  {
    id: "cur-tf-64",
    type: "true_false",
    topic: "World Cup Matches",
    statement: "Oleg Salenko scored five goals for Russia in a single World Cup match against Cameroon in 1994.",
    isTrue: true,
    explanation: "True! Salenko\u2019s five-goal haul in Russia\u2019s 6\u20131 win remains the single-match men\u2019s World Cup record."
  },
  {
    id: "cur-tf-65",
    type: "true_false",
    topic: "Stadium Lore",
    statement: "Wembley Stadium hosted more European Cup / Champions League finals than any other stadium.",
    isTrue: true,
    explanation: "True! Old and new Wembley combined have hosted eight finals (1963, 1968, 1971, 1978, 1992, 2011, 2013, 2024)."
  },
  {
    id: "cur-tf-66",
    type: "true_false",
    topic: "Copa Libertadores",
    statement: "Independiente of Argentina have won more Copa Libertadores titles than any other club.",
    isTrue: true,
    explanation: "True! Independiente lead the all-time roll of honour with 7 Copa Libertadores triumphs, one ahead of Boca Juniors (6)."
  },
  {
    id: "cur-tf-67",
    type: "true_false",
    topic: "Champions League History",
    statement: "Real Madrid won the first five editions of the European Cup consecutively from 1956 to 1960.",
    isTrue: true,
    explanation: "True! Alfredo Di St\xE9fano, Ferenc Pusk\xE1s, and Paco Gento powered Madrid to five straight European Cups."
  },
  {
    id: "cur-tf-68",
    type: "true_false",
    topic: "Premier League Captains",
    statement: "John Terry captained Chelsea to five separate Premier League titles.",
    isTrue: true,
    explanation: "True! Terry led Chelsea to league crowns in 2005, 2006, 2010, 2015, and 2017."
  },
  {
    id: "cur-tf-69",
    type: "true_false",
    topic: "World Cup Trivia",
    statement: "Uruguay won two Olympic gold medals before winning the 1930 FIFA World Cup.",
    isTrue: true,
    explanation: "True! Uruguay won Olympic football gold in 1924 (Paris) and 1928 (Amsterdam), inspiring the four stars on their crest."
  },
  {
    id: "cur-tf-70",
    type: "true_false",
    topic: "Spanish Football",
    statement: "Valencia won two consecutive La Liga titles under Rafael Ben\xEDtez in 2002 and 2004.",
    isTrue: false,
    explanation: "Myth! Real Madrid won La Liga in 2002\u201303 between Valencia\u2019s two titles in 2001\u201302 and 2003\u201304."
  },
  {
    id: "cur-tf-71",
    type: "true_false",
    topic: "Champions League Assists",
    statement: "James Milner holds the single-season UEFA Champions League assist record with nine assists in 2017\u201318.",
    isTrue: true,
    explanation: "True! Milner provided nine assists during Liverpool\u2019s run to the 2018 Kyiv final."
  },
  {
    id: "cur-tf-72",
    type: "true_false",
    topic: "Africa Cup of Nations",
    statement: "Egypt have won the Africa Cup of Nations more times than any other country.",
    isTrue: true,
    explanation: "True! Egypt lead AFCON history with seven titles, ahead of Cameroon (5) and Ghana (4)."
  },
  {
    id: "cur-tf-73",
    type: "true_false",
    topic: "World Cup Legends",
    statement: "Ronaldo Naz\xE1rio did not play a single minute during Brazil\u2019s 1994 World Cup triumph.",
    isTrue: true,
    explanation: "True! Aged 17 in USA 1994, Ronaldo was an unused squad member before bursting onto the stage in 1998 and 2002."
  },
  {
    id: "cur-tf-74",
    type: "true_false",
    topic: "Laws of the Game",
    statement: "Yellow and red cards were introduced into the FIFA World Cup for the first time at Mexico 1970.",
    isTrue: true,
    explanation: "True! Ken Aston proposed traffic-light style yellow and red cards ahead of the 1970 tournament."
  },
  {
    id: "cur-tf-75",
    type: "true_false",
    topic: "Premier League Numbers",
    statement: "Brad Friedel started over 300 consecutive Premier League matches without missing a single game.",
    isTrue: true,
    explanation: "True! American goalkeeper Brad Friedel played 310 straight Premier League matches across Blackburn, Aston Villa, and Tottenham."
  },
  {
    id: "cur-tf-76",
    type: "true_false",
    topic: "Champions League Records",
    statement: "No player has scored in three different UEFA Champions League finals.",
    isTrue: false,
    explanation: "Myth! Cristiano Ronaldo scored in 2008 (Man Utd) and in 2014 and 2017 (Real Madrid)."
  },
  {
    id: "cur-tf-77",
    type: "true_false",
    topic: "Italian Football",
    statement: "Sampdoria won their lone Serie A Scudetto in the 1990\u201391 season with Roberto Mancini and Gianluca Vialli.",
    isTrue: true,
    explanation: "True! Vujadin Bo\u0161kov\u2019s Sampdoria captured the 1991 Scudetto before reaching the 1992 European Cup final."
  },
  {
    id: "cur-tf-78",
    type: "true_false",
    topic: "World Cup Qualifiers",
    statement: "Italy failed to qualify for both the 2018 and 2022 FIFA World Cups despite winning Euro 2020 in between.",
    isTrue: true,
    explanation: "True! Italy lost play-offs to Sweden (2017) and North Macedonia (2022) around lifting Euro 2020 at Wembley."
  },
  {
    id: "cur-tf-79",
    type: "true_false",
    topic: "German Football",
    statement: "Hamburger SV were the only founding Bundesliga club never to be relegated until their drop in 2018.",
    isTrue: true,
    explanation: "True! Hamburg spent 55 unbroken seasons in the Bundesliga from 1963 until May 2018."
  },
  {
    id: "cur-tf-80",
    type: "true_false",
    topic: "Premier League Strikers",
    statement: "Kevin Phillips won the European Golden Shoe while playing for newly promoted Sunderland in 1999\u20132000.",
    isTrue: true,
    explanation: "True! Phillips scored 30 Premier League goals in 1999\u20132000, remaining the only Englishman to win the European Golden Shoe."
  },
  {
    id: "cur-tf-81",
    type: "true_false",
    topic: "Champions League Classics",
    statement: "Deportivo La Coru\xF1a overturned a 4\u20131 first-leg deficit to beat AC Milan 4\u20130 at Riazor in 2004.",
    isTrue: true,
    explanation: "True! Deportivo stunned reigning champions AC Milan 5\u20134 on aggregate in one of the competition\u2019s greatest comebacks."
  },
  {
    id: "cur-tf-82",
    type: "true_false",
    topic: "World Cup Penalties",
    statement: "Portugal eliminated England on penalties in both Euro 2004 and the 2006 FIFA World Cup.",
    isTrue: true,
    explanation: "True! Goalkeeper Ricardo starred in both quarter-final shootouts against England."
  },
  {
    id: "cur-tf-83",
    type: "true_false",
    topic: "Barcelona Legends",
    statement: "Ronaldinho received a standing ovation from Real Madrid supporters at the Santiago Bernab\xE9u in 2005.",
    isTrue: true,
    explanation: "True! After scoring twice in Barcelona\u2019s 3\u20130 Cl\xE1sico win, Bernab\xE9u fans rose to applaud Ronaldinho."
  },
  {
    id: "cur-tf-84",
    type: "true_false",
    topic: "Premier League History",
    statement: "Leeds United won the final edition of England\u2019s old First Division in 1991\u201392 right before the Premier League began.",
    isTrue: true,
    explanation: "True! Howard Wilkinson\u2019s Leeds lifted the trophy in 1992 ahead of the Premier League\u2019s inaugural 1992\u201393 season."
  },
  {
    id: "cur-tf-85",
    type: "true_false",
    topic: "Portuguese Football",
    statement: "Cristiano Ronaldo made his senior international debut for Portugal against Brazil in 2003.",
    isTrue: false,
    explanation: "Myth! Ronaldo debuted for Portugal against Kazakhstan in August 2003 in Chaves."
  },
  {
    id: "cur-tf-86",
    type: "true_false",
    topic: "UEFA Super Cup",
    statement: "Atletico Madrid beat Real Madrid in the 2018 UEFA Super Cup in Tallinn.",
    isTrue: true,
    explanation: "True! Diego Costa scored twice as Atl\xE9tico won 4\u20132 after extra time in Estonia."
  },
  {
    id: "cur-tf-87",
    type: "true_false",
    topic: "World Cup Stats",
    statement: "Cafu is the only player to have appeared in three consecutive men\u2019s FIFA World Cup finals.",
    isTrue: true,
    explanation: "True! Brazilian right-back Cafu featured in the 1994, 1998, and 2002 finals, winning in 1994 and 2002."
  },
  {
    id: "cur-tf-88",
    type: "true_false",
    topic: "Premier League Records",
    statement: "Southampton\u2019s 9\u20130 losses to Leicester City (2019) and Manchester United (2021) match the joint-biggest Premier League defeat margin.",
    isTrue: true,
    explanation: "True! Alongside Man Utd 9\u20130 Ipswich (1995) and Liverpool 9\u20130 Bournemouth (2022), 9\u20130 stands as the record Premier League margin."
  },
  {
    id: "cur-tf-89",
    type: "true_false",
    topic: "Champions League Lore",
    statement: "Jose Mourinho won the Champions League with Porto, Chelsea, and Inter Milan.",
    isTrue: false,
    explanation: "Myth! Mourinho won the Champions League with Porto (2004) and Inter Milan (2010), never reaching a UCL final with Chelsea."
  },
  {
    id: "cur-tf-90",
    type: "true_false",
    topic: "French Football",
    statement: "Monaco\u2019s 2016\u201317 Ligue 1 title squad included Kylian Mbapp\xE9, Bernardo Silva, and Fabinho.",
    isTrue: true,
    explanation: "True! Leonardo Jardim\u2019s thrilling Monaco side racked up 107 league goals to beat PSG to the 2017 title."
  },
  {
    id: "cur-tf-91",
    type: "true_false",
    topic: "World Cup Champions",
    statement: "Every men\u2019s FIFA World Cup winner has been either from Europe or South America.",
    isTrue: true,
    explanation: "True! All champions have come from CONMEBOL (Brazil, Argentina, Uruguay) or UEFA (Italy, Germany, France, England, Spain)."
  },
  {
    id: "cur-tf-92",
    type: "true_false",
    topic: "Ballon d\u2019Or History",
    statement: "Luka Modri\u0107 ended a ten-year streak in 2018 during which only Lionel Messi and Cristiano Ronaldo won the Ballon d\u2019Or.",
    isTrue: true,
    explanation: "True! Between Kak\xE1 (2007) and Modri\u0107 (2018), Messi and Ronaldo claimed every Ballon d\u2019Or."
  },
  {
    id: "cur-tf-93",
    type: "true_false",
    topic: "English Football",
    statement: "Wigan Athletic won the FA Cup in 2013 and were relegated from the Premier League in the very same season.",
    isTrue: true,
    explanation: "True! Ben Watson\u2019s stoppage-time header beat Manchester City at Wembley days before Wigan dropped to the Championship."
  },
  {
    id: "cur-tf-94",
    type: "true_false",
    topic: "Champions League Scoring",
    statement: "Karim Benzema scored hat-tricks in consecutive Champions League knockout ties against PSG and Chelsea in 2022.",
    isTrue: true,
    explanation: "True! Benzema\u2019s back-to-back knockout trebles powered Real Madrid\u2019s dramatic 2021\u201322 title run."
  },
  {
    id: "cur-tf-95",
    type: "true_false",
    topic: "German Clubs",
    statement: "Borussia M\xF6nchengladbach won five Bundesliga titles during the 1970s.",
    isTrue: true,
    explanation: "True! Gladbach claimed titles in 1970, 1971, 1975, 1976, and 1977 in their golden decade."
  },
  {
    id: "cur-tf-96",
    type: "true_false",
    topic: "Italian Strikers",
    statement: "Francesco Totti played his entire senior club career for AS Roma.",
    isTrue: true,
    explanation: "True! Il Capitano spent all 25 senior seasons from 1993 to 2017 exclusively at Roma."
  },
  {
    id: "cur-tf-97",
    type: "true_false",
    topic: "World Cup Curiosities",
    statement: "Switzerland were eliminated from the 2006 FIFA World Cup without conceding a single goal in open play or extra time.",
    isTrue: true,
    explanation: "True! Switzerland kept four clean sheets across 390 minutes before losing 3\u20130 to Ukraine in a Round of 16 shootout."
  },
  {
    id: "cur-tf-98",
    type: "true_false",
    topic: "Spanish Superstars",
    statement: "Xavi Hern\xE1ndez and Andr\xE9s Iniesta never finished inside the top three of the Ballon d\u2019Or in the same year.",
    isTrue: false,
    explanation: "Myth! In 2010, Barcelona swept the entire Ballon d\u2019Or podium: Lionel Messi (1st), Andr\xE9s Iniesta (2nd), and Xavi (3rd)."
  },
  {
    id: "cur-tf-99",
    type: "true_false",
    topic: "UEFA Europa League",
    statement: "Atalanta ended Bayer Leverkusen\u2019s 51-match unbeaten run across all competitions in the 2024 Europa League final.",
    isTrue: true,
    explanation: "True! Ademola Lookman scored a memorable hat-trick in Dublin as Atalanta beat Leverkusen 3\u20130."
  },
  {
    id: "cur-tf-100",
    type: "true_false",
    topic: "Premier League History",
    statement: "Gareth Barry holds the all-time Premier League appearance record with 653 matches played.",
    isTrue: true,
    explanation: "True! Barry featured 653 times across Aston Villa, Manchester City, Everton, and West Bromwich Albion."
  },
  {
    id: "cur-tf-101",
    type: "true_false",
    topic: "Copa America",
    statement: "Chile won back-to-back Copa Am\xE9rica titles in 2015 and 2016 by beating Argentina on penalties both times.",
    isTrue: true,
    explanation: "True! Alexis S\xE1nchez and Claudio Bravo inspired Chile to consecutive shootout triumphs over Argentina."
  },
  {
    id: "cur-tf-102",
    type: "true_false",
    topic: "Champions League Goalkeepers",
    statement: "Petr \u010Cech saved three penalties during Chelsea\u2019s 2012 Champions League triumph against Bayern Munich (including extra time and shootout).",
    isTrue: true,
    explanation: "True! \u010Cech denied Arjen Robben in extra time before saving from Ivica Oli\u0107 and Bastian Schweinsteiger in the shootout."
  },
  {
    id: "cur-tf-103",
    type: "true_false",
    topic: "Modern Football",
    statement: "Paris Saint-Germain won their first UEFA Champions League title in Munich in 2025.",
    isTrue: true,
    explanation: "True! PSG finally lifted the Champions League in 2025 under Luis Enrique and defended it in 2026."
  },
  {
    id: "cur-tf-104",
    type: "true_false",
    topic: "Premier League Managers",
    statement: "No English-born manager has ever won the Premier League title since it began in 1992.",
    isTrue: true,
    explanation: "True! Title-winning managers have been Scottish (Ferguson, Dalglish), French (Wenger), Portuguese (Mourinho), Italian (Ancelotti, Mancini, Ranieri, Conte), Chilean (Pellegrini), German (Klopp), Spanish (Guardiola, Arteta), and Dutch (Slot)."
  },
  {
    id: "cur-tf-105",
    type: "true_false",
    topic: "World Cup Scoring",
    statement: "Pel\xE9 scored more than 10 goals in a single World Cup tournament in 1958.",
    isTrue: false,
    explanation: "Myth! Pel\xE9 scored 6 goals at the 1958 World Cup\u2014his tournament total across four World Cups was 12."
  },
  {
    id: "cur-tf-106",
    type: "true_false",
    topic: "European Records",
    statement: "Ajax completed a flawless unbeaten Eredivisie AND UEFA Champions League double in 1994\u201395.",
    isTrue: true,
    explanation: "True! Louis van Gaal\u2019s youthful Ajax side went undefeated in both competitions all season long."
  },
  {
    id: "cur-tf-107",
    type: "true_false",
    topic: "World Cup Records",
    statement: "Cristiano Ronaldo is the only player in history to score in 5 different FIFA World Cups (2006\u20132022).",
    isTrue: true,
    explanation: "True! Ronaldo scored in 2006, 2010, 2014, 2018, and 2022."
  },
  {
    id: "cur-tf-108",
    type: "true_false",
    topic: "Premier League Legends",
    statement: "Wayne Rooney is Manchester United's all-time top goalscorer in official matches.",
    isTrue: true,
    explanation: "True! Rooney scored 253 official goals for Manchester United."
  },
  {
    id: "cur-tf-109",
    type: "true_false",
    topic: "Premier League Managers",
    statement: "Ars\xE8ne Wenger served as Arsenal's manager for 25 years.",
    isTrue: false,
    explanation: "False! He managed Arsenal for 22 years (1996\u20132018)."
  },
  {
    id: "cur-tf-110",
    type: "true_false",
    topic: "Bundesliga History",
    statement: "Bayer Leverkusen became the first club in Bundesliga history to complete an entire season unbeaten in 2023\u201324.",
    isTrue: true,
    explanation: "True! Under Xabi Alonso, Leverkusen went 34 games unbeaten in the 2023\u201324 Bundesliga."
  },
  {
    id: "cur-tf-111",
    type: "true_false",
    topic: "Champions League Lore",
    statement: "Real Madrid and Barcelona have never faced each other in a UEFA Champions League final.",
    isTrue: true,
    explanation: "True! They have met in Champions League semi-finals, but never in the final."
  },
  {
    id: "cur-tf-112",
    type: "true_false",
    topic: "Premier League Legends",
    statement: "Frank Lampard is Chelsea's all-time top goalscorer in official matches.",
    isTrue: true,
    explanation: "True! Lampard scored 211 official goals for Chelsea."
  }
];

// src/data/clubLogos.ts
var espnPng = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
var RAW_CLUB_LOGOS = {
  // England
  arsenal: {
    displayName: "Arsenal",
    logoUrl: espnPng(359),
    shortCode: "ARS",
    primaryColor: "#EF0107",
    accentColor: "#FFFFFF"
  },
  "aston-villa": {
    displayName: "Aston Villa",
    logoUrl: espnPng(362),
    shortCode: "AVL",
    primaryColor: "#670E36",
    accentColor: "#95BFE5"
  },
  "birmingham-city": {
    displayName: "Birmingham City",
    logoUrl: espnPng(392),
    shortCode: "BIR",
    primaryColor: "#0000FF",
    accentColor: "#FFFFFF"
  },
  "blackburn-rovers": {
    displayName: "Blackburn Rovers",
    logoUrl: espnPng(365),
    shortCode: "BLB",
    primaryColor: "#009EE0",
    accentColor: "#FFFFFF"
  },
  bournemouth: {
    displayName: "Bournemouth",
    logoUrl: espnPng(349),
    shortCode: "BOU",
    primaryColor: "#DA291C",
    accentColor: "#111827"
  },
  brentford: {
    displayName: "Brentford",
    logoUrl: espnPng(337),
    shortCode: "BRE",
    primaryColor: "#E30613",
    accentColor: "#FFFFFF"
  },
  brighton: {
    displayName: "Brighton & Hove Albion",
    logoUrl: espnPng(331),
    shortCode: "BHA",
    primaryColor: "#0057B8",
    accentColor: "#FFFFFF"
  },
  "charlton-athletic": {
    displayName: "Charlton Athletic",
    logoUrl: espnPng(372),
    shortCode: "CHA",
    primaryColor: "#D4021D",
    accentColor: "#FFFFFF"
  },
  chelsea: {
    displayName: "Chelsea",
    logoUrl: espnPng(363),
    shortCode: "CHE",
    primaryColor: "#034694",
    accentColor: "#DBA111"
  },
  "coventry-city": {
    displayName: "Coventry City",
    logoUrl: espnPng(388),
    shortCode: "COV",
    primaryColor: "#68B0E2",
    accentColor: "#FFFFFF"
  },
  "crystal-palace": {
    displayName: "Crystal Palace",
    logoUrl: espnPng(384),
    shortCode: "CRY",
    primaryColor: "#1B458F",
    accentColor: "#C4122E"
  },
  "derby-county": {
    displayName: "Derby County",
    logoUrl: espnPng(374),
    shortCode: "DER",
    primaryColor: "#1E293B",
    accentColor: "#FFFFFF"
  },
  everton: {
    displayName: "Everton",
    logoUrl: espnPng(368),
    shortCode: "EVE",
    primaryColor: "#003399",
    accentColor: "#FFFFFF"
  },
  fulham: {
    displayName: "Fulham",
    logoUrl: espnPng(370),
    shortCode: "FUL",
    primaryColor: "#111827",
    accentColor: "#FFFFFF"
  },
  "hull-city": {
    displayName: "Hull City",
    logoUrl: espnPng(306),
    shortCode: "HUL",
    primaryColor: "#F5971D",
    accentColor: "#111827"
  },
  "leeds-united": {
    displayName: "Leeds United",
    logoUrl: espnPng(357),
    shortCode: "LEE",
    primaryColor: "#FFCD00",
    accentColor: "#1D428A"
  },
  "leicester-city": {
    displayName: "Leicester City",
    logoUrl: espnPng(375),
    shortCode: "LEI",
    primaryColor: "#003090",
    accentColor: "#FDBE11"
  },
  liverpool: {
    displayName: "Liverpool",
    logoUrl: espnPng(364),
    shortCode: "LIV",
    primaryColor: "#C8102E",
    accentColor: "#00B2A9"
  },
  "manchester-city": {
    displayName: "Manchester City",
    logoUrl: espnPng(382),
    shortCode: "MCI",
    primaryColor: "#6CABDD",
    accentColor: "#1C2C5B"
  },
  "manchester-united": {
    displayName: "Manchester United",
    logoUrl: espnPng(360),
    shortCode: "MUN",
    primaryColor: "#DA291C",
    accentColor: "#FBE122"
  },
  newcastle: {
    displayName: "Newcastle United",
    logoUrl: espnPng(361),
    shortCode: "NEW",
    primaryColor: "#241F20",
    accentColor: "#FFFFFF"
  },
  "nottingham-forest": {
    displayName: "Nottingham Forest",
    logoUrl: espnPng(393),
    shortCode: "NFO",
    primaryColor: "#DD0000",
    accentColor: "#FFFFFF"
  },
  qpr: {
    displayName: "Queens Park Rangers",
    logoUrl: espnPng(334),
    shortCode: "QPR",
    primaryColor: "#1D5BA4",
    accentColor: "#FFFFFF"
  },
  reading: {
    displayName: "Reading",
    logoUrl: espnPng(338),
    shortCode: "REA",
    primaryColor: "#004494",
    accentColor: "#FFFFFF"
  },
  "sheffield-united": {
    displayName: "Sheffield United",
    logoUrl: espnPng(398),
    shortCode: "SHU",
    primaryColor: "#EE2737",
    accentColor: "#FFFFFF"
  },
  southampton: {
    displayName: "Southampton",
    logoUrl: espnPng(376),
    shortCode: "SOU",
    primaryColor: "#D71920",
    accentColor: "#FFC20E"
  },
  sunderland: {
    displayName: "Sunderland",
    logoUrl: espnPng(366),
    shortCode: "SUN",
    primaryColor: "#EB172B",
    accentColor: "#FFFFFF"
  },
  "swansea-city": {
    displayName: "Swansea City",
    logoUrl: espnPng(318),
    shortCode: "SWA",
    primaryColor: "#121212",
    accentColor: "#FFFFFF"
  },
  tottenham: {
    displayName: "Tottenham Hotspur",
    logoUrl: espnPng(367),
    shortCode: "TOT",
    primaryColor: "#132257",
    accentColor: "#FFFFFF"
  },
  watford: {
    displayName: "Watford",
    logoUrl: espnPng(395),
    shortCode: "WAT",
    primaryColor: "#FBEE23",
    accentColor: "#ED2127"
  },
  "west-ham": {
    displayName: "West Ham United",
    logoUrl: espnPng(371),
    shortCode: "WHU",
    primaryColor: "#7A263A",
    accentColor: "#1BB1E7"
  },
  wolves: {
    displayName: "Wolverhampton Wanderers",
    logoUrl: espnPng(380),
    shortCode: "WOL",
    primaryColor: "#FDB913",
    accentColor: "#231F20"
  },
  // Spain
  "athletic-club": {
    displayName: "Athletic Club",
    logoUrl: espnPng(93),
    shortCode: "ATH",
    primaryColor: "#EE2523",
    accentColor: "#FFFFFF"
  },
  "atletico-madrid": {
    displayName: "Atletico Madrid",
    logoUrl: espnPng(1068),
    shortCode: "ATM",
    primaryColor: "#CB3524",
    accentColor: "#272E61"
  },
  barcelona: {
    displayName: "Barcelona",
    logoUrl: espnPng(83),
    shortCode: "BAR",
    primaryColor: "#A50044",
    accentColor: "#004D98"
  },
  "real-betis": {
    displayName: "Real Betis",
    logoUrl: espnPng(244),
    shortCode: "BET",
    primaryColor: "#0BB363",
    accentColor: "#FFFFFF"
  },
  eibar: {
    displayName: "Eibar",
    logoUrl: espnPng(3752),
    shortCode: "EIB",
    primaryColor: "#8C1D40",
    accentColor: "#00519E"
  },
  getafe: {
    displayName: "Getafe",
    logoUrl: espnPng(2922),
    shortCode: "GET",
    primaryColor: "#005999",
    accentColor: "#FFFFFF"
  },
  girona: {
    displayName: "Girona",
    logoUrl: espnPng(9812),
    shortCode: "GIR",
    primaryColor: "#CD122D",
    accentColor: "#FFFFFF"
  },
  "las-palmas": {
    displayName: "Las Palmas",
    logoUrl: espnPng(98),
    shortCode: "LPA",
    primaryColor: "#FFE400",
    accentColor: "#00529F"
  },
  leganes: {
    displayName: "Leganes",
    logoUrl: espnPng(17534),
    shortCode: "LEG",
    primaryColor: "#00529F",
    accentColor: "#FFFFFF"
  },
  levante: {
    displayName: "Levante",
    logoUrl: espnPng(1538),
    shortCode: "LEV",
    primaryColor: "#004A99",
    accentColor: "#A50044"
  },
  osasuna: {
    displayName: "Osasuna",
    logoUrl: espnPng(97),
    shortCode: "OSA",
    primaryColor: "#D91A21",
    accentColor: "#0A346F"
  },
  "real-madrid": {
    displayName: "Real Madrid",
    logoUrl: espnPng(86),
    shortCode: "RMA",
    primaryColor: "#1E293B",
    accentColor: "#FEBE10"
  },
  "real-sociedad": {
    displayName: "Real Sociedad",
    logoUrl: espnPng(89),
    shortCode: "RSO",
    primaryColor: "#0067B1",
    accentColor: "#FFFFFF"
  },
  sevilla: {
    displayName: "Sevilla",
    logoUrl: espnPng(243),
    shortCode: "SEV",
    primaryColor: "#D4021D",
    accentColor: "#FFFFFF"
  },
  valencia: {
    displayName: "Valencia",
    logoUrl: espnPng(94),
    shortCode: "VAL",
    primaryColor: "#EE3524",
    accentColor: "#FBBF24"
  },
  villarreal: {
    displayName: "Villarreal",
    logoUrl: espnPng(102),
    shortCode: "VIL",
    primaryColor: "#F5E216",
    accentColor: "#005187"
  },
  // Germany
  "bayern-munich": {
    displayName: "Bayern Munich",
    logoUrl: espnPng(132),
    shortCode: "BAY",
    primaryColor: "#DC052D",
    accentColor: "#0066B2"
  },
  "bayer-leverkusen": {
    displayName: "Bayer Leverkusen",
    logoUrl: espnPng(131),
    shortCode: "B04",
    primaryColor: "#E32221",
    accentColor: "#111827"
  },
  "borussia-dortmund": {
    displayName: "Borussia Dortmund",
    logoUrl: espnPng(124),
    shortCode: "BVB",
    primaryColor: "#FDE100",
    accentColor: "#111827"
  },
  "eintracht-frankfurt": {
    displayName: "Eintracht Frankfurt",
    logoUrl: espnPng(125),
    shortCode: "SGE",
    primaryColor: "#E1000F",
    accentColor: "#111827"
  },
  gladbach: {
    displayName: "Borussia Monchengladbach",
    logoUrl: espnPng(268),
    shortCode: "BMG",
    primaryColor: "#111827",
    accentColor: "#22C55E"
  },
  "hamburger-sv": {
    displayName: "Hamburger SV",
    logoUrl: espnPng(127),
    shortCode: "HSV",
    primaryColor: "#005CA9",
    accentColor: "#FFFFFF"
  },
  "hertha-bsc": {
    displayName: "Hertha BSC",
    logoUrl: espnPng(129),
    shortCode: "BSC",
    primaryColor: "#005CA9",
    accentColor: "#FFFFFF"
  },
  hoffenheim: {
    displayName: "TSG Hoffenheim",
    logoUrl: espnPng(7911),
    shortCode: "TSG",
    primaryColor: "#1961B5",
    accentColor: "#FFFFFF"
  },
  koln: {
    displayName: "1. FC Koln",
    logoUrl: espnPng(122),
    shortCode: "KOE",
    primaryColor: "#ED1C24",
    accentColor: "#FFFFFF"
  },
  "rb-leipzig": {
    displayName: "RB Leipzig",
    logoUrl: espnPng(11420),
    shortCode: "RBL",
    primaryColor: "#DD0741",
    accentColor: "#001F47"
  },
  nurnberg: {
    displayName: "1. FC Nurnberg",
    logoUrl: espnPng(269),
    shortCode: "FCN",
    primaryColor: "#8B0015",
    accentColor: "#FFFFFF"
  },
  "schalke-04": {
    displayName: "Schalke 04",
    logoUrl: espnPng(133),
    shortCode: "S04",
    primaryColor: "#004D9D",
    accentColor: "#FFFFFF"
  },
  "vfb-stuttgart": {
    displayName: "VfB Stuttgart",
    logoUrl: espnPng(134),
    shortCode: "VFB",
    primaryColor: "#E32219",
    accentColor: "#FFFFFF"
  },
  "werder-bremen": {
    displayName: "Werder Bremen",
    logoUrl: espnPng(137),
    shortCode: "SVW",
    primaryColor: "#1D9053",
    accentColor: "#FFFFFF"
  },
  wolfsburg: {
    displayName: "VfL Wolfsburg",
    logoUrl: espnPng(138),
    shortCode: "WOB",
    primaryColor: "#65B32E",
    accentColor: "#FFFFFF"
  },
  "rot-weiss-ahlen": {
    displayName: "Rot Weiss Ahlen",
    logoUrl: null,
    shortCode: "RWA",
    primaryColor: "#DC2626",
    accentColor: "#FFFFFF"
  },
  // Italy
  "ac-milan": {
    displayName: "AC Milan",
    logoUrl: espnPng(103),
    shortCode: "MIL",
    primaryColor: "#FB090B",
    accentColor: "#111827"
  },
  "as-roma": {
    displayName: "AS Roma",
    logoUrl: espnPng(104),
    shortCode: "ROM",
    primaryColor: "#8E1F2F",
    accentColor: "#F0BC42"
  },
  atalanta: {
    displayName: "Atalanta",
    logoUrl: espnPng(105),
    shortCode: "ATA",
    primaryColor: "#1E71B8",
    accentColor: "#111827"
  },
  brescia: {
    displayName: "Brescia",
    logoUrl: null,
    shortCode: "BRE",
    primaryColor: "#004A99",
    accentColor: "#FFFFFF"
  },
  fiorentina: {
    displayName: "Fiorentina",
    logoUrl: espnPng(109),
    shortCode: "FIO",
    primaryColor: "#482E92",
    accentColor: "#FFFFFF"
  },
  genoa: {
    displayName: "Genoa",
    logoUrl: espnPng(3263),
    shortCode: "GEN",
    primaryColor: "#AD1919",
    accentColor: "#002F6C"
  },
  "inter-milan": {
    displayName: "Inter Milan",
    logoUrl: espnPng(110),
    shortCode: "INT",
    primaryColor: "#010E80",
    accentColor: "#000000"
  },
  juventus: {
    displayName: "Juventus",
    logoUrl: espnPng(111),
    shortCode: "JUV",
    primaryColor: "#111827",
    accentColor: "#FFFFFF"
  },
  lazio: {
    displayName: "Lazio",
    logoUrl: espnPng(112),
    shortCode: "LAZ",
    primaryColor: "#87D8F7",
    accentColor: "#1E293B"
  },
  napoli: {
    displayName: "Napoli",
    logoUrl: espnPng(114),
    shortCode: "NAP",
    primaryColor: "#12A0D7",
    accentColor: "#FFFFFF"
  },
  novara: {
    displayName: "Novara",
    logoUrl: null,
    shortCode: "NOV",
    primaryColor: "#0066B3",
    accentColor: "#FFFFFF"
  },
  palermo: {
    displayName: "Palermo",
    logoUrl: espnPng(2923),
    shortCode: "PAL",
    primaryColor: "#F39CB2",
    accentColor: "#111827"
  },
  sampdoria: {
    displayName: "Sampdoria",
    logoUrl: espnPng(2734),
    shortCode: "SAM",
    primaryColor: "#1B5497",
    accentColor: "#FFFFFF"
  },
  udinese: {
    displayName: "Udinese",
    logoUrl: espnPng(118),
    shortCode: "UDI",
    primaryColor: "#1F2937",
    accentColor: "#FFFFFF"
  },
  // France
  amiens: {
    displayName: "Amiens",
    logoUrl: null,
    shortCode: "ASC",
    primaryColor: "#334155",
    accentColor: "#FFFFFF"
  },
  "as-monaco": {
    displayName: "AS Monaco",
    logoUrl: espnPng(174),
    shortCode: "MON",
    primaryColor: "#E51B24",
    accentColor: "#FFFFFF"
  },
  bordeaux: {
    displayName: "Bordeaux",
    logoUrl: espnPng(159),
    shortCode: "BDX",
    primaryColor: "#001B50",
    accentColor: "#FFFFFF"
  },
  caen: {
    displayName: "Caen",
    logoUrl: null,
    shortCode: "SMC",
    primaryColor: "#004D9D",
    accentColor: "#DC2626"
  },
  guingamp: {
    displayName: "Guingamp",
    logoUrl: espnPng(171),
    shortCode: "EAG",
    primaryColor: "#D61E24",
    accentColor: "#111827"
  },
  "le-havre": {
    displayName: "Le Havre",
    logoUrl: espnPng(3236),
    shortCode: "HAC",
    primaryColor: "#75BEE9",
    accentColor: "#002D62"
  },
  lens: {
    displayName: "RC Lens",
    logoUrl: espnPng(175),
    shortCode: "RCL",
    primaryColor: "#E30613",
    accentColor: "#FFE100"
  },
  lille: {
    displayName: "Lille",
    logoUrl: espnPng(166),
    shortCode: "LIL",
    primaryColor: "#E01E13",
    accentColor: "#1E293B"
  },
  lyon: {
    displayName: "Lyon",
    logoUrl: espnPng(167),
    shortCode: "OL",
    primaryColor: "#14387F",
    accentColor: "#DA291C"
  },
  marseille: {
    displayName: "Marseille",
    logoUrl: espnPng(176),
    shortCode: "OM",
    primaryColor: "#2FAEE0",
    accentColor: "#FFFFFF"
  },
  metz: {
    displayName: "Metz",
    logoUrl: espnPng(177),
    shortCode: "FCM",
    primaryColor: "#7B1E3D",
    accentColor: "#FFFFFF"
  },
  montpellier: {
    displayName: "Montpellier",
    logoUrl: espnPng(274),
    shortCode: "MHSC",
    primaryColor: "#003C71",
    accentColor: "#F37021"
  },
  nice: {
    displayName: "OGC Nice",
    logoUrl: espnPng(2502),
    shortCode: "OGCN",
    primaryColor: "#CC0000",
    accentColor: "#111827"
  },
  psg: {
    displayName: "Paris Saint-Germain",
    logoUrl: espnPng(160),
    shortCode: "PSG",
    primaryColor: "#004170",
    accentColor: "#DA291C"
  },
  reims: {
    displayName: "Stade de Reims",
    logoUrl: espnPng(3243),
    shortCode: "SDR",
    primaryColor: "#D71920",
    accentColor: "#FFFFFF"
  },
  rennes: {
    displayName: "Rennes",
    logoUrl: espnPng(169),
    shortCode: "SRFC",
    primaryColor: "#E30613",
    accentColor: "#111827"
  },
  "saint-etienne": {
    displayName: "Saint-Etienne",
    logoUrl: espnPng(178),
    shortCode: "ASSE",
    primaryColor: "#008C3E",
    accentColor: "#FFFFFF"
  },
  sochaux: {
    displayName: "Sochaux",
    logoUrl: espnPng(272),
    shortCode: "FCSM",
    primaryColor: "#FFD100",
    accentColor: "#00387B"
  },
  tours: {
    displayName: "Tours",
    logoUrl: null,
    shortCode: "TOU",
    primaryColor: "#2563EB",
    accentColor: "#FFFFFF"
  },
  troyes: {
    displayName: "Troyes",
    logoUrl: espnPng(170),
    shortCode: "ESTAC",
    primaryColor: "#0055A4",
    accentColor: "#FFFFFF"
  },
  // Netherlands, Portugal, Belgium, Scotland, Switzerland, Austria, Turkey, Greece, Russia, Poland, Scandinavia
  ajax: {
    displayName: "Ajax",
    logoUrl: espnPng(139),
    shortCode: "AJA",
    primaryColor: "#D2122E",
    accentColor: "#FFFFFF"
  },
  groningen: {
    displayName: "Groningen",
    logoUrl: espnPng(145),
    shortCode: "GRO",
    primaryColor: "#00864B",
    accentColor: "#FFFFFF"
  },
  heerenveen: {
    displayName: "Heerenveen",
    logoUrl: espnPng(146),
    shortCode: "HEE",
    primaryColor: "#005CA9",
    accentColor: "#FFFFFF"
  },
  psv: {
    displayName: "PSV Eindhoven",
    logoUrl: espnPng(148),
    shortCode: "PSV",
    primaryColor: "#ED1C24",
    accentColor: "#FFFFFF"
  },
  vitesse: {
    displayName: "Vitesse",
    logoUrl: espnPng(154),
    shortCode: "VIT",
    primaryColor: "#FFD100",
    accentColor: "#111827"
  },
  "willem-ii": {
    displayName: "Willem II",
    logoUrl: espnPng(156),
    shortCode: "WIL",
    primaryColor: "#E30613",
    accentColor: "#004A99"
  },
  benfica: {
    displayName: "Benfica",
    logoUrl: espnPng(1929),
    shortCode: "SLB",
    primaryColor: "#E30613",
    accentColor: "#FFFFFF"
  },
  braga: {
    displayName: "Braga",
    logoUrl: espnPng(2994),
    shortCode: "SCB",
    primaryColor: "#CC0000",
    accentColor: "#FFFFFF"
  },
  porto: {
    displayName: "Porto",
    logoUrl: espnPng(437),
    shortCode: "FCP",
    primaryColor: "#00428C",
    accentColor: "#FFFFFF"
  },
  mafra: {
    displayName: "Mafra",
    logoUrl: null,
    shortCode: "CDM",
    primaryColor: "#D97706",
    accentColor: "#15803D"
  },
  midtjylland: {
    displayName: "FC Midtjylland",
    logoUrl: espnPng(10435),
    shortCode: "FCM",
    primaryColor: "#111827",
    accentColor: "#E11D48"
  },
  "rio-ave": {
    displayName: "Rio Ave",
    logoUrl: espnPng(3822),
    shortCode: "RIO",
    primaryColor: "#008542",
    accentColor: "#FFFFFF"
  },
  "sporting-cp": {
    displayName: "Sporting CP",
    logoUrl: espnPng(2250),
    shortCode: "SCP",
    primaryColor: "#008057",
    accentColor: "#FFFFFF"
  },
  "vitoria-guimaraes": {
    displayName: "Vitoria Guimaraes",
    logoUrl: espnPng(5309),
    shortCode: "VSC",
    primaryColor: "#111827",
    accentColor: "#FFFFFF"
  },
  anderlecht: {
    displayName: "Anderlecht",
    logoUrl: espnPng(441),
    shortCode: "RSCA",
    primaryColor: "#4F2D7F",
    accentColor: "#FFFFFF"
  },
  beerschot: {
    displayName: "Beerschot",
    logoUrl: null,
    shortCode: "BEE",
    primaryColor: "#5B21B6",
    accentColor: "#FFFFFF"
  },
  charleroi: {
    displayName: "Charleroi",
    logoUrl: espnPng(3616),
    shortCode: "CHA",
    primaryColor: "#111827",
    accentColor: "#FFFFFF"
  },
  genk: {
    displayName: "Genk",
    logoUrl: espnPng(938),
    shortCode: "GNK",
    primaryColor: "#005CA9",
    accentColor: "#FFFFFF"
  },
  celtic: {
    displayName: "Celtic",
    logoUrl: espnPng(256),
    shortCode: "CEL",
    primaryColor: "#018749",
    accentColor: "#FFFFFF"
  },
  basel: {
    displayName: "Basel",
    logoUrl: espnPng(989),
    shortCode: "FCB",
    primaryColor: "#D61F26",
    accentColor: "#004A99"
  },
  sion: {
    displayName: "Sion",
    logoUrl: espnPng(3076),
    shortCode: "SIO",
    primaryColor: "#D61E24",
    accentColor: "#FFFFFF"
  },
  "rb-salzburg": {
    displayName: "Red Bull Salzburg",
    logoUrl: espnPng(2790),
    shortCode: "RBS",
    primaryColor: "#DD0741",
    accentColor: "#FFFFFF"
  },
  "dinamo-zagreb": {
    displayName: "Dinamo Zagreb",
    logoUrl: espnPng(597),
    shortCode: "DZG",
    primaryColor: "#004A99",
    accentColor: "#FFFFFF"
  },
  "olimpija-ljubljana": {
    displayName: "Olimpija Ljubljana",
    logoUrl: null,
    shortCode: "OLI",
    primaryColor: "#16A34A",
    accentColor: "#FFFFFF"
  },
  besiktas: {
    displayName: "Besiktas",
    logoUrl: espnPng(1895),
    shortCode: "BJK",
    primaryColor: "#111827",
    accentColor: "#FFFFFF"
  },
  fenerbahce: {
    displayName: "Fenerbahce",
    logoUrl: espnPng(436),
    shortCode: "FEN",
    primaryColor: "#FFED00",
    accentColor: "#002D72"
  },
  galatasaray: {
    displayName: "Galatasaray",
    logoUrl: espnPng(432),
    shortCode: "GAL",
    primaryColor: "#A90432",
    accentColor: "#FDB912"
  },
  trabzonspor: {
    displayName: "Trabzonspor",
    logoUrl: espnPng(997),
    shortCode: "TS",
    primaryColor: "#7A1C38",
    accentColor: "#38BDF8"
  },
  "rubin-kazan": {
    displayName: "Rubin Kazan",
    logoUrl: espnPng(3851),
    shortCode: "RUB",
    primaryColor: "#7F1D1D",
    accentColor: "#10B981"
  },
  "dinamo-batumi": {
    displayName: "Dinamo Batumi",
    logoUrl: null,
    shortCode: "DBA",
    primaryColor: "#0284C7",
    accentColor: "#FFFFFF"
  },
  "lech-poznan": {
    displayName: "Lech Poznan",
    logoUrl: null,
    shortCode: "LPO",
    primaryColor: "#004A99",
    accentColor: "#FFFFFF"
  },
  aik: {
    displayName: "AIK",
    logoUrl: espnPng(994),
    shortCode: "AIK",
    primaryColor: "#111827",
    accentColor: "#FACC15"
  },
  brommapojkarna: {
    displayName: "Brommapojkarna",
    logoUrl: espnPng(8221),
    shortCode: "BP",
    primaryColor: "#DC2626",
    accentColor: "#111827"
  },
  bryne: {
    displayName: "Bryne FK",
    logoUrl: null,
    shortCode: "BRY",
    primaryColor: "#DC2626",
    accentColor: "#FFFFFF"
  },
  molde: {
    displayName: "Molde",
    logoUrl: espnPng(2715),
    shortCode: "MFK",
    primaryColor: "#005CA9",
    accentColor: "#FFFFFF"
  },
  rosenborg: {
    displayName: "Rosenborg",
    logoUrl: espnPng(438),
    shortCode: "RBK",
    primaryColor: "#111827",
    accentColor: "#FFFFFF"
  },
  stromsgodset: {
    displayName: "Stromsgodset",
    logoUrl: null,
    shortCode: "SIF",
    primaryColor: "#1D4ED8",
    accentColor: "#FFFFFF"
  },
  // Americas, Asia, Saudi Pro League
  "al-ahli": {
    displayName: "Al-Ahli",
    logoUrl: espnPng(8346),
    shortCode: "AHL",
    primaryColor: "#006837",
    accentColor: "#FFFFFF"
  },
  "al-ettifaq": {
    displayName: "Al-Ettifaq",
    logoUrl: null,
    shortCode: "ETT",
    primaryColor: "#15803D",
    accentColor: "#FFFFFF"
  },
  "al-hilal": {
    displayName: "Al-Hilal",
    logoUrl: espnPng(929),
    shortCode: "HIL",
    primaryColor: "#004A99",
    accentColor: "#FFFFFF"
  },
  "al-ittihad": {
    displayName: "Al-Ittihad",
    logoUrl: espnPng(2276),
    shortCode: "ITT",
    primaryColor: "#FACC15",
    accentColor: "#111827"
  },
  "al-nassr": {
    displayName: "Al-Nassr",
    logoUrl: espnPng(817),
    shortCode: "NAS",
    primaryColor: "#FACC15",
    accentColor: "#003399"
  },
  "al-qadsiah": {
    displayName: "Al-Qadsiah",
    logoUrl: espnPng(22022),
    shortCode: "QAD",
    primaryColor: "#DC2626",
    accentColor: "#FACC15"
  },
  "beijing-guoan": {
    displayName: "Beijing Guoan",
    logoUrl: espnPng(2052),
    shortCode: "BJG",
    primaryColor: "#15803D",
    accentColor: "#FACC15"
  },
  "jeonbuk-hyundai": {
    displayName: "Jeonbuk Hyundai",
    logoUrl: null,
    shortCode: "JBH",
    primaryColor: "#15803D",
    accentColor: "#FFFFFF"
  },
  "chicago-fire": {
    displayName: "Chicago Fire",
    logoUrl: espnPng(182),
    shortCode: "CHI",
    primaryColor: "#C8102E",
    accentColor: "#0A173B"
  },
  "inter-miami": {
    displayName: "Inter Miami",
    logoUrl: espnPng(20232),
    shortCode: "MIA",
    primaryColor: "#F7B5CD",
    accentColor: "#111827"
  },
  "la-galaxy": {
    displayName: "LA Galaxy",
    logoUrl: espnPng(187),
    shortCode: "LAG",
    primaryColor: "#00245D",
    accentColor: "#FFD200"
  },
  lafc: {
    displayName: "Los Angeles FC",
    logoUrl: espnPng(18966),
    shortCode: "LAFC",
    primaryColor: "#111827",
    accentColor: "#C39E6D"
  },
  "vancouver-whitecaps": {
    displayName: "Vancouver Whitecaps",
    logoUrl: espnPng(9727),
    shortCode: "VAN",
    primaryColor: "#00245E",
    accentColor: "#9DC2EA"
  },
  "argentinos-juniors": {
    displayName: "Argentinos Juniors",
    logoUrl: espnPng(3),
    shortCode: "ARG",
    primaryColor: "#DC2626",
    accentColor: "#FFFFFF"
  },
  belgrano: {
    displayName: "Belgrano",
    logoUrl: espnPng(4),
    shortCode: "BEL",
    primaryColor: "#0EA5E9",
    accentColor: "#FFFFFF"
  },
  "boca-juniors": {
    displayName: "Boca Juniors",
    logoUrl: espnPng(5),
    shortCode: "BOC",
    primaryColor: "#003399",
    accentColor: "#FFD100"
  },
  "defensa-y-justicia": {
    displayName: "Defensa y Justicia",
    logoUrl: espnPng(8950),
    shortCode: "DYJ",
    primaryColor: "#15803D",
    accentColor: "#FACC15"
  },
  instituto: {
    displayName: "Instituto",
    logoUrl: espnPng(2975),
    shortCode: "INS",
    primaryColor: "#DC2626",
    accentColor: "#FFFFFF"
  },
  newells: {
    displayName: "Newell's Old Boys",
    logoUrl: espnPng(14),
    shortCode: "NOB",
    primaryColor: "#DC2626",
    accentColor: "#111827"
  },
  "racing-club": {
    displayName: "Racing Club",
    logoUrl: espnPng(15),
    shortCode: "RAC",
    primaryColor: "#38BDF8",
    accentColor: "#FFFFFF"
  },
  "river-plate": {
    displayName: "River Plate",
    logoUrl: espnPng(16),
    shortCode: "RIV",
    primaryColor: "#DC2626",
    accentColor: "#FFFFFF"
  },
  avai: {
    displayName: "Avai",
    logoUrl: espnPng(9966),
    shortCode: "AVA",
    primaryColor: "#005CA9",
    accentColor: "#FFFFFF"
  },
  fluminense: {
    displayName: "Fluminense",
    logoUrl: espnPng(3445),
    shortCode: "FLU",
    primaryColor: "#7B1E3D",
    accentColor: "#006837"
  },
  gremio: {
    displayName: "Gremio",
    logoUrl: espnPng(6273),
    shortCode: "GRE",
    primaryColor: "#0D80BF",
    accentColor: "#111827"
  },
  internacional: {
    displayName: "Internacional",
    logoUrl: espnPng(1936),
    shortCode: "INT",
    primaryColor: "#DC2626",
    accentColor: "#FFFFFF"
  },
  palmeiras: {
    displayName: "Palmeiras",
    logoUrl: espnPng(2029),
    shortCode: "PAL",
    primaryColor: "#006437",
    accentColor: "#FFFFFF"
  },
  santos: {
    displayName: "Santos",
    logoUrl: espnPng(2674),
    shortCode: "SAN",
    primaryColor: "#1E293B",
    accentColor: "#FFFFFF"
  },
  "boston-river": {
    displayName: "Boston River",
    logoUrl: espnPng(9999),
    shortCode: "BRV",
    primaryColor: "#DC2626",
    accentColor: "#16A34A"
  },
  nacional: {
    displayName: "Nacional",
    logoUrl: espnPng(2684),
    shortCode: "NAC",
    primaryColor: "#1E40AF",
    accentColor: "#DC2626"
  },
  "independiente-del-valle": {
    displayName: "Independiente del Valle",
    logoUrl: espnPng(17086),
    shortCode: "IDV",
    primaryColor: "#1E293B",
    accentColor: "#EC4899"
  },
  junior: {
    displayName: "Junior",
    logoUrl: espnPng(4815),
    shortCode: "JUN",
    primaryColor: "#DC2626",
    accentColor: "#1D4ED8"
  },
  "wadi-degla": {
    displayName: "Wadi Degla",
    logoUrl: null,
    shortCode: "WDG",
    primaryColor: "#CA8A04",
    accentColor: "#111827"
  },
  monterrey: {
    displayName: "Monterrey",
    logoUrl: espnPng(220),
    shortCode: "MTY",
    primaryColor: "#002D62",
    accentColor: "#FFFFFF"
  },
  flamengo: {
    displayName: "Flamengo",
    logoUrl: espnPng(819),
    shortCode: "FLA",
    primaryColor: "#C52613",
    accentColor: "#111827"
  },
  cruzeiro: {
    displayName: "Cruzeiro",
    logoUrl: espnPng(2022),
    shortCode: "CRU",
    primaryColor: "#004A99",
    accentColor: "#FFFFFF"
  },
  defensor: {
    displayName: "Defensor Sporting",
    logoUrl: espnPng(1007),
    shortCode: "DEF",
    primaryColor: "#6D28D9",
    accentColor: "#FFFFFF"
  },
  penarol: {
    displayName: "Penarol",
    logoUrl: espnPng(2683),
    shortCode: "PEN",
    primaryColor: "#FACC15",
    accentColor: "#111827"
  }
};
var CLUB_LOGOS = Object.fromEntries(
  Object.entries(RAW_CLUB_LOGOS).map(([key, meta]) => [key, { key, ...meta }])
);

// src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";
var supabaseUrl = (typeof import.meta !== "undefined" && import.meta.env ? import.meta.env.VITE_SUPABASE_URL ?? "" : "").trim();
var supabasePublishableKey = (typeof import.meta !== "undefined" && import.meta.env ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || "" : "").trim();
var isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
var supabaseProjectHost = (() => {
  if (!supabaseUrl) return "";
  try {
    return new URL(supabaseUrl).host;
  } catch {
    return supabaseUrl;
  }
})();
var supabase = typeof window !== "undefined" && isSupabaseConfigured ? createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
}) : null;

// src/utils/share.ts
var DAILY_EPOCH_UTC_MS = Date.UTC(2026, 0, 1);

// src/utils/auth.ts
var USERNAME_COOLDOWN_DAYS = 30;
var USERNAME_COOLDOWN_MS = USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1e3;
var activeAuthUserId = null;
var guestMemoryStore = /* @__PURE__ */ new Map();
function getGuestMemoryValue(key) {
  return guestMemoryStore.get(key);
}
function setGuestMemoryValue(key, value) {
  guestMemoryStore.set(key, value);
}
function isGuestOrUnauthenticated() {
  return activeAuthUserId === null;
}
function getUserStoragePrefix() {
  return activeAuthUserId ? `goalline_u_${activeAuthUserId}_` : "goalline_";
}

// src/data/footballIqBank.ts
var EXTRA_FOOTBALL_IQ_BANK = [
  {
    id: "fiq-25",
    type: "football_iq",
    topic: "Champions League Icons",
    prompt: "Which Dutch midfielder is the only player to win the UEFA Champions League with three different clubs?",
    options: ["Clarence Seedorf", "Edgar Davids", "Frank Rijkaard", "Wesley Sneijder"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Clarence Seedorf lifted the trophy with Ajax (1995), Real Madrid (1998), and AC Milan (2003, 2007)."
  },
  {
    id: "fiq-26",
    type: "football_iq",
    topic: "Premier League History",
    prompt: "Which English striker holds the all-time Premier League goalscoring record with 260 goals?",
    options: ["Alan Shearer", "Harry Kane", "Wayne Rooney", "Andrew Cole"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Alan Shearer netted 260 Premier League goals across spells at Blackburn Rovers and Newcastle United."
  },
  {
    id: "fiq-27",
    type: "football_iq",
    topic: "World Cup Finals",
    prompt: "Which city hosted the 1994 men\u2019s FIFA World Cup final between Brazil and Italy?",
    options: ["Pasadena (Los Angeles)", "New York", "Chicago", "Dallas"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "The Rose Bowl in Pasadena hosted the 1994 final, decided in a dramatic penalty shootout."
  },
  {
    id: "fiq-28",
    type: "football_iq",
    topic: "Champions League Drama",
    prompt: "Which Liverpool captain lifted the UEFA Champions League trophy after the 2005 Miracle of Istanbul?",
    options: ["Steven Gerrard", "Jamie Carragher", "Sami Hyypi\xE4", "Xabi Alonso"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Steven Gerrard scored Liverpool\u2019s first goal in the comeback from 3\u20130 down against AC Milan."
  },
  {
    id: "fiq-29",
    type: "football_iq",
    topic: "Ballon d\u2019Or History",
    prompt: "Who won the 2007 Ballon d\u2019Or, the last recipient before Lionel Messi and Cristiano Ronaldo\u2019s ten-year run?",
    options: ["Kak\xE1", "Ronaldinho", "Andrea Pirlo", "Fabio Cannavaro"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "AC Milan playmaker Kak\xE1 won the 2007 Ballon d\u2019Or after guiding Milan to Champions League glory."
  },
  {
    id: "fiq-30",
    type: "football_iq",
    topic: "European Cup Heritage",
    prompt: "Which club won the very first European Cup final in 1956 by defeating Stade de Reims 4\u20133 in Paris?",
    options: ["Real Madrid", "AC Milan", "Benfica", "Ajax"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Real Madrid came from behind at the Parc des Princes to capture the first of five consecutive European Cups."
  },
  {
    id: "fiq-31",
    type: "football_iq",
    topic: "World Cup Legends",
    prompt: "Which defender was sent off against Italy in extra time of the 2006 FIFA World Cup final?",
    options: ["Zinedine Zidane", "Marco Materazzi", "Patrick Vieira", "Lilian Thuram"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "France captain Zinedine Zidane received a red card in his final professional match in Berlin."
  },
  {
    id: "fiq-32",
    type: "football_iq",
    topic: "Premier League Captains",
    prompt: "Which Manchester City captain scored a dramatic 94th-minute winner vs QPR to seal the 2011\u201312 Premier League title?",
    options: ["Sergio Ag\xFCero", "Edin D\u017Eeko", "Carlos Tevez", "Yaya Tour\xE9"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Ag\xFCero\u2019s iconic 93:20 strike handed Manchester City their first Premier League crown on goal difference."
  },
  {
    id: "fiq-33",
    type: "football_iq",
    topic: "Portuguese Football",
    prompt: "Who guided FC Porto to the 2004 UEFA Champions League title before immediately moving to Chelsea?",
    options: ["Jos\xE9 Mourinho", "Andr\xE9 Villas-Boas", "Fernando Santos", "Carlos Queiroz"],
    correctIndex: 0,
    difficulty: 1,
    explanation: 'Jos\xE9 Mourinho defeated AS Monaco 3\u20130 in Gelsenkirchen before calling himself "a Special One" at Stamford Bridge.'
  },
  {
    id: "fiq-34",
    type: "football_iq",
    topic: "Premier League Records",
    prompt: "Who holds the all-time Premier League appearance record with 653 matches played?",
    options: ["Gareth Barry", "Ryan Giggs", "James Milner", "Frank Lampard"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Gareth Barry passed Ryan Giggs\u2019s mark of 632 in 2017 and finished with 653 Premier League appearances."
  },
  {
    id: "fiq-35",
    type: "football_iq",
    topic: "Spanish Football",
    prompt: "Which three clubs are the only sides never to have been relegated from Spain\u2019s La Liga?",
    options: [
      "Real Madrid, Barcelona & Athletic Club",
      "Real Madrid, Barcelona & Atl\xE9tico Madrid",
      "Real Madrid, Sevilla & Valencia",
      "Barcelona, Valencia & Real Sociedad"
    ],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Real Madrid, FC Barcelona, and Athletic Club (Bilbao) have competed in every Primera Divisi\xF3n season since 1929."
  },
  {
    id: "fiq-36",
    type: "football_iq",
    topic: "World Cup Shock",
    prompt: "Which country stunned defending champions France 1\u20130 in the opening match of the 2002 FIFA World Cup?",
    options: ["Senegal", "Cameroon", "Nigeria", "South Korea"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Papa Bouba Diop scored the lone goal in Seoul as debutants Senegal shocked the world champions."
  },
  {
    id: "fiq-37",
    type: "football_iq",
    topic: "Champions League Scoring",
    prompt: "Which striker scored five goals in nine minutes for Bayern Munich against Wolfsburg in September 2015?",
    options: ["Robert Lewandowski", "Thomas M\xFCller", "Mario G\xF3mez", "Arjen Robben"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Coming off the bench at 0\u20131 down, Lewandowski scored five goals between the 51st and 60th minutes."
  },
  {
    id: "fiq-38",
    type: "football_iq",
    topic: "Euro History",
    prompt: "Which unlikely striker scored Portugal\u2019s 109th-minute extra-time winner in the Euro 2016 final vs France?",
    options: ["\xC9der", "Nani", "Ricardo Quaresma", "Renato Sanches"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Substitute striker \xC9der fired home from outside the box in Saint-Denis after Cristiano Ronaldo exited injured."
  },
  {
    id: "fiq-39",
    type: "football_iq",
    topic: "Italian Champions",
    prompt: "Who was Napoli\u2019s head coach when the club ended a 33-year Scudetto wait in 2022\u201323?",
    options: ["Luciano Spalletti", "Antonio Conte", "Maurizio Sarri", "Carlo Ancelotti"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Luciano Spalletti guided Victor Osimhen, Khvicha Kvaratskhelia, and Napoli to their third Serie A title."
  },
  {
    id: "fiq-40",
    type: "football_iq",
    topic: "Premier League Managers",
    prompt: "Who was the manager of Blackburn Rovers when they won the 1994\u201395 Premier League title?",
    options: ["Kenny Dalglish", "Ray Harford", "Roy Hodgson", "Bobby Robson"],
    correctIndex: 0,
    difficulty: 2,
    explanation: 'Kenny Dalglish inspired Blackburn\u2019s title charge powered by Alan Shearer and Chris Sutton ("SAS").'
  },
  {
    id: "fiq-41",
    type: "football_iq",
    topic: "World Cup Curiosities",
    prompt: "Which French striker holds the all-time record for goals scored in a single World Cup tournament (13 in 1958)?",
    options: ["Just Fontaine", "Raymond Kopa", "Michel Platini", "Thierry Henry"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Just Fontaine scored 13 goals in just six appearances at Sweden 1958."
  },
  {
    id: "fiq-42",
    type: "football_iq",
    topic: "Champions League Comebacks",
    prompt: "Which Brazilian winger scored a stoppage-time hat-trick goal for Tottenham away at Ajax in the 2019 UCL semi-final?",
    options: ["Lucas Moura", "Son Heung-min", "Fernando Llorente", "Christian Eriksen"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Lucas Moura\u2019s 96th-minute finish completed a second-half hat-trick to send Spurs into the Madrid final."
  },
  {
    id: "fiq-43",
    type: "football_iq",
    topic: "World Cup Trivia",
    prompt: "Which Italian defender lifted the 2006 FIFA World Cup trophy and also won that year\u2019s Ballon d\u2019Or?",
    options: ["Fabio Cannavaro", "Alessandro Nesta", "Gianluigi Buffon", "Marco Materazzi"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Fabio Cannavaro became only the third defender after Franz Beckenbauer and Matthias Sammer to win the Ballon d\u2019Or."
  },
  {
    id: "fiq-44",
    type: "football_iq",
    topic: "Premier League History",
    prompt: "Which club won the 2013 FA Cup final against Manchester City in the same season they were relegated from the Premier League?",
    options: ["Wigan Athletic", "Portsmouth", "Birmingham City", "Hull City"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Roberto Mart\xEDnez\u2019s Wigan Athletic defeated Man City 1\u20130 via Ben Watson\u2019s stoppage-time header."
  },
  {
    id: "fiq-45",
    type: "football_iq",
    topic: "African Football Icons",
    prompt: "Which Liberian forward became the first\u2014and so far only\u2014African player to win the Ballon d\u2019Or in 1995?",
    options: ["George Weah", "Didier Drogba", "Samuel Eto\u2019o", "Mohamed Salah"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "George Weah won the 1995 Ballon d\u2019Or following glittering spells at Paris Saint-Germain and AC Milan."
  },
  {
    id: "fiq-46",
    type: "football_iq",
    topic: "European Finals",
    prompt: "Which Eastern European club shocked Barcelona on penalties in Seville to win the 1986 European Cup?",
    options: ["Steaua Bucharest", "Red Star Belgrade", "Dynamo Kyiv", "Ferencv\xE1ros"],
    correctIndex: 0,
    difficulty: 3,
    explanation: "Goalkeeper Helmuth Duckadam saved all four Barcelona penalties as Steaua Bucharest lifted the trophy."
  },
  {
    id: "fiq-47",
    type: "football_iq",
    topic: "Champions League Treble",
    prompt: "Which two substitutes scored in stoppage time to give Manchester United their 1999 UCL final victory over Bayern Munich?",
    options: [
      "Teddy Sheringham & Ole Gunnar Solskj\xE6r",
      "Andy Cole & Dwight Yorke",
      "Ryan Giggs & Paul Scholes",
      "David Beckham & Nicky Butt"
    ],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Sheringham equalised in the 91st minute and Solskj\xE6r poked home the winner in the 93rd minute at Camp Nou."
  },
  {
    id: "fiq-48",
    type: "football_iq",
    topic: "South American Masters",
    prompt: "Which Argentine club has won a record seven Copa Libertadores titles?",
    options: ["Independiente", "Boca Juniors", "River Plate", "Estudiantes"],
    correctIndex: 0,
    difficulty: 3,
    explanation: 'Independiente ("El Rey de Copas") lifted seven Copa Libertadores titles between 1964 and 1984.'
  },
  {
    id: "fiq-49",
    type: "football_iq",
    topic: "Premier League Numbers",
    prompt: "Which goalkeeper scored a Premier League goal from open play for Everton against Bolton in 2012 (or first overall for Aston Villa in 2001)?",
    options: ["Tim Howard / Peter Schmeichel", "Brad Friedel / David Seaman", "Alisson / Petr \u010Cech", "Ederson / Pepe Reina"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Peter Schmeichel (2001), Brad Friedel (2004), Paul Robinson (2007), Tim Howard (2012), Asmir Begovi\u0107 (2013), and Alisson (2021) have scored in the PL."
  },
  {
    id: "fiq-50",
    type: "football_iq",
    topic: "Champions League Venues",
    prompt: "Which city hosted the 2023 UEFA Champions League final where Rodri fired Manchester City past Inter Milan?",
    options: ["Istanbul", "Lisbon", "Paris", "London"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Atat\xFCrk Olympic Stadium in Istanbul hosted Man City\u2019s maiden Champions League triumph on June 10, 2023."
  },
  {
    id: "fiq-51",
    type: "football_iq",
    topic: "World Cup Legends",
    prompt: "Which Brazilian right-back is the only player to feature in three consecutive men\u2019s FIFA World Cup finals (1994, 1998, 2002)?",
    options: ["Cafu", "Roberto Carlos", "Dunga", "Rivaldo"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Cafu came on in the 1994 final, started in 1998, and captained Brazil to victory in 2002."
  },
  {
    id: "fiq-52",
    type: "football_iq",
    topic: "La Liga Classics",
    prompt: "Which French coach guided Real Madrid to three consecutive UEFA Champions League trophies between 2016 and 2018?",
    options: ["Zinedine Zidane", "Carlo Ancelotti", "Didier Deschamps", "Laurent Blanc"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Zinedine Zidane became the first coach in history to win three straight Champions League crowns."
  },
  {
    id: "fiq-53",
    type: "football_iq",
    topic: "Premier League Defense",
    prompt: "Which Chelsea team set the Premier League record by conceding only 15 goals in 38 league games?",
    options: ["Chelsea 2004\u201305", "Chelsea 2005\u201306", "Arsenal 2003\u201304", "Liverpool 2018\u201319"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Petr \u010Cech, John Terry, and Ricardo Carvalho anchored Chelsea\u2019s historic 2004\u201305 defensive campaign."
  },
  {
    id: "fiq-54",
    type: "football_iq",
    topic: "Euro Champions",
    prompt: "Which nation shocked hosts Sweden and world champions Germany to win UEFA Euro 1992 as late replacements?",
    options: ["Denmark", "Greece", "Czechoslovakia", "Netherlands"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Denmark were called up just ten days before kickoff and stunned Germany 2\u20130 in the Gothenburg final."
  },
  {
    id: "fiq-55",
    type: "football_iq",
    topic: "Transfer History",
    prompt: "From which Premier League club did Liverpool break the world-record defender fee to sign Virgil van Dijk in January 2018?",
    options: ["Southampton", "Celtic", "Everton", "West Ham United"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Liverpool signed Van Dijk from Southampton for \xA375 million before immediately building a Champions League-winning defence."
  },
  {
    id: "fiq-56",
    type: "football_iq",
    topic: "Champions League Giants",
    prompt: "Which Spanish club overturned a 4\u20131 first-leg deficit to stun AC Milan 4\u20130 at home in the 2004 Champions League quarter-finals?",
    options: ["Deportivo La Coru\xF1a", "Valencia", "Villarreal", "Real Sociedad"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Deportivo La Coru\xF1a roared back 4\u20130 at the Riazor with goals from Pandiani, Valer\xF3n, Luque, and Fran."
  },
  {
    id: "fiq-57",
    type: "football_iq",
    topic: "World Cup Moments",
    prompt: "Against which country did Lionel Messi score his first-ever FIFA World Cup goal in 2006?",
    options: ["Serbia and Montenegro", "Netherlands", "Mexico", "Ivory Coast"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Aged 18, Messi scored Argentina\u2019s sixth goal in a 6\u20130 rout of Serbia and Montenegro in Gelsenkirchen."
  },
  {
    id: "fiq-58",
    type: "football_iq",
    topic: "Premier League Scoring",
    prompt: "Which player is the only Englishman to have won the European Golden Shoe, doing so with Sunderland in 1999\u20132000?",
    options: ["Kevin Phillips", "Alan Shearer", "Michael Owen", "Harry Kane"],
    correctIndex: 0,
    difficulty: 3,
    explanation: "Kevin Phillips netted 30 Premier League goals in his debut top-flight season for Sunderland."
  },
  {
    id: "fiq-59",
    type: "football_iq",
    topic: "International Honours",
    prompt: "Which country has won the most Africa Cup of Nations titles (7)?",
    options: ["Egypt", "Cameroon", "Ghana", "Nigeria"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Egypt captured seven AFCON trophies, including an unprecedented three in a row in 2006, 2008, and 2010."
  },
  {
    id: "fiq-60",
    type: "football_iq",
    topic: "UEFA Europa League",
    prompt: "Which Nigerian forward scored a hat-trick for Atalanta in the 2024 UEFA Europa League final against Bayer Leverkusen?",
    options: ["Ademola Lookman", "Victor Osimhen", "Samuel Chukwueze", "Taiwo Awoniyi"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Lookman struck three times in Dublin as Atalanta inflicted Leverkusen\u2019s lone defeat of the 2023\u201324 campaign."
  },
  {
    id: "fiq-61",
    type: "football_iq",
    topic: "Bundesliga Heritage",
    prompt: "Which club won five Bundesliga titles in the 1970s powered by G\xFCnter Netzer, Jupp Heynckes, and Berti Vogts?",
    options: ["Borussia M\xF6nchengladbach", "Hamburger SV", "1. FC K\xF6ln", "Eintracht Frankfurt"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Borussia M\xF6nchengladbach rivalled Bayern Munich throughout the 1970s with five German championships."
  },
  {
    id: "fiq-62",
    type: "football_iq",
    topic: "World Cup Curiosities",
    prompt: "Who scored both goals for Brazil in the 2002 FIFA World Cup final against Germany in Yokohama?",
    options: ["Ronaldo Naz\xE1rio", "Rivaldo", "Ronaldinho", "Roberto Carlos"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Ronaldo finished the 2002 tournament with eight goals\u2014two in the final\u2014to inspire Brazil\u2019s fifth crown."
  },
  {
    id: "fiq-63",
    type: "football_iq",
    topic: "Premier League History",
    prompt: "Which goalkeeper saved Arjen Robben\u2019s extra-time penalty and two shootout kicks in Chelsea\u2019s 2012 UCL final win?",
    options: ["Petr \u010Cech", "Carlo Cudicini", "Thibaut Courtois", "Henrique Hil\xE1rio"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Petr \u010Cech guessed correctly on every single Bayern Munich penalty in Munich."
  },
  {
    id: "fiq-64",
    type: "football_iq",
    topic: "Spanish Football",
    prompt: "Which Argentinian manager ended Real Madrid and Barcelona\u2019s La Liga duopoly in 2013\u201314 with Atl\xE9tico Madrid?",
    options: ["Diego Simeone", "Mauricio Pochettino", "Marcelo Bielsa", "Jorge Sampaoli"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Diego Simeone\u2019s Atl\xE9tico clinched the title on the final day with a 1\u20131 draw at Camp Nou."
  },
  {
    id: "fiq-65",
    type: "football_iq",
    topic: "Champions League Icons",
    prompt: "Which Ajax academy graduate became the youngest player to score in a Champions League final in 1995 (aged 18)?",
    options: ["Patrick Kluivert", "Nwankwo Kanu", "Clarence Seedorf", "Edgar Davids"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Patrick Kluivert poked in the 85th-minute winner against AC Milan in Vienna at age 18 years and 327 days."
  },
  {
    id: "fiq-66",
    type: "football_iq",
    topic: "World Cup Scoring",
    prompt: "Who won the Golden Ball as best player at the 1998 FIFA World Cup despite Brazil losing the final to France?",
    options: ["Ronaldo Naz\xE1rio", "Zinedine Zidane", "Davor \u0160uker", "Rivaldo"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Ronaldo received the 1998 Golden Ball ahead of Davor \u0160uker and Lilian Thuram."
  },
  {
    id: "fiq-67",
    type: "football_iq",
    topic: "French Football",
    prompt: "Which French club won seven consecutive Ligue 1 championships between 2001\u201302 and 2007\u201308?",
    options: ["Olympique Lyonnais", "Marseille", "AS Monaco", "Bordeaux"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Juninho Pernambucano and Karim Benzema helped power Lyon\u2019s historic seven-in-a-row era."
  },
  {
    id: "fiq-68",
    type: "football_iq",
    topic: "Premier League Numbers",
    prompt: "Which Arsenal midfielder finished the 2015\u201316 Premier League season with 19 assists, one shy of Thierry Henry\u2019s record?",
    options: ["Mesut \xD6zil", "Santi Cazorla", "Cesc F\xE0bregas", "Alexis S\xE1nchez"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "\xD6zil created chances at record pace through the autumn and finished with 19 league assists."
  },
  {
    id: "fiq-69",
    type: "football_iq",
    topic: "Copa America",
    prompt: "Which South American nation holds the all-time record for the most Copa Am\xE9rica titles (16)?",
    options: ["Argentina", "Uruguay", "Brazil", "Chile"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Argentina moved past Uruguay (15) to 16 Copa Am\xE9rica crowns by winning the 2024 tournament in Miami."
  },
  {
    id: "fiq-70",
    type: "football_iq",
    topic: "European Royalty",
    prompt: "Which German club won three consecutive European Cups from 1974 to 1976 with Franz Beckenbauer and Gerd M\xFCller?",
    options: ["Bayern Munich", "Borussia M\xF6nchengladbach", "Hamburger SV", "Borussia Dortmund"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Bayern Munich defeated Atl\xE9tico Madrid, Leeds United, and Saint-\xC9tienne across three straight finals."
  },
  {
    id: "fiq-71",
    type: "football_iq",
    topic: "Premier League Classics",
    prompt: "Which midfielder holds the record for the most Premier League goals scored by a central midfielder (177)?",
    options: ["Frank Lampard", "Steven Gerrard", "Paul Scholes", "Yaya Tour\xE9"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Frank Lampard netted 177 Premier League goals\u2014and stands as Chelsea\u2019s all-time top scorer with 211."
  },
  {
    id: "fiq-72",
    type: "football_iq",
    topic: "World Cup Finals",
    prompt: "Which goalkeeper captained Italy to the 1982 FIFA World Cup title at age 40?",
    options: ["Dino Zoff", "Gianluca Pagliuca", "Walter Zenga", "Angelo Peruzzi"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Dino Zoff remains the oldest player ever to win the FIFA World Cup."
  },
  {
    id: "fiq-73",
    type: "football_iq",
    topic: "Champions League Lore",
    prompt: "Which Chelsea striker headed an 88th-minute equaliser and converted the winning penalty against Bayern Munich in the 2012 UCL final?",
    options: ["Didier Drogba", "Fernando Torres", "Salomon Kalou", "Nicolas Anelka"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Didier Drogba powered home Juan Mata\u2019s corner before slotting Chelsea\u2019s decisive spot-kick past Manuel Neuer."
  },
  {
    id: "fiq-74",
    type: "football_iq",
    topic: "World Cup Tactics",
    prompt: "Which Colombian midfielder won the 2014 FIFA World Cup Golden Boot with six goals?",
    options: ["James Rodr\xEDguez", "Radamel Falcao", "Juan Cuadrado", "Carlos Bacca"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "James Rodr\xEDguez scored in every match Colombia played, highlighted by his stunning chest-and-volley vs Uruguay."
  },
  {
    id: "fiq-75",
    type: "football_iq",
    topic: "English Football",
    prompt: "Who became the first \xA31 million footballer in British history when he signed for Nottingham Forest in 1979?",
    options: ["Trevor Francis", "Kenny Burns", "Peter Shilton", "Liam Brady"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Brian Clough signed Trevor Francis from Birmingham City before Francis headed Forest\u2019s 1979 European Cup winner."
  },
  {
    id: "fiq-76",
    type: "football_iq",
    topic: "Champions League Records",
    prompt: "Which Portuguese club did Benfica and Sporting rival Porto beat in the 1987 European Cup final with a Madjer backheel?",
    options: ["Bayern Munich", "Real Madrid", "Juventus", "PSV Eindhoven"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Rabah Madjer\u2019s improvised backheel sparked Porto\u2019s 2\u20131 comeback victory over Bayern Munich in Vienna."
  },
  {
    id: "fiq-77",
    type: "football_iq",
    topic: "Euro History",
    prompt: "Who became the first Italian goalkeeper to win UEFA Euro Player of the Tournament after starring in Euro 2020?",
    options: ["Gianluigi Donnarumma", "Gianluigi Buffon", "Salvatore Sirigu", "Francesco Toldo"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Donnarumma saved penalties in both the semi-final vs Spain and the Wembley final vs England."
  },
  {
    id: "fiq-78",
    type: "football_iq",
    topic: "Premier League History",
    prompt: "Which midfielder won Premier League titles in consecutive seasons with two different clubs (Leicester 2016 and Chelsea 2017)?",
    options: ["N\u2019Golo Kant\xE9", "Riyad Mahrez", "Danny Drinkwater", "Cesc F\xE0bregas"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "N\u2019Golo Kant\xE9 became the first outfield player in the Premier League era to win back-to-back titles with different clubs."
  },
  {
    id: "fiq-79",
    type: "football_iq",
    topic: "South American Football",
    prompt: "Which Brazilian striker holds the all-time club goalscoring record for a goalkeeper with 131 official goals?",
    options: ["Rog\xE9rio Ceni", "Jos\xE9 Luis Chilavert", "Ren\xE9 Higuita", "Jorge Campos"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "S\xE3o Paulo legend Rog\xE9rio Ceni converted 61 free-kicks, 69 penalties, and 1 goal from open play."
  },
  {
    id: "fiq-80",
    type: "football_iq",
    topic: "Champions League History",
    prompt: "Which Dutch club won the 1970 European Cup in Milan before Feyenoord\u2019s rivals Ajax won three in a row?",
    options: ["Feyenoord", "PSV Eindhoven", "AZ Alkmaar", "FC Twente"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Ernst Happel\u2019s Feyenoord defeated Celtic 2\u20131 after extra time at San Siro in May 1970."
  },
  {
    id: "fiq-81",
    type: "football_iq",
    topic: "World Cup Curiosities",
    prompt: "Which country was the only team at the 2010 FIFA World Cup to go through the entire tournament unbeaten?",
    options: ["New Zealand", "Spain", "Netherlands", "Germany"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "New Zealand drew all three group matches while champions Spain lost their opener 1\u20130 to Switzerland."
  },
  {
    id: "fiq-82",
    type: "football_iq",
    topic: "Ballon d\u2019Or Winners",
    prompt: "Which German sweeper won the 1996 Ballon d\u2019Or after anchoring Germany to Euro 96 victory in England?",
    options: ["Matthias Sammer", "Lothar Matth\xE4us", "J\xFCrgen Klinsmann", "Andreas M\xF6ller"],
    correctIndex: 0,
    difficulty: 3,
    explanation: "Borussia Dortmund\u2019s Matthias Sammer edged Ronaldo Naz\xE1rio by a single voting point in 1996."
  },
  {
    id: "fiq-83",
    type: "football_iq",
    topic: "Premier League Numbers",
    prompt: "Which English club holds the Premier League record for most points in a single season (100 in 2017\u201318)?",
    options: ["Manchester City", "Liverpool", "Chelsea", "Arsenal"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Pep Guardiola\u2019s Centurions reached 100 points via Gabriel Jesus\u2019s stoppage-time chip at Southampton."
  },
  {
    id: "fiq-84",
    type: "football_iq",
    topic: "World Cup Records",
    prompt: "How many men\u2019s FIFA World Cups has Brazil won\u2014the highest total of any nation?",
    options: ["5 titles", "4 titles", "6 titles", "3 titles"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Brazil lifted the trophy in 1958, 1962, 1970, 1994, and 2002."
  },
  {
    id: "fiq-85",
    type: "football_iq",
    topic: "Champions League Lore",
    prompt: "Which defender headed Real Madrid\u2019s dramatic 92:48 equaliser in the 2014 Champions League final against Atl\xE9tico Madrid?",
    options: ["Sergio Ramos", "Pepe", "Rapha\xEBl Varane", "Marcelo"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Sergio Ramos headed Luka Modri\u0107\u2019s corner past Thibaut Courtois to force extra time before Real won 4\u20131."
  },
  {
    id: "fiq-86",
    type: "football_iq",
    topic: "Euro History",
    prompt: "Which French forward scored a record nine goals in a single tournament to fire France to Euro 1984?",
    options: ["Michel Platini", "Jean Tigana", "Alain Giresse", "Dominique Rocheteau"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Michel Platini scored in all five of France\u2019s matches at Euro 84, including two hat-tricks."
  },
  {
    id: "fiq-87",
    type: "football_iq",
    topic: "German Football",
    prompt: "Which German club won the 1983 European Cup final in Athens by defeating Juventus 1\u20130?",
    options: ["Hamburger SV", "Bayern Munich", "Borussia Dortmund", "Werder Bremen"],
    correctIndex: 0,
    difficulty: 3,
    explanation: "Felix Magath curled home the early winner as Ernst Happel\u2019s HSV toppled star-studded Juventus."
  },
  {
    id: "fiq-88",
    type: "football_iq",
    topic: "Champions League Icons",
    prompt: "Which Liverpool and Real Madrid midfielder won the Champions League in 2005 with Liverpool and 2014 with Real Madrid?",
    options: ["Xabi Alonso", "Michael Owen", "Steve McManaman", "\xC1lvaro Arbeloa"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Xabi Alonso scored the rebound in Istanbul 2005 and won La D\xE9cima with Madrid nine years later."
  },
  {
    id: "fiq-89",
    type: "football_iq",
    topic: "Premier League Strikers",
    prompt: "Which Egyptian forward broke the 38-game Premier League scoring record with 32 goals in 2017\u201318?",
    options: ["Mohamed Salah", "Harry Kane", "Luis Su\xE1rez", "Cristiano Ronaldo"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Salah\u2019s 32-goal debut campaign at Liverpool broke the 38-match mark before Erling Haaland hit 36 in 2022\u201323."
  },
  {
    id: "fiq-90",
    type: "football_iq",
    topic: "World Cup Moments",
    prompt: "Who scored the winning penalty for Italy in the 2006 FIFA World Cup final shootout against France?",
    options: ["Fabio Grosso", "Alessandro Del Piero", "Andrea Pirlo", "Daniele De Rossi"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Left-back Fabio Grosso tucked away Italy\u2019s fifth spot-kick in Berlin after David Trezeguet struck the crossbar."
  },
  {
    id: "fiq-91",
    type: "football_iq",
    topic: "La Liga Champions",
    prompt: "Which manager won his first Champions League title as Barcelona coach in 2009\u2014completing an unprecedented sextuple?",
    options: ["Pep Guardiola", "Frank Rijkaard", "Luis Enrique", "Tito Vilanova"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Pep Guardiola lifted all six available trophies in 2009 during his maiden senior managerial cycle."
  },
  {
    id: "fiq-92",
    type: "football_iq",
    topic: "Champions League Drama",
    prompt: "Which Barcelona forward scored twice in the final minutes as Barca stunned PSG 6\u20131 in La Remontada in 2017?",
    options: ["Neymar", "Luis Su\xE1rez", "Ivan Rakiti\u0107", "Sergi Roberto"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Neymar curled in a free-kick, converted a penalty, and clipped the assist for Sergi Roberto\u2019s 95th-minute winner."
  },
  {
    id: "fiq-93",
    type: "football_iq",
    topic: "World Cup Champions",
    prompt: "Which coach guided France to the 2018 World Cup title, becoming only the third man to win the tournament as player and manager?",
    options: ["Didier Deschamps", "Aim\xE9 Jacquet", "Laurent Blanc", "Zinedine Zidane"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Deschamps followed Brazil\u2019s M\xE1rio Zagallo and Germany\u2019s Franz Beckenbauer by winning as both player (1998) and coach (2018)."
  },
  {
    id: "fiq-94",
    type: "football_iq",
    topic: "Premier League Origins",
    prompt: "Who scored the very first goal in the newly formed English Premier League in August 1992?",
    options: ["Brian Deane", "Teddy Sheringham", "Eric Cantona", "Ian Wright"],
    correctIndex: 0,
    difficulty: 3,
    explanation: "Sheffield United striker Brian Deane headed past Peter Schmeichel inside five minutes against Manchester United."
  },
  {
    id: "fiq-95",
    type: "football_iq",
    topic: "Champions League Finals",
    prompt: "Which Serbian club won the 1991 European Cup final on penalties against Marseille in Bari?",
    options: ["Red Star Belgrade", "Partizan Belgrade", "Dinamo Zagreb", "Hajduk Split"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Red Star Belgrade lifted the trophy with Darko Pan\u010Dev, Robert Prosine\u010Dki, and Dejan Savi\u0107evi\u0107."
  },
  {
    id: "fiq-96",
    type: "football_iq",
    topic: "Italian Legends",
    prompt: "Which Italian club icon spent his entire 25-year senior playing career at AS Roma from 1993 to 2017?",
    options: ["Francesco Totti", "Daniele De Rossi", "Alessandro Florenzi", "Giuseppe Giannini"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Francesco Totti made 786 appearances and scored 307 goals exclusively in the Giallorossi shirt."
  },
  {
    id: "fiq-97",
    type: "football_iq",
    topic: "World Cup Scoring",
    prompt: "Which teenage French star scored twice against Argentina in the 2018 Round of 16 and netted a hat-trick in the 2022 final?",
    options: ["Kylian Mbapp\xE9", "Antoine Griezmann", "Ousmane Demb\xE9l\xE9", "Olivier Giroud"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Mbapp\xE9 became only the second player after Geoff Hurst to score a hat-trick in a men\u2019s World Cup final."
  },
  {
    id: "fiq-98",
    type: "football_iq",
    topic: "Champions League Milestones",
    prompt: "Which Norwegian striker became the youngest and fastest player in history to reach 40 UEFA Champions League goals?",
    options: ["Erling Haaland", "Kylian Mbapp\xE9", "Karim Benzema", "Ruud van Nistelrooy"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Haaland hit 40 Champions League goals in just 35 matches across Red Bull Salzburg, Dortmund, and Man City."
  },
  {
    id: "fiq-99",
    type: "football_iq",
    topic: "Modern Euros",
    prompt: "Which teenage Spanish winger won UEFA Euro 2024 Young Player of the Tournament at age 17?",
    options: ["Lamine Yamal", "Nico Williams", "Pedri", "Gavi"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Lamine Yamal turned 17 the day before the Berlin final and recorded four assists plus a stunning semi-final goal vs France."
  },
  {
    id: "fiq-100",
    type: "football_iq",
    topic: "Ballon d\u2019Or Winners",
    prompt: "Which Manchester City and Spain midfielder won the 2024 men\u2019s Ballon d\u2019Or in Paris?",
    options: ["Rodri", "Vin\xEDcius J\xFAnior", "Jude Bellingham", "Dani Carvajal"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Rodri claimed the 2024 Ballon d\u2019Or after winning Euro 2024 Player of the Tournament and four straight Premier League titles."
  },
  {
    id: "fiq-101",
    type: "football_iq",
    topic: "English Football",
    prompt: "Which London club broke a 120-year wait for major silverware by winning the 2025 FA Cup against Manchester City?",
    options: ["Crystal Palace", "Fulham", "Brentford", "West Ham United"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Crystal Palace won 1\u20130 at Wembley before following up with the 2026 UEFA Conference League."
  },
  {
    id: "fiq-102",
    type: "football_iq",
    topic: "Champions League Modern Era",
    prompt: "Which French club finally won their first UEFA Champions League title in 2025 under Luis Enrique?",
    options: ["Paris Saint-Germain", "AS Monaco", "Marseille", "Lille"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Paris Saint-Germain captured the 2025 crown in Munich and defended it in Budapest in 2026."
  },
  {
    id: "fiq-103",
    type: "football_iq",
    topic: "Premier League Champions",
    prompt: "Which manager led Liverpool to a record-equalling 20th English top-flight title in his debut 2024\u201325 season?",
    options: ["Arne Slot", "J\xFCrgen Klopp", "Xabi Alonso", "R\xFAben Amorim"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Arne Slot guided Liverpool smoothly to the 2024\u201325 Premier League championship in his first campaign at Anfield."
  },
  {
    id: "fiq-104",
    type: "football_iq",
    topic: "Ballon d\u2019Or History",
    prompt: "Who won the 2025 men\u2019s Ballon d\u2019Or after firing Paris Saint-Germain to their maiden UEFA Champions League title?",
    options: ["Ousmane Demb\xE9l\xE9", "Lamine Yamal", "Kylian Mbapp\xE9", "Raphinha"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Ousmane Demb\xE9l\xE9 claimed the 2025 Ballon d\u2019Or following PSG\u2019s Champions League breakthrough."
  },
  {
    id: "fiq-105",
    type: "football_iq",
    topic: "World Cup History",
    prompt: "Which player won the 1966 World Cup final Player of the Match acclaim by scoring the first\u2014and only\u2014men\u2019s final hat-trick until 2022?",
    options: ["Geoff Hurst", "Bobby Charlton", "Roger Hunt", "Martin Peters"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Sir Geoff Hurst scored three times as England defeated West Germany 4\u20132 after extra time at Wembley."
  },
  {
    id: "fiq-106",
    type: "football_iq",
    topic: "Premier League Records",
    prompt: "Who holds the all-time Premier League assists record with 162 assists across his 22-season career?",
    options: ["Ryan Giggs", "Cesc F\xE0bregas", "Kevin De Bruyne", "Wayne Rooney"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Ryan Giggs recorded 162 Premier League assists, ahead of Cesc F\xE0bregas (111) and Kevin De Bruyne."
  }
];

// src/data/dailyQuizBank.ts
var CORE_DAILY_QUIZ_KNOWLEDGE_BANK = [
  {
    id: "fiq-1",
    type: "football_iq",
    topic: "Premier League Records",
    prompt: "Who scored the fastest hat-trick in Premier League history (2m 56s) against Aston Villa in 2015?",
    options: ["Sadio Man\xE9", "Robbie Fowler", "Sergio Ag\xFCero", "Alan Shearer"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Sadio Man\xE9 struck three times in 2 minutes 56 seconds for Southampton against Aston Villa in May 2015."
  },
  {
    id: "fiq-2",
    type: "football_iq",
    topic: "Champions League Origin",
    prompt: "Which club won the inaugural rebranded UEFA Champions League final in 1993?",
    options: ["Marseille", "AC Milan", "Ajax", "Barcelona"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Olympique de Marseille defeated AC Milan 1\u20130 in Munich via Basile Boli\u2019s header to claim the 1992\u201393 Champions League."
  },
  {
    id: "fiq-3",
    type: "football_iq",
    topic: "World Cup History",
    prompt: "Which nation became the first to win a men\u2019s FIFA World Cup outside its own home continent?",
    options: ["Brazil", "Italy", "Argentina", "West Germany"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Brazil lifted the 1958 World Cup in Sweden\u2014the first time a South American side won the tournament in Europe."
  },
  {
    id: "fiq-4",
    type: "football_iq",
    topic: "Manager Milestones",
    prompt: "Who became the first manager to win the UEFA Champions League with two different clubs?",
    options: ["Ottmar Hitzfeld", "Carlo Ancelotti", "Jos\xE9 Mourinho", "Jupp Heynckes"],
    correctIndex: 0,
    difficulty: 3,
    explanation: "Ottmar Hitzfeld won the Champions League with Borussia Dortmund in 1997 and Bayern Munich in 2001."
  },
  {
    id: "fiq-5",
    type: "football_iq",
    topic: "World Cup Scoring",
    prompt: "Who holds the all-time men\u2019s FIFA World Cup goalscoring record with 16 tournament goals?",
    options: ["Miroslav Klose", "Ronaldo Naz\xE1rio", "Gerd M\xFCller", "Just Fontaine"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Miroslav Klose scored 16 goals across four World Cups (2002\u20132014), passing Ronaldo\u2019s tally of 15 in 2014."
  },
  {
    id: "fiq-6",
    type: "football_iq",
    topic: "Champions League Nights",
    prompt: "Against which German club did Lionel Messi score five goals in a single Champions League knockout match in 2012?",
    options: ["Bayer Leverkusen", "Bayern Munich", "Schalke 04", "Werder Bremen"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Messi netted five times in Barcelona\u2019s 7\u20131 Round of 16 victory over Bayer Leverkusen at Camp Nou in March 2012."
  },
  {
    id: "fiq-7",
    type: "football_iq",
    topic: "European Cup Heritage",
    prompt: "Which English club won back-to-back European Cups in 1979 and 1980 under Brian Clough?",
    options: ["Nottingham Forest", "Aston Villa", "Leeds United", "Derby County"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Nottingham Forest beat Malm\xF6 in 1979 and Hamburg in 1980 to win consecutive European Cups."
  },
  {
    id: "fiq-8",
    type: "football_iq",
    topic: "Ballon d\u2019Or History",
    prompt: "Who remains the only goalkeeper ever to win the Ballon d\u2019Or, claiming the prize in 1963?",
    options: ["Lev Yashin", "Dino Zoff", "Gianluigi Buffon", "Manuel Neuer"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Soviet icon Lev Yashin won the 1963 Ballon d\u2019Or and remains the sole goalkeeper to lift the award."
  },
  {
    id: "fiq-9",
    type: "football_iq",
    topic: "Champions League Finals",
    prompt: "Which AC Milan defender scored after 52 seconds in the 2005 Champions League final in Istanbul?",
    options: ["Paolo Maldini", "Alessandro Nesta", "Cafu", "Jaap Stam"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Paolo Maldini volleyed Milan ahead in the opening minute before Liverpool famously fought back from 3\u20130 down."
  },
  {
    id: "fiq-10",
    type: "football_iq",
    topic: "European Championship Shocks",
    prompt: "Which country stunned hosts Portugal 1\u20130 in the UEFA Euro 2004 final?",
    options: ["Greece", "Czech Republic", "Denmark", "Croatia"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Angelos Charisteas headed home in Lisbon as Greece completed one of international football\u2019s biggest shocks."
  },
  {
    id: "fiq-11",
    type: "football_iq",
    topic: "Serie A Invincibles",
    prompt: "Which Italian club went the entire 38-match 2011\u201312 Serie A season unbeaten under Antonio Conte?",
    options: ["Juventus", "AC Milan", "Inter Milan", "Napoli"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Juventus finished 2011\u201312 with 23 wins, 15 draws, and 0 defeats to reclaim the Scudetto."
  },
  {
    id: "fiq-12",
    type: "football_iq",
    topic: "World Cup Breakthroughs",
    prompt: "Which African nation became the first to reach a men\u2019s FIFA World Cup semi-final in 2022?",
    options: ["Morocco", "Senegal", "Ghana", "Cameroon"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Morocco knocked out Spain and Portugal in Qatar 2022 to become Africa\u2019s first men\u2019s World Cup semi-finalists."
  },
  {
    id: "fiq-13",
    type: "football_iq",
    topic: "World Record Transfers",
    prompt: "Which club signed Zinedine Zidane from Juventus for a then world-record fee in 2001?",
    options: ["Real Madrid", "Barcelona", "Manchester United", "Inter Milan"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Real Madrid signed Zinedine Zidane for around \u20AC77.5M in July 2001 during their Gal\xE1cticos era."
  },
  {
    id: "fiq-14",
    type: "football_iq",
    topic: "Premier League Golden Boot",
    prompt: "How many Premier League goals did Erling Haaland score to break the single-season record in 2022\u201323?",
    options: ["36 goals", "34 goals", "32 goals", "38 goals"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Haaland scored 36 goals in his debut Premier League campaign, passing Alan Shearer and Andy Cole\u2019s 34-goal mark."
  },
  {
    id: "fiq-15",
    type: "football_iq",
    topic: "World Cup Origins",
    prompt: "Which nation hosted and won the very first FIFA World Cup tournament in 1930?",
    options: ["Uruguay", "Argentina", "Brazil", "Italy"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Uruguay defeated neighbours Argentina 4\u20132 in Montevideo to win the inaugural 1930 World Cup."
  },
  {
    id: "fiq-16",
    type: "football_iq",
    topic: "Champions League Contenders",
    prompt: "Which French club did Didier Deschamps guide to the 2004 UEFA Champions League final?",
    options: ["AS Monaco", "Lyon", "Paris Saint-Germain", "Bordeaux"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "AS Monaco eliminated Real Madrid and Chelsea before falling 3\u20130 to Jos\xE9 Mourinho\u2019s Porto in Gelsenkirchen."
  },
  {
    id: "fiq-17",
    type: "football_iq",
    topic: "World Cup Finals",
    prompt: "Who scored the 116th-minute extra-time winner for Spain in the 2010 FIFA World Cup final?",
    options: ["Andr\xE9s Iniesta", "David Villa", "Xavi Hern\xE1ndez", "Fernando Torres"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Andr\xE9s Iniesta struck late in extra time at Soccer City to hand Spain their first World Cup crown."
  },
  {
    id: "fiq-18",
    type: "football_iq",
    topic: "European Trophy Classics",
    prompt: "Which Scottish club did Alex Ferguson lead to the 1983 European Cup Winners\u2019 Cup title by beating Real Madrid?",
    options: ["Aberdeen", "Celtic", "Rangers", "Dundee United"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Aberdeen upset Real Madrid 2\u20131 after extra time in Gothenburg in May 1983."
  },
  {
    id: "fiq-19",
    type: "football_iq",
    topic: "European Finals",
    prompt: "Which Italian club won the inaugural UEFA Europa Conference League in 2022 under Jos\xE9 Mourinho?",
    options: ["AS Roma", "Fiorentina", "Lazio", "Atalanta"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "AS Roma defeated Feyenoord 1\u20130 in Tirana via Nicol\xF2 Zaniolo\u2019s first-half finish."
  },
  {
    id: "fiq-20",
    type: "football_iq",
    topic: "Euro Final Classics",
    prompt: "Which Dutch striker scored an iconic acute-angle volley in the Euro 1988 final against the Soviet Union?",
    options: ["Marco van Basten", "Ruud Gullit", "Dennis Bergkamp", "Ronald Koeman"],
    correctIndex: 0,
    difficulty: 2,
    explanation: "Marco van Basten\u2019s back-post volley sealed the Netherlands\u2019 2\u20130 victory in Munich."
  },
  {
    id: "fiq-21",
    type: "football_iq",
    topic: "Premier League History",
    prompt: "Which manager steered Leicester City to their famous 2015\u201316 Premier League title triumph?",
    options: ["Claudio Ranieri", "Brendan Rodgers", "Nigel Pearson", "Roberto Mancini"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Claudio Ranieri\u2019s Foxes stunned football by winning the 2015\u201316 Premier League by ten clear points."
  },
  {
    id: "fiq-22",
    type: "football_iq",
    topic: "Bundesliga Champions",
    prompt: "Which club ended Bayern Munich\u2019s 11-year Bundesliga title streak by going unbeaten in 2023\u201324?",
    options: ["Bayer Leverkusen", "Borussia Dortmund", "RB Leipzig", "VfB Stuttgart"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Xabi Alonso\u2019s Bayer Leverkusen won the 2023\u201324 Bundesliga without losing a single league game."
  },
  {
    id: "fiq-23",
    type: "football_iq",
    topic: "South American Finals",
    prompt: 'Which Argentine forward scored the "Goal of the Century" against England in the 1986 World Cup quarter-final?',
    options: ["Diego Maradona", "Mario Kempes", "Gabriel Batistuta", "Jorge Valdano"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Minutes after his famous first goal, Diego Maradona dribbled from inside his own half to score in Mexico City."
  },
  {
    id: "fiq-24",
    type: "football_iq",
    topic: "World Cup Winners",
    prompt: "Who controlled Andr\xE9 Sch\xFCrrle\u2019s cross and volleyed Germany\u2019s 113th-minute winner in the 2014 World Cup final?",
    options: ["Mario G\xF6tze", "Thomas M\xFCller", "Mesut \xD6zil", "Toni Kroos"],
    correctIndex: 0,
    difficulty: 1,
    explanation: "Substitute Mario G\xF6tze scored in extra time at the Maracan\xE3 to defeat Argentina 1\u20130."
  }
];
var DAILY_QUIZ_KNOWLEDGE_BANK = [
  ...CORE_DAILY_QUIZ_KNOWLEDGE_BANK,
  ...EXTRA_FOOTBALL_IQ_BANK
];

// src/utils/dailyQuiz.ts
var CET_TIMEZONE = "Europe/Berlin";
function getBerlinParts(date) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: CET_TIMEZONE,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  const parts = formatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second
  };
}
function getCurrentCetDateKey(now = /* @__PURE__ */ new Date()) {
  const { year, month, day } = getBerlinParts(now);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// src/utils/dailyArchive.ts
var ARCHIVE_START_DATE_KEY = "2026-12-16";
function hashSeedString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function createDateSeededPrng(scope, dateKey) {
  let state = hashSeedString(`${scope}:${dateKey}`) || 1;
  return () => {
    state = state + 1831565813 | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function deterministicShuffle(items, rand) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function parseCetDateUtcMs(dateKey) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
}
function getDayIndexFromLaunch(dateKey) {
  const startMs = parseCetDateUtcMs(ARCHIVE_START_DATE_KEY) ?? 0;
  const targetMs = parseCetDateUtcMs(dateKey) ?? startMs;
  const delta = Math.round((targetMs - startMs) / 864e5);
  return delta >= 0 ? delta : Math.abs(delta);
}
function pickBatchFromCycle(sortedItems, batchSize, scope, dateKey, idOf) {
  const len = sortedItems.length;
  if (len <= batchSize) {
    return deterministicShuffle([...sortedItems], createDateSeededPrng(scope, dateKey)).slice(
      0,
      batchSize
    );
  }
  const rawDayIndex = getDayIndexFromLaunch(dateKey);
  const boundedDayIndex = rawDayIndex % Math.max(len * 4, 365);
  let cycle = 0;
  let bag = deterministicShuffle(
    [...sortedItems],
    createDateSeededPrng(`${scope}-cycle`, String(cycle))
  );
  let prevIds = /* @__PURE__ */ new Set();
  let currentBatch = [];
  for (let day = 0; day <= boundedDayIndex; day++) {
    const picked = [];
    const deferred = [];
    const pickedIds = /* @__PURE__ */ new Set();
    for (const item of bag) {
      const id = idOf(item);
      if (picked.length < batchSize && !prevIds.has(id) && !pickedIds.has(id)) {
        picked.push(item);
        pickedIds.add(id);
      } else {
        deferred.push(item);
      }
    }
    while (picked.length < batchSize) {
      cycle += 1;
      const nextCycleItems = deterministicShuffle(
        [...sortedItems],
        createDateSeededPrng(`${scope}-cycle`, String(cycle))
      );
      for (const item of nextCycleItems) {
        const id = idOf(item);
        if (picked.length < batchSize && !prevIds.has(id) && !pickedIds.has(id)) {
          picked.push(item);
          pickedIds.add(id);
        } else {
          deferred.push(item);
        }
      }
    }
    bag = deferred;
    prevIds = pickedIds;
    currentBatch = picked;
  }
  return currentBatch;
}

// src/utils/storage.ts
var EMPTY_MODE_BEST = {
  bestScore: 0,
  bestAccuracy: 0,
  bestStreak: 0,
  matchesPlayed: 0
};
var DEFAULT_MODE_BESTS = {
  chronology: { ...EMPTY_MODE_BEST },
  rare_call: { ...EMPTY_MODE_BEST },
  true_false: { ...EMPTY_MODE_BEST },
  club_trail: { ...EMPTY_MODE_BEST },
  career_trail: { ...EMPTY_MODE_BEST }
};
function fisherYatesShuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
var SEEN_IDS_SUFFIX_PREFIX = "seen_ids_v1_";
var GUEST_SEEN_IDS_PREFIX = "goalline_guest_seen_ids_v1_";
function normalizeSeenModeKey(modeKey) {
  return modeKey.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
}
function loadSeenQuestionIds(modeKey) {
  const cleanKey = normalizeSeenModeKey(modeKey);
  if (isGuestOrUnauthenticated()) {
    try {
      if (typeof sessionStorage !== "undefined") {
        const raw = sessionStorage.getItem(`${GUEST_SEEN_IDS_PREFIX}${cleanKey}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.filter((x) => typeof x === "string");
          }
        }
      }
    } catch {
    }
    return getGuestMemoryValue(`guest_seen_${cleanKey}`) ?? [];
  }
  try {
    const raw = localStorage.getItem(
      `${getUserStoragePrefix()}${SEEN_IDS_SUFFIX_PREFIX}${cleanKey}`
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function saveSeenQuestionIds(modeKey, ids) {
  const cleanKey = normalizeSeenModeKey(modeKey);
  const deduped = Array.from(new Set(ids.filter((id) => typeof id === "string" && id.length > 0)));
  if (isGuestOrUnauthenticated()) {
    setGuestMemoryValue(`guest_seen_${cleanKey}`, deduped);
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(`${GUEST_SEEN_IDS_PREFIX}${cleanKey}`, JSON.stringify(deduped));
      }
    } catch {
    }
    return;
  }
  try {
    localStorage.setItem(
      `${getUserStoragePrefix()}${SEEN_IDS_SUFFIX_PREFIX}${cleanKey}`,
      JSON.stringify(deduped)
    );
  } catch {
  }
}
function pickUnseenWithCycle(params) {
  const { items, count, modeKey, getId } = params;
  if (items.length === 0 || count <= 0) return [];
  const targetCount = Math.min(count, items.length);
  const seenSet = new Set(loadSeenQuestionIds(modeKey));
  const unseen = [];
  const seen = [];
  for (const item of items) {
    if (seenSet.has(getId(item))) {
      seen.push(item);
    } else {
      unseen.push(item);
    }
  }
  if (unseen.length >= targetCount) {
    const picked2 = fisherYatesShuffle(unseen).slice(0, targetCount);
    saveSeenQuestionIds(modeKey, [...seenSet, ...picked2.map(getId)]);
    return picked2;
  }
  const pickedUnseen = fisherYatesShuffle(unseen);
  const needed = targetCount - pickedUnseen.length;
  const overflow = fisherYatesShuffle(seen).slice(0, needed);
  const picked = fisherYatesShuffle([...pickedUnseen, ...overflow]);
  saveSeenQuestionIds(modeKey, picked.map(getId));
  return picked;
}

// src/data/curatedPool.ts
var LEGACY_CURATED_CHRONOLOGY = [
  {
    id: "cur-chron-1",
    type: "chronology",
    topic: "Premier League Era",
    prompt: "Order these landmark Premier League moments from earliest to latest.",
    difficulty: 1,
    note: "Modern Premier League milestones from 2004 to 2020.",
    items: [
      { id: "c1-a", label: "Arsenal finish unbeaten", year: 2004, detail: "26 wins, 12 draws, 0 defeats" },
      { id: "c1-b", label: "Aguero scores 93:20 title winner", year: 2012, detail: "Man City beat QPR 3-2" },
      { id: "c1-c", label: "Leicester win the Premier League", year: 2016, detail: "5000-1 outsiders under Ranieri" },
      { id: "c1-d", label: "Liverpool end 30-year title wait", year: 2020, detail: "Klopp clinches title with 99 pts" }
    ],
    explanation: "Arsenal went unbeaten in 2003-04, City struck at 93:20 in 2012, Leicester shocked England in 2016, and Liverpool won in 2020."
  },
  {
    id: "cur-chron-2",
    type: "chronology",
    topic: "World Record Transfers",
    prompt: "Order these world-record football transfer fees from earliest to latest.",
    difficulty: 2,
    note: "World-record transfer sequence from Zidane (2001) to Neymar (2017).",
    items: [
      { id: "c2-a", label: "Zidane joins Real Madrid", year: 2001, detail: "From Juventus for \u20AC77.5m" },
      { id: "c2-b", label: "Ronaldo joins Real Madrid", year: 2009, detail: "From Manchester United for \xA380m" },
      { id: "c2-c", label: "Bale joins Real Madrid", year: 2013, detail: "From Tottenham for \u20AC100.8m" },
      { id: "c2-d", label: "Neymar joins PSG", year: 2017, detail: "\u20AC222m release clause from Barcelona" }
    ],
    explanation: "Real Madrid broke the world record in 2001, 2009, and 2013 before PSG triggered Neymar\u2019s \u20AC222m clause in 2017."
  },
  {
    id: "cur-chron-3",
    type: "chronology",
    topic: "Champions League Finals",
    prompt: "Order these iconic Champions League final triumphs from earliest to latest.",
    difficulty: 2,
    note: "Classic UCL finals from 1999 Camp Nou to 2014 Lisbon.",
    items: [
      { id: "c3-a", label: "Man Utd win treble in Barcelona", year: 1999, detail: "Sheringham and Solskjaer vs Bayern" },
      { id: "c3-b", label: "Liverpool Miracle of Istanbul", year: 2005, detail: "3-3 after 0-3 down vs AC Milan" },
      { id: "c3-c", label: "Chelsea win first UCL in Munich", year: 2012, detail: "Drogba equaliser and winning spot-kick" },
      { id: "c3-d", label: "Real Madrid win La Decima", year: 2014, detail: "Ramos 92:48 header vs Atletico" }
    ],
    explanation: "Camp Nou (1999) came first, followed by Istanbul (2005), Munich (2012), and Real Madrid\u2019s 10th crown in Lisbon (2014)."
  },
  {
    id: "cur-chron-4",
    type: "chronology",
    topic: "World Cup History",
    prompt: "Order these FIFA World Cup finals from earliest to latest.",
    difficulty: 1,
    note: "Four modern World Cup finals from 1998 to 2014.",
    items: [
      { id: "c4-a", label: "France win home World Cup", year: 1998, detail: "3-0 vs Brazil in Saint-Denis" },
      { id: "c4-b", label: "Ronaldo nets twice in Yokohama", year: 2002, detail: "Brazil beat Germany 2-0" },
      { id: "c4-c", label: "Iniesta wins World Cup for Spain", year: 2010, detail: "Spain beat Netherlands 1-0 AET" },
      { id: "c4-d", label: "Gotze seals Germany triumph in Rio", year: 2014, detail: "Germany beat Argentina 1-0 AET" }
    ],
    explanation: "France triumphed in 1998, Brazil won their fifth in 2002, Spain claimed their first in 2010, and Germany won in Rio in 2014."
  },
  {
    id: "cur-chron-5",
    type: "chronology",
    topic: "European Championship Glory",
    prompt: "Order these UEFA European Championship winners from earliest to latest.",
    difficulty: 2,
    note: "Euro breakthroughs from Denmark (1992) to Italy (2021).",
    items: [
      { id: "c5-a", label: "Denmark stun Europe as late entrants", year: 1992, detail: "Beat Germany 2-0 in Gothenburg" },
      { id: "c5-b", label: "Greece stun hosts Portugal in Lisbon", year: 2004, detail: "Charisteas header seals 1-0 final" },
      { id: "c5-c", label: "Portugal lift first Euros in Paris", year: 2016, detail: "Eder strikes in extra time" },
      { id: "c5-d", label: "Italy triumph on penalties at Wembley", year: 2021, detail: "Donnarumma saves against England" }
    ],
    explanation: "Denmark shocked Europe in 1992, Greece in 2004, Portugal in 2016, and Italy won the delayed Euro 2020 tournament in 2021."
  },
  {
    id: "cur-chron-6",
    type: "chronology",
    topic: "Ballon d\u2019Or Milestones",
    prompt: "Order these Ballon d\u2019Or wins from earliest to latest.",
    difficulty: 3,
    note: "Selected Ballon d\u2019Or milestones from George Weah (1995) to Luka Modric (2018).",
    items: [
      { id: "c6-a", label: "George Weah wins Ballon d\u2019Or", year: 1995, detail: "First African winner" },
      { id: "c6-b", label: "Michael Owen wins Ballon d\u2019Or", year: 2001, detail: "Cup treble & Germany hat-trick" },
      { id: "c6-c", label: "Kaka wins Ballon d\u2019Or", year: 2007, detail: "Last winner before Messi-Ronaldo era" },
      { id: "c6-d", label: "Luka Modric wins Ballon d\u2019Or", year: 2018, detail: "UCL three-peat & World Cup Golden Ball" }
    ],
    explanation: "Weah won in 1995, Owen in 2001, Kaka in 2007, and Modric snapped the 10-year duopoly in 2018."
  },
  {
    id: "cur-chron-7",
    type: "chronology",
    topic: "Coaching Milestones",
    prompt: "Order these managerial appointments/departures from earliest to latest.",
    difficulty: 2,
    note: "Era-defining managerial shifts from Wenger (1996) to Ferguson\u2019s retirement (2013).",
    items: [
      { id: "c7-a", label: "Wenger joins Arsenal", year: 1996, detail: "Joined from Nagoya Grampus Eight" },
      { id: "c7-b", label: "Mourinho takes charge at Chelsea", year: 2004, detail: 'Proclaims himself the "Special One"' },
      { id: "c7-c", label: "Guardiola appointed Barcelona boss", year: 2008, detail: "Won the sextuple in his debut cycle" },
      { id: "c7-d", label: "Alex Ferguson retires at Man Utd", year: 2013, detail: "Ended 26-year reign with 13th PL title" }
    ],
    explanation: "Wenger arrived in 1996, Mourinho landed at Chelsea in 2004, Guardiola stepped up in 2008, and Ferguson retired in 2013."
  },
  {
    id: "cur-chron-8",
    type: "chronology",
    topic: "European Giants",
    prompt: "Order these landmark European club breakthroughs from earliest to latest.",
    difficulty: 2,
    note: "European Cup & UCL club milestones from Ajax (1995) to Man City (2023).",
    items: [
      { id: "c8-a", label: "Ajax win UCL in Vienna", year: 1995, detail: "Kluivert scores winner vs AC Milan" },
      { id: "c8-b", label: "Mourinho\u2019s Porto win UCL", year: 2004, detail: "Beat Monaco 3-0 in Gelsenkirchen" },
      { id: "c8-c", label: "Inter Milan complete Italian treble", year: 2010, detail: "Milito brace sinks Bayern in Madrid" },
      { id: "c8-d", label: "Man City win first Champions League", year: 2023, detail: "Rodri strike vs Inter in Istanbul" }
    ],
    explanation: "Ajax triumphed in 1995, Porto shocked Europe in 2004, Inter sealed the treble in 2010, and Man City won in 2023."
  }
];
var CURATED_CHRONOLOGY = [
  ...LEGACY_CURATED_CHRONOLOGY,
  ...CHRONOLOGY_BANK
];
var LEGACY_CURATED_RARE_CALL = [
  {
    id: "cur-rare-1",
    type: "rare_call",
    topic: "Cross-Border Elite",
    prompt: "Name a player who won the UEFA Champions League / European Cup with at least two different clubs.",
    criteria: "Must have won the Champions League or European Cup with 2+ different teams.",
    hint: "Think of versatile midfielders, defenders, or squad players across Real Madrid, Milan, Chelsea, Bayern, or Ajax.",
    difficulty: 2,
    note: "Includes PSG 2025/2026 repeat winners Achraf Hakimi and Lucas Hernandez.",
    validAnswers: [
      { name: "Cristiano Ronaldo", aliases: ["ronaldo", "cr7"], rarityScore: 14, distanceMeters: 16, note: "Man Utd (2008), Real Madrid (4x)" },
      { name: "Toni Kroos", aliases: ["kroos"], rarityScore: 22, distanceMeters: 24, note: "Bayern Munich, Real Madrid" },
      { name: "Clarence Seedorf", aliases: ["seedorf"], rarityScore: 26, distanceMeters: 28, note: "Ajax, Real Madrid, AC Milan" },
      { name: "Xabi Alonso", aliases: ["alonso"], rarityScore: 34, distanceMeters: 36, note: "Liverpool, Real Madrid" },
      { name: "Gerard Pique", aliases: ["pique"], rarityScore: 38, distanceMeters: 40, note: "Man Utd, Barcelona" },
      { name: "Samuel Eto\u2019o", aliases: ["etoo", "eto'o", "samuel etoo"], rarityScore: 42, distanceMeters: 44, note: "Barcelona, Inter Milan" },
      { name: "David Alaba", aliases: ["alaba"], rarityScore: 45, distanceMeters: 47, note: "Bayern Munich, Real Madrid" },
      { name: "Thiago Alcantara", aliases: ["thiago"], rarityScore: 52, distanceMeters: 54, note: "Barcelona, Bayern Munich" },
      { name: "Mateo Kovacic", aliases: ["kovacic"], rarityScore: 56, distanceMeters: 58, note: "Real Madrid, Chelsea" },
      { name: "Edwin van der Sar", aliases: ["van der sar"], rarityScore: 58, distanceMeters: 60, note: "Ajax, Man Utd" },
      { name: "Antonio Rudiger", aliases: ["rudiger"], rarityScore: 60, distanceMeters: 62, note: "Chelsea, Real Madrid" },
      { name: "Deco", rarityScore: 64, distanceMeters: 66, note: "Porto, Barcelona" },
      { name: "Marcel Desailly", aliases: ["desailly"], rarityScore: 68, distanceMeters: 70, note: "Marseille, AC Milan" },
      { name: "Didier Deschamps", aliases: ["deschamps"], rarityScore: 71, distanceMeters: 73, note: "Marseille, Juventus" },
      { name: "Xherdan Shaqiri", aliases: ["shaqiri"], rarityScore: 76, distanceMeters: 78, note: "Bayern Munich, Liverpool" },
      { name: "Frank Rijkaard", aliases: ["rijkaard"], rarityScore: 78, distanceMeters: 80, note: "AC Milan, Ajax" },
      { name: "Ronald Koeman", aliases: ["koeman"], rarityScore: 81, distanceMeters: 83, note: "PSV, Barcelona" },
      { name: "Owen Hargreaves", aliases: ["hargreaves"], rarityScore: 84, distanceMeters: 86, note: "Bayern Munich, Man Utd" },
      { name: "Paulo Sousa", aliases: ["sousa"], rarityScore: 88, distanceMeters: 90, note: "Juventus (1996), Dortmund (1997)" },
      { name: "Christian Panucci", aliases: ["panucci"], rarityScore: 91, distanceMeters: 93, note: "AC Milan (1994), Real Madrid (1998)" },
      { name: "Scott Carson", aliases: ["carson"], rarityScore: 93, distanceMeters: 95, note: "Liverpool (2005), Man City (2023)" },
      { name: "Daniel Sturridge", aliases: ["sturridge"], rarityScore: 92, distanceMeters: 94, note: "Chelsea (2012), Liverpool (2019)" },
      { name: "Achraf Hakimi", aliases: ["hakimi"], rarityScore: 36, distanceMeters: 38, note: "Real Madrid (2018), PSG (2025, 2026)" },
      { name: "Lucas Hernandez", aliases: ["hernandez", "lucas hernandez"], rarityScore: 66, distanceMeters: 68, note: "Bayern Munich (2020), PSG (2025, 2026)" },
      { name: "Miodrag Belodedici", aliases: ["belodedici"], rarityScore: 100, distanceMeters: 100, note: "Steaua Bucharest (1986), Red Star (1991)" }
    ],
    explanation: "Cristiano Ronaldo and Clarence Seedorf are iconic multi-club winners, while Paulo Sousa, Christian Panucci, and Miodrag Belodedici (the lone player to win it with two Eastern European clubs) are elite deep picks."
  },
  {
    id: "cur-rare-2",
    type: "rare_call",
    topic: "Premier League 100 Club",
    prompt: "Name a player who scored 100+ Premier League goals without ever winning the Premier League title.",
    criteria: "100+ Premier League goals (since 1992) and zero Premier League winners\u2019 medals.",
    hint: "Lethal forwards and midfielders from Spurs, Liverpool, Newcastle, Everton, or Southampton.",
    difficulty: 2,
    note: "Updated through 2025\u201326; Arsenal won 2025\u201326 and Liverpool won 2024\u201325.",
    validAnswers: [
      { name: "Harry Kane", aliases: ["kane"], rarityScore: 12, distanceMeters: 14, note: "213 PL goals" },
      { name: "Steven Gerrard", aliases: ["gerrard"], rarityScore: 18, distanceMeters: 20, note: "120 PL goals" },
      { name: "Son Heung-min", aliases: ["son", "heung-min son", "heung min son", "sonny"], rarityScore: 26, distanceMeters: 28, note: "127 PL goals" },
      { name: "Michael Owen", aliases: ["owen"], rarityScore: 30, distanceMeters: 32, note: "150 PL goals" },
      { name: "Robbie Fowler", aliases: ["fowler"], rarityScore: 34, distanceMeters: 36, note: "163 PL goals" },
      { name: "Romelu Lukaku", aliases: ["lukaku"], rarityScore: 44, distanceMeters: 46, note: "121 PL goals" },
      { name: "Jermain Defoe", aliases: ["defoe"], rarityScore: 48, distanceMeters: 50, note: "162 PL goals" },
      { name: "Peter Crouch", aliases: ["crouch"], rarityScore: 62, distanceMeters: 64, note: "108 PL goals" },
      { name: "Jimmy Floyd Hasselbaink", aliases: ["hasselbaink"], rarityScore: 68, distanceMeters: 70, note: "127 PL goals" },
      { name: "Matt Le Tissier", aliases: ["le tissier", "matthew le tissier"], rarityScore: 74, distanceMeters: 76, note: "100 PL goals" },
      { name: "Les Ferdinand", aliases: ["ferdinand"], rarityScore: 78, distanceMeters: 80, note: "149 PL goals" },
      { name: "Emile Heskey", aliases: ["heskey"], rarityScore: 81, distanceMeters: 83, note: "110 PL goals" },
      { name: "Darren Bent", aliases: ["bent"], rarityScore: 88, distanceMeters: 90, note: "106 PL goals" },
      { name: "Dion Dublin", aliases: ["dublin"], rarityScore: 100, distanceMeters: 100, note: "111 PL goals" }
    ],
    explanation: "Harry Kane and Steven Gerrard headline the non-winners in the 100-goal club, while deep picks include Jimmy Floyd Hasselbaink, Matt Le Tissier, Darren Bent, and Dion Dublin."
  },
  {
    id: "cur-rare-3",
    type: "rare_call",
    topic: "World Cup Golden Boot",
    prompt: "Name a player who finished as top scorer (Golden Boot) at any men\u2019s FIFA World Cup from 1978 onward.",
    criteria: "Official World Cup top scorer / Golden Boot winner since Argentina 1978.",
    hint: "Includes tournament icons from Argentina, Italy, England, Bulgaria, Russia, Germany, Colombia, and France.",
    difficulty: 3,
    note: "Includes Kylian Mbappe\u2019s 2026 Golden Boot (10 goals) and 2022 win (8 goals).",
    validAnswers: [
      { name: "Kylian Mbappe", aliases: ["mbappe"], rarityScore: 14, distanceMeters: 16, note: "2022 (8 goals), 2026 (10 goals)" },
      { name: "Harry Kane", aliases: ["kane"], rarityScore: 22, distanceMeters: 24, note: "2018 (6 goals)" },
      { name: "Ronaldo Nazario", aliases: ["ronaldo", "r9"], rarityScore: 18, distanceMeters: 20, note: "2002 (8 goals)" },
      { name: "Miroslav Klose", aliases: ["klose"], rarityScore: 28, distanceMeters: 30, note: "2006 (5 goals)" },
      { name: "James Rodriguez", aliases: ["james", "rodriguez"], rarityScore: 36, distanceMeters: 38, note: "2014 (6 goals)" },
      { name: "Thomas Muller", aliases: ["muller"], rarityScore: 44, distanceMeters: 46, note: "2010 (5 goals)" },
      { name: "Gary Lineker", aliases: ["lineker"], rarityScore: 54, distanceMeters: 56, note: "1986 (6 goals)" },
      { name: "Paolo Rossi", aliases: ["rossi"], rarityScore: 66, distanceMeters: 68, note: "1982 (6 goals)" },
      { name: "Davor Suker", aliases: ["suker"], rarityScore: 74, distanceMeters: 76, note: "1998 (6 goals)" },
      { name: "Mario Kempes", aliases: ["kempes"], rarityScore: 80, distanceMeters: 82, note: "1978 (6 goals)" },
      { name: "Hristo Stoichkov", aliases: ["stoichkov"], rarityScore: 84, distanceMeters: 86, note: "1994 co-winner (6 goals)" },
      { name: "Salvatore Schillaci", aliases: ["schillaci", "toto schillaci"], rarityScore: 88, distanceMeters: 90, note: "1990 (6 goals)" },
      { name: "Oleg Salenko", aliases: ["salenko"], rarityScore: 100, distanceMeters: 100, note: "1994 co-winner (6 goals)" }
    ],
    explanation: "Kylian Mbappe and Ronaldo are top-of-mind picks, while Salvatore Schillaci (1990) and Russia\u2019s Oleg Salenko (1994) soar into the top rarity tiers."
  },
  {
    id: "cur-rare-4",
    type: "rare_call",
    topic: "London Divide",
    prompt: "Name a player who made senior competitive appearances for BOTH Arsenal and Chelsea.",
    criteria: "Played first-team competitive football for both Arsenal FC and Chelsea FC.",
    hint: "Dozens of defenders, keepers, wingers, and strikers crossed North and West London.",
    difficulty: 2,
    note: "Includes Noni Madueke and Kepa Arrizabalaga (2025 moves to Arsenal).",
    validAnswers: [
      { name: "Ashley Cole", aliases: ["cole"], rarityScore: 14, distanceMeters: 16, note: "Arsenal 1999-06, Chelsea 2006-14" },
      { name: "Cesc Fabregas", aliases: ["fabregas"], rarityScore: 18, distanceMeters: 20, note: "Arsenal 2003-11, Chelsea 2014-19" },
      { name: "Olivier Giroud", aliases: ["giroud"], rarityScore: 22, distanceMeters: 24, note: "Arsenal 2012-18, Chelsea 2018-21" },
      { name: "Petr Cech", aliases: ["cech"], rarityScore: 28, distanceMeters: 30, note: "Chelsea 2004-15, Arsenal 2015-19" },
      { name: "Kai Havertz", aliases: ["havertz"], rarityScore: 24, distanceMeters: 26, note: "Chelsea 2020-23, Arsenal 2023-" },
      { name: "Jorginho", rarityScore: 32, distanceMeters: 34, note: "Chelsea 2018-23, Arsenal 2023-25" },
      { name: "Noni Madueke", aliases: ["madueke"], rarityScore: 26, distanceMeters: 28, note: "Chelsea 2023-25, Arsenal 2025-" },
      { name: "David Luiz", aliases: ["luiz"], rarityScore: 36, distanceMeters: 38, note: "Chelsea, Arsenal" },
      { name: "Willian", rarityScore: 40, distanceMeters: 42, note: "Chelsea 2013-20, Arsenal 2020-21" },
      { name: "Raheem Sterling", aliases: ["sterling"], rarityScore: 38, distanceMeters: 40, note: "Chelsea, Arsenal (2024-25 loan)" },
      { name: "Nicolas Anelka", aliases: ["anelka"], rarityScore: 50, distanceMeters: 52, note: "Arsenal 1997-99, Chelsea 2008-12" },
      { name: "William Gallas", aliases: ["gallas"], rarityScore: 54, distanceMeters: 56, note: "Chelsea 2001-06, Arsenal 2006-10" },
      { name: "Pierre-Emerick Aubameyang", aliases: ["aubameyang"], rarityScore: 48, distanceMeters: 50, note: "Arsenal, Chelsea" },
      { name: "Emmanuel Petit", aliases: ["petit"], rarityScore: 68, distanceMeters: 70, note: "Arsenal 1997-00, Chelsea 2001-04" },
      { name: "Yossi Benayoun", aliases: ["benayoun"], rarityScore: 80, distanceMeters: 82, note: "Chelsea 2010-13, Arsenal loan" },
      { name: "Lassana Diarra", aliases: ["diarra", "lass"], rarityScore: 86, distanceMeters: 88, note: "Chelsea 2005-07, Arsenal 2007-08" },
      { name: "Kepa Arrizabalaga", aliases: ["kepa"], rarityScore: 58, distanceMeters: 60, note: "Chelsea 2018-25, Arsenal 2025-" },
      { name: "Graham Rix", aliases: ["rix"], rarityScore: 90, distanceMeters: 90, note: "Arsenal 1975-88, Chelsea 1995" },
      { name: "George Graham", aliases: ["graham"], rarityScore: 88, distanceMeters: 88, note: "Chelsea 1964-66, Arsenal 1966-72" },
      { name: "John Hollins", aliases: ["hollins"], rarityScore: 91, distanceMeters: 91, note: "Chelsea 1963-75 & 1983-84, Arsenal 1979-83" },
      { name: "David Rocastle", aliases: ["rocastle", "rocky rocastle"], rarityScore: 84, distanceMeters: 84, note: "Arsenal 1985-92, Chelsea 1994-98" },
      { name: "Tommy Baldwin", aliases: ["baldwin"], rarityScore: 94, distanceMeters: 94, note: "Arsenal 1964-66, Chelsea 1966-74" },
      { name: "Colin Pates", aliases: ["pates"], rarityScore: 95, distanceMeters: 95, note: "Chelsea 1979-88, Arsenal 1990-93" },
      { name: "Bill Dickson", aliases: ["dickson"], rarityScore: 97, distanceMeters: 97, note: "Chelsea 1947-53, Arsenal 1953-56" },
      { name: "Sandy MacFarlane", aliases: ["macfarlane"], rarityScore: 98, distanceMeters: 98, note: "Chelsea 1909-11, Arsenal 1911-13" },
      { name: "Alan Hudson", aliases: ["hudson"], rarityScore: 100, distanceMeters: 100, note: "Chelsea 1969-74, Arsenal 1976-78" }
    ],
    explanation: "Ashley Cole and Cesc Fabregas are textbook answers, whereas Yossi Benayoun, Lassana Diarra, David Rocastle, Colin Pates, and Alan Hudson stretch the distance all the way."
  },
  {
    id: "cur-rare-5",
    type: "rare_call",
    topic: "Clasico Double Agents",
    prompt: "Name a player who played senior competitive football for BOTH FC Barcelona and Real Madrid.",
    criteria: "Must have featured in official first-team matches for both Barcelona and Real Madrid.",
    hint: "Includes Ballon d\u2019Or winners, 1990s midfield maestros, and current/former managers.",
    difficulty: 3,
    note: "Senior competitive appearances only; excludes youth-only crossovers.",
    validAnswers: [
      { name: "Luis Figo", aliases: ["figo"], rarityScore: 14, distanceMeters: 16, note: "Barca 1995-00, Madrid 2000-05" },
      { name: "Ronaldo Nazario", aliases: ["ronaldo", "r9"], rarityScore: 18, distanceMeters: 20, note: "Barca 1996-97, Madrid 2002-07" },
      { name: "Luis Enrique", aliases: ["enrique"], rarityScore: 30, distanceMeters: 32, note: "Madrid 1991-96, Barca 1996-04" },
      { name: "Samuel Eto\u2019o", aliases: ["etoo", "eto'o"], rarityScore: 42, distanceMeters: 44, note: "Madrid 1997-00, Barca 2004-09" },
      { name: "Michael Laudrup", aliases: ["laudrup"], rarityScore: 56, distanceMeters: 58, note: "Barca 1989-94, Madrid 1994-96" },
      { name: "Javier Saviola", aliases: ["saviola"], rarityScore: 66, distanceMeters: 68, note: "Barca 2001-07, Madrid 2007-09" },
      { name: "Bernd Schuster", aliases: ["schuster"], rarityScore: 76, distanceMeters: 78, note: "Barca 1980-88, Madrid 1988-90" },
      { name: "Gheorghe Hagi", aliases: ["hagi"], rarityScore: 81, distanceMeters: 83, note: "Madrid 1990-92, Barca 1994-96" },
      { name: "Robert Prosinecki", aliases: ["prosinecki"], rarityScore: 85, distanceMeters: 87, note: "Madrid 1991-94, Barca 1995-96" },
      { name: "Julen Lopetegui", aliases: ["lopetegui"], rarityScore: 88, distanceMeters: 90, note: "Madrid 1988-91, Barca 1994-97" },
      { name: "Albert Celades", aliases: ["celades"], rarityScore: 91, distanceMeters: 93, note: "Barca 1995-99, Madrid 2000-05" },
      { name: "Alfonso Perez", aliases: ["alfonso"], rarityScore: 94, distanceMeters: 96, note: "Madrid 1990-95, Barca 2000-02" },
      { name: "Ricardo Zamora", aliases: ["zamora"], rarityScore: 100, distanceMeters: 100, note: "Barca 1919-22, Madrid 1930-36" }
    ],
    explanation: "Figo and Ronaldo are famous switches; Gheorghe Hagi, Robert Prosinecki, Albert Celades, and goalkeeping legend Ricardo Zamora are true archivist picks."
  },
  {
    id: "cur-rare-6",
    type: "rare_call",
    topic: "San Siro Switchers",
    prompt: "Name a player who appeared in senior competition for BOTH AC Milan and Inter Milan.",
    criteria: "Played official senior football for both AC Milan and Inter Milan.",
    hint: "Derby della Madonnina icons from Italy, Brazil, the Netherlands, Sweden, and Turkey.",
    difficulty: 2,
    note: "Derby della Madonnina senior crossovers across Serie A and Europe.",
    validAnswers: [
      { name: "Zlatan Ibrahimovic", aliases: ["zlatan", "ibrahimovic"], rarityScore: 14, distanceMeters: 16, note: "Inter 2006-09, Milan 2010-12 & 2020-23" },
      { name: "Andrea Pirlo", aliases: ["pirlo"], rarityScore: 22, distanceMeters: 24, note: "Inter 1998-01, Milan 2001-11" },
      { name: "Ronaldo Nazario", aliases: ["ronaldo", "r9"], rarityScore: 25, distanceMeters: 27, note: "Inter 1997-02, Milan 2007-08" },
      { name: "Clarence Seedorf", aliases: ["seedorf"], rarityScore: 30, distanceMeters: 32, note: "Inter 2000-02, Milan 2002-12" },
      { name: "Hakan Calhanoglu", aliases: ["calhanoglu"], rarityScore: 35, distanceMeters: 37, note: "Milan 2017-21, Inter 2021-" },
      { name: "Roberto Baggio", aliases: ["baggio"], rarityScore: 46, distanceMeters: 48, note: "Milan 1995-97, Inter 1998-00" },
      { name: "Mario Balotelli", aliases: ["balotelli"], rarityScore: 42, distanceMeters: 44, note: "Inter, Milan" },
      { name: "Hernan Crespo", aliases: ["crespo"], rarityScore: 58, distanceMeters: 60, note: "Inter, Milan (loan)" },
      { name: "Christian Vieri", aliases: ["vieri"], rarityScore: 64, distanceMeters: 66, note: "Inter 1999-05, Milan 2005-06" },
      { name: "Edgar Davids", aliases: ["davids"], rarityScore: 73, distanceMeters: 75, note: "Milan 1996-97, Inter 2004-05" },
      { name: "Leonardo Bonucci", aliases: ["bonucci"], rarityScore: 70, distanceMeters: 72, note: "Inter 2005-07, Milan 2017-18" },
      { name: "Patrick Vieira", aliases: ["vieira"], rarityScore: 78, distanceMeters: 80, note: "Milan 1995-96, Inter 2006-10" },
      { name: "Sulley Muntari", aliases: ["muntari"], rarityScore: 84, distanceMeters: 86, note: "Inter 2008-12, Milan 2012-15" },
      { name: "Antonio Cassano", aliases: ["cassano"], rarityScore: 80, distanceMeters: 82, note: "Milan 2011-12, Inter 2012-13" },
      { name: "Matteo Darmian", aliases: ["darmian"], rarityScore: 86, distanceMeters: 88, note: "Milan 2006-09, Inter 2020-" },
      { name: "Taribo West", aliases: ["west"], rarityScore: 93, distanceMeters: 95, note: "Inter 1997-99, Milan 1999-00" },
      { name: "Giuseppe Meazza", aliases: ["meazza"], rarityScore: 100, distanceMeters: 100, note: "Inter legend & Milan 1940-42" }
    ],
    explanation: "Ibrahimovic, Pirlo, and Seedorf are famous San Siro crossovers; Taribo West, Sulley Muntari, and stadium namesake Giuseppe Meazza fly into the top tiers."
  },
  {
    id: "cur-rare-7",
    type: "rare_call",
    topic: "Premier League Managers",
    prompt: "Name any manager who has won the English Premier League title (1992\u201393 onward).",
    criteria: "Head coach / manager of a Premier League champion side.",
    hint: "Only 13 managers in history have lifted the Premier League trophy.",
    difficulty: 2,
    note: "Includes Arne Slot (2024\u201325 Liverpool) and Mikel Arteta (2025\u201326 Arsenal).",
    validAnswers: [
      { name: "Alex Ferguson", aliases: ["sir alex ferguson", "ferguson"], rarityScore: 12, distanceMeters: 14, note: "13 titles with Man Utd" },
      { name: "Pep Guardiola", aliases: ["guardiola"], rarityScore: 14, distanceMeters: 16, note: "6 titles with Man City" },
      { name: "Jurgen Klopp", aliases: ["klopp"], rarityScore: 18, distanceMeters: 20, note: "2019-20 with Liverpool" },
      { name: "Mikel Arteta", aliases: ["arteta"], rarityScore: 20, distanceMeters: 22, note: "2025-26 with Arsenal" },
      { name: "Arsene Wenger", aliases: ["wenger"], rarityScore: 22, distanceMeters: 24, note: "3 titles with Arsenal" },
      { name: "Jose Mourinho", aliases: ["mourinho"], rarityScore: 24, distanceMeters: 26, note: "3 titles with Chelsea" },
      { name: "Claudio Ranieri", aliases: ["ranieri"], rarityScore: 42, distanceMeters: 44, note: "2015-16 with Leicester" },
      { name: "Antonio Conte", aliases: ["conte"], rarityScore: 48, distanceMeters: 50, note: "2016-17 with Chelsea" },
      { name: "Carlo Ancelotti", aliases: ["ancelotti"], rarityScore: 54, distanceMeters: 56, note: "2009-10 with Chelsea" },
      { name: "Arne Slot", aliases: ["slot"], rarityScore: 45, distanceMeters: 47, note: "2024-25 with Liverpool" },
      { name: "Roberto Mancini", aliases: ["mancini"], rarityScore: 62, distanceMeters: 64, note: "2011-12 with Man City" },
      { name: "Manuel Pellegrini", aliases: ["pellegrini"], rarityScore: 78, distanceMeters: 80, note: "2013-14 with Man City" },
      { name: "Kenny Dalglish", aliases: ["dalglish", "sir kenny dalglish"], rarityScore: 100, distanceMeters: 100, note: "1994-95 with Blackburn" }
    ],
    explanation: "With only 13 winning managers since 1992, Manuel Pellegrini (2014) and Kenny Dalglish (1995 with Blackburn) are the prized long-range strikes."
  },
  {
    id: "cur-rare-8",
    type: "rare_call",
    topic: "World Cup Last Eight",
    prompt: "Name any national team that reached the men\u2019s FIFA World Cup quarter-finals (or better) between 1990 and 2026.",
    criteria: "Must have qualified for at least the quarter-finals (Last 8) in any World Cup from Italia 90 through 2026.",
    hint: "Think of the traditional heavyweights alongside memorable 1990s\u20132020s runs by Cameroon, Ireland, Bulgaria, Romania, Senegal, Turkey, Ghana, Costa Rica, and Morocco.",
    difficulty: 2,
    note: "Includes all 31 verified quarter-finalist nations from 1990\u20132022 plus 2026 finalists Spain and Argentina.",
    validAnswers: [
      { name: "Brazil", rarityScore: 10, distanceMeters: 12, note: "1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022" },
      { name: "Argentina", rarityScore: 12, distanceMeters: 14, note: "1990, 1998, 2006, 2010, 2014, 2022, 2026" },
      { name: "France", rarityScore: 14, distanceMeters: 16, note: "1998, 2006, 2014, 2018, 2022" },
      { name: "Spain", rarityScore: 16, distanceMeters: 18, note: "1994, 2002, 2010, 2026" },
      { name: "England", rarityScore: 18, distanceMeters: 20, note: "1990, 2002, 2006, 2018, 2022" },
      { name: "Germany", aliases: ["west germany"], rarityScore: 20, distanceMeters: 22, note: "1990, 1994, 1998, 2002, 2006, 2010, 2014" },
      { name: "Italy", rarityScore: 22, distanceMeters: 24, note: "1990, 1994, 1998, 2006" },
      { name: "Netherlands", aliases: ["holland"], rarityScore: 24, distanceMeters: 26, note: "1994, 1998, 2010, 2014, 2022" },
      { name: "Portugal", rarityScore: 26, distanceMeters: 28, note: "2006, 2022" },
      { name: "Croatia", rarityScore: 28, distanceMeters: 30, note: "1998, 2018, 2022" },
      { name: "Belgium", rarityScore: 32, distanceMeters: 34, note: "2014, 2018" },
      { name: "Morocco", rarityScore: 36, distanceMeters: 38, note: "2022 semi-finals" },
      { name: "Uruguay", rarityScore: 40, distanceMeters: 42, note: "2010, 2018" },
      { name: "Colombia", rarityScore: 44, distanceMeters: 46, note: "2014" },
      { name: "South Korea", aliases: ["korea republic"], rarityScore: 48, distanceMeters: 50, note: "2002 semi-finals" },
      { name: "Sweden", rarityScore: 52, distanceMeters: 54, note: "1994, 2018" },
      { name: "USA", aliases: ["united states", "america"], rarityScore: 56, distanceMeters: 58, note: "2002" },
      { name: "Senegal", rarityScore: 60, distanceMeters: 62, note: "2002" },
      { name: "Ghana", rarityScore: 62, distanceMeters: 64, note: "2010" },
      { name: "Cameroon", rarityScore: 66, distanceMeters: 68, note: "1990" },
      { name: "Turkey", rarityScore: 70, distanceMeters: 72, note: "2002 semi-finals" },
      { name: "Denmark", rarityScore: 72, distanceMeters: 74, note: "1998" },
      { name: "Russia", rarityScore: 76, distanceMeters: 78, note: "2018 hosts" },
      { name: "Costa Rica", rarityScore: 78, distanceMeters: 80, note: "2014" },
      { name: "Republic of Ireland", aliases: ["ireland"], rarityScore: 82, distanceMeters: 84, note: "1990" },
      { name: "Paraguay", rarityScore: 84, distanceMeters: 86, note: "2010" },
      { name: "Romania", rarityScore: 86, distanceMeters: 88, note: "1994" },
      { name: "Bulgaria", rarityScore: 90, distanceMeters: 92, note: "1994 semi-finals" },
      { name: "Ukraine", rarityScore: 93, distanceMeters: 95, note: "2006" },
      { name: "Yugoslavia", rarityScore: 96, distanceMeters: 97, note: "1990" },
      { name: "Czechoslovakia", aliases: ["czech republic"], rarityScore: 100, distanceMeters: 100, note: "1990" }
    ],
    explanation: "Powerhouses like Brazil, Argentina, and France sit inside 20m, while 1990s/2000s runs by Bulgaria, Romania, Ukraine, and Czechoslovakia soar past 85m."
  },
  {
    id: "cur-rare-9",
    type: "rare_call",
    topic: "Golden Ball Legends",
    prompt: "Name any player who has won the men\u2019s Ballon d\u2019Or at least once since 1990.",
    criteria: "Official Ballon d\u2019Or winner from 1990 through 2026.",
    hint: "Outside Messi and Ronaldo, think of modern stars like Dembele, Rodri, and Kane alongside 1990s-2000s icons.",
    difficulty: 2,
    note: "Includes Rodri (2024), Ousmane Dembele (2025), and Harry Kane (2026).",
    validAnswers: [
      { name: "Lionel Messi", aliases: ["messi"], rarityScore: 10, distanceMeters: 12, note: "8x winner" },
      { name: "Cristiano Ronaldo", aliases: ["ronaldo", "cr7"], rarityScore: 12, distanceMeters: 14, note: "5x winner" },
      { name: "Harry Kane", aliases: ["kane"], rarityScore: 20, distanceMeters: 22, note: "2026" },
      { name: "Ousmane Dembele", aliases: ["dembele"], rarityScore: 22, distanceMeters: 24, note: "2025" },
      { name: "Karim Benzema", aliases: ["benzema"], rarityScore: 24, distanceMeters: 26, note: "2022" },
      { name: "Luka Modric", aliases: ["modric"], rarityScore: 26, distanceMeters: 28, note: "2018" },
      { name: "Rodri", rarityScore: 28, distanceMeters: 30, note: "2024" },
      { name: "Zinedine Zidane", aliases: ["zidane"], rarityScore: 30, distanceMeters: 32, note: "1998" },
      { name: "Ronaldinho", rarityScore: 34, distanceMeters: 36, note: "2005" },
      { name: "Kaka", rarityScore: 38, distanceMeters: 40, note: "2007" },
      { name: "Ronaldo Nazario", aliases: ["r9"], rarityScore: 36, distanceMeters: 38, note: "1997, 2002" },
      { name: "Fabio Cannavaro", aliases: ["cannavaro"], rarityScore: 54, distanceMeters: 56, note: "2006" },
      { name: "Luis Figo", aliases: ["figo"], rarityScore: 58, distanceMeters: 60, note: "2000" },
      { name: "Michael Owen", aliases: ["owen"], rarityScore: 62, distanceMeters: 64, note: "2001" },
      { name: "Rivaldo", rarityScore: 66, distanceMeters: 68, note: "1999" },
      { name: "Pavel Nedved", aliases: ["nedved"], rarityScore: 74, distanceMeters: 76, note: "2003" },
      { name: "Andriy Shevchenko", aliases: ["shevchenko"], rarityScore: 76, distanceMeters: 78, note: "2004" },
      { name: "Roberto Baggio", aliases: ["baggio"], rarityScore: 78, distanceMeters: 80, note: "1993" },
      { name: "George Weah", aliases: ["weah"], rarityScore: 82, distanceMeters: 84, note: "1995" },
      { name: "Hristo Stoichkov", aliases: ["stoichkov"], rarityScore: 85, distanceMeters: 87, note: "1994" },
      { name: "Marco van Basten", aliases: ["van basten"], rarityScore: 84, distanceMeters: 86, note: "1992" },
      { name: "Lothar Matthaus", aliases: ["matthaus"], rarityScore: 88, distanceMeters: 90, note: "1990" },
      { name: "Jean-Pierre Papin", aliases: ["papin"], rarityScore: 93, distanceMeters: 95, note: "1991" },
      { name: "Matthias Sammer", aliases: ["sammer"], rarityScore: 100, distanceMeters: 100, note: "1996" }
    ],
    explanation: "Messi and Ronaldo sit inside the 15m box, whereas 1990s winners like George Weah, Jean-Pierre Papin (1991), and Matthias Sammer (1996) soar to the top."
  },
  {
    id: "cur-rare-10",
    type: "rare_call",
    topic: "European Royalty",
    prompt: "Name any club that has won the UEFA Champions League / European Cup at least once.",
    criteria: "Must have lifted the European Cup or UEFA Champions League trophy.",
    hint: "24 clubs have won it\u2014look beyond the biggest superclubs to England, France, Portugal, Scotland, Romania, Serbia, and the Netherlands.",
    difficulty: 1,
    note: "Complete list of 24 winning clubs including Paris Saint-Germain (2025, 2026).",
    validAnswers: [
      { name: "Real Madrid", rarityScore: 10, distanceMeters: 12, note: "15 titles" },
      { name: "Barcelona", aliases: ["fc barcelona", "barca"], rarityScore: 14, distanceMeters: 16, note: "5 titles" },
      { name: "Bayern Munich", aliases: ["bayern", "fc bayern"], rarityScore: 16, distanceMeters: 18, note: "6 titles" },
      { name: "Liverpool", rarityScore: 18, distanceMeters: 20, note: "6 titles" },
      { name: "AC Milan", aliases: ["milan"], rarityScore: 20, distanceMeters: 22, note: "7 titles" },
      { name: "Manchester United", aliases: ["man utd", "manchester utd", "man united"], rarityScore: 22, distanceMeters: 24, note: "3 titles" },
      { name: "Paris Saint-Germain", aliases: ["psg", "paris sg", "paris"], rarityScore: 22, distanceMeters: 24, note: "2025, 2026" },
      { name: "Chelsea", rarityScore: 24, distanceMeters: 26, note: "2 titles" },
      { name: "Manchester City", aliases: ["man city"], rarityScore: 26, distanceMeters: 28, note: "2023" },
      { name: "Inter Milan", aliases: ["inter", "internazionale"], rarityScore: 30, distanceMeters: 32, note: "3 titles" },
      { name: "Juventus", aliases: ["juve"], rarityScore: 34, distanceMeters: 36, note: "2 titles" },
      { name: "Ajax", rarityScore: 42, distanceMeters: 44, note: "4 titles" },
      { name: "Borussia Dortmund", aliases: ["dortmund", "bvb"], rarityScore: 46, distanceMeters: 48, note: "1997" },
      { name: "Porto", aliases: ["fc porto"], rarityScore: 54, distanceMeters: 56, note: "1987, 2004" },
      { name: "Benfica", rarityScore: 60, distanceMeters: 62, note: "1961, 1962" },
      { name: "Nottingham Forest", aliases: ["forest", "notts forest"], rarityScore: 68, distanceMeters: 70, note: "1979, 1980" },
      { name: "Celtic", rarityScore: 72, distanceMeters: 74, note: "1967 Lisbon Lions" },
      { name: "Aston Villa", aliases: ["villa"], rarityScore: 78, distanceMeters: 80, note: "1982" },
      { name: "Marseille", aliases: ["om", "olympique marseille"], rarityScore: 80, distanceMeters: 82, note: "1993" },
      { name: "PSV Eindhoven", aliases: ["psv"], rarityScore: 84, distanceMeters: 86, note: "1988" },
      { name: "Feyenoord", rarityScore: 88, distanceMeters: 90, note: "1970" },
      { name: "Hamburger SV", aliases: ["hamburger", "hsv", "hamburg"], rarityScore: 91, distanceMeters: 93, note: "1983" },
      { name: "Steaua Bucharest", aliases: ["steaua", "fcsb"], rarityScore: 95, distanceMeters: 97, note: "1986" },
      { name: "Red Star Belgrade", aliases: ["red star", "crvena zvezda"], rarityScore: 100, distanceMeters: 100, note: "1991" }
    ],
    explanation: "Real Madrid and Liverpool are tap-ins, while Feyenoord (1970), Hamburger SV (1983), Steaua Bucharest (1986), and Red Star Belgrade (1991) are elite deep shouts."
  }
];
var CURATED_RARE_CALL = [
  ...LEGACY_CURATED_RARE_CALL.map((q) => ({
    ...q,
    validAnswers: q.validAnswers.map((ans) => ({
      ...ans,
      rarityWeight: ans.rarityWeight ?? ans.distanceMeters,
      tierHint: ans.tierHint ?? getTierHintForWeight(ans.distanceMeters)
    }))
  })),
  ...RARE_CALL_BANK,
  ...buildSharedPoolRareCallQuestions()
].map(syncRareCallWithSharedPlayers);
var LEGACY_CURATED_TRUE_FALSE = [
  {
    id: "cur-tf-1",
    type: "true_false",
    topic: "Champions League Lore",
    statement: "Nottingham Forest have won more European Cups / Champions League titles than English top-flight league titles.",
    isTrue: true,
    explanation: "True! Under Brian Clough, Forest won 1 First Division title (1977-78) and then won back-to-back European Cups in 1979 and 1980."
  },
  {
    id: "cur-tf-2",
    type: "true_false",
    topic: "World Cup Records",
    statement: "Just Fontaine scored 13 goals in a single World Cup tournament in 1958, a record that still stands today.",
    isTrue: true,
    explanation: "True! French striker Just Fontaine netted 13 times in six matches at Sweden 1958, an all-time single-tournament World Cup record."
  },
  {
    id: "cur-tf-3",
    type: "true_false",
    topic: "Premier League Numbers",
    statement: "Cristiano Ronaldo won the Premier League Golden Boot in each of his final three seasons of his first Manchester United spell.",
    isTrue: false,
    explanation: "Myth! Ronaldo won the Premier League Golden Boot once in 2007-08 (31 goals); Didier Drogba (2006-07) and Nicolas Anelka (2008-09) won the others."
  },
  {
    id: "cur-tf-4",
    type: "true_false",
    topic: "International Football",
    statement: "New Zealand finished the 2010 FIFA World Cup as the only undefeated team in the entire tournament.",
    isTrue: true,
    explanation: "True! Despite exiting in the group stage, New Zealand drew all three matches (1-1 vs Slovakia, 1-1 vs Italy, 0-0 vs Paraguay) while champions Spain lost 1-0 to Switzerland."
  },
  {
    id: "cur-tf-5",
    type: "true_false",
    topic: "Club Pedigree",
    statement: "Bayern Munich have never been relegated from the Bundesliga since its formation in 1963.",
    isTrue: true,
    explanation: "True! Although Bayern were not among the founding 16 Bundesliga clubs in 1963, since winning promotion in 1965 they have stayed in the top flight continuously."
  },
  {
    id: "cur-tf-6",
    type: "true_false",
    topic: "Ballon d\u2019Or History",
    statement: "Paolo Maldini won the Ballon d\u2019Or once during AC Milan\u2019s 1994 Champions League-winning year.",
    isTrue: false,
    explanation: "Myth! Maldini never won the Ballon d\u2019Or\u2014Hristo Stoichkov won in 1994, while Maldini finished third in both 1994 and 2003."
  },
  {
    id: "cur-tf-7",
    type: "true_false",
    topic: "World Cup Finals",
    statement: "No player has ever scored a hat-trick in a men\u2019s FIFA World Cup final and ended up on the losing side.",
    isTrue: false,
    explanation: "Myth! Kylian Mbappe scored a hat-trick for France in the 2022 final against Argentina, yet France lost on penalties after a 3-3 draw."
  },
  {
    id: "cur-tf-8",
    type: "true_false",
    topic: "Tactical & Rules History",
    statement: "Goalkeepers were permitted to pick up deliberate back-passes from teammates with their hands until 1992.",
    isTrue: true,
    explanation: "True! IFAB introduced the back-pass rule in 1992 following slow, defensive matches at Italia 90, transforming modern buildup play."
  },
  {
    id: "cur-tf-9",
    type: "true_false",
    topic: "Spanish Football",
    statement: "Athletic Club (Bilbao) and Real Madrid are two of the three clubs never to have been relegated from La Liga.",
    isTrue: true,
    explanation: "True! Real Madrid, Barcelona, and Athletic Club have featured in every single Primera Division season since La Liga launched in 1929."
  },
  {
    id: "cur-tf-10",
    type: "true_false",
    topic: "Champions League Trivia",
    statement: "Zlatan Ibrahimovic lifted the UEFA Champions League trophy once during his spell at Inter Milan.",
    isTrue: false,
    explanation: "Myth! Ibrahimovic left Inter for Barcelona in 2009\u2014the summer before Inter won the 2010 Champions League\u2014and never won the trophy as a player."
  },
  {
    id: "cur-tf-11",
    type: "true_false",
    topic: "Premier League History",
    statement: "Alan Shearer won the Premier League Golden Boot with two different clubs.",
    isTrue: true,
    explanation: "True! Shearer won consecutive Golden Boots with Blackburn Rovers (1994-95, 1995-96) and added a third with Newcastle United in 1996-97."
  },
  {
    id: "cur-tf-12",
    type: "true_false",
    topic: "World Cup Records",
    statement: "Germany have appeared in more men\u2019s FIFA World Cup finals than Brazil.",
    isTrue: true,
    explanation: "True! Germany (including West Germany) have reached eight men\u2019s World Cup finals compared to Brazil\u2019s seven."
  },
  {
    id: "cur-tf-13",
    type: "true_false",
    topic: "Goalkeeping Feats",
    statement: "Rogerio Ceni scored over 100 official senior goals for Sao Paulo during his career as a goalkeeper.",
    isTrue: true,
    explanation: "True! Brazilian keeper Rogerio Ceni scored 131 official goals from free-kicks and penalties for Sao Paulo."
  },
  {
    id: "cur-tf-14",
    type: "true_false",
    topic: "Champions League Finals",
    statement: "Every Champions League final since 2000 has featured at least one club from Spain, England, or Germany.",
    isTrue: false,
    explanation: "Myth! The 2004 final in Gelsenkirchen was contested between Portugal\u2019s Porto and France\u2019s Monaco."
  },
  {
    id: "cur-tf-15",
    type: "true_false",
    topic: "Copa America",
    statement: "Uruguay have won as many Copa America titles as Argentina.",
    isTrue: false,
    explanation: "Myth! Argentina moved ahead to a record 16 Copa America titles by winning the 2024 tournament, passing Uruguay\u2019s 15."
  },
  {
    id: "cur-tf-16",
    type: "true_false",
    topic: "Premier League Invincibles",
    statement: "Arsenal\u2019s 2003-04 Invincibles team drew more than ten league matches during their unbeaten season.",
    isTrue: true,
    explanation: "True! Arsenal finished 2003-04 with 26 wins, 12 draws, and 0 defeats for 90 points."
  }
];
var CURATED_TRUE_FALSE = [
  ...LEGACY_CURATED_TRUE_FALSE,
  ...EXTRA_TRUE_FALSE_BANK
];
var LEGACY_CURATED_CLUB_TRAIL = [
  {
    id: "cur-trail-1",
    type: "club_trail",
    topic: "Bundesliga Powerhouse",
    category: "Club",
    answer: "Borussia Dortmund",
    acceptedAliases: ["borussia dortmund", "dortmund", "bvb"],
    clues: [
      "Originally wore blue-and-white striped shirts before adopting their iconic colour scheme after a 1913 club merger.",
      "Became the first German club to lift a European trophy by winning the 1966 Cup Winners\u2019 Cup.",
      "Won back-to-back Bundesliga titles under Jurgen Klopp in 2011 and 2012, plus reached the 2024 UCL final.",
      "Plays in black-and-yellow kits (Die Schwarzgelben) in front of the 25,000-capacity Yellow Wall at Westfalenstadion."
    ],
    explanation: "Borussia Dortmund (BVB) won the Champions League in 1997 and captured consecutive Bundesliga crowns under Jurgen Klopp."
  },
  {
    id: "cur-trail-2",
    type: "club_trail",
    topic: "Southern Italian Giants",
    category: "Club",
    answer: "Napoli",
    acceptedAliases: ["napoli", "ssc napoli"],
    clues: [
      "Adopted a prancing horse\u2014and later a donkey\u2014as early club emblems before winning their first domestic cup in 1962 while in the second tier.",
      "Won two Serie A titles and the 1989 UEFA Cup with an iconic Argentine number 10.",
      "Reclaimed the Scudetto in 2023 and added a fourth league title under Antonio Conte in 2025.",
      "Nicknamed the Partenopei, wears sky-blue shirts, and plays at the Stadio Diego Armando Maradona."
    ],
    explanation: "SSC Napoli won Scudetti in the Maradona era (1987, 1990) before triumphing again in 2023 and 2025."
  },
  {
    id: "cur-trail-3",
    type: "club_trail",
    topic: "North London Tradition",
    category: "Club",
    answer: "Arsenal",
    acceptedAliases: ["arsenal", "the gunners", "gunners"],
    clues: [
      "Originally named Dial Square by factory workers who first played in maroon shirts donated by Nottingham Forest.",
      "Completed an entire 38-game Premier League campaign unbeaten in 2003\u201304.",
      "Won the 2025\u201326 Premier League title under Mikel Arteta to end a 22-year league wait.",
      "Plays in red-and-white at the 60,000-seat Emirates Stadium in North London."
    ],
    explanation: "Arsenal boast the 2003\u201304 Invincibles campaign, a record 14 FA Cups, and the 2025\u201326 Premier League crown."
  },
  {
    id: "cur-trail-4",
    type: "club_trail",
    topic: "Rhineland Invincibles",
    category: "Club",
    answer: "Bayer Leverkusen",
    acceptedAliases: ["bayer leverkusen", "leverkusen", "bayer 04 leverkusen", "bayer 04"],
    clues: [
      "Began as an industrial sports society after 170 factory workers petitioned management to form a gymnastics and football club.",
      "Endured a bittersweet 2001\u201302 season finishing runners-up in the Bundesliga, DFB-Pokal, and UCL final.",
      "Shattered Bayern Munich\u2019s 11-year title streak by going unbeaten to win the 2023\u201324 Bundesliga.",
      "Nicknamed Die Werkself and plays at the BayArena under Xabi Alonso\u2019s historic 2024 reign."
    ],
    explanation: 'Bayer 04 Leverkusen shed their "Neverkusen" tag with an unbeaten 2023\u201324 German domestic double.'
  },
  {
    id: "cur-trail-5",
    type: "club_trail",
    topic: "Dutch Total Football",
    category: "Club",
    answer: "Ajax",
    acceptedAliases: ["ajax", "afc ajax", "ajax amsterdam"],
    clues: [
      "Took their name from a figure in Homer\u2019s Iliad and switched from an all-red shirt to a single broad vertical stripe in 1911.",
      "Won three consecutive European Cups from 1971 to 1973 led by Johan Cruyff.",
      "Lifted the 1995 Champions League in Vienna with a golden generation including Clarence Seedorf and Patrick Kluivert.",
      "Record 36-time Dutch Eredivisie champions famous for De Toekomst academy and the Johan Cruyff Arena."
    ],
    explanation: "AFC Ajax pioneered Total Football and remains Europe\u2019s benchmark for academy development with four European Cups."
  },
  {
    id: "cur-trail-6",
    type: "club_trail",
    topic: "Nerazzurri Heritage",
    category: "Club",
    answer: "Inter Milan",
    acceptedAliases: ["inter milan", "inter", "internazionale", "fc internazionale"],
    clues: [
      "Formed at L\u2019Orologio restaurant by rebel club members, with Futurist painter Giorgio Muggiani designing their gold-and-blue crest.",
      "Only Serie A club never to have been relegated from Italy\u2019s top flight.",
      "Won Italy\u2019s first continental treble in 2010 and later reclaimed the Scudetto and Coppa Italia double in 2026.",
      "Wears black-and-blue stripes (Nerazzurri) and shares the San Siro with its city rival."
    ],
    explanation: "FC Internazionale Milano has won 21 Scudetti and three European Cups/Champions League trophies."
  },
  {
    id: "cur-trail-7",
    type: "club_trail",
    topic: "Spanish Capital Challengers",
    category: "Club",
    answer: "Atletico Madrid",
    acceptedAliases: ["atletico madrid", "atletico", "atleti"],
    clues: [
      "Initially played in blue-and-white halved shirts supplied from Bilbao before switching to red-and-white stripes in 1911.",
      "Won a famous La Liga and Copa del Rey Doblete in 1996 before reaching two UCL finals in 2014 and 2016.",
      "Guided since 2011 by Diego Simeone, winning La Liga titles in 2014 and 2021.",
      'Nicknamed Los Colchoneros ("The Mattress Makers") and plays at the Metropolitano Stadium.'
    ],
    explanation: "Atletico Madrid have won 11 La Liga titles and three Europa Leagues while thriving under Diego Simeone."
  },
  {
    id: "cur-trail-8",
    type: "club_trail",
    topic: "Parisian Champions",
    category: "Club",
    answer: "Paris Saint-Germain",
    acceptedAliases: ["paris saint germain", "paris saint-germain", "psg", "paris sg"],
    clues: [
      "Rose from a 1970 supporter subscription drive of 20,000 backers and had early shirts designed by fashion figure Daniel Hechter.",
      "Signed Neymar and Kylian Mbappe in the same 2017 transfer window for over \u20AC400m combined.",
      "Captured back-to-back UEFA Champions League titles in 2025 (Munich) and 2026 (Budapest) under Luis Enrique.",
      "Plays in navy-and-red at the Parc des Princes in the French capital."
    ],
    explanation: "Paris Saint-Germain dominate Ligue 1 and broke through in Europe with back-to-back Champions League crowns in 2025 and 2026."
  },
  {
    id: "cur-trail-9",
    type: "club_trail",
    topic: "Merseyside Royalty",
    category: "Club",
    answer: "Liverpool",
    acceptedAliases: ["liverpool", "liverpool fc", "lfc", "the reds"],
    clues: [
      "First wore blue-and-white quartered shirts at a ground built for an existing rival before adopting all-red kits in the 1960s.",
      "Won four European Cups between 1977 and 1984 before staging the 2005 Miracle of Istanbul.",
      "Lifted a record-equalling 20th English top-flight title in 2024\u201325 under Arne Slot.",
      'Famous for "You\u2019ll Never Walk Alone" and the Kop stand at Anfield.'
    ],
    explanation: "Liverpool hold six European Cups and 20 English league titles, matching Manchester United\u2019s all-time mark in 2025."
  },
  {
    id: "cur-trail-10",
    type: "club_trail",
    topic: "Portuguese Dragons",
    category: "Club",
    answer: "Porto",
    acceptedAliases: ["porto", "fc porto"],
    clues: [
      "Adopted the royal house colours of their nation\u2019s former monarchy flag for their crest rather than the later republican palette.",
      "Won the 1987 European Cup in Vienna thanks to Rabah Madjer\u2019s famous backheel.",
      "Shocked Europe by winning the 2003 UEFA Cup and 2004 Champions League in consecutive years under Jose Mourinho.",
      'Nicknamed Os Dragoes ("The Dragons") and plays at the Estadio do Dragao.'
    ],
    explanation: "FC Porto are two-time European champions and one of Portugal\u2019s historic Big Three."
  },
  {
    id: "cur-trail-11",
    type: "club_trail",
    topic: "Rossoneri Dynasty",
    category: "Club",
    answer: "AC Milan",
    acceptedAliases: ["ac milan", "milan", "rossoneri"],
    clues: [
      "Co-founder Herbert Kilpin chose the club\u2019s famous kit colours to symbolize players\u2019 fiery passion and opponents\u2019 fear.",
      "Built an all-time great pressing dynasty under Arrigo Sacchi with Van Basten, Gullit, and Rijkaard.",
      "Won its seventh European Cup in 2007 and later signed veteran Luka Modric in 2025.",
      "Has the second-most Champions League titles in history (7) and shares the San Siro."
    ],
    explanation: "AC Milan have lifted seven European Cups and 19 Serie A titles in their red-and-black stripes."
  },
  {
    id: "cur-trail-12",
    type: "club_trail",
    topic: "Scottish Pioneers",
    category: "Club",
    answer: "Celtic",
    acceptedAliases: ["celtic", "celtic fc"],
    clues: [
      "Initially wore white shirts with a red cross and black shorts before adopting their iconic horizontal striped shirts in 1903.",
      "Became the first British club to win the European Cup in 1967 with a squad born within 30 miles of the ground.",
      "Completed a domestic treble in 2001 under Martin O\u2019Neill and have won 50+ Scottish league titles.",
      "Known as the Bhoys, wearing green-and-white hoops at Parkhead in Glasgow."
    ],
    explanation: "Celtic\u2019s Lisbon Lions conquered Europe in 1967, anchoring one of world football\u2019s fiercest rivalries."
  },
  {
    id: "cur-trail-13",
    type: "club_trail",
    topic: "Midlands Heritage",
    category: "Club",
    answer: "Aston Villa",
    acceptedAliases: ["aston villa", "villa", "avfc"],
    clues: [
      "Originally formed by members of a Wesleyan chapel cricket team who adopted a lion crest inspired by Scotland.",
      "Won the 1982 European Cup in Rotterdam with a 1\u20130 final victory over Bayern Munich.",
      "Returned to the Champions League under Unai Emery and reached the 2026 UEFA Europa League winners\u2019 podium.",
      "Plays in claret-and-blue in front of the famous Holte End in Birmingham."
    ],
    explanation: "Aston Villa are seven-time English champions, 1982 European Cup winners, and 2026 Europa League champions."
  },
  {
    id: "cur-trail-14",
    type: "club_trail",
    topic: "Andalusian Cup Kings",
    category: "Club",
    answer: "Sevilla",
    acceptedAliases: ["sevilla", "sevilla fc"],
    clues: [
      "Founded during a Burns Night celebration by British and local merchants, with Scot Edward Farquharson Johnston as first president.",
      "Won back-to-back UEFA Cups in 2006 and 2007 under Juande Ramos with Dani Alves.",
      "Achieved an unprecedented Europa League three-peat from 2014 to 2016 under Unai Emery.",
      "Holds the all-time record of seven UEFA Cup/Europa League titles and plays at the Ramon Sanchez-Pizjuan."
    ],
    explanation: "Sevilla FC are the undisputed kings of the UEFA Europa League with seven triumphs from seven finals."
  },
  {
    id: "cur-trail-15",
    type: "club_trail",
    topic: "Lisbon Eagles",
    category: "Club",
    answer: "Benfica",
    acceptedAliases: ["benfica", "sl benfica"],
    clues: [
      "Emerged from a meeting in the back room of a Bel\xE9m pharmacy and merged with a cycling club whose spoked wheel still sits on its badge.",
      "Ended Real Madrid\u2019s five-year stranglehold to win consecutive European Cups in 1961 and 1962 with Eusebio.",
      "Infamously lost eight straight major European finals after Bela Guttmann\u2019s 1962 departure.",
      'Nicknamed As Aguias ("The Eagles") and plays at the Estadio da Luz.'
    ],
    explanation: "SL Benfica have won a record 38 Portuguese Primeira Liga titles and two European Cups."
  },
  {
    id: "cur-trail-16",
    type: "club_trail",
    topic: "Miracle Champions",
    category: "Club",
    answer: "Leicester City",
    acceptedAliases: ["leicester city", "leicester", "lcfc", "the foxes"],
    clues: [
      "Began on a pitch beside a Roman road and lost four FA Cup finals before finally lifting the trophy in the modern era.",
      "Escaped Premier League relegation with seven wins from their final nine games in 2014\u201315.",
      "Stunned world sport as 5,000\u20131 outsiders by winning the 2015\u201316 Premier League under Claudio Ranieri.",
      "Nicknamed the Foxes, won their first FA Cup in 2021, and plays at the King Power Stadium."
    ],
    explanation: "Leicester City\u2019s 2015\u201316 Premier League triumph with Jamie Vardy, Riyad Mahrez, and N\u2019Golo Kante remains sport\u2019s greatest upset."
  },
  {
    id: "cur-trail-17",
    type: "club_trail",
    topic: "Mediterranean Icons",
    category: "Club",
    answer: "Marseille",
    acceptedAliases: ["marseille", "olympique de marseille", "om"],
    clues: [
      "Took their motto \u201CDroit au But\u201D from a rugby-and-athletics heritage shaped by founder Ren\xE9 Dufaure de Montmirail.",
      "Reached the 1991 European Cup final before Basile Boli headed home the winner in Munich in 1993.",
      "Remained the only French club to win the Champions League for 32 years until 2025.",
      "Nicknamed Les Phoceens (OM) and plays in front of raucous crowds at the Stade Velodrome."
    ],
    explanation: "Olympique de Marseille lifted the inaugural rebranded UEFA Champions League in 1993."
  },
  {
    id: "cur-trail-18",
    type: "club_trail",
    topic: "South London Eagles",
    category: "Club",
    answer: "Crystal Palace",
    acceptedAliases: ["crystal palace", "palace", "cpfc"],
    clues: [
      "Started out wearing claret-and-blue kits donated by Aston Villa and played early home matches inside an exhibition park bowl.",
      "Reached two FA Cup finals in 1990 and 2016 before enduring decades without major silverware.",
      "Broke their 120-year trophy wait by beating Man City in the 2025 FA Cup final and winning the 2026 Conference League.",
      "Nicknamed the Eagles and plays at historic Selhurst Park in South London."
    ],
    explanation: "Crystal Palace followed their maiden major trophy in the 2025 FA Cup with the 2026 UEFA Conference League."
  }
];
var CURATED_CLUB_TRAIL = [
  ...LEGACY_CURATED_CLUB_TRAIL,
  ...EXTRA_CLUB_TRAIL_BANK
];
function shuffleChronologyItems(q) {
  const sorted = [...q.items].sort((a, b) => a.year - b.year);
  const shuffled = fisherYatesShuffle(q.items);
  if (shuffled.every((item, idx) => item.id === sorted[idx].id) && shuffled.length > 1) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return { ...q, items: shuffled };
}
function buildCuratedMatch(mode, recentPrompts = []) {
  const recentSet = new Set(recentPrompts.map((p) => p.toLowerCase()));
  const getPromptKey = (q) => q.type === "true_false" ? q.statement : q.type === "club_trail" || q.type === "career_trail" ? q.answer : q.prompt;
  const pickFresh = (pool, count, modeKey) => {
    const promptFiltered = recentSet.size > 0 ? pool.filter((q) => !recentSet.has(getPromptKey(q).toLowerCase())) : pool;
    const candidatePool = promptFiltered.length >= count ? promptFiltered : pool;
    return pickUnseenWithCycle({
      items: candidatePool,
      count,
      modeKey,
      getId: (q) => q.id
    });
  };
  if (mode === "chronology") {
    return pickFresh(CURATED_CHRONOLOGY, 5, "chronology").map(shuffleChronologyItems);
  }
  if (mode === "rare_call") {
    return pickFresh(CURATED_RARE_CALL, 5, "rare_call");
  }
  if (mode === "true_false") {
    return pickFresh(CURATED_TRUE_FALSE, 10, "true_false");
  }
  if (mode === "club_trail") {
    return buildDailyClubTrailMatch();
  }
  if (mode === "career_trail") {
    return buildDailyCareerTrailMatch();
  }
  return pickFresh(CURATED_RARE_CALL, 5, "rare_call");
}
function buildDailyClubTrailMatch(dateKey = getCurrentCetDateKey()) {
  const sortedPool = [...CURATED_CLUB_TRAIL].sort((a, b) => a.id.localeCompare(b.id));
  return pickBatchFromCycle(sortedPool, 5, "club-trail", dateKey, (q) => q.id).map(
    (q, idx) => ({
      ...q,
      id: `daily-club-${dateKey}-${idx + 1}`
    })
  );
}
function buildDailyCareerTrailMatch(dateKey = getCurrentCetDateKey()) {
  const sortedPool = [...CURATED_CAREER_TRAIL].sort((a, b) => a.id.localeCompare(b.id));
  return pickBatchFromCycle(sortedPool, 5, "career-trail", dateKey, (q) => q.id).map(
    (q, idx) => ({
      ...q,
      id: `daily-career-${dateKey}-${idx + 1}`
    })
  );
}

// server/geminiEngine.ts
var PRIMARY_MODEL = "gemini-3.5-flash-lite";
var FALLBACK_MODEL = "gemini-4-hydrogen";
var GENERATION_TIMEOUT_MS = 15e3;
var DEFAULT_QUOTA_COOLDOWN_MS = 60 * 60 * 1e3;
var modelCooldownUntil = /* @__PURE__ */ new Map();
function isQuotaExhaustedError(err) {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota");
}
function isTransient503Error(err) {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("503") || msg.includes("UNAVAILABLE");
}
function parseRetryDelayMs(err) {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (match) {
    const seconds = Number(match[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1e3, 24 * 60 * 60 * 1e3);
    }
  }
  return DEFAULT_QUOTA_COOLDOWN_MS;
}
function recordModelQuotaCooldown(model, err) {
  const until = Date.now() + parseRetryDelayMs(err);
  modelCooldownUntil.set(model, until);
  return until;
}
function isModelAvailable(model) {
  const until = modelCooldownUntil.get(model);
  if (!until) return true;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return true;
  }
  return false;
}
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
var CHRONOLOGY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    prompt: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      description: "Exactly 4 football events in 4 strictly different calendar years.",
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          year: { type: Type.INTEGER },
          detail: { type: Type.STRING }
        },
        required: ["label", "year", "detail"]
      }
    },
    explanation: { type: Type.STRING }
  },
  required: ["topic", "prompt", "items", "explanation"]
};
var RARE_CALL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    prompt: { type: Type.STRING },
    criteria: { type: Type.STRING },
    validAnswers: {
      type: Type.ARRAY,
      description: "10 to 13 valid football answers spanning obvious (10m) to ultra-rare (100m).",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          rarityScore: { type: Type.INTEGER },
          distanceMeters: { type: Type.INTEGER },
          note: { type: Type.STRING, description: "Brief 3-6 word stat/club note." }
        },
        required: ["name", "rarityScore", "distanceMeters"]
      }
    },
    explanation: { type: Type.STRING }
  },
  required: ["topic", "prompt", "criteria", "validAnswers", "explanation"]
};
var TRUE_FALSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    statement: { type: Type.STRING },
    isTrue: { type: Type.BOOLEAN },
    explanation: { type: Type.STRING }
  },
  required: ["topic", "statement", "isTrue", "explanation"]
};
var CLUB_TRAIL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    category: { type: Type.STRING, description: "Must always be Club" },
    answer: { type: Type.STRING },
    acceptedAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    clues: {
      type: Type.ARRAY,
      description: "Exactly 4 progressive approachable clues ordered hardest to easiest; never mention the club name or nickname.",
      items: { type: Type.STRING }
    },
    explanation: { type: Type.STRING }
  },
  required: ["topic", "category", "answer", "acceptedAliases", "clues", "explanation"]
};
var CAREER_TRAIL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    category: { type: Type.STRING, description: "Must always be Player" },
    answer: { type: Type.STRING },
    acceptedAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
    clues: {
      type: Type.ARRAY,
      description: "Exactly 4 progressive approachable clues ordered hardest to easiest; never mention the player name or surname.",
      items: { type: Type.STRING }
    },
    difficulty: { type: Type.INTEGER, description: "Difficulty from 1 (easy) to 5 (deep football knowledge)." },
    explanation: { type: Type.STRING }
  },
  required: ["topic", "category", "answer", "acceptedAliases", "clues", "explanation"]
};
function getSchemaAndPromptForMode(mode, avoidList) {
  const avoidNote = avoidList ? `
Avoid repeating: ${avoidList}` : "";
  if (mode === "chronology") {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: CHRONOLOGY_SCHEMA } },
        required: ["rounds"]
      },
      prompt: 'Generate 5 distinct football (soccer) Chronology rounds. Each round MUST have 4 events in 4 strictly different calendar years (1950-2026) with short, punchy event labels (under 42 chars, e.g. "Zidane joins Real Madrid") plus concise details and a 1-2 sentence explanation. CRITICAL: NEVER mention any calendar years, season years (e.g. 2024-25), or tournament edition years (e.g. Euro 96) inside item labels or item details.' + avoidNote
    };
  }
  if (mode === "rare_call") {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: RARE_CALL_SCHEMA } },
        required: ["rounds"]
      },
      prompt: "Generate 3 distinct football (soccer) Rare Call rounds (focus on World Cup, Euros, or UEFA Champions League). Each round MUST have 10-13 factually accurate validAnswers spanning rarityScore 10..100 and distanceMeters 10..100 (exactly 1 at 100), plus a crisp 1-sentence explanation." + avoidNote
    };
  }
  if (mode === "true_false") {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: TRUE_FALSE_SCHEMA } },
        required: ["rounds"]
      },
      prompt: "Generate 10 distinct football (soccer) True or False rounds mixing verified historical records and convincing myths, each with a 1-2 sentence explanation." + avoidNote
    };
  }
  if (mode === "club_trail") {
    return {
      schema: {
        type: Type.OBJECT,
        properties: { rounds: { type: Type.ARRAY, items: CLUB_TRAIL_SCHEMA } },
        required: ["rounds"]
      },
      prompt: "Generate 5 distinct football (soccer) Club Trail mystery CLUB dossiers (clubs only, never players). Each round has 4 progressive approachable clues (Clue 1 clear league/era hint, Clue 4 iconic stadium/trophy) without ever putting the club name or alias inside any clue." + avoidNote
    };
  }
  return {
    schema: {
      type: Type.OBJECT,
      properties: { rounds: { type: Type.ARRAY, items: CAREER_TRAIL_SCHEMA } },
      required: ["rounds"]
    },
    prompt: "Generate 5 distinct football (soccer) Career Trail mystery PLAYER dossiers (players only, never clubs). Each round has 4 progressive approachable clues (clubs, eras, nationalities, milestones) without ever putting the player name, surname, or alias inside any clue." + avoidNote
  };
}
function makeId(index) {
  return `ai-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}
function scrubYearsFromChronologyCardText(text) {
  return text.replace(/\b(?:in|since|from|until|before|after|for)\s+(?:18|19|20)\d{2}(?:[–-]\d{2,4})?\b/gi, "").replace(/\bEuro\s*'?\d{2,4}\b/gi, "Euros").replace(/\b(?:18|19|20)\d{2}(?:[–-]\d{2,4})?\b/g, "").replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
}
function normalizeChronology(raw, index) {
  if (!raw?.prompt?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.items) || raw.items.length !== 4) {
    return null;
  }
  const id = makeId(index);
  const years = /* @__PURE__ */ new Set();
  const items = raw.items.map((item, idx) => {
    const year = Number(item.year);
    if (Number.isFinite(year)) years.add(year);
    return {
      id: `${id}-i${idx}`,
      label: scrubYearsFromChronologyCardText(item.label?.trim() || ""),
      year,
      detail: scrubYearsFromChronologyCardText(item.detail?.trim() || "")
    };
  });
  if (years.size !== 4 || items.some((i) => !i.label || !Number.isInteger(i.year) || i.year < 1880 || i.year > 2027)) {
    return null;
  }
  return shuffleChronologyItems({
    id,
    type: "chronology",
    topic: raw.topic?.trim() || "Football Timeline",
    prompt: raw.prompt.trim(),
    items,
    explanation: raw.explanation.trim()
  });
}
function normalizeRareCall(raw, index) {
  if (!raw?.prompt?.trim() || !raw.criteria?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.validAnswers)) {
    return null;
  }
  const rawValidAnswers = raw.validAnswers.map((a) => {
    const name = a.name?.trim();
    if (!name) return null;
    const rarity = Math.min(98, Math.max(5, Math.round(Number(a.rarityScore) || 50)));
    const dist = Math.min(98, Math.max(10, Math.round(Number(a.distanceMeters) || rarity)));
    return {
      name,
      rarityScore: rarity,
      distanceMeters: dist,
      note: a.note?.trim() || void 0
    };
  }).filter((x) => x !== null);
  if (rawValidAnswers.length < 6) return null;
  const validAnswers = [...rawValidAnswers].sort((a, b) => b.distanceMeters - a.distanceMeters);
  validAnswers[0] = {
    ...validAnswers[0],
    distanceMeters: 100,
    rarityScore: 100
  };
  for (let i = 1; i < validAnswers.length; i++) {
    if (validAnswers[i].distanceMeters >= 99) {
      validAnswers[i] = {
        ...validAnswers[i],
        distanceMeters: 98,
        rarityScore: Math.min(98, validAnswers[i].rarityScore)
      };
    }
  }
  return {
    id: makeId(index),
    type: "rare_call",
    topic: raw.topic?.trim() || "Rare Call",
    prompt: raw.prompt.trim(),
    criteria: raw.criteria.trim(),
    hint: "",
    validAnswers,
    explanation: raw.explanation.trim()
  };
}
function normalizeTrueFalse(raw, index) {
  if (!raw?.statement?.trim() || !raw.explanation?.trim() || typeof raw.isTrue !== "boolean") {
    return null;
  }
  return {
    id: makeId(index),
    type: "true_false",
    topic: raw.topic?.trim() || "Matchday Fact Check",
    statement: raw.statement.trim(),
    isTrue: raw.isTrue,
    explanation: raw.explanation.trim()
  };
}
function normalizeClubTrail(raw, index) {
  if (!raw?.answer?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.clues) || raw.clues.length !== 4) {
    return null;
  }
  const clues = raw.clues.map((c) => c.trim()).filter(Boolean);
  if (clues.length !== 4) return null;
  const aliases = Array.isArray(raw.acceptedAliases) ? raw.acceptedAliases.map((a) => a.trim()).filter(Boolean) : [raw.answer.trim()];
  return {
    id: makeId(index),
    type: "club_trail",
    topic: raw.topic?.trim() || "Mystery Club",
    category: "Club",
    answer: raw.answer.trim(),
    acceptedAliases: aliases,
    clues,
    explanation: raw.explanation.trim()
  };
}
function normalizeCareerTrail(raw, index) {
  if (!raw?.answer?.trim() || !raw.explanation?.trim() || !Array.isArray(raw.clues) || raw.clues.length !== 4) {
    return null;
  }
  const clues = raw.clues.map((c) => c.trim()).filter(Boolean);
  if (clues.length !== 4) return null;
  const aliases = Array.isArray(raw.acceptedAliases) ? raw.acceptedAliases.map((a) => a.trim()).filter(Boolean) : [raw.answer.trim()];
  const rawDiff = Number(raw.difficulty);
  const difficulty = Number.isInteger(rawDiff) && rawDiff >= 1 && rawDiff <= 5 ? rawDiff : 2;
  return {
    id: makeId(index),
    type: "career_trail",
    topic: raw.topic?.trim() || "Mystery Player",
    category: "Player",
    answer: raw.answer.trim(),
    acceptedAliases: aliases,
    clues,
    difficulty,
    note: raw.explanation.trim(),
    explanation: raw.explanation.trim()
  };
}
async function generateMatchQuestions(mode, recentPrompts = []) {
  const ai = getAiClient();
  const activeModels = [PRIMARY_MODEL, FALLBACK_MODEL].filter(isModelAvailable);
  if (!ai || activeModels.length === 0) {
    const cooldownValues = Array.from(modelCooldownUntil.values());
    const nextRetry = cooldownValues.length > 0 ? Math.min(...cooldownValues) : void 0;
    return {
      questions: buildCuratedMatch(mode, recentPrompts),
      source: "curated",
      rateLimitedUntil: nextRetry
    };
  }
  const avoidList = recentPrompts.slice(-10).join(" | ");
  const { schema, prompt } = getSchemaAndPromptForMode(mode, avoidList);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GENERATION_TIMEOUT_MS);
  try {
    const callModel = async (model, thinkingLevel, reqPrompt, reqSchema) => ai.models.generateContent({
      model,
      contents: reqPrompt,
      config: {
        systemInstruction: "You are GoalLine\u2019s senior football archivist (current date: December 2026). Produce 100% factually accurate football (soccer) trivia through the 2026 season in strict JSON. Key verified 2025-2026 milestones: Liverpool (Arne Slot) won the 2024-25 Premier League and Arsenal (Mikel Arteta) won 2025-26; PSG won back-to-back UEFA Champions League titles in 2025 and 2026; Ousmane Dembele won the 2025 Ballon d\u2019Or and Harry Kane won 2026; Spain won the 2026 FIFA World Cup with Kylian Mbappe winning the Golden Boot.",
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel },
        responseSchema: reqSchema,
        abortSignal: controller.signal
      }
    });
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const callWithFallback = async (reqPrompt, reqSchema) => {
      if (isModelAvailable(PRIMARY_MODEL)) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            return await callModel(PRIMARY_MODEL, ThinkingLevel.MINIMAL, reqPrompt, reqSchema);
          } catch (err) {
            if (controller.signal.aborted) throw err;
            if (isQuotaExhaustedError(err)) {
              recordModelQuotaCooldown(PRIMARY_MODEL, err);
              break;
            }
            if (isTransient503Error(err) && attempt === 0) {
              await delay(400);
              if (controller.signal.aborted) throw err;
              continue;
            }
            if (isTransient503Error(err)) {
              break;
            }
            throw err;
          }
        }
      }
      if (isModelAvailable(FALLBACK_MODEL)) {
        try {
          return await callModel(FALLBACK_MODEL, ThinkingLevel.LOW, reqPrompt, reqSchema);
        } catch (fallbackErr) {
          if (controller.signal.aborted) throw fallbackErr;
          if (isQuotaExhaustedError(fallbackErr)) {
            recordModelQuotaCooldown(FALLBACK_MODEL, fallbackErr);
          }
          throw fallbackErr;
        }
      }
      throw new Error("QUOTA_COOLDOWN");
    };
    const validated = [];
    const response = await callWithFallback(prompt, schema);
    const rawText = (response.text ?? "{}").trim();
    const parsed = JSON.parse(rawText);
    const rounds = Array.isArray(parsed.rounds) ? parsed.rounds : [];
    rounds.forEach((raw, idx) => {
      let q = null;
      if (mode === "chronology") q = normalizeChronology(raw, idx);
      else if (mode === "rare_call") q = normalizeRareCall(raw, idx);
      else if (mode === "true_false") q = normalizeTrueFalse(raw, idx);
      else if (mode === "club_trail") q = normalizeClubTrail(raw, idx);
      else if (mode === "career_trail") q = normalizeCareerTrail(raw, idx);
      if (q) validated.push(q);
    });
    const targetCount = mode === "true_false" ? 10 : 5;
    if (validated.length >= targetCount) {
      return { questions: validated.slice(0, targetCount), source: "ai" };
    }
    const fallback = buildCuratedMatch(mode, recentPrompts);
    const merged = [...validated];
    for (const fq of fallback) {
      if (merged.length >= targetCount) break;
      merged.push(fq);
    }
    return {
      questions: merged.slice(0, targetCount),
      source: validated.length > 0 ? "ai" : "curated"
    };
  } catch (error) {
    if (isQuotaExhaustedError(error)) {
      const until = recordModelQuotaCooldown(FALLBACK_MODEL, error);
      return {
        questions: buildCuratedMatch(mode, recentPrompts),
        source: "curated",
        rateLimitedUntil: until
      };
    }
    const cooldownValues = Array.from(modelCooldownUntil.values());
    const nextRetry = cooldownValues.length > 0 ? Math.min(...cooldownValues) : void 0;
    return {
      questions: buildCuratedMatch(mode, recentPrompts),
      source: "curated",
      rateLimitedUntil: nextRetry
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
var VALID_POSITIONS = /* @__PURE__ */ new Set([
  "GK",
  "CB",
  "LB",
  "RB",
  "CDM",
  "CM",
  "CAM",
  "LW",
  "RW",
  "ST"
]);
function extractJsonObject(rawText) {
  const cleaned = rawText.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}
function validateServerPlayerPayload(raw) {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw;
  const team = typeof rec.team === "string" ? rec.team.trim() : "";
  const teamCountryRaw = typeof rec.teamCountry === "string" ? rec.teamCountry.trim() : "";
  const position = typeof rec.position === "string" ? rec.position.trim().toUpperCase() : "";
  const shirtNumber = Number(rec.shirtNumber);
  const marketValueMillions = Number(rec.marketValueMillions);
  const careerGoals = Number(rec.careerGoals);
  const trophies = Number(rec.trophies);
  const ballonDorTop30 = Number(rec.ballonDorTop30);
  if (!team || team.length > 60) return null;
  if (!VALID_POSITIONS.has(position)) return null;
  if (!Number.isFinite(shirtNumber) || shirtNumber < 0 || shirtNumber > 99 || !Number.isFinite(marketValueMillions) || marketValueMillions < 0 || marketValueMillions > 500 || !Number.isFinite(careerGoals) || careerGoals < 0 || careerGoals > 2e3 || !Number.isFinite(trophies) || trophies < 0 || trophies > 100 || !Number.isFinite(ballonDorTop30) || ballonDorTop30 < 0 || ballonDorTop30 > 30) {
    return null;
  }
  const normalizedTeam = /^free agent$/i.test(team) ? "Free Agent" : team;
  const teamCountry = normalizedTeam === "Free Agent" ? "Free Agent" : teamCountryRaw || "Unknown";
  if (teamCountry === "Unknown") return null;
  return {
    team: normalizedTeam,
    teamCountry,
    shirtNumber: Math.round(shirtNumber),
    marketValueMillions: Math.round(marketValueMillions * 10) / 10,
    careerGoals: Math.round(careerGoals),
    position,
    trophies: Math.round(trophies),
    ballonDorTop30: Math.round(ballonDorTop30)
  };
}
async function lookupPlayerProfileWithGemini(playerName, year = 2026) {
  const cleanName = playerName.replace(/[\r\n\t]+/g, " ").trim().slice(0, 80);
  if (!cleanName) {
    return { data: null, source: "fallback" };
  }
  const ai = getAiClient();
  const model = "gemini-4-hydrogen";
  if (!ai || !isModelAvailable(model)) {
    return { data: null, source: "fallback" };
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7e3);
  try {
    const interaction = await ai.interactions.create(
      {
        model,
        store: false,
        system_instruction: "You are a structured football (soccer) data resolver. Return ONLY valid JSON with zero markdown or commentary. Use Google Search to verify current club, shirt number, Transfermarkt-style market value in EUR millions, senior club+country career goals, primary FIFA position, official senior club+country trophies (excluding individual awards), and Ballon d Or Top-30 finishes.",
        input: `Return strictly JSON for active/free-agent footballer "${cleanName}" as of year ${year}. Allowed position values: GK, CB, LB, RB, CDM, CM, CAM, LW, RW, ST. If currently without a club, set team="Free Agent", teamCountry="Free Agent", shirtNumber=0. Fields required: team, teamCountry, shirtNumber, marketValueMillions, careerGoals, position, trophies, ballonDorTop30.`,
        tools: [{ type: "google_search" }],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              team: { type: "string" },
              teamCountry: { type: "string" },
              shirtNumber: { type: "integer" },
              marketValueMillions: { type: "number" },
              careerGoals: { type: "integer" },
              position: { type: "string" },
              trophies: { type: "integer" },
              ballonDorTop30: { type: "integer" }
            },
            required: [
              "team",
              "teamCountry",
              "shirtNumber",
              "marketValueMillions",
              "careerGoals",
              "position",
              "trophies",
              "ballonDorTop30"
            ]
          }
        }
      },
      { signal: controller.signal }
    );
    const parsed = extractJsonObject(interaction.output_text ?? "");
    const validated = validateServerPlayerPayload(parsed);
    if (!validated) {
      return { data: null, source: "fallback" };
    }
    return { data: validated, source: "gemini" };
  } catch (err) {
    if (isQuotaExhaustedError(err)) {
      recordModelQuotaCooldown(model, err);
    }
    return { data: null, source: "fallback" };
  } finally {
    clearTimeout(timeoutId);
  }
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var VALID_MODES = [
  "chronology",
  "rare_call",
  "true_false",
  "club_trail",
  "career_trail"
];
var VALID_FEEDBACK_TYPES = ["bug", "suggestion", "question"];
var FEEDBACK_COOLDOWN_MS = 2e4;
var feedbackCooldownByIp = /* @__PURE__ */ new Map();
var FEEDBACK_TYPE_TITLES = {
  bug: "Bug Report",
  suggestion: "Feature / UX Suggestion",
  question: "Question Submission"
};
var MODE_DISPLAY_NAMES = {
  general: "General / Other",
  daily_quiz: "Daily Quiz",
  chronology: "Chronology",
  rare_call: "Rare Call",
  true_false: "True or False",
  club_trail: "Club Trail",
  career_trail: "Career Trail",
  mystery_player: "Mystery Player",
  higher_lower: "Higher or Lower",
  transfer_chain: "Transfer Chain",
  profile_account: "Profile / Account",
  ui_mobile: "UI / Mobile"
};
var VALID_FEEDBACK_MODES = new Set(Object.keys(MODE_DISPLAY_NAMES));
function sanitizeSingleLine(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLen);
}
async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "goalline" });
  });
  app.post("/api/match/generate", async (req, res) => {
    try {
      const requestedMode = req.body?.mode;
      const mode = VALID_MODES.includes(requestedMode) ? requestedMode : "rare_call";
      const recentPrompts = Array.isArray(req.body?.recentPrompts) ? req.body.recentPrompts.filter((p) => typeof p === "string") : [];
      const result = await generateMatchQuestions(mode, recentPrompts);
      res.json({
        matchId: `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode,
        source: result.source,
        questions: result.questions,
        rateLimitedUntil: result.rateLimitedUntil
      });
    } catch (error) {
      console.error("Error generating match:", error);
      res.status(500).json({ error: "Unable to prepare matchday questions right now." });
    }
  });
  app.post("/api/player/lookup", async (req, res) => {
    try {
      const playerName = sanitizeSingleLine(req.body?.playerName, 80);
      const rawYear = Number(req.body?.year);
      const year = Number.isInteger(rawYear) && rawYear >= 2024 && rawYear <= 2030 ? rawYear : 2026;
      if (!playerName) {
        return res.status(400).json({ ok: false, fallback: true, error: "Missing playerName" });
      }
      const result = await lookupPlayerProfileWithGemini(playerName, year);
      if (!result.data) {
        return res.json({ ok: false, fallback: true, data: null });
      }
      return res.json({ ok: true, fallback: false, data: result.data, source: "server_gemini" });
    } catch {
      return res.json({ ok: false, fallback: true, data: null });
    }
  });
  app.post("/api/feedback", async (req, res) => {
    try {
      const rawType = req.body?.type;
      if (typeof rawType !== "string" || !VALID_FEEDBACK_TYPES.includes(rawType)) {
        return res.status(400).json({ error: "Please select Bug, Suggestion, or Question." });
      }
      const feedbackType = rawType;
      const rawMessage = typeof req.body?.message === "string" ? req.body.message.trim() : "";
      if (rawMessage.length < 5) {
        return res.status(400).json({ error: "Please enter at least 5 characters before sending." });
      }
      if (rawMessage.length > 800) {
        return res.status(400).json({ error: "Message exceeds the 800-character limit." });
      }
      const rawMode = req.body?.targetMode;
      const targetMode = typeof rawMode === "string" && VALID_FEEDBACK_MODES.has(rawMode) ? rawMode : "general";
      const contextNote = sanitizeSingleLine(req.body?.context, 80);
      const clientIp = req.ip || "unknown";
      const now = Date.now();
      const lastSent = feedbackCooldownByIp.get(clientIp) ?? 0;
      const elapsed = now - lastSent;
      if (elapsed < FEEDBACK_COOLDOWN_MS) {
        const retryAfterSeconds = Math.ceil((FEEDBACK_COOLDOWN_MS - elapsed) / 1e3);
        return res.status(429).json({
          error: `Please wait ${retryAfterSeconds}s before sending another report.`,
          retryAfterSeconds
        });
      }
      if (feedbackCooldownByIp.size > 500) {
        for (const [ip, ts] of feedbackCooldownByIp.entries()) {
          if (now - ts >= FEEDBACK_COOLDOWN_MS) {
            feedbackCooldownByIp.delete(ip);
          }
        }
      }
      const botToken = (process.env.TELEGRAM_BOT_TOKEN || process.env.VITE_TELEGRAM_BOT_TOKEN || "").trim();
      const chatId = (process.env.TELEGRAM_CHAT_ID || process.env.VITE_TELEGRAM_CHAT_ID || "").trim();
      if (!botToken || !chatId) {
        return res.status(503).json({
          error: "Feedback delivery is not configured yet. Please use Email directly or try again later."
        });
      }
      const sentIso = new Date(now).toISOString().replace("T", " ").slice(0, 19) + " UTC";
      const lines = [
        `[GoalLine \xB7 ${FEEDBACK_TYPE_TITLES[feedbackType]}]`,
        `Type: ${feedbackType.toUpperCase()}`,
        `Category / Mode: ${MODE_DISPLAY_NAMES[targetMode]}`,
        contextNote ? `Context: ${contextNote}` : null,
        `Sent: ${sentIso}`,
        "",
        rawMessage
      ].filter((line) => line !== null);
      const tgResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join("\n"),
          disable_web_page_preview: true
        }),
        signal: AbortSignal.timeout(8e3)
      });
      const tgData = await tgResponse.json().catch(() => null);
      if (!tgResponse.ok || !tgData?.ok) {
        console.error("Telegram API rejected feedback request:", tgResponse.status);
        return res.status(502).json({
          error: "Could not deliver your feedback right now. Please try again shortly."
        });
      }
      feedbackCooldownByIp.set(clientIp, now);
      return res.json({ ok: true, sentAt: sentIso });
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === "TimeoutError";
      console.error("Feedback endpoint error:", isTimeout ? "Request timed out" : "Network error");
      return res.status(502).json({
        error: isTimeout ? "Feedback request timed out. Please try again." : "Network error while sending feedback. Please try again."
      });
    }
  });
  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    const altDistPath = path.resolve(__dirname, "../dist");
    const staticDir = fs.existsSync(distPath) ? distPath : altDistPath;
    app.use(express.static(staticDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(staticDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GoalLine server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
