// MW Studio – metals offered on the order site (index.html) and in the back office stock (admin.html).
// he/en = family name · grp = heading in the material list · was = names used in older orders · d = density in kg/mm³
// grade: [full grade, standard, id saved in orders and stock, density or 0, name shown after the family (default: the id), typical use, 1 = no longer offered
// (kept only so that older orders show their name)]
// The first grade of each list is the default.
// Metals without a price per kg (set in the back office → מלאי ומחירים) are quoted after a check.
window.MW_MAT = {
  steel: { he: 'פלדה שחורה', en: 'Carbon steel', grp: 'פלדה', was: ['ברזל שחור'], d: 7.85e-6,
    sheet: [['St37 / S235JR', 'EN 10025-2', 'St37', 0, '', 'פלדת מבנה'], ['St52 / S355JR', 'EN 10025-2', 'St52', 0, '', 'חוזק גבוה', 1], ['DC01', 'EN 10130', 'DC01', 0, '', 'מעורגלת בקר', 1]],
    prof: [['S235JRH / St37', 'EN 10219', 'St37', 0, '', 'פלדת מבנה'], ['S355J2H / St52', 'EN 10219', 'St52', 0, '', 'חוזק גבוה']] },
  galv: { he: 'פלדה מגולוונת', en: 'Galvanized steel', grp: 'פלדה', was: ['מגולוון'], d: 7.85e-6,
    sheet: [['DX51D Z275', 'EN 10346', 'DX51D', 0, '', 'עמידה לחלודה']], prof: [['S235 + HDG', 'EN ISO 1461', 'S235', 0, '', 'גלוון חם']] },
  ss: { he: 'נירוסטה 304', en: 'Stainless steel 304', grp: 'נירוסטה', d: 7.93e-6,
    sheet: [['AISI 304', '1.4301 · EN 10088', '304', 0, '', 'שימוש כללי']], prof: [['AISI 304', '1.4301 · EN 10088', '304', 0, '', 'שימוש כללי']] },
  ss316: { he: 'נירוסטה 316L', en: 'Stainless steel 316L', grp: 'נירוסטה', d: 8.0e-6,
    sheet: [['AISI 316L', '1.4404 · EN 10088', '316L', 0, '', 'סביבה ימית']], prof: [['AISI 316L', '1.4404 · EN 10088', '316L', 0, '', 'סביבה ימית']] },
  ss430: { he: 'נירוסטה 430', en: 'Stainless steel 430', grp: 'נירוסטה', d: 7.7e-6,
    sheet: [['AISI 430', '1.4016 · EN 10088', '430', 0, '', 'מגנטית, לפנים', 1]], prof: [['AISI 430', '1.4016 · EN 10088', '430', 0, '', 'מגנטית, לפנים']] },
  al: { he: 'אלומיניום', en: 'Aluminium', grp: 'אלומיניום', d: 2.7e-6,
    sheet: [['5052 H32', 'EN 485', '5052', 2.68e-6, '', 'כיפוף וריתוך'], ['5754 H111', 'EN 485', '5754', 2.67e-6, '', 'כיפוף וריתוך', 1], ['1050 H14', 'EN 485', '1050', 2.71e-6, '', 'רך, קל לעיצוב', 1], ['5083 H111', 'EN 485', '5083', 2.66e-6, '', 'סביבה ימית', 1], ['6061 T6', 'EN 485', '6061', 2.7e-6, '', 'חוזק גבוה']],
    prof: [['6060 T66', 'EN 755', '6060', 0, '', 'פרופיל סטנדרטי'], ['6063 T6', 'EN 755', '6063', 0, '', 'גימור נקי'], ['6061 T6', 'EN 755', '6061', 0, '', 'חוזק גבוה']] },
  brass: { he: 'פליז', en: 'Brass', grp: 'פליז ונחושת', d: 8.44e-6,
    sheet: [['CuZn37 / CW508L', 'EN 1652', 'CuZn37', 0, 'MS63', 'דקורטיבי']], prof: [['CuZn37 / CW508L', 'EN 12449', 'CuZn37', 0, 'MS63', 'דקורטיבי']] },
  copper: { he: 'נחושת', en: 'Copper', grp: 'פליז ונחושת', d: 8.94e-6,
    sheet: [['Cu-ETP / CW004A', 'EN 1652', 'Cu-ETP', 0, '', 'מוליכות גבוהה', 1]], prof: [['Cu-DHP / CW024A', 'EN 12449', 'Cu-DHP', 0, '', 'צינורות']] }
};

// What the laser cuts (mm). t = thickest wall or sheet per metal; prof = largest side of a profile; pipe = largest outside diameter of a round tube.
// Sizes above these are not offered, and a file that is larger is stopped with a message. Copper: same as brass until MW Studio confirms.
window.MW_LIMIT = { t: { steel: 20, galv: 18, ss: 10, ss316: 10, ss430: 10, al: 10, brass: 6, copper: 6 }, prof: 160, pipe: 220 };
