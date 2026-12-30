import type { ActiveActivityContext } from './kitoConversation';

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

  // --- WHOLE NUMBERS, FACTORS, GCD, LCM, SEQUENCES (Number Dock) ---
  if (includesAny(hay, ['place value', 'total value', 'thamani'])) {
    return {
      en: [
        'Think of bundles of KSh notes: singles (ones), packs of 10 (tens), packs of 100 (hundreds), packs of 1,000 (thousands). Count from the RIGHT to find the digit’s column, then multiply the digit by that column’s value!',
        'Quick check with a different number: in 3,420 the digit 4 sits in the hundreds column, so its total value is 4 × 100 = 400 (not just 4). Do the exact same thing for your digit.',
      ],
      sw: [
        'Fikiria vifurushi vya noti za KSh: mmoja-mmoja, mafungu ya 10, ya 100, ya 1,000. Hesabu kutoka KULIA kupata nafasi ya tarakimu, kisha uzidishe tarakimu na thamani ya nafasi hiyo!',
        'Mfano tofauti: kwenye 3,420 tarakimu 4 ipo kwenye mamia, kwa hiyo thamani yake kamili ni 4 × 100 = 400. Fanya vivyo hivyo kwenye swali lako.',
      ],
    };
  }

  if (includesAny(hay, ['round', 'nearest', 'kadiria', 'karibu'])) {
    return {
      en: [
        'Picture a matatu road between two towns: the halfway point is 5. Look at the digit JUST TO THE RIGHT of the column you are rounding to — if it is 5 or more, drive forward (round up); if it is 4 or less, stay back (round down) and turn the digits after it into zeros.',
      ],
      sw: [
        'Fikiria barabara kati ya miji miwili: katikati ni 5. Angalia tarakimu iliyo KULIA ya nafasi unayokadiria — ikiwa ni 5 au zaidi panda juu; ikiwa ni 4 au chini baki chini na weka sifuri baada yake.',
      ],
    };
  }

  if (includesAny(hay, ['lcm', 'timetable', 'together', 'matatu', 'kizidisho'])) {
    return {
      en: [
        'Think of two matatus leaving the stage: one leaves every 4 minutes (4, 8, 12…) and another every 6 minutes (6, 12, 18…). The first minute appearing on BOTH timetables is when they leave together again (12). List the multiples for your numbers the same way!',
      ],
      sw: [
        'Fikiria matatu mbili zikiondoka steji: moja kila dakika 4 (4, 8, 12…) na nyingine kila dakika 6 (6, 12, 18…). Namba ya kwanza inayofanana kwenye orodha zote mbili (12) ndiyo muda watakaokutana tena. Orodhesha vizidisho vya namba zako hivyo hivyo!',
      ],
    };
  }

  if (includesAny(hay, ['gcd', 'hcf', 'pack', 'share equally', 'factor', 'prime', 'kigawanyo', 'tasa'])) {
    return {
      en: [
        'For GCD, imagine packing two types of fruit equally into the largest possible identical bags with zero leftovers: find the biggest number that divides evenly into BOTH numbers.',
        'For prime factors, build a factor tree like splitting a stick: keep dividing by the smallest prime (2, 3, 5, 7…) until every end number can only be divided by 1 and itself.',
      ],
      sw: [
        'Kwa GCD, fikiria kufungasha matunda mawili kwenye mifuko sawa iliyo mikubwa zaidi bila kubaki kitu: tafuta namba kubwa zaidi inayogawanya zote mbili sawasawa.',
        'Kwa vipengele tasa, gawanya namba kwa namba ndogo za tasa (2, 3, 5, 7…) mpaka kila mwisho usigawanyike tena.',
      ],
    };
  }

  if (includesAny(hay, ['sequence', 'pattern', 'missing', 'term', 'mfuatano', 'ruka'])) {
    return {
      en: [
        'Treat the sequence like stepping stones across a river. Look at two neighbouring numbers you CAN see and ask: "How did I jump from the first to the next — add, subtract, multiply, or increasing hops?" Repeat that exact jump to fill the blank!',
      ],
      sw: [
        'Fikiria mfuatano kama mawe ya kuvuka mto. Angalia namba mbili zinazofuatana unazoziona: je, tunajumlisha, tunatoa, au tunazidisha? Tumia mwendo huo huo kujaza nafasi iliyo wazi!',
      ],
    };
  }

  if (includesAny(hay, ['operation', 'bodmas', 'order of op', 'operesheni'])) {
    return {
      en: [
        'Operations follow a strict recipe order (BODMAS): Brackets first, Orders (powers), Division & Multiplication left-to-right, then Addition & Subtraction last. For example, in 2 + 3 × 4 you multiply 3 × 4 = 12 FIRST, then add 2 to get 14!',
      ],
      sw: [
        'Operesheni hufuata mpangilio wa BODMAS: Mabano kwanza, Nguvu, Kugawanya na Kuzidisha, kisha Kujumlisha na Kutoa mwisho. Kwa mfano, kwenye 2 + 3 × 4, zidisha 3 × 4 kwanza kisha ujumlishe 2!',
      ],
    };
  }

  if (includesAny(hay, ['divisib', 'gawanyika'])) {
    return {
      en: [
        'Use the quick digit tests: a number divides by 10 if it ends in 0; by 5 if it ends in 0 or 5; by 9 if its digits add up to a multiple of 9; and by 11 if the difference between alternating digit sums is 0 or a multiple of 11.',
      ],
      sw: [
        'Tumia majaribio ya haraka: kwa 10 inaishia 0; kwa 5 inaishia 0 au 5; kwa 9 jumla ya tarakimu zake inagawanyika kwa 9; kwa 11 tofauti ya jumla za tarakimu mbadala ni 0 au kizidisho cha 11.',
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
