// Old tunes that belong to everybody, written in ABC: the melody, the chords in quotes, and under each line the words (w:), one line per verse.
// level: 1 easy, 2 medium, 3 fast
const OLD_SONGS = [
{id: 'ode', level: 1, by: 'Beethoven and Schiller', abc: `T:Ode to Joy
M:4/4
L:1/4
Q:100
K:D
"D"ffga|"A"gfed|"D"ddef|"A"f>ee2|
w:Freu-de, schö-ner Göt-ter-fun-ken, Toch-ter aus E-ly-si-um,
"D"ffga|"A"gfed|"D"ddef|"A"e>d"D"d2|
w:wir be-tre-ten feu-er-trun-ken, Himm-li-sche, dein Hei-lig-tum!
"A"ee"D"fd|"A"ef/g/"D"fd|"A"ef/g/fe|"E"de"A"A2|
w:Dei-ne Zau-ber bin-den_ wie-der, was die_ Mo-de streng ge-teilt;
"D"ffga|"A"gfed|"D"ddef|"A"e>d"D"d2|
w:al-le Men-schen wer-den Brü-der, wo dein sanf-ter Flü-gel weilt.`},
{id: 'cabbage', level: 1, by: 'American fiddle tune', abc: `T:Boil Them Cabbage Down
M:4/4
L:1/4
Q:110
K:A
"A"cccc|"D"d2d2|"A"cccc|"E"B2B2|
w:Boil them cab-bage down, down, turn them hoe-cakes round, round,
"A"cccc|"D"dddd/d/|"A"cc"E"BB|"A"A4|
w:the on-ly song that I can sing is boil them cab-bage down.`},
{id: 'amazing', level: 1, by: 'John Newton, 1779', abc: `T:Amazing Grace
M:3/4
L:1/4
Q:84
K:G
D|"G"G2B/G/|B2A|"C"G2E|"G"D2
w:A-maz-ing_ grace, how sweet the sound
w:'Twas grace that_ taught my heart to fear,
D|"G"G2B/G/|B2A|"D"d3|
w:that saved a_ wretch like me!
w:and grace my_ fears re-lieved;
z2B|"G"d2B/G/|B2A|"C"G2E|"G"D2
w:I once was_ lost, but now am found,
w:how pre-cious_ did that grace ap-pear
D|"Em"G2B/G/|"D"B2A|"G"G3|
w:was blind, but_ now I see.
w:the hour I_ first be-lieved!`},
{id: 'scarborough', level: 1, by: 'English folk song', abc: `T:Scarborough Fair
M:3/4
L:1/4
Q:110
K:Ador
"Am"A2A|eee|"G"B>cB|"Am"A3|
w:Are you go-ing to Scar-bo-rough Fair?
w:Tell her to make me a cam-bric shirt,
"C"z e g|"Am"a2g|"D"e f d|"Am"e3|
w:Pars-ley, sage, rose-ma-ry and thyme.
w:pars-ley, sage, rose-ma-ry and thyme,
"Am"z z a|a2a|"C"g2e|e d c|"G"B G2|
w:Re-mem-ber me to one who lives there,_
w:with-out no seams nor nee-_dle work,_
"Am"A2e|"G"d2c|B A G|"Am"A3|
w:she once was a true love of mine.
w:then she'll be a true love of mine.`},
{id: 'sailor', level: 2, by: 'Sea shanty', abc: `T:Drunken Sailor
M:4/4
L:1/8
Q:130
K:Ddor
"Dm"A2AAA2AA|A2D2F2A2|
w:What shall we do with a drunk-en sail-or,
w:Put him in the long-boat till he's so-ber,
"C"G2GGG2GG|G2C2E2G2|
w:what shall we do with a drunk-en sail-or,
w:put him in the long-boat till he's so-ber,
"Dm"A2AAA2AA|A2B2c2d2|
w:what shall we do with a drunk-en sail-or
w:put him in the long-boat till he's so-ber
"C"c2A2G2E2|"Dm"D4D4|
w:ear-ly in the morn-ing?
w:ear-ly in the morn-ing.
"Dm"A4A3A|A2D2F2A2|
w:Way, hay, and up she ris-es,
w:Way, hay, and up she ris-es,
"C"G4G3G|G2C2E2G2|
w:way, hay, and up she ris-es,
w:way, hay, and up she ris-es,
"Dm"A4A3A|A2B2c2d2|
w:way, hay, and up she ris-es
w:way, hay, and up she ris-es
"C"c2A2G2E2|"Dm"D4D4|
w:ear-ly in the morn-ing!
w:ear-ly in the morn-ing!`},
{id: 'greensleeves', level: 2, by: 'English, 16th century', abc: `T:Greensleeves
M:6/8
L:1/8
Q:96
K:Am
A|"Am"c2de>fe|"G"d2BG>AB|"Am"c2AA>^GA|"E"B2^GE2
w:A-las, my love,_ you do me wrong_ to cast me off_ dis-cour-teous-ly,
A|"Am"c2de>fe|"G"d2BG>AB|"Am"c>BA"E"^G>^F^G|"Am"A2AA3|
w:for I have loved_ you well and long,_ de-light-_ing in_ your com-pa-ny.
"C"g3g>fe|"G"d2BG>AB|"Am"c2AA>^GA|"E"B2^GE3|
w:Green-sleeves_ was all my joy,__ Green-sleeves was_ my de-_light,
"C"g3g>fe|"G"d2BG>AB|"Am"c>BA"E"^G>^F^G|"Am"A2AA2A|
w:Green-sleeves_ was my heart of_ gold, and_ who but_ my La-dy Green-sleeves.`},
{id: 'korobeiniki', level: 2, by: 'Russian folk song', abc: `T:Korobeiniki
M:4/4
L:1/8
Q:120
K:Am
"E"e2Bcd2cB|"Am"A2Ace2dc|"E"B3cd2e2|"Am"c2A2A4|
"Dm"zd2fa2gf|"C"e3ce2dc|"E"B2Bcd2e2|"Am"c2A2A4|`},
{id: 'swallowtail', level: 3, by: 'Irish jig', abc: `T:The Swallowtail Jig
M:6/8
L:1/8
Q:150
K:Edor
|:"Em"GEEBEE|GEEBAG|"D"FDDADD|dcdAGF|"Em"GEEBEE|GEEB2c|"D"dcdAGF|"Em"GEEE3:|
|:"Em"Bcde2f|e2fedB|Bcde2f|"D"edBd3|"Em"Bcde2f|e2fedB|"D"d2BAGF|"Em"GEEE3:|`},
{id: 'kesh', level: 3, by: 'Irish jig', abc: `T:The Kesh Jig
M:6/8
L:1/8
Q:150
K:G
|:"G"GAGGAB|"D"ABAABd|"G"eddgdd|"D"edBdBA|"G"GAGGAB|"D"ABAABd|"G"eddgdB|"D"AGF"G"G3:|
|:"G"B2BdBd|"C"ege"G"dBG|"G"B2BdBG|"D"ABAAGA|"G"BABdBd|"C"ege"G"dBd|"Em"gfg"D"aga|"G"bgfg3:|`},
{id: 'maggie', level: 3, by: 'Irish reel', abc: `T:Drowsy Maggie
M:4/4
L:1/8
Q:160
K:Edor
|:"Em"E2BEdEBE|E2BEAFDF|E2BEdEBE|BABc"D"dAFD:|
|:"D"d2fd"A"c2ec|"D"defg"A"afge|"D"d2fd"A"c2ec|"Bm"BABc"D"dAFD:|`}
];
