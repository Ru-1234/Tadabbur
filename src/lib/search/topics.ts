// English topic index: common English words → the Arabic roots the Quran uses for them.
// Written by the Tadabbur team as a lookup aid, not as a translation. It never gives a meaning
// on its own: it only points to roots, and every result is then shown from the Quranic Arabic
// Corpus with Quran Foundation glosses in context, so each link can be checked.
// Every root here is checked by a unit test to exist in the Corpus. Additions welcome by PR.

const TOPICS: [string, string][] = [
  ["patience patient persevere perseverance steadfast endure endurance", "صبر"],
  ["mercy merciful compassion compassionate womb kin kinship", "رحم"],
  ["knowledge know knowing learn learned scholar scholars science knower", "علم"],
  ["gratitude grateful thankful thanks thank", "شكر"],
  ["praise praiseworthy", "حمد"],
  ["prayer pray salah salat", "صلو"],
  ["supplication supplicate invoke invocation call invite invitation", "دعو"],
  ["fast fasting", "صوم"],
  ["charity alms sincere sincerity truthful truthfulness", "صدق"],
  ["purify purification purity zakat", "زكو"],
  ["truth true right reality", "حقق"],
  ["faith believe belief believer believers safety secure trustworthy", "أمن"],
  ["disbelief disbelieve disbeliever disbelievers ingratitude ungrateful cover", "كفر"],
  ["hypocrite hypocrites hypocrisy spend spending", "نفق"],
  ["forgive forgiveness forgiving pardon", "غفر"],
  ["repent repentance return", "توب"],
  ["piety pious righteous righteousness taqwa protect protection mindful", "وقي"],
  ["awe reverence", "خشي"],
  ["fear afraid frightened", "خوف"],
  ["hope", "رجو"],
  ["trust rely reliance", "وكل"],
  ["guidance guide guided", "هدي"],
  ["astray misguided error stray", "ضلل"],
  ["light", "نور"],
  ["fire", "نور"],
  ["darkness injustice oppression oppress wrong wrongdoing wrongdoer wrongdoers", "ظلم"],
  ["justice just fair fairness equity", "عدل قسط"],
  ["paradise garden gardens", "جنن"],
  ["jinn", "جنن"],
  ["hell hellfire blaze", "جحم سعر"],
  ["heaven heavens sky", "سمو"],
  ["earth land", "أرض"],
  ["resurrection resurrect raise", "بعث"],
  ["judgment judgement religion recompense debt", "دين"],
  ["death die dead", "موت"],
  ["life live living alive", "حيي"],
  ["soul self", "نفس"],
  ["spirit", "روح"],
  ["heart hearts", "قلب"],
  ["reason intellect understand understanding", "عقل فقه"],
  ["remember remembrance reminder mention", "ذكر"],
  ["forget forgetful", "نسي"],
  ["reflect reflection ponder contemplate contemplation think thinking", "دبر فكر"],
  ["sign signs verse verses", "أيي"],
  ["book scripture write writing written decree", "كتب"],
  ["read recite recitation quran", "قرأ تلو"],
  ["messenger messengers send sent", "رسل"],
  ["prophet prophets news tidings", "نبأ"],
  ["angel angels king kingdom dominion sovereignty", "ملك"],
  ["lord", "ربب"],
  ["worship worshipper servant servants slave", "عبد"],
  ["god deity", "أله"],
  ["one oneness unity alone", "وحد"],
  ["create creation creator", "خلق"],
  ["good goodness better best", "خير"],
  ["evil bad harm", "سوأ شرر"],
  ["deeds reform reconcile", "صلح"],
  ["sin sins", "ذنب أثم"],
  ["punishment punish torment", "عذب"],
  ["reward recompense", "جزي أجر"],
  ["love beloved", "حبب"],
  ["anger angry wrath", "غضب"],
  ["peace submit submission islam muslim muslims safe", "سلم"],
  ["fight fighting kill killing", "قتل"],
  ["war", "حرب"],
  ["strive striving struggle jihad effort", "جهد"],
  ["help victory support", "نصر"],
  ["wealth money property", "مول"],
  ["poor poverty", "فقر"],
  ["needy", "سكن"],
  ["orphan orphans", "يتم"],
  ["family household", "أهل"],
  ["mother", "أمم"],
  ["father fathers", "أبو"],
  ["child children son sons offspring", "ولد"],
  ["wife wives spouse spouses pair pairs husband", "زوج"],
  ["man men", "رجل"],
  ["woman women", "نسو"],
  ["brother brothers", "أخو"],
  ["rain", "مطر"],
  ["sea", "بحر"],
  ["mountain mountains", "جبل"],
  ["sun", "شمس"],
  ["moon", "قمر"],
  ["star stars", "نجم"],
  ["night", "ليل"],
  ["day", "يوم نهر"],
  ["promise", "وعد"],
  ["covenant", "عهد"],
  ["lie liar lying deny denial", "كذب"],
  ["arrogance arrogant pride proud great greatness", "كبر"],
  ["humble humility humbly", "خشع"],
  ["obey obedience", "طوع"],
  ["disobey disobedience", "عصي"],
  ["provision sustenance provide", "رزق"],
  ["eat food", "أكل طعم"],
  ["drink", "شرب"],
  ["house home", "بيت"],
  ["prostrate prostration mosque", "سجد"],
  ["bow bowing", "ركع"],
  ["pilgrimage hajj", "حجج"],
  ["path way", "سبل"],
  ["straight upright stand", "قوم"],
  ["test trial", "بلو"],
  ["temptation persecution", "فتن"],
  ["blessing blessings favour favor bounty", "نعم"],
  ["blessed", "برك"],
  ["hear hearing", "سمع"],
  ["sight see seeing insight", "بصر رأي"],
  ["speak word words", "كلم"],
  ["say said saying", "قول"],
  ["unseen hidden", "غيب"],
  ["witness testify testimony", "شهد"],
  ["wisdom wise judge judgment rule", "حكم"],
  ["power able capable", "قدر"],
  ["mighty might honour honor", "عزز"],
  ["generous noble", "كرم"],
  ["forbearing forbearance", "حلم"],
  ["tree trees", "شجر"],
  ["fruit fruits", "ثمر"],
  ["sleep", "نوم"],
  ["joy rejoice happy", "فرح"],
  ["glad", "بشر"],
  ["sad sadness grief grieve", "حزن"],
  ["weep cry", "بكي"],
  ["laugh", "ضحك"],
  ["hand hands", "يدي"],
  ["face", "وجه"],
  ["eye eyes spring", "عين"],
  ["gold", "ذهب"],
  ["iron", "حدد"],
  ["honey", "عسل"],
  ["bee bees", "نحل"],
  ["stingy miserly", "بخل"],
  ["envy envious", "حسد"],
  ["friend ally allies protector guardian", "ولي"],
  ["enemy enemies", "عدو"],
  ["satan devil devils", "شطن"],
  ["idol idols", "صنم"],
  ["partner partners associate shirk polytheist polytheists", "شرك"],
  ["lawful halal", "حلل"],
  ["forbidden unlawful sacred haram", "حرم"],
  ["marry marriage", "نكح"],
  ["divorce", "طلق"],
  ["inherit inheritance", "ورث"],
  ["trade", "تجر"],
  ["weight balance", "وزن"],
  ["usury interest riba", "ربو"],
  ["water", "موه"],
  ["hour", "سوع"],
  ["oath swear", "قسم حلف"],
  ["give gift", "وهب"],
  ["journey travel", "سفر سير"],
];

// Light stemming so "patiently", "believers" and "forgiving" find their entry.
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  for (const suf of ["fulness", "ness", "fully", "ingly", "ing", "edly", "ed", "ly", "ies", "es", "s"]) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length) + (suf === "ies" ? "y" : "");
      break;
    }
  }
  return w;
}

const INDEX = new Map<string, Set<string>>();
for (const [words, roots] of TOPICS) {
  for (const w of words.split(/\s+/)) {
    for (const key of new Set([w, stem(w)])) {
      const set = INDEX.get(key) ?? new Set<string>();
      for (const r of roots.split(/\s+/)) set.add(r);
      INDEX.set(key, set);
    }
  }
}

/** All roots named in the index (for the test that checks each one exists in the Corpus). */
export function allTopicRoots(): string[] {
  return [...new Set(TOPICS.flatMap(([, r]) => r.split(/\s+/)))];
}

export interface TopicMatch {
  word: string;
  roots: string[];
}

/** English words in the query that the index knows, each with its roots. Unknown words are ignored. */
export function topicRoots(query: string): TopicMatch[] {
  const out: TopicMatch[] = [];
  for (const raw of query.toLowerCase().split(/[^a-z']+/).filter((w) => w.length >= 3)) {
    const hit = INDEX.get(raw) ?? INDEX.get(stem(raw));
    if (hit && !out.some((m) => m.word === raw)) out.push({ word: raw, roots: [...hit] });
  }
  return out;
}
