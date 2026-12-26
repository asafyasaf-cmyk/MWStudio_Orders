// MW Studio – metals offered on the order site (index.html) and in the back office stock (admin.html).
// d = density in kg/mm³ · name = short trade name · [grade shown, standard]. The first grade of each list is the default.
// Metals without a price per kg (set in the back office → מלאי ומחירים) are quoted after a check.
window.MW_MAT = {
  steel: { he: 'ברזל שחור', en: 'Black steel', d: 7.85e-6,
    sheet: [['St37 / S235JR', 'EN 10025-2', 'St37'], ['St52 / S355JR', 'EN 10025-2', 'St52'], ['DC01', 'EN 10130 · פח קר', 'DC01']],
    prof: [['S235JRH / St37', 'EN 10219', 'St37'], ['S355J2H / St52', 'EN 10219', 'St52']] },
  galv: { he: 'מגולוון', en: 'Galvanized steel', d: 7.85e-6,
    sheet: [['DX51D Z275', 'EN 10346', 'DX51D']], prof: [['S235 + HDG', 'EN ISO 1461', 'S235']] },
  ss: { he: 'נירוסטה 304', en: 'Stainless steel 304', d: 7.93e-6,
    sheet: [['AISI 304', '1.4301 · EN 10088', '304']], prof: [['AISI 304', '1.4301 · EN 10088', '304']] },
  ss316: { he: 'נירוסטה 316L', en: 'Stainless steel 316L', d: 8.0e-6,
    sheet: [['AISI 316L', '1.4404 · EN 10088', '316L']], prof: [['AISI 316L', '1.4404 · EN 10088', '316L']] },
  ss430: { he: 'נירוסטה 430', en: 'Stainless steel 430', d: 7.7e-6,
    sheet: [['AISI 430', '1.4016 · EN 10088', '430']], prof: [['AISI 430', '1.4016 · EN 10088', '430']] },
  al: { he: 'אלומיניום', en: 'Aluminium', d: 2.7e-6,
    sheet: [['5754 H111', 'EN 485', '5754', 2.67e-6], ['5052 H32', 'EN 485', '5052', 2.68e-6], ['1050 H14', 'EN 485', '1050', 2.71e-6], ['5083 H111', 'EN 485', '5083', 2.66e-6], ['6061 T6', 'EN 485', '6061', 2.7e-6]],
    prof: [['6060 T66', 'EN 755', '6060'], ['6063 T6', 'EN 755', '6063'], ['6061 T6', 'EN 755', '6061']] },
  brass: { he: 'פליז', en: 'Brass', d: 8.44e-6,
    sheet: [['CuZn37 / CW508L', 'EN 1652', 'CuZn37']], prof: [['CuZn37 / CW508L', 'EN 12449', 'CuZn37']] },
  copper: { he: 'נחושת', en: 'Copper', d: 8.94e-6,
    sheet: [['Cu-ETP / CW004A', 'EN 1652', 'Cu-ETP']], prof: [['Cu-DHP / CW024A', 'EN 12449', 'Cu-DHP']] }
};
