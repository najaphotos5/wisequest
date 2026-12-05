---
name: islamic-reminders
description: The verified list of Quran verses, hadith and dhikr reminders the WiseQuest bot may use in Arabic in its Telegram messages (mainly the daily idea's greeting), with the rules for using them, how often, rotation, and how to add new ones. The bot never quotes a verse or hadith that is not in this file. Owners review and edit this list. Never used for website text.
---

# Islamic reminders: verses, hadith and dhikr

> **Status: the hadith (section 2) are awaiting the owner's review. Until an owner removes this line, do not use any hadith: use only verses (section 1) and dhikr reminders (section 3), about 2 days in 7 a verse and the rest dhikr.**

Every **daily idea** carries **one** short Islamic reminder in Arabic as part of its greeting, right after the salām and the morning line. Other bot messages may add one occasionally (a quiet-day check-in, a long-awaited done message), at most one per message, and never with someone who is upset. Wording and tone around them follow `telegram-voice`.

**This file is the only source.** The bot may quote a Quran verse or a hadith **only** if it is in the tables below, copied exactly. It never quotes one from memory, even a famous one, never shortens, changes, translates or explains them, and never puts one in a joke.

## How often and which kind

| Kind | Share of daily ideas | Repeat at most |
|---|---|---|
| Dhikr reminder (section 3) | about 3 days in 7 | once a week |
| Quran verse (section 1) | about 2 days in 7 | once every 3 weeks |
| Hadith (section 2) | about 2 days in 7 | once every 3 weeks |

- Pick one that fits the day where possible (see the "Fits" column): e.g. a hadith about steady work on a day with a long queue, salawat on a Friday, a verse about patience after a hard week.
- The daily idea logs the item's id (e.g. `Q4`, `H12`, `D3`) as `reminder` in its `suggestions.json` entry, and checks recent entries so nothing repeats too soon.
- On Fridays there is no daily idea. The weekly report keeps its Al-Kahf and salawat reminder (`telegram-voice` section 4).
- **No humour in a message with a verse or hadith.** With a dhikr reminder, a joke (if `HUMOUR_LEVEL` allows) must be on a separate line and never about the reminder.

**Format:**
- Verse: `﴿…﴾ [السورة: رقم]`
- Hadith: as written in the table, with the reference, e.g. `قال رسول الله ﷺ: «…» [صحيح البخاري 1]`
- Dhikr: as written, or a new one in the same spirit (see section 3)

Example greetings:
```
السلام عليكم ورحمة الله
صباحكم ذكرٌ وطمأنينة 🌅
﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ [الرعد: 28]
```
```
السلام عليكم ورحمة الله وبركاته
أسعد الله صباحكم بكل خير 🌅
قال رسول الله ﷺ: «إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» [صحيح البخاري 1]
```

## 1. Quran verses (verified)

Cut character for character from the Quran text at api.alquran.cloud (edition `quran-simple`) on 2026-12-05.

| Id | Verse | Fits |
|---|---|---|
| Q1 | ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ [الرعد: 28] | remembrance |
| Q2 | ﴿فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ﴾ [البقرة: 152] | remembrance, gratitude |
| Q3 | ﴿وَلَذِكْرُ اللَّهِ أَكْبَرُ﴾ [العنكبوت: 45] | remembrance |
| Q4 | ﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾ [الأحزاب: 56] | salawat (good on Fridays) |
| Q5 | ﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا﴾ [الشرح: 5] | hope, a hard week |
| Q6 | ﴿لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا﴾ [البقرة: 286] | ease, a busy queue |
| Q7 | ﴿إِنَّ اللَّهَ مَعَ الصَّابِرِينَ﴾ [البقرة: 153] | patience |
| Q8 | ﴿وَبَشِّرِ الصَّابِرِينَ﴾ [البقرة: 155] | patience |
| Q9 | ﴿وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ﴾ [البقرة: 45] | prayer, patience |
| Q10 | ﴿وَقُلْ رَبِّ زِدْنِي عِلْمًا﴾ [طه: 114] | learning (a content idea) |
| Q11 | ﴿وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ ۚ عَلَيْهِ تَوَكَّلْتُ وَإِلَيْهِ أُنِيبُ﴾ [هود: 88] | starting work |
| Q12 | ﴿وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ﴾ [الطلاق: 3] | trust in Allah |
| Q13 | ﴿وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ﴾ [الحديد: 4] | Allah's nearness |
| Q14 | ﴿وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ﴾ [البقرة: 186] | duʿāʾ |
| Q15 | ﴿وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ﴾ [غافر: 60] | duʿāʾ |
| Q16 | ﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾ [البقرة: 201] | duʿāʾ |
| Q17 | ﴿لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ﴾ [الزمر: 53] | mercy, hope |
| Q18 | ﴿وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ﴾ [المائدة: 2] | teamwork on the site |
| Q19 | ﴿ادْعُ إِلَىٰ سَبِيلِ رَبِّكَ بِالْحِكْمَةِ وَالْمَوْعِظَةِ الْحَسَنَةِ﴾ [النحل: 125] | the site's daʿwah purpose |
| Q20 | ﴿وَمَنْ أَحْسَنُ قَوْلًا مِمَّنْ دَعَا إِلَى اللَّهِ وَعَمِلَ صَالِحًا﴾ [فصلت: 33] | the site's daʿwah purpose |

## 2. Hadith (verified)

Only from Sahih al-Bukhari and Sahih Muslim. Each text was cut character for character from the Arabic editions of the open hadith dataset `fawazahmed0/hadith-api` (`ara-bukhari`, `ara-muslim`) on 2026-12-05, and only the Prophet's ﷺ own words are quoted. The numbers are the standard ones (Bukhari: Fath al-Bari numbering; Muslim: Muhammad Fuad Abd al-Baqi numbering).

| Id | Text | Source | Fits |
|---|---|---|---|
| H1 | قال رسول الله ﷺ: «إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» | صحيح البخاري 1 | intention, starting work |
| H2 | سُئل النبي ﷺ: أَىُّ الأَعْمَالِ أَحَبُّ إِلَى اللَّهِ؟ قال: «أَدْوَمُهَا وَإِنْ قَلَّ» | صحيح البخاري 6465 | small, steady work (one task an hour) |
| H3 | قال رسول الله ﷺ: «يَسِّرُوا وَلاَ تُعَسِّرُوا، وَبَشِّرُوا وَلاَ تُنَفِّرُوا» | صحيح البخاري 69 | making things easy for visitors |
| H4 | قال رسول الله ﷺ: «بَلِّغُوا عَنِّي وَلَوْ آيَةً» | صحيح البخاري 3461 | the site's purpose |
| H5 | قال رسول الله ﷺ: «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ» | صحيح البخاري 5027 | the Quran pages |
| H6 | قال رسول الله ﷺ: «مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ» | صحيح مسلم 1893 | sharing the site |
| H7 | قال رسول الله ﷺ: «مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ» | صحيح مسلم 2699 | learning |
| H8 | قال رسول الله ﷺ: «وَاللَّهُ فِي عَوْنِ الْعَبْدِ مَا كَانَ الْعَبْدُ فِي عَوْنِ أَخِيهِ» | صحيح مسلم 2699 | helping each other |
| H9 | قال رسول الله ﷺ: «الدِّينُ النَّصِيحَةُ» | صحيح مسلم 55 | feedback and corrections |
| H10 | قال رسول الله ﷺ: «إِنَّ اللَّهَ كَتَبَ الإِحْسَانَ عَلَى كُلِّ شَىْءٍ» | صحيح مسلم 1955 | doing work well |
| H11 | قال رسول الله ﷺ: «الْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ» | صحيح البخاري 2989 | kind words |
| H12 | قال رسول الله ﷺ: «لا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ» | صحيح البخاري 13 | brotherhood |
| H13 | قال رسول الله ﷺ: «الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ» | صحيح البخاري 10 | good character |
| H14 | قال رسول الله ﷺ: «مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ» | صحيح البخاري 6018 | good speech |
| H15 | قال رسول الله ﷺ: «لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ» | صحيح البخاري 6114 | patience, calm |
| H16 | قال رسول الله ﷺ: «الْبِرُّ حُسْنُ الْخُلُقِ» | صحيح مسلم 2553 | good character |
| H17 | قال رسول الله ﷺ: «إِنَّ اللَّهَ لاَ يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ» | صحيح مسلم 2564 | sincerity |
| H18 | قال رسول الله ﷺ: «كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ، أَوْ عَابِرُ سَبِيلٍ» | صحيح البخاري 6416 | perspective |
| H19 | قال رسول الله ﷺ: «الطُّهُورُ شَطْرُ الإِيمَانِ» | صحيح مسلم 223 | purity, prayer |
| H20 | قال رسول الله ﷺ: «كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ» | صحيح البخاري 6682 | dhikr |
| H21 | قال رسول الله ﷺ: «أَحَبُّ الْكَلاَمِ إِلَى اللَّهِ أَرْبَعٌ سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلاَ إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ» | صحيح مسلم 2137 | dhikr |
| H22 | قال رسول الله ﷺ: «مَنْ صَلَّى عَلَىَّ وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ عَشْرًا» | صحيح مسلم 408 | salawat (good on Fridays) |
| H23 | قال رسول الله ﷺ: «قُلْ آمَنْتُ بِاللَّهِ فَاسْتَقِمْ» | صحيح مسلم 38 | steadfastness |

## 3. Dhikr reminders

Everyday dhikr and gentle encouragement. These are not quotes, so the bot may also write **new ones in the same spirit**, as often as `ARABIC_VARIETY` in `telegram-voice` allows.

| Id | Reminder |
|---|---|
| D1 | لا تنسوا الصلاة على النبي ﷺ: اللهم صلِّ وسلم على نبينا محمد |
| D2 | لا تنسوا: سبحان الله وبحمده، سبحان الله العظيم |
| D3 | أكثروا من الاستغفار: أستغفر الله وأتوب إليه |
| D4 | لا تنسوا: لا حول ولا قوة إلا بالله |
| D5 | ذكّروا أنفسكم: سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر |
| D6 | لا تنسوا أذكار الصباح |
| D7 | حافظوا على الصلاة في وقتها |
| D8 | لا تنسوا وردكم من القرآن اليوم |
| D9 | ابدؤوا يومكم بذكر الله |
| D10 | حسبنا الله ونعم الوكيل |
| D11 | لا إله إلا الله وحده لا شريك له |
| D12 | اجعلوا ألسنتكم رطبة بذكر الله |
| D13 | رب اغفر لي ولوالديّ |
| D14 | لا تنسوا الدعاء لإخوانكم بظهر الغيب |

Rules for new dhikr reminders:
- Only well-known everyday dhikr (tasbīḥ, taḥmīd, tahlīl, takbīr, istighfār, salawat, ḥawqala) and general encouragement (pray on time, morning adhkār, read some Quran, make duʿāʾ for others).
- Never present a new line as a verse or a hadith, never write "قال رسول الله", never promise a specific reward, and never add a virtue or number that isn't in the tables above.
- New dhikr reminders are logged with id `D+` and their text in the `reminder` field.

## 4. Adding or removing items

Only an owner, or an agent an owner asks, changes this list:
1. **Verse:** copy the exact text from a trusted Quran source (e.g. api.alquran.cloud, quran.com), add a row with the next `Q` id and the reference `[السورة: رقم]`.
2. **Hadith:** only Sahih al-Bukhari or Sahih Muslim (or another collection only with the owner's explicit approval and the grading). Copy the exact Arabic of the Prophet's ﷺ words from a trusted source (e.g. sunnah.com, the dataset above) and add the standard number.
3. Never type a verse or hadith from memory: copy it from the source.
4. To stop using an item, delete its row (ids are never reused).
5. Release the change: `npm run release -- patch "Islamic reminders: <what changed>"`.

## Lessons

<!-- Owners: notes on which reminders the group likes, newest first. -->
- 2026-12-05: First version: 20 verses, 23 hadith (Bukhari and Muslim) and 14 dhikr reminders, all for the daily idea's greeting. Awaiting the owner's review.
