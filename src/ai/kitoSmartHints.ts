import type { ActiveActivityContext } from './kitoConversation';
import { getImprovedHintPack } from '../offline/hintMemory';

interface SmartHintSet {
  en: string[];
  sw: string[];
}

function includesAny(text: string, words: string[]): boolean {
  return words.some(w => text.includes(w));
}

/**
 * Generates topic-specific, real-life Kenyan analogies and method walkthroughs
 * (using DIFFERENT numbers/examples so the learner discovers the answer themselves).
 * Never uses lazy advice like "eliminate an option".
 */
export function getSmartAnalogiesForActivity(
  act: ActiveActivityContext | null | undefined,
  islandId: string
): SmartHintSet {
  const builtIn = getBuiltInAnalogies(act, islandId);
  const upgraded = getImprovedHintPack(act?.id, islandId, act?.topic);
  if (!upgraded) return builtIn;
  return {
    en: [...upgraded.en, ...builtIn.en],
    sw: [...upgraded.sw, ...builtIn.sw],
  };
}

function getBuiltInAnalogies(
  act: ActiveActivityContext | null | undefined,
  islandId: string
): SmartHintSet {
  const hay = [
    islandId,
    act?.topic ?? '',
    act?.topicSw ?? '',
    act?.prompt ?? '',
  ]
    .join(' ')
    .toLowerCase();

  // --- FRACTIONS (Fraction Falls) ---
  if (includesAny(hay, ['compar', 'larger', 'greater', 'bigger', 'smaller', 'order', 'ascending', 'descending', 'linganisha', 'kubwa', 'ndogo']) && includesAny(hay, ['fraction', 'sehemu', '/'])) {
    return {
      en: [
        'Picture two equal chapatis. One is cut into 2 equal pieces and you take 1 piece (1/2); the other is cut into 4 equal pieces and you take 1 piece (1/4). More cuts mean smaller slices, so 1/2 is bigger than 1/4! Apply that same idea to your question.',
        'If two fractions have different bottom numbers, imagine cutting both chapatis into the SAME number of equal slices (a common denominator). Once the slice sizes match, the one with more slices on top is bigger. How would you rewrite your fractions?',
        'You can also compare them to a halfway mark like half a chapati (1/2): ask whether each fraction is less than half, equal to half, or more than half. Try that test on your question!',
      ],
      sw: [
        'Fikiria chapati mbili sawa. Moja imekatwa vipande 2 na unachukua 1 (1/2); nyingine imekatwa vipande 4 na unachukua 1 (1/4). Vipande vingi vinamaanisha vipande vidogo, kwa hiyo 1/2 ni kubwa kuliko 1/4! Tumia wazo hilo hilo kwenye swali lako.',
        'Ikiwa sehemu zina namba tofauti chini, fikiria kukata chapati zote mbili kuwa vipande sawa (kiasi kimoja cha chini). Vipande vikiwa sawa, ile yenye namba kubwa juu ni kubwa zaidi.',
        'Linganisha kila sehemu na nusu chapati (1/2): je, ni chini ya nusu, sawa na nusu, au zaidi ya nusu? Jaribu hilo kwenye swali hili!',
      ],
    };
  }

  if (includesAny(hay, ['add', 'sum', 'plus', 'subtract', 'minus', 'difference', 'jumlish', 'toa', 'tofauti']) && includesAny(hay, ['fraction', 'sehemu', 'unlike', '/'])) {
    return {
      en: [
        'Imagine you have 1 half of a chapati and 1 quarter of a chapati. You cannot just count "2 pieces" because the pieces are different sizes! First cut the half into 2 quarters so all pieces match, then add only the top numbers. Try that method here.',
        'To add or subtract fractions: Step 1, find a common bottom number so all slices are the same size. Step 2, adjust each top number the same way. Step 3, add or subtract ONLY the top numbers and keep the bottom number the same.',
      ],
      sw: [
        'Fikiria una nusu chapati na robo chapati. Huwezi kusema ni "vipande 2" kwa sababu ukubwa wao ni tofauti! Kwanza kata nusu kuwa robo 2 ili vipande vilingane, kisha jumlisha namba za juu pekee.',
        'Kujumlisha au kutoa sehemu: Hatua ya 1, tafuta namba moja ya chini. Hatua ya 2, badili namba za juu kwa kipimo hicho. Hatua ya 3, jumlisha au toa namba za juu pekee.',
      ],
    };
  }

  if (includesAny(hay, ['multiply', 'product', 'of a', 'zidisha', 'zao']) && includesAny(hay, ['fraction', 'sehemu', '/'])) {
    return {
      en: [
        'Multiplying fractions means taking a piece OF a piece. If you have half a mandazi and you share half of it with a friend, you each get a quarter (1/2 × 1/2 = 1/4). Multiply top × top, and bottom × bottom!',
      ],
      sw: [
        'Kuzidisha sehemu ni kuchukua kipande CHA kipande. Ukigawa nusu ya mandazi mara mbili, kila mmoja anapata robo (1/2 × 1/2 = 1/4). Zidisha juu × juu, na chini × chini!',
      ],
    };
  }

  if (includesAny(hay, ['divide', 'reciprocal', 'gawanya']) && includesAny(hay, ['fraction', 'sehemu', '/'])) {
    return {
      en: [
        'Think of pouring water: "2 ÷ 1/2" asks how many half-litre cups fill a 2-litre jug — the answer is 4 cups! That is why dividing by a fraction flips the second fraction and multiplies (Keep, Flip, Change). Apply that to your question.',
      ],
      sw: [
        'Fikiria kumimina maji: "2 ÷ 1/2" inauliza vikombe vingapi vya nusu lita vinajaza jagi la lita 2 — ni vikombe 4! Kwa hiyo unapogawanya kwa sehemu, geuza sehemu ya pili kisha uzidishe.',
      ],
    };
  }

  if (includesAny(hay, ['percent', 'decimal', 'asilimia', 'desimali', 'simplif', 'equivalent', 'rahisish', 'sawa']) && includesAny(hay, ['fraction', 'sehemu', '%', '.', '0.'])) {
    return {
      en: [
        'Use a KSh 100 note! Half of KSh 100 is KSh 50, so 1/2 = 50% = 0.50. A quarter of KSh 100 is KSh 25, so 1/4 = 25% = 0.25. Think of how many shillings out of 100 match the fraction in your question.',
        'For simplifying or equivalent fractions, picture cutting a chapati into more slices without eating any more: multiplying or dividing the top AND bottom by the exact same number keeps the amount equal.',
      ],
      sw: [
        'Tumia noti ya KSh 100! Nusu ya KSh 100 ni KSh 50, kwa hiyo 1/2 = 50% = 0.50. Robo ya KSh 100 ni KSh 25, kwa hiyo 1/4 = 25% = 0.25. Fikiria ni shilingi ngapi kati ya 100 zinazolingana na swali lako.',
        'Kwa kurahisisha sehemu, gawanya namba ya juu NA ya chini kwa namba moja sawa — kiasi hakibadiliki.',
      ],
    };
  }

  // --- WHOLE NUMBERS, WORDS, ORDERING, ROUNDING, FACTORS, GCD, LCM, BODMAS, SEQUENCES (Number Dock) ---
  if (includesAny(hay, ['words and figures', 'words to figures', 'millions words', 'tens of millions', 'maneno na tarakimu', 'mamilioni kwa maneno', 'makumi milioni', 'in words', 'in figures', 'kwa maneno'])) {
    return {
      en: [
        'Group digits in threes from the RIGHT with commas: [Millions] , [Thousands] , [Ones]. Read one group at a time like reading a Kenyan shilling bank note or plot price — say the group number, then its family name (million, thousand)!',
        'Watch out for empty places! Just like an empty chair still holds its spot, a zero keeps the other digits in the right column. For example, "four million, five thousand and twelve" is 4,005,012 — NOT 4,512!',
        'Try writing the comma boxes first: ___ , ___ , ___ and fill each 3-digit room separately from the words in your question.',
      ],
      sw: [
        'Gawanya tarakimu kwa mafungu ya tatu kutoka KULIA: [Milioni] , [Maelfu] , [Mamoja]. Soma fungu moja moja kama unavyosoma bei ya shamba — sema namba ya fungu kisha jina lake (milioni, elfu)!',
        'Usisahau nafasi za sifuri! Kama kiti tupu kinavyoshikilia nafasi yake, sifuri huweka tarakimu nyingine mahali sahihi. Mfano: "milioni nne, elfu tano na kumi na mbili" ni 4,005,012.',
        'Chora vyumba vitatu kwanza: ___ , ___ , ___ kisha jaza kila chumba cha tarakimu 3 kwa uangalifu.',
      ],
    };
  }

  if (includesAny(hay, ['order whole', 'order millions', 'order tens', 'order rounded', 'panga namba', 'panga mamilioni', 'panga makumi']) || (islandId === 'number-dock' && includesAny(hay, ['order']) && !includesAny(hay, ['operation', 'bodmas', 'prime', 'gcd']))) {
    return {
      en: [
        'When ordering big numbers like town populations or school budgets, Step 1 is to COUNT THE DIGITS — a 7-digit number is always larger than a 6-digit number! If two numbers have the same digit count, compare them from the LEFT one column at a time.',
        'Think of lining the numbers up neatly like scores on a scoreboard with commas aligned: the very first column on the left where two digits differ decides which number is bigger!',
        'Parallel example: between 405,000 and 450,000, both have 6 digits and both start with 4, so the next column (0 vs 5) tells you 405,000 is smaller than 450,000. Use that exact check here.',
      ],
      sw: [
        'Unapopanga namba kubwa, Hatua ya 1 ni KUHESABU TARAKIMU — namba yenye tarakimu 7 daima ni kubwa kuliko ya tarakimu 6! Zikilingana, linganisha kuanzia KUSHOTO safu moja moja.',
        'Zipange mstari mmoja kwa kufanana kwa koma: safu ya kwanza upande wa kushoto ambapo tarakimu zinatofautiana ndiyo inayoamua ipi ni kubwa!',
        'Mfano: kati ya 405,000 na 450,000, zote zinaanza na 4, lakini safu ya pili (0 vs 5) inaonyesha 405,000 ni ndogo kuliko 450,000.',
      ],
    };
  }

  if (includesAny(hay, ['place value', 'total value', 'thamani'])) {
    return {
      en: [
        'Think of bundles of KSh notes: singles (ones), packs of 10 (tens), packs of 100 (hundreds), packs of 1,000 (thousands), up to millions. Count from the RIGHT to find the digit’s column, then multiply the digit by that column’s value!',
        'Quick check with a different number: in 3,420 the digit 4 sits in the hundreds column, so its total value is 4 × 100 = 400 (not just 4). Do the exact same thing for your digit.',
        'Shortcut trick: copy your digit, then turn every digit to its RIGHT into a zero! Double-check by counting how many digits sit to its right.',
      ],
      sw: [
        'Fikiria vifurushi vya noti za KSh: mmoja-mmoja, mafungu ya 10, ya 100, ya 1,000 hadi mamilioni. Hesabu kutoka KULIA kupata nafasi ya tarakimu, kisha uzidishe tarakimu na thamani ya nafasi hiyo!',
        'Mfano tofauti: kwenye 3,420 tarakimu 4 ipo kwenye mamia, kwa hiyo thamani yake kamili ni 4 × 100 = 400. Fanya vivyo hivyo kwenye swali lako.',
        'Njia fupi: andika tarakimu yako, kisha geuza kila tarakimu iliyo KULIA kwake kuwa sifuri!',
      ],
    };
  }

  if (includesAny(hay, ['round', 'nearest', 'kadiria', 'karibu'])) {
    return {
      en: [
        'Picture a matatu road between two towns: the halfway point is 5. Look at the digit JUST TO THE RIGHT of the column you are rounding to — if it is 5 or more, drive forward (round up by 1); if it is 4 or less, stay back (keep the digit the same) and turn all digits after it into zeros.',
        'Parallel example: to round 2,640 to the nearest thousand, look at the hundreds digit (6). Since 6 is 5 or more, drive forward to 3,000! Apply the exact same check to the column asked in your question.',
        'Careful! Only look at the ONE neighbour immediately to the right — do not round twice from the far end.',
      ],
      sw: [
        'Fikiria barabara ya matatu kati ya miji miwili: katikati ni 5. Angalia tarakimu iliyo KULIA ya nafasi unayokadiria — ikiwa ni 5 au zaidi panda juu; ikiwa ni 4 au chini baki chini na weka sifuri baada yake.',
        'Mfano tofauti: kukadiria 2,640 hadi elfu ya karibu, angalia mamia (6). Kwa kuwa 6 ≥ 5, inapanda kuwa 3,000! Tumia njia hii kwenye swali lako.',
        'Tahadhari: angalia tarakimu MOJA tu iliyo kulia ya nafasi unayokadiria.',
      ],
    };
  }

  if (includesAny(hay, ['lcm', 'timetable', 'together', 'matatu', 'kizidisho'])) {
    return {
      en: [
        'Think of two matatus leaving the stage: one leaves every 4 minutes (4, 8, 12…) and another every 6 minutes (6, 12, 18…). The first minute appearing on BOTH timetables is when they leave together again (12). List the multiples for your numbers the same way!',
        'Want a faster check? Skip-count by the BIGGER number first (for 6: 6, 12, 18…) and stop at the very first multiple that the smaller number divides evenly into!',
        'Remember: LCM stands for LEAST Common Multiple — so it must be at least as big as the largest number in your question, never smaller.',
      ],
      sw: [
        'Fikiria matatu mbili zikiondoka steji: moja kila dakika 4 (4, 8, 12…) na nyingine kila dakika 6 (6, 12, 18…). Namba ya kwanza inayofanana kwenye orodha zote mbili (12) ndiyo muda watakaokutana tena. Orodhesha vizidisho vya namba zako hivyo hivyo!',
        'Njia ya haraka: hesabu kwa vizidisho vya namba KUBWA kwanza, kisha simama kwenye namba ya kwanza inayogawanyika sawasawa na namba ndogo!',
        'Kumbuka: LCM ni kizidisho kidogo cha pamoja — hivyo haiwezi kuwa ndogo kuliko namba kubwa kwenye swali lako.',
      ],
    };
  }

  if (includesAny(hay, ['gcd', 'hcf', 'pack', 'share equally', 'kigawanyo'])) {
    return {
      en: [
        'Imagine packing two types of mangoes equally into the LARGEST possible identical bags with zero leftovers: the GCD is the biggest number that divides evenly into BOTH numbers.',
        'Parallel example: for 12 and 18, factors of 12 are (1, 2, 3, 4, 6, 12) and of 18 are (1, 2, 3, 6, 9, 18). The largest shared factor is 6! List the factors of your numbers the same way.',
        'Check: GCD must always be SMALLER than or equal to the smallest number in the question — if it gets bigger, you might be finding LCM instead!',
      ],
      sw: [
        'Fikiria kufungasha maembe aina mbili kwenye mifuko sawa iliyo mikubwa zaidi bila kubaki kitu: GCD ni namba kubwa zaidi inayogawanya namba zote mbili sawasawa.',
        'Mfano tofauti: kwa 12 na 18, vigawo vya 12 ni (1, 2, 3, 4, 6, 12) na vya 18 ni (1, 2, 3, 6, 9, 18). Kigawanyo kikubwa cha pamoja ni 6!',
        'Hakiki: GCD haiwezi kuwa kubwa kuliko namba ndogo kwenye swali lako!',
      ],
    };
  }

  if (includesAny(hay, ['factor', 'prime', 'power form', 'kigawo', 'vigawo', 'tasa', 'nguvu za'])) {
    return {
      en: [
        'Build a factor tree like splitting a sugarcane stick: keep dividing by the smallest prime number (2, 3, 5, 7…) until every branch tip is a prime number that can only be divided by 1 and itself.',
        'For power form (index notation), count how many times each prime repeats! For example, 2 × 2 × 2 × 3 becomes 2³ × 3 — the small raised number counts how many copies you multiplied.',
        'Quick check: multiply your prime factors back together in your head; you must land right back on the original number!',
      ],
      sw: [
        'Jenga mti wa vigawo kama kupasua muwa: endelea kugawanya kwa namba ndogo za tasa (2, 3, 5, 7…) mpaka kila mwisho usigawanyike tena isipokuwa kwa 1 na yenyewe.',
        'Kwa umbo la nguvu, hesabu mara ngapi kila kigawo tasa kinarudia! Mfano: 2 × 2 × 2 × 3 = 2³ × 3.',
        'Hakiki: zidisha vigawo vyako pamoja kurudi kwenye namba ya awali!',
      ],
    };
  }

  if (includesAny(hay, ['sequence', 'pattern', 'missing', 'term', 'mfuatano', 'ruka', 'pengo'])) {
    return {
      en: [
        'Treat the sequence like stepping stones across a river. Look at two neighbouring numbers you CAN see and ask: "How did I jump from the first to the next — add, subtract, multiply, or increasing hops?" Repeat that exact jump to fill the blank!',
        'If the blank is at the START, find the jump going forward between the numbers you see, then step BACKWARDS once to discover the missing starting number!',
        'If the jumps are NOT equal (for example +2, +4, +6…), write the differences underneath each gap — the pattern of the jumps will reveal the missing number.',
      ],
      sw: [
        'Fikiria mfuatano kama mawe ya kuvuka mto. Angalia namba mbili zinazofuatana unazoziona: je, tunajumlisha, tunatoa, au tunazidisha? Tumia mwendo huo huo kujaza nafasi iliyo wazi!',
        'Ikiwa pengo lipo MWANZONI, tafuta hatua ya mbele kati ya namba unazoziona, kisha rudi hatua moja NYUMA!',
        'Ikiwa hatua hazifanani (mfano +2, +4, +6…), andika tofauti chini ya kila pengo ili kuona muundo wa kuruka.',
      ],
    };
  }

  if (includesAny(hay, ['operation', 'bodmas', 'order of op', 'vitendo', 'operesheni'])) {
    return {
      en: [
        'Operations follow a strict recipe order (BODMAS): Brackets first, Orders (powers), Division & Multiplication left-to-right, then Addition & Subtraction last. For example, in 2 + 3 × 4 you multiply 3 × 4 = 12 FIRST, then add 2 to get 14 — NOT 20!',
        'In money word problems, first calculate the total cost of repeated items (quantity × price), and only AFTER that add or subtract any single extra fee or change!',
        'Write down the result of the multiplication step first and cross out those two numbers so you never accidentally add left-to-right.',
      ],
      sw: [
        'Operesheni hufuata mpangilio wa BODMAS: Mabano kwanza, Nguvu, Kugawanya na Kuzidisha, kisha Kujumlisha na Kutoa mwisho. Kwa mfano, kwenye 2 + 3 × 4, zidisha 3 × 4 = 12 kwanza kisha ujumlishe 2 kupata 14 — si 20!',
        'Kwenye maswali ya pesa, tafuta gharama ya vitu vinavyojirudia kwanza (idadi × bei), kisha ongeza au toa ada nyingine moja mwishoni!',
        'Andika matokeo ya kuzidisha kwanza ili usichanganye kujumlisha kutoka kushoto kwenda kulia.',
      ],
    };
  }

  if (includesAny(hay, ['divisib', 'ugawanyikaji', 'gawanyika'])) {
    return {
      en: [
        'Use the quick digit tests: divides by 10 if it ends in 0; by 5 if it ends in 0 or 5; by 2 if it ends in an even digit; by 9 if its digits add up to a multiple of 9; and by 11 if the difference between alternating digit sums is 0 or a multiple of 11.',
        'Parallel example for 11: take 121. Alternating sums are (1 + 1 = 2) and (2). Their difference is 2 − 2 = 0, so 121 divides evenly by 11!',
        'Parallel example for 9: take 342. Add digits 3 + 4 + 2 = 9, which divides by 9 — so 342 divides evenly by 9!',
      ],
      sw: [
        'Tumia majaribio ya haraka: kwa 10 inaishia 0; kwa 5 inaishia 0 au 5; kwa 9 jumla ya tarakimu zake inagawanyika kwa 9; kwa 11 tofauti ya jumla za tarakimu mbadala ni 0 au kizidisho cha 11.',
        'Mfano kwa 11: chukua 121. Jumla mbadala ni (1 + 1 = 2) na (2). Tofauti ni 2 − 2 = 0, kwa hiyo 121 inagawanyika kwa 11!',
        'Mfano kwa 9: chukua 342. Jumlisha 3 + 4 + 2 = 9, inagawanyika kwa 9 — hivyo 342 inagawanyika kwa 9!',
      ],
    };
  }

  // --- ANGLES & GEOMETRY (Shape Shore) ---
  if (includesAny(hay, ['angle', 'triangle', 'line', 'polygon', 'bisect', 'parallel', 'pembe', 'pembetatu', 'mstari', 'poligoni'])) {
    return {
      en: [
        'Imagine standing on a straight road and turning around to face the opposite direction — that half-turn is ALWAYS 180°. If you turn all the way around back to where you started, that full circle is 360°!',
        'For any triangle, imagine tearing off its 3 corners and putting them tip-to-tip on a table: they always form a straight line (180°). So add the two angles you know and subtract from 180°.',
        'For a regular polygon with n sides, its exterior angles make one full walk around the outside (360°), so each exterior angle is 360° ÷ n, and interior + exterior = 180°.',
      ],
      sw: [
        'Fikiria umesimama kwenye barabara nyoofu na ukageuka kutazama nyuma — mgeuko huo wa nusu ni 180°. Ukizunguka duara zima kurudi ulipoanzia ni 360°!',
        'Kwa pembetatu yoyote, pembe zake 3 zikiwekwa pamoja zinaunda mstari mnyoofu (180°). Jumlisha pembe mbili unazozijua kisha toa kutoka 180°.',
        'Kwa poligoni kawaida yenye pande n, pembe za nje hujumlisha 360°, kwa hiyo kila pembe ya nje ni 360° ÷ n.',
      ],
    };
  }

  // --- DATA HANDLING (Data Dunes) ---
  if (includesAny(hay, ['pie', 'pictograph', 'bar', 'frequency', 'travel', 'line graph', 'data', 'piktografu', 'pai', 'marudio', 'grafu'])) {
    return {
      en: [
        'For a pie chart, picture slicing a whole round chapati into 360° of angle. Find what fraction of the total your group is (part ÷ total), then multiply that fraction by 360°!',
        'For a pictograph or bar graph, ALWAYS read the key or scale first (e.g. if 1 picture = 5 learners, 3 pictures = 3 × 5 = 15, not 3!).',
        'On a distance–time travel graph, climbing upward means moving away, a flat horizontal line means taking a rest (speed = 0), and steeper slope means moving faster.',
      ],
      sw: [
        'Kwenye chati ya pai, fikiria chapati ya duara yenye nyuzi 360°. Chukua sehemu ya kundi (sehemu ÷ jumla), kisha zidisha kwa 360°!',
        'Kwenye piktografu au mhimili, soma ufunguo au kipimo KWANZA (mfano picha 1 = wanafunzi 5, basi picha 3 = 3 × 5 = 15).',
        'Kwenye grafu ya safari, mstari mlalo unamaanisha msafiri alisimama kupumzika (kasi = 0).',
      ],
    };
  }

  // --- MEASUREMENTS & MONEY (Ratio Reef) ---
  if (includesAny(hay, ['profit', 'loss', 'discount', 'money', 'ksh', 'faida', 'hasara', 'punguzo'])) {
    return {
      en: [
        'Put yourself in a shopkeeper’s shoes: if you buy mangoes for KSh 200 and sell them for KSh 250, your profit is 250 − 200 = KSh 50. For percentage profit, ALWAYS compare the profit back to the BUYING price: (Profit ÷ Buying Price) × 100%.',
      ],
      sw: [
        'Jione kama mwenye duka: ukinunua maembe kwa KSh 200 na kuuza KSh 250, faida ni KSh 50. Kwa asilimia ya faida, gawanya faida kwa bei ya KUNUNUA kisha zidisha kwa 100%.',
      ],
    };
  }

  if (includesAny(hay, ['pythagor', 'ladder', 'hypotenuse', 'ngazi', 'kiteremko'])) {
    return {
      en: [
        'Imagine a ladder leaning against a house wall: the ground and the wall make a right angle. Do NOT just add the lengths! Square the two shorter sides separately, add those two squares together, then take the square root to get the ladder length.',
      ],
      sw: [
        'Fikiria ngazi iliyoegemea ukuta: usijumlishe urefu moja kwa moja! Piga mraba pande mbili fupi, jumlisha miraba hiyo, kisha chukua kipeuo cha pili kupata urefu wa ngazi.',
      ],
    };
  }

  if (includesAny(hay, ['length', 'area', 'volume', 'tank', 'kelvin', 'celsius', 'temp', 'speed', 'urefu', 'eneo', 'ujazo', 'joto', 'kasi'])) {
    return {
      en: [
        'When converting to a SMALLER unit (like metres → centimetres), each metre splits into 100 smaller cm, so the number gets BIGGER (multiply!). To go back to a larger unit, divide.',
        'For area, picture flat floor tiles covering a surface (e.g. rectangle = l × w, circle = πr²). For volume, picture stacking boxes inside a water tank (l × w × h).',
        'For temperature, Kelvin uses the exact same step size as Celsius, just starting 273 higher: K = °C + 273 (so to go back to °C, subtract 273). For speed, Speed = Distance ÷ Time.',
      ],
      sw: [
        'Ukibadili kwenda kipimo KIDOGO (mita → sentimita), mita 1 inagawanywa vipande 100, kwa hiyo namba inakuwa kubwa zaidi (zidisha!). Kurudi kipimo kikubwa, gawanya.',
        'Eneo ni kama vigae vya sakafu (πr² kwa duara); ujazo ni kama kujaza maboksi ndani ya tanki (urefu × upana × kimo).',
        'Kwa joto: K = °C + 273. Kwa kasi: Kasi = Umbali ÷ Muda.',
      ],
    };
  }

  // --- ALGEBRA (Algebra Atoll) ---
  if (includesAny(hay, ['like term', 'simplify', 'expression', 'substitute', 'equation', 'solve', 'inequalit', 'msemo', 'mlinganyo', 'vifungu', 'usawa'])) {
    return {
      en: [
        'Think of "like terms" like fruit in a basket: 3 mangoes + 2 mangoes = 5 mangoes, so 3x + 2x = 5x. You CANNOT combine 3 mangoes and 4 plates — keep plain numbers separate from x terms!',
        'Picture a linear equation like a weighing scale or unwrapping a gift: whatever you do to one side, do to the other to keep it balanced. Undo addition/subtraction FIRST, then undo multiplication/division last!',
        'For inequalities, the open mouth (< or >) always opens toward the BIGGER number. On a number line, an open circle leaves the boundary out, while a solid dot includes it.',
      ],
      sw: [
        'Fikiria vifungu sawa kama matunda kikapuni: maembe 3 + maembe 2 = maembe 5 (3x + 2x = 5x). Huwezi kuunganisha maembe na sahani — weka namba pekee kando ya x!',
        'Fikiria mlinganyo kama mizani: unachofanya upande mmoja lazima ufanye upande wa pili ili iwe sawa. Ondoa kujumlisha/kutoa KWANZA, kisha kuzidisha/kugawanya mwisho!',
        'Kwenye alama za usawa (< au >), upande ulio wazi huelekea namba KUBWA. Duara wazi huacha mpaka nje; duara lililojaa linaujumuisha.',
      ],
    };
  }

  // --- Generic island-aware fallback (still real reasoning, NEVER "eliminate an option") ---
  return {
    en: [
      'Read the question slowly and pick out the two most important pieces of information: what you are GIVEN and what you need to FIND. Test the rule on a tiny easy example first, then apply that exact same logic here!',
    ],
    sw: [
      'Soma swali polepole na utambue mambo mawili muhimu: ulichopewa (data) na unachotakiwa kutafuta. Jaribu kanuni kwenye mfano mdogo rahisi kwanza, kisha tumia mantiki hiyo hiyo hapa!',
    ],
  };
}
