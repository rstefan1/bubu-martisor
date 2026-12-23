/**
 * @file The story: the chapters, their steps and all the texts.
 * Only content here, no logic; the texts are what the children read.
 */

/**
 * @typedef {object} Step
 * @property {string} id
 * @property {'mission' | 'flight' | 'ending'} kind
 * @property {string} title
 * @property {string[]} [text]     the briefing, one or two short sentences
 * @property {string} [charm]      the charm won
 * @property {string} [charmName]
 * @property {string} [fact]       "Știai că…?"
 * @property {number} [bloom]      how many flowers the landscape has (0…1)
 * @property {boolean} [clouds]    a flight with snow clouds in the way
 * @property {boolean} [storks]    a flight with storks as company
 * @property {'bow' | 'peak' | 'wave'} [figure]  how the beads lie beside the cord
 * @property {string} [says]       what Bubu says when a chapter ends
 */

/** @type {Step[]} */
export const STEPS = [
  {
    id: 'braid', kind: 'mission', title: 'Împletește șnurul',
    text: ['Mâine e 1 Martie! Bubu pregătește șnurul alb-roșu.', 'Descoperă regula șirului și alege mărgelele care lipsesc.'],
    charm: 'heart', charmName: 'Inimioara',
    fact: 'Mărțișorul este un șnur din două fire, unul alb și unul roșu. În 2017 a intrat în patrimoniul UNESCO, ca obicei comun al mai multor țări.',
  },
  {
    id: 'flight-1', kind: 'flight', title: 'Pe urma șnurului', bloom: 0.15,
    text: ['Vântul a dus șnurul peste dealuri! Zboară de-a lungul lui și adună mărgelele.', 'Pe unde trece Bubu, vine primăvara.'],
  },
  {
    id: 'snowdrops', kind: 'mission', title: 'Poiana cu ghiocei',
    text: ['Dă zăpada la o parte cu degetul și găsește 8 ghiocei.', 'Trei prieteni dorm și ei sub zăpadă. Îi descoperi?'],
    charm: 'snowdrop', charmName: 'Ghiocelul',
    fact: 'Ghiocelul poate să înflorească chiar prin zăpadă. Are trei petale mari, albe, și trei mai mici, cu un semn verde.',
  },
  {
    id: 'flight-2', kind: 'flight', title: 'Spre munte', bloom: 0.8, clouds: true,
    text: ['Șnurul duce spre munte, la Baba Dochia.', 'Ferește-te de norii de zăpadă!'],
  },
  {
    id: 'dochia', kind: 'mission', title: 'Cojoacele Babei Dochia',
    text: ['Baba Dochia poartă nouă cojoace, câte unul pentru fiecare zi de la 1 la 9 martie.', 'Calculează corect și ajut-o să le dea jos, unul câte unul.'],
    charm: 'sun', charmName: 'Soarele',
    fact: 'Zilele de la 1 la 9 martie se numesc „zilele babelor”. Fiecare își alege o babă: cum e vremea în ziua aceea, așa îi va fi anul.',
  },
  {
    id: 'ending', kind: 'ending', title: 'Ai adus primăvara!',
    says: 'Zăpada s-a topit, dar șnurul duce mai departe, spre pădure. Cine doarme oare acolo?',
  },
  {
    id: 'flight-3', kind: 'flight', title: 'Spre pădure', bloom: 0.45, clouds: true, figure: 'peak',
    text: ['Șnurul trece pe deasupra pădurii. Zboară cu Bubu și adună mărgelele!'],
  },
  {
    id: 'forest', kind: 'mission', title: 'Cine doarme aici?',
    text: ['A venit primăvara, dar patru prieteni încă dorm.', 'Citește ghicitoarea și alege animalul potrivit, ca să îl trezești.'],
    charm: 'hedgehog', charmName: 'Ariciul',
    fact: 'Ariciul și liliacul hibernează. Ursul doarme mai ușor și se poate trezi, iar veverița iese după hrană și iarna.',
  },
  {
    id: 'flight-4', kind: 'flight', title: 'De-a lungul văii', bloom: 0.65, clouds: true, figure: 'wave',
    text: ['Se aude un pârâu! Urmează șnurul până la apă.'],
  },
  {
    id: 'stream', kind: 'mission', title: 'Pârâul dezghețat',
    text: ['Bubu vrea să treacă pârâul cu bărcuța, printre sloiuri.', 'Apasă pe sloiuri ca să le rotești și fă un drum de apă până la celălalt capăt.'],
    charm: 'boat', charmName: 'Bărcuța',
    fact: 'Gheața plutește, fiindcă e mai ușoară decât apa. De aceea lacurile îngheață la suprafață, iar peștii trăiesc dedesubt.',
  },
  {
    id: 'ending-2', kind: 'ending', title: 'Pădurea s-a trezit!',
    says: 'Se aude un clămpănit de departe… Vin berzele! Hai să le ieșim în cale!',
  },
  {
    id: 'storks', kind: 'mission', title: 'Drumul berzelor',
    text: ['Berzele au iernat în Africa și pornesc spre casă.', 'Uită-te pe hartă și la busolă, apoi alege direcția spre următorul popas.'],
    charm: 'stork', charmName: 'Barza',
    fact: 'Berzele planează pe curenții de aer cald, care se ridică deasupra uscatului. De aceea cele mai multe ocolesc marea.',
  },
  {
    id: 'flight-5', kind: 'flight', title: 'Acasă, cu berzele', bloom: 0.8, storks: true, figure: 'wave',
    text: ['Berzele zboară cu Bubu spre sat, unde e târg de mărțișoare.'],
  },
  {
    id: 'fair', kind: 'mission', title: 'Târgul de mărțișoare',
    text: ['Bubu vinde mărțișoare la târg.', 'Găsește mărțișorul pe care îl descrie fiecare copil, apoi calculează restul.'],
    charm: 'horseshoe', charmName: 'Potcoava',
    fact: 'Mărțișorul se poartă la piept sau la mână. Potcoava, trifoiul cu patru foi și coșarul sunt semne de noroc.',
  },
  {
    id: 'flight-6', kind: 'flight', title: 'Ultimul zbor', bloom: 1, clouds: true, figure: 'peak',
    text: ['Mai e puțin din șnur! La capătul lui așteaptă un pom.'],
  },
  {
    id: 'tree', kind: 'mission', title: 'Pomul înflorit',
    text: ['La sfârșitul lui martie, șnurul se leagă de o ramură.', 'Treci cu degetul prin puncte, în ordinea numerelor, ca să legi fundele.'],
    charm: 'blossom', charmName: 'Floarea de cireș',
    fact: 'În multe locuri din țară, mărțișorul se leagă la sfârșitul lui martie de un pom, ca să rodească și să aducă noroc.',
  },
  {
    id: 'ending-3', kind: 'ending', title: 'Primăvara e peste tot!',
    says: 'Mulțumesc că m-ai ajutat! Acum poți face un mărțișor al tău, pentru cineva drag.',
  },
];

/** The chapters: their names and the step each one begins with. */
export const CHAPTERS = [
  { name: 'Peste dealuri', first: 'braid' },
  { name: 'Pădurea și pârâul', first: 'flight-3' },
  { name: 'Berzele și târgul', first: 'storks' },
].map(c => ({ name: c.name, from: STEPS.findIndex(s => s.id === c.first) }));

/** The number of the chapter a step belongs to, from 0. @param {number} i */
export const chapterOf = i => CHAPTERS.filter(c => c.from <= i).length - 1;

/** The steps of a chapter. @param {number} n */
export const stepsOf = n => STEPS.filter((s, i) => chapterOf(i) === n);

/** Every charm of the album. */
export const CHARMS = [
  ['heart', 'Inimioara'], ['snowdrop', 'Ghiocelul'], ['sun', 'Soarele'], ['hedgehog', 'Ariciul'],
  ['boat', 'Bărcuța'], ['stork', 'Barza'], ['horseshoe', 'Potcoava'], ['blossom', 'Floarea de cireș'],
];

/** What Bubu says between the steps. */
export const LINES = {
  hello: ['Bună! Eu sunt Bubu.', 'Mâine e 1 Martie și vreau să împletesc cel mai frumos șnur alb-roșu. Mă ajuți?'],
  stolen: ['Vai! Vântul mi-a luat șnurul!', 'Uite, s-a întins peste dealuri. Hai să zburăm după el!'],
};
