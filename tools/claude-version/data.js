/* Sori · course content for Stage 1 (Hangul). Plain data, no logic. */

const FAMILIES = {
  back:   { name: 'Back of the tongue', color: '#F0412E', label: '#FFD62E' },
  tip:    { name: 'Tongue tip',         color: '#2F7BEA', label: '#FFD62E' },
  lips:   { name: 'Lips',               color: '#F45FCB', label: '#FFD62E' },
  teeth:  { name: 'Teeth',              color: '#FFD62E', label: '#F45FCB' },
  throat: { name: 'Throat',             color: '#3DBE5A', label: '#FFD62E' }
};

/* kind: plain · breathy (one ring) · tense (two rings) · vowel (bar) */
const LETTERS = {
  'ㄱ': { fam: 'back',   kind: 'plain',   hint: 'Back of the tongue touches the roof of the mouth. Soft, between g and k.' },
  'ㅋ': { fam: 'back',   kind: 'breathy', hint: 'Same place as ㄱ, with a strong puff of air.' },
  'ㄲ': { fam: 'back',   kind: 'tense',   hint: 'Same place as ㄱ, but tight and sharp, with no air.' },
  'ㄴ': { fam: 'tip',    kind: 'plain',   hint: 'Tongue tip behind the top teeth. Like n.' },
  'ㄷ': { fam: 'tip',    kind: 'plain',   hint: 'Tongue tip behind the top teeth. Soft, between d and t.' },
  'ㅌ': { fam: 'tip',    kind: 'breathy', hint: 'Same place as ㄷ, with a strong puff of air.' },
  'ㄸ': { fam: 'tip',    kind: 'tense',   hint: 'Same place as ㄷ, but tight and sharp, with no air.' },
  'ㄹ': { fam: 'tip',    kind: 'plain',   hint: 'One quick tap of the tongue tip. Between r and l.' },
  'ㅁ': { fam: 'lips',   kind: 'plain',   hint: 'Lips closed, then hum. Like m.' },
  'ㅂ': { fam: 'lips',   kind: 'plain',   hint: 'Lips pop open softly. Between b and p.' },
  'ㅍ': { fam: 'lips',   kind: 'breathy', hint: 'Same as ㅂ, with a strong puff of air.' },
  'ㅃ': { fam: 'lips',   kind: 'tense',   hint: 'Same as ㅂ, but tight and sharp, with no air.' },
  'ㅅ': { fam: 'teeth',  kind: 'plain',   hint: 'Air hisses past the teeth. A soft s.' },
  'ㅆ': { fam: 'teeth',  kind: 'tense',   hint: 'A tight, strong s.' },
  'ㅈ': { fam: 'teeth',  kind: 'plain',   hint: 'Soft, between j and ch.' },
  'ㅊ': { fam: 'teeth',  kind: 'breathy', hint: 'Same as ㅈ, with a strong puff of air. Like ch.' },
  'ㅉ': { fam: 'teeth',  kind: 'tense',   hint: 'Same as ㅈ, but tight and sharp, with no air.' },
  'ㅇ': { fam: 'throat', kind: 'plain',   hint: 'Silent at the start of a syllable. It holds the place for a vowel.' },
  'ㅎ': { fam: 'throat', kind: 'breathy', hint: 'A breath from the throat. Like h.' },
  'ㅏ': { kind: 'vowel', hint: 'Mouth open wide. Like the a in father.' },
  'ㅣ': { kind: 'vowel', hint: 'Lips spread. Like the ee in see.' },
  'ㅗ': { kind: 'vowel', hint: 'Lips rounded. Like the o in go, kept short.' },
  'ㅜ': { kind: 'vowel', hint: 'Lips pushed forward. Like the oo in moon.' },
  'ㅓ': { kind: 'vowel', hint: 'Jaw open, lips relaxed and not rounded. Close to the aw in saw.' },
  'ㅡ': { kind: 'vowel', hint: 'Lips spread flat, teeth close together. Like oo without rounding the lips.' },
  'ㅐ': { kind: 'vowel', hint: 'Like the e in bed.' },
  'ㅔ': { kind: 'vowel', hint: 'Almost the same as ㅐ in everyday speech.' },
  'ㅑ': { kind: 'vowel', hint: 'ㅏ with a quick y in front.' },
  'ㅕ': { kind: 'vowel', hint: 'ㅓ with a quick y in front.' },
  'ㅛ': { kind: 'vowel', hint: 'ㅗ with a quick y in front.' },
  'ㅠ': { kind: 'vowel', hint: 'ㅜ with a quick y in front.' }
};

const DAYS = [
  { hero: '혀',     title: 'Back of the tongue',  fam: 'back',   letters: ['ㅏ','ㅣ','ㅗ','ㄱ','ㅋ'], word: { ko: '고기', en: 'meat' } },
  { hero: '혀끝',   title: 'The tongue tip family', fam: 'tip',  letters: ['ㄴ','ㄷ','ㅌ','ㄹ'],       word: { ko: '나라', en: 'country' } },
  { hero: '입술',   title: 'The lips family',     fam: 'lips',   letters: ['ㅁ','ㅂ','ㅍ'],            word: { ko: '바다', en: 'sea' } },
  { hero: '이',     title: 'The teeth family',    fam: 'teeth',  letters: ['ㅅ','ㅈ','ㅊ'],            word: { ko: '기차', en: 'train' } },
  { hero: '목',     title: 'Throat, and three vowels', fam: 'throat', letters: ['ㅇ','ㅎ','ㅜ','ㅓ','ㅡ'], word: { ko: '어머니', en: 'mother' } },
  { hero: '모음',   title: 'More vowels',         fam: 'tip',    letters: ['ㅐ','ㅔ','ㅑ','ㅕ','ㅛ','ㅠ'], word: { ko: '요리', en: 'cooking' } },
  { hero: '된소리', title: 'The tense sounds',    fam: 'back',   letters: ['ㄲ','ㄸ','ㅃ','ㅆ','ㅉ'],   word: { ko: '토끼', en: 'rabbit' } },
  /* Day 8 teaches no new letters: it teaches the consonant at the bottom of a block. */
  { hero: '받침',   title: 'The bottom consonant', fam: 'throat', letters: [], finals: true, art: ['ㄴ','ㅁ','ㅇ'], word: { ko: '한글', en: 'Hangul, the Korean alphabet' } },
  /* Day 9 teaches how blocks change each other when they meet. */
  { hero: '소리 변화', title: 'When blocks meet', fam: 'tip', letters: [], changes: true, art: ['ㄱ','ㅇ','ㅂ'], word: { ko: '감사합니다', en: 'thank you' } }
];

/* How spelling and sound differ when blocks meet. sound is how it is said, written in Hangul. */
const CHANGES = [
  { rule: 'link', title: 'The bottom consonant slides over', hint: 'When the next block starts with a silent ㅇ, the bottom consonant moves into its place.', items: [
    { ko: '음악', sound: '으막', en: 'music' }, { ko: '한국어', sound: '한구거', en: 'the Korean language' },
    { ko: '먹어요', sound: '머거요', en: 'eat' }, { ko: '있어요', sound: '이써요', en: 'there is' }] },
  { rule: 'nasal', title: 'ㅂ and ㄱ go soft before ㄴ and ㅁ', hint: 'Before ㄴ or ㅁ, a bottom ㅂ sounds like ㅁ and a bottom ㄱ sounds like ㅇ.', items: [
    { ko: '합니다', sound: '함니다', en: 'do (formal)' }, { ko: '감사합니다', sound: '감사함니다', en: 'thank you' },
    { ko: '한국말', sound: '한궁말', en: 'Korean speech' }] },
  { rule: 'h', title: 'ㅎ goes quiet between vowels', hint: 'A bottom ㅎ before a silent ㅇ is not said at all.', items: [
    { ko: '좋아요', sound: '조아요', en: 'it’s good' }, { ko: '괜찮아요', sound: '괜차나요', en: 'it’s okay' }] }
];

/* The seven sounds a syllable can end on. idx is the letter's place in the Unicode table of final consonants. */
const FINALS = [
  { ch: 'ㄱ', idx: 1,  hint: 'The back of the tongue closes and stops. No puff of air, and no extra vowel after it.', word: { ko: '책', en: 'book' } },
  { ch: 'ㄴ', idx: 4,  hint: 'The block ends on n.', word: { ko: '눈', en: 'eye' } },
  { ch: 'ㄷ', idx: 7,  hint: 'The tongue tip closes and stops. At the bottom, ㅅ, ㅈ, ㅊ, ㅌ and ㅎ all sound like this too.', word: { ko: '옷', en: 'clothes' } },
  { ch: 'ㄹ', idx: 8,  hint: 'The block ends on a light l.', word: { ko: '물', en: 'water' } },
  { ch: 'ㅁ', idx: 16, hint: 'The lips close on m.', word: { ko: '밤', en: 'night' } },
  { ch: 'ㅂ', idx: 17, hint: 'The lips close and stop. No puff of air.', word: { ko: '밥', en: 'rice, a meal' } },
  { ch: 'ㅇ', idx: 21, hint: 'At the bottom, ㅇ is no longer silent. It is ng, as in song.', word: { ko: '강', en: 'river' } }
];
const FINAL_READS = ['한글', '사람', '집', '물', '밥', '책', '강', '선생님', '김치', '안녕'];

/* Order used to build a syllable block from a consonant and a vowel. */
const INITIALS = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const MEDIALS  = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];

/* Review ladder: days until the next review after each clean recall. */
const LADDER = [1, 3, 7, 16, 35];
const LEARNED_STEP = 4;

const STEP_COLORS = { review: '#2F7BEA', meet: '#F45FCB', ear: '#36B7F0', read: '#7B4BF5', write: '#FFD62E', change: '#FF8A1F', word: '#F0412E', pattern: '#7B4BF5', build: '#3DBE5A', recall: '#FFD62E', style: '#0D0D0D', shadow: '#36B7F0' };
const STEP_NAMES  = { review: 'Review', meet: 'Meet the sound', ear: 'Ear drill', read: 'Read it', write: 'Write it', change: 'Sound change', word: 'Meet a word', pattern: 'Pattern', build: 'Build the sentence', recall: 'Recall', style: 'Speech style', shadow: 'Shadow a line' };
const STEP_HERO   = { review: '복습', meet: '소리', ear: '듣기', read: '읽기', write: '쓰기', change: '변화', word: '새 단어', pattern: '문법', build: '만들기', recall: '기억', style: '말투', shadow: '따라 말하기' };


/* ================= Stage 2 · words and sentences =================
   Each day: three word cards for the home screen, three sentences, one pattern, two speech-style situations.
   A sentence part is [Korean, meaning, isNew]. "casual" is the same sentence between friends. */
const WORD_DAYS = [
  { hero: '가다', title: 'Going places',
    cards: [['가요', 'go'], ['학교', 'school'], ['집', 'home']],
    sentences: [
      { ko: '집에 가요', en: 'I’m going home.', casual: '집에 가', parts: [['집', 'home'], ['에', 'to'], ['가요', 'go', 1]], note: '가 go + 요 polite ending' },
      { ko: '학교에 가요', en: 'I’m going to school.', casual: '학교에 가', parts: [['학교', 'school', 1], ['에', 'to'], ['가요', 'go']] },
      { ko: '한국에 가요', en: 'I’m going to Korea.', casual: '한국에 가', parts: [['한국', 'Korea', 1], ['에', 'to'], ['가요', 'go']] }],
    pattern: { title: '“To” goes after the place.', slots: [['a place'], ['에', 'to'], ['가요', 'go']], foot: '에 points at where you’re going' },
    buildFoot: 'Korean puts the verb last',
    style: [{ situation: 'You’re texting your best friend that you’re heading home.', answer: 'casual', s: 0 },
            { situation: 'A neighbour you barely know asks where you’re off to. You’re going to school.', answer: 'polite', s: 1 }] },
  { hero: '먹다', title: 'Eating and drinking',
    cards: [['먹어요', 'eat'], ['물', 'water'], ['밥', 'a meal']],
    sentences: [
      { ko: '밥을 먹어요', en: 'I’m eating a meal.', casual: '밥을 먹어', parts: [['밥', 'a meal', 1], ['을', 'marks the thing'], ['먹어요', 'eat', 1]] },
      { ko: '물을 마셔요', en: 'I’m drinking water.', casual: '물을 마셔', parts: [['물', 'water', 1], ['을', 'marks the thing'], ['마셔요', 'drink', 1]] },
      { ko: '커피를 마셔요', en: 'I’m drinking coffee.', casual: '커피를 마셔', parts: [['커피', 'coffee', 1], ['를', 'marks the thing'], ['마셔요', 'drink']] }],
    pattern: { title: 'The thing comes first, then the verb.', slots: [['a thing'], ['을 / 를', 'marks the thing'], ['먹어요', 'eat']], foot: '을 after a bottom consonant, 를 after a vowel' },
    buildFoot: 'The verb still comes last',
    style: [{ situation: 'Your little brother asks what you’re doing. You’re eating.', answer: 'casual', s: 0 },
            { situation: 'At a café, the owner asks what you’re drinking. It’s coffee.', answer: 'polite', s: 2 }] },
  { hero: '이다', title: 'What is this?',
    cards: [['뭐', 'what'], ['친구', 'friend'], ['이거', 'this']],
    sentences: [
      { ko: '이거 뭐예요?', en: 'What is this?', casual: '이거 뭐야?', parts: [['이거', 'this', 1], ['뭐', 'what', 1], ['예요', 'is']] },
      { ko: '물이에요', en: 'It’s water.', casual: '물이야', parts: [['물', 'water'], ['이에요', 'is', 1]] },
      { ko: '친구예요', en: 'It’s a friend.', casual: '친구야', parts: [['친구', 'friend', 1], ['예요', 'is']] }],
    pattern: { title: '“Is” sticks to the end of the word.', slots: [['a thing'], ['이에요 / 예요', 'is']], foot: '이에요 after a bottom consonant, 예요 after a vowel' },
    buildFoot: '“Is” goes at the very end',
    style: [{ situation: 'A friend hands you a mystery snack. You ask what it is.', answer: 'casual', s: 0 },
            { situation: 'You introduce your friend to your teacher.', answer: 'polite', s: 2 }] },
  { hero: '좋다', title: 'Liking things',
    cards: [['좋아요', 'good'], ['싫어요', 'don’t like'], ['진짜', 'really']],
    sentences: [
      { ko: '진짜 좋아요', en: 'It’s really good.', casual: '진짜 좋아', parts: [['진짜', 'really', 1], ['좋아요', 'is good', 1]] },
      { ko: '커피를 좋아해요', en: 'I like coffee.', casual: '커피를 좋아해', parts: [['커피', 'coffee'], ['를', 'marks the thing'], ['좋아해요', 'like', 1]] },
      { ko: '싫어요', en: 'I don’t like it.', casual: '싫어', parts: [['싫어요', 'don’t like', 1]] }],
    pattern: { title: 'Good, and liking something.', slots: [['a thing'], ['을 / 를', 'marks the thing'], ['좋아해요', 'like']], foot: '좋아요 is “it’s good”. 좋아해요 is “I like it”.' },
    buildFoot: 'The verb comes last',
    style: [{ situation: 'Your friend shows you her new shoes. They’re really good.', answer: 'casual', s: 0 },
            { situation: 'Someone doing a street survey asks if you like a new drink. You don’t.', answer: 'polite', s: 2 }] },
  { hero: '있다', title: 'Where is it?',
    cards: [['있어요', 'there is'], ['여기', 'here'], ['어디', 'where']],
    sentences: [
      { ko: '어디에 있어요?', en: 'Where is it?', casual: '어디에 있어?', parts: [['어디', 'where', 1], ['에', 'at'], ['있어요', 'is', 1]] },
      { ko: '여기 있어요', en: 'It’s here.', casual: '여기 있어', parts: [['여기', 'here', 1], ['있어요', 'is']] },
      { ko: '없어요', en: 'There isn’t any.', casual: '없어', parts: [['없어요', 'isn’t there', 1]] }],
    pattern: { title: 'Saying where something is.', slots: [['a place'], ['에', 'at'], ['있어요', 'is there']], foot: '있어요 is “there is”. 없어요 is “there isn’t”.' },
    buildFoot: 'The verb comes last',
    style: [{ situation: 'You can’t find your phone and ask your sister where it is.', answer: 'casual', s: 0 },
            { situation: 'A customer asks for something. You hand it over: here it is.', answer: 'polite', s: 1 }] }
,
  { hero: '오다', title: 'Coming over',
    cards: [['와요', 'come'], ['지금', 'now'], ['오늘', 'today']],
    sentences: [
      { ko: '지금 가요', en: 'I’m going now.', casual: '지금 가', parts: [['지금', 'now', 1], ['가요', 'go']] },
      { ko: '친구가 와요', en: 'My friend is coming.', casual: '친구가 와', parts: [['친구', 'friend'], ['가', 'marks who'], ['와요', 'come', 1]] },
      { ko: '오늘 와요?', en: 'Are you coming today?', casual: '오늘 와?', parts: [['오늘', 'today', 1], ['와요', 'come']] }],
    pattern: { title: 'Who does it gets 이 or 가.', slots: [['a person'], ['이 / 가', 'marks who'], ['와요', 'come']], foot: '이 after a bottom consonant, 가 after a vowel' },
    buildFoot: 'Who comes first, the verb comes last',
    style: [{ situation: 'You text your best friend to ask if she’s coming today.', answer: 'casual', s: 2 },
            { situation: 'Your teacher asks why you keep checking the door. Your friend is coming.', answer: 'polite', s: 1 }] },
  { hero: '하다', title: 'Doing things',
    cards: [['해요', 'do'], ['공부', 'study'], ['일', 'work']],
    sentences: [
      { ko: '오늘 뭐 해요?', en: 'What are you doing today?', casual: '오늘 뭐 해?', parts: [['오늘', 'today'], ['뭐', 'what'], ['해요', 'do', 1]] },
      { ko: '공부해요', en: 'I’m studying.', casual: '공부해', parts: [['공부', 'study', 1], ['해요', 'do']] },
      { ko: '일해요', en: 'I’m working.', casual: '일해', parts: [['일', 'work', 1], ['해요', 'do']] }],
    pattern: { title: 'Many verbs are a noun plus 해요.', slots: [['a noun'], ['해요', 'do']], foot: '공부 study + 해요 = I study' },
    buildFoot: 'Time first, the verb last',
    style: [{ situation: 'Your friend messages on Saturday morning: what are you up to today?', answer: 'casual', s: 0 },
            { situation: 'Your manager calls and asks what you’re doing. You’re working.', answer: 'polite', s: 2 }] },
  { hero: '내일', title: 'Tomorrow, together',
    cards: [['내일', 'tomorrow'], ['같이', 'together'], ['만나요', 'meet']],
    sentences: [
      { ko: '내일 만나요', en: 'See you tomorrow.', casual: '내일 만나', parts: [['내일', 'tomorrow', 1], ['만나요', 'meet', 1]], note: 'Literally “let’s meet tomorrow”' },
      { ko: '같이 가요', en: 'Let’s go together.', casual: '같이 가', parts: [['같이', 'together', 1], ['가요', 'go']] },
      { ko: '내일 같이 먹어요', en: 'Let’s eat together tomorrow.', casual: '내일 같이 먹어', parts: [['내일', 'tomorrow'], ['같이', 'together'], ['먹어요', 'eat']] }],
    pattern: { title: '요 can also mean “let’s”.', slots: [['a time'], ['같이', 'together'], ['가요', 'go, let’s go']], foot: '같이 가요 can be “we go together” or “let’s go together”' },
    buildFoot: 'Time words go at the front',
    style: [{ situation: 'Saying bye to your best friend after the cinema.', answer: 'casual', s: 0 },
            { situation: 'Leaving a meeting with a new client.', answer: 'polite', s: 0 }] },
  { hero: '어제', title: 'Yesterday',
    cards: [['갔어요', 'went'], ['먹었어요', 'ate'], ['어제', 'yesterday']],
    sentences: [
      { ko: '어제 학교에 갔어요', en: 'I went to school yesterday.', casual: '어제 학교에 갔어', parts: [['어제', 'yesterday', 1], ['학교', 'school'], ['에', 'to'], ['갔어요', 'went', 1]] },
      { ko: '밥 먹었어요?', en: 'Did you eat?', casual: '밥 먹었어?', parts: [['밥', 'a meal'], ['먹었어요', 'ate', 1]], note: 'Koreans often say this to mean “how are you?”' },
      { ko: '뭐 했어요?', en: 'What did you do?', casual: '뭐 했어?', parts: [['뭐', 'what'], ['했어요', 'did', 1]] }],
    pattern: { title: 'Past tense slips in before 어요.', slots: [['a verb'], ['았 / 었', 'past'], ['어요', 'ending']], foot: '가요 → 갔어요 · 먹어요 → 먹었어요' },
    buildFoot: 'Time, place, then the verb',
    style: [{ situation: 'Your best friend calls at lunchtime. You ask if she’s eaten.', answer: 'casual', s: 1 },
            { situation: 'A colleague you don’t know well passes you at lunch.', answer: 'polite', s: 1 }] },
  { hero: '사람', title: 'People',
    cards: [['누구', 'who'], ['엄마', 'mum'], ['사람', 'person']],
    sentences: [
      { ko: '누구예요?', en: 'Who is it?', casual: '누구야?', parts: [['누구', 'who', 1], ['예요', 'is']] },
      { ko: '엄마예요', en: 'It’s my mum.', casual: '엄마야', parts: [['엄마', 'mum', 1], ['예요', 'is']] },
      { ko: '좋은 사람이에요', en: 'They’re a good person.', casual: '좋은 사람이야', parts: [['좋은', 'good'], ['사람', 'person', 1], ['이에요', 'is']] }],
    pattern: { title: 'Describing words go before the noun.', slots: [['a describing word'], ['사람', 'person'], ['이에요', 'is']], foot: '좋아요 it’s good → 좋은 사람 a good person' },
    buildFoot: 'The describing word comes first',
    style: [{ situation: 'Your little sister points at someone in a photo. You ask who it is.', answer: 'casual', s: 0 },
            { situation: 'A shop assistant asks who the gift is for. It’s your mum.', answer: 'polite', s: 1 }] },
  { hero: '알다', title: 'Knowing and not knowing',
    cards: [['알아요', 'know'], ['몰라요', 'don’t know'], ['왜', 'why']],
    sentences: [
      { ko: '왜요?', en: 'Why?', casual: '왜?', parts: [['왜', 'why', 1], ['요', 'polite ending']] },
      { ko: '몰라요', en: 'I don’t know.', casual: '몰라', parts: [['몰라요', 'don’t know', 1]] },
      { ko: '저도 알아요', en: 'I know too.', casual: '나도 알아', parts: [['저', 'I (polite)', 1], ['도', 'also'], ['알아요', 'know', 1]], note: 'Casual swaps 저 for 나' },
    ],
    pattern: { title: '도 means “also”.', slots: [['a person'], ['도', 'also'], ['알아요', 'know']], foot: '저도 me too (polite) · 나도 me too (casual)' },
    buildFoot: 'Who, then also, then the verb',
    style: [{ situation: 'Your friend says you can’t come tonight. You ask why.', answer: 'casual', s: 0 },
            { situation: 'Your teacher asks a question you can’t answer.', answer: 'polite', s: 1 }] },
  { hero: '싶다', title: 'Wanting',
    cards: [['싶어요', 'want to'], ['보고', 'see'], ['자고', 'sleep']],
    sentences: [
      { ko: '뭐 먹고 싶어요?', en: 'What do you want to eat?', casual: '뭐 먹고 싶어?', parts: [['뭐', 'what'], ['먹고', 'eat'], ['싶어요', 'want to', 1]] },
      { ko: '보고 싶어요', en: 'I miss you.', casual: '보고 싶어', parts: [['보고', 'see', 1], ['싶어요', 'want to']], note: 'Literally “I want to see you”' },
      { ko: '자고 싶어요', en: 'I want to sleep.', casual: '자고 싶어', parts: [['자고', 'sleep', 1], ['싶어요', 'want to']] }],
    pattern: { title: 'Verb + 고 싶어요 = want to.', slots: [['a verb'], ['고', 'joins'], ['싶어요', 'want to']], foot: '먹다 eat → 먹고 싶어요 I want to eat' },
    buildFoot: 'The wanting goes last',
    style: [{ situation: 'Texting someone you love who lives far away.', answer: 'casual', s: 1 },
            { situation: 'Your boss asks if you’re okay after a long shift. You want to sleep.', answer: 'polite', s: 2 }] },
  { hero: '안', title: 'Not, and can’t',
    cards: [['안', 'not'], ['못', 'can’t'], ['괜찮아요', 'it’s okay']],
    sentences: [
      { ko: '괜찮아요', en: 'It’s okay. / I’m fine.', casual: '괜찮아', parts: [['괜찮아요', 'okay, fine', 1]] },
      { ko: '학교에 안 가요', en: 'I’m not going to school.', casual: '학교에 안 가', parts: [['학교', 'school'], ['에', 'to'], ['안', 'not', 1], ['가요', 'go']] },
      { ko: '못 먹어요', en: 'I can’t eat it.', casual: '못 먹어', parts: [['못', 'can’t', 1], ['먹어요', 'eat']] }],
    pattern: { title: '안 and 못 sit right before the verb.', slots: [['a place + 에'], ['안', 'not'], ['가요', 'go']], foot: '안 = don’t, won’t · 못 = can’t' },
    buildFoot: '안 goes just before the verb',
    style: [{ situation: 'Your friend sees you trip and asks if you’re okay.', answer: 'casual', s: 0 },
            { situation: 'A stranger bumps into you and says sorry.', answer: 'polite', s: 0 }] },
  { hero: '미안', title: 'Thanks and sorry',
    cards: [['고마워요', 'thank you'], ['미안해요', 'sorry'], ['정말', 'really']],
    sentences: [
      { ko: '고마워요', en: 'Thank you.', casual: '고마워', parts: [['고마워요', 'thank you', 1]], note: 'More formal: 감사합니다' },
      { ko: '정말 미안해요', en: 'I’m really sorry.', casual: '정말 미안해', parts: [['정말', 'really', 1], ['미안해요', 'sorry', 1]] },
      { ko: '늦어서 미안해요', en: 'Sorry I’m late.', casual: '늦어서 미안해', parts: [['늦어서', 'because I’m late', 1], ['미안해요', 'sorry']] }],
    pattern: { title: '어서 joins a reason to what follows.', slots: [['a reason'], ['어서', 'because'], ['미안해요', 'sorry']], foot: '늦다 be late → 늦어서 because I’m late' },
    buildFoot: 'The reason comes first',
    style: [{ situation: 'Your friend lends you her charger.', answer: 'casual', s: 0 },
            { situation: 'You walk into class ten minutes after it started.', answer: 'polite', s: 2 }] },
  { hero: '어디서', title: 'At places',
    cards: [['카페', 'café'], ['회사', 'office'], ['거기', 'there']],
    sentences: [
      { ko: '카페에 있어요', en: 'I’m at the café.', casual: '카페에 있어', parts: [['카페', 'café', 1], ['에', 'at'], ['있어요', 'am there']] },
      { ko: '회사에서 일해요', en: 'I work at the office.', casual: '회사에서 일해', parts: [['회사', 'office', 1], ['에서', 'at (doing)'], ['일해요', 'work']] },
      { ko: '거기 어디예요?', en: 'Where is that?', casual: '거기 어디야?', parts: [['거기', 'there', 1], ['어디', 'where'], ['예요', 'is']] }],
    pattern: { title: '에 for being somewhere, 에서 for doing something there.', slots: [['a place'], ['에서', 'at (doing)'], ['일해요', 'work']], foot: '카페에 있어요 I’m at the café · 카페에서 공부해요 I study at the café' },
    buildFoot: 'Place, marker, then the verb',
    style: [{ situation: 'Your friend texts asking where you are. You’re at the café.', answer: 'casual', s: 0 },
            { situation: 'Someone at a networking event asks where you work.', answer: 'polite', s: 1 }] },
  { hero: '몇', title: 'Numbers and counting',
    cards: [['두 잔', 'two cups'], ['몇 살', 'how old'], ['스무 살', 'twenty']],
    sentences: [
      { ko: '커피 두 잔 주세요', en: 'Two coffees, please.', casual: '커피 두 잔 줘', parts: [['커피', 'coffee'], ['두', 'two', 1], ['잔', 'cups'], ['주세요', 'please give', 1]] },
      { ko: '몇 살이에요?', en: 'How old are you?', casual: '몇 살이야?', parts: [['몇', 'how many', 1], ['살', 'years old'], ['이에요', 'is']] },
      { ko: '스무 살이에요', en: 'I’m twenty.', casual: '스무 살이야', parts: [['스무', 'twenty', 1], ['살', 'years old'], ['이에요', 'is']] }],
    pattern: { title: 'Counting: thing, number, counter.', slots: [['a thing'], ['두', 'two'], ['잔', 'cups']], foot: '하나 → 한, 둘 → 두, 스물 → 스무 before a counter' },
    buildFoot: 'Thing, number, counter, then the verb',
    style: [{ situation: 'Ordering at a café counter.', answer: 'polite', s: 0 },
            { situation: 'A new classmate your age, and you’re both curious.', answer: 'casual', s: 1 }] },
  { hero: '날씨', title: 'Weather and feelings',
    cards: [['추워요', 'cold'], ['더워요', 'hot'], ['피곤해요', 'tired']],
    sentences: [
      { ko: '오늘 너무 추워요', en: 'It’s so cold today.', casual: '오늘 너무 추워', parts: [['오늘', 'today'], ['너무', 'so, too', 1], ['추워요', 'cold', 1]] },
      { ko: '너무 더워요', en: 'It’s too hot.', casual: '너무 더워', parts: [['너무', 'so, too'], ['더워요', 'hot', 1]] },
      { ko: '진짜 피곤해요', en: 'I’m really tired.', casual: '진짜 피곤해', parts: [['진짜', 'really'], ['피곤해요', 'tired', 1]] }],
    pattern: { title: 'A describing word is a whole sentence.', slots: [['a time'], ['너무', 'so, too'], ['추워요', 'cold']], foot: '추워요 = it’s cold, or I’m cold' },
    buildFoot: 'Time, how much, then the feeling',
    style: [{ situation: 'Walking to school with your friend in January.', answer: 'casual', s: 0 },
            { situation: 'Your boss asks how you are after the big launch.', answer: 'polite', s: 2 }] },
  { hero: '주세요', title: 'Ordering food',
    cards: [['주세요', 'please give'], ['맛있어요', 'tasty'], ['김치', 'kimchi']],
    sentences: [
      { ko: '물 하나 주세요', en: 'One water, please.', casual: '물 하나 줘', parts: [['물', 'water'], ['하나', 'one', 1], ['주세요', 'please give']] },
      { ko: '맛있어요', en: 'It’s delicious.', casual: '맛있어', parts: [['맛있어요', 'tasty', 1]] },
      { ko: '김치 있어요?', en: 'Do you have kimchi?', casual: '김치 있어?', parts: [['김치', 'kimchi', 1], ['있어요', 'there is']] }],
    pattern: { title: 'Thing + 주세요 = please give me.', slots: [['a thing'], ['하나', 'one'], ['주세요', 'please give']], foot: '물 주세요 · 이거 주세요 · 김치 하나 주세요' },
    buildFoot: 'Thing, how many, then please',
    style: [{ situation: 'Ordering at a restaurant.', answer: 'polite', s: 0 },
            { situation: 'Your friend cooked for you and asks if it’s good.', answer: 'casual', s: 1 }] },
  { hero: '문자', title: 'Texting and calling',
    cards: [['문자', 'text message'], ['전화', 'phone call'], ['나중에', 'later']],
    sentences: [
      { ko: '나중에 전화해요', en: 'Call me later.', casual: '나중에 전화해', parts: [['나중에', 'later', 1], ['전화해요', 'call', 1]] },
      { ko: '친구한테 문자 보내요', en: 'I’m texting a friend.', casual: '친구한테 문자 보내', parts: [['친구', 'friend'], ['한테', 'to (a person)'], ['문자', 'text message', 1], ['보내요', 'send', 1]] },
      { ko: '어디예요?', en: 'Where are you?', casual: '어디야?', parts: [['어디', 'where'], ['예요', 'is']] }],
    pattern: { title: 'To a person: 한테.', slots: [['a person'], ['한테', 'to'], ['보내요', 'send']], foot: 'Places take 에, people take 한테' },
    buildFoot: 'Person, then what, then the verb',
    style: [{ situation: 'Ending a call with your sister who has to run.', answer: 'casual', s: 0 },
            { situation: 'You’re running late and texting your manager.', answer: 'polite', s: 2 }] },
  { hero: '대박', title: 'Drama favourites',
    cards: [['대박', 'amazing'], ['어떡해', 'what do I do'], ['잠깐만', 'wait']],
    sentences: [
      { ko: '대박', en: 'No way! / Amazing!', casual: '대박', parts: [['대박', 'amazing', 1]] },
      { ko: '어떡해요?', en: 'What do I do?', casual: '어떡해?', parts: [['어떡해', 'what do I do', 1], ['요', 'polite ending']] },
      { ko: '잠깐만요', en: 'Wait a moment.', casual: '잠깐만', parts: [['잠깐만', 'just a moment', 1], ['요', 'polite ending']] }],
    pattern: { title: 'Add 요 to almost anything to make it polite.', slots: [['a word'], ['요', 'polite']], foot: '잠깐만 → 잠깐만요 · 왜 → 왜요 · 어떡해 → 어떡해요' },
    buildFoot: '',
    style: [{ situation: 'Your friend tells you she lost her phone on the bus.', answer: 'casual', s: 1 },
            { situation: 'A stranger is about to leave and you need them to wait.', answer: 'polite', s: 2 }] }

,
  { hero: '몇 시', title: 'Telling the time',
    cards: [['몇 시', 'what time'], ['세 시', 'three o’clock'], ['아침', 'morning']],
    sentences: [
      { ko: '몇 시예요?', en: 'What time is it?', casual: '몇 시야?', parts: [['몇', 'how many'], ['시', 'o’clock'], ['예요', 'is']] },
      { ko: '세 시예요', en: 'It’s three o’clock.', casual: '세 시야', parts: [['세', 'three', 1], ['시', 'o’clock'], ['예요', 'is']] },
      { ko: '아침에 커피를 마셔요', en: 'I drink coffee in the morning.', casual: '아침에 커피 마셔', parts: [['아침', 'morning', 1], ['에', 'in'], ['커피', 'coffee'], ['를', 'marks the thing'], ['마셔요', 'drink']] }],
    pattern: { title: 'Hours use the native numbers.', slots: [['a number'], ['시', 'o’clock'], ['예요', 'is']], foot: '한 시 1:00 · 두 시 2:00 · 세 시 3:00' },
    buildFoot: 'Time, then the rest',
    style: [{ situation: 'Your friend’s phone died and she asks you the time.', answer: 'casual', s: 0 },
            { situation: 'You ask a stranger at the bus stop what time it is.', answer: 'polite', s: 0 }] },
  { hero: '주말', title: 'Weekend and shows',
    cards: [['주말', 'weekend'], ['영화', 'film'], ['봐요', 'watch']],
    sentences: [
      { ko: '주말에 뭐 해요?', en: 'What are you doing at the weekend?', casual: '주말에 뭐 해?', parts: [['주말', 'weekend', 1], ['에', 'at'], ['뭐', 'what'], ['해요', 'do']] },
      { ko: '영화 봐요', en: 'I’m watching a film.', casual: '영화 봐', parts: [['영화', 'film', 1], ['봐요', 'watch', 1]] },
      { ko: '드라마 봐요', en: 'I’m watching a drama.', casual: '드라마 봐', parts: [['드라마', 'drama', 1], ['봐요', 'watch']] }],
    pattern: { title: '봐요 means watch, see, or look.', slots: [['a show'], ['봐요', 'watch']], foot: '영화 봐요 · 드라마 봐요 · 이거 봐요 look at this' },
    buildFoot: 'Time, marker, then the question',
    style: [{ situation: 'Your best friend asks on Thursday what your weekend looks like.', answer: 'casual', s: 0 },
            { situation: 'Your new coworker asks what you’re up to this weekend. You ask back.', answer: 'polite', s: 0 }] },
  { hero: '버스', title: 'Getting around',
    cards: [['화장실', 'toilet'], ['편의점', 'convenience store'], ['타요', 'ride, take']],
    sentences: [
      { ko: '화장실 어디예요?', en: 'Where’s the toilet?', casual: '화장실 어디야?', parts: [['화장실', 'toilet', 1], ['어디', 'where'], ['예요', 'is']] },
      { ko: '편의점에 가요', en: 'I’m going to the convenience store.', casual: '편의점 가', parts: [['편의점', 'convenience store', 1], ['에', 'to'], ['가요', 'go']] },
      { ko: '버스를 타요', en: 'I take the bus.', casual: '버스 타', parts: [['버스', 'bus', 1], ['를', 'marks the thing'], ['타요', 'ride, take', 1]] }],
    pattern: { title: 'You 타요 anything you ride.', slots: [['a vehicle'], ['을 / 를', 'marks the thing'], ['타요', 'ride']], foot: '버스를 타요 · 택시를 타요 · 지하철을 타요' },
    buildFoot: 'Place, marker, then the verb',
    style: [{ situation: 'At your friend’s flat, you ask where the toilet is.', answer: 'casual', s: 0 },
            { situation: 'In a restaurant, you ask a waiter where the toilet is.', answer: 'polite', s: 0 }] },
  { hero: '얼마', title: 'Shopping',
    cards: [['얼마', 'how much'], ['비싸요', 'expensive'], ['싸요', 'cheap']],
    sentences: [
      { ko: '이거 얼마예요?', en: 'How much is this?', casual: '이거 얼마야?', parts: [['이거', 'this'], ['얼마', 'how much', 1], ['예요', 'is']] },
      { ko: '너무 비싸요', en: 'It’s too expensive.', casual: '너무 비싸', parts: [['너무', 'too'], ['비싸요', 'expensive', 1]] },
      { ko: '진짜 싸요', en: 'It’s really cheap.', casual: '진짜 싸', parts: [['진짜', 'really'], ['싸요', 'cheap', 1]] }],
    pattern: { title: '얼마 asks the price.', slots: [['a thing'], ['얼마', 'how much'], ['예요', 'is']], foot: '이거 얼마예요? · 커피 얼마예요?' },
    buildFoot: 'Thing, question word, then 예요',
    style: [{ situation: 'At a market stall, you point at a scarf.', answer: 'polite', s: 0 },
            { situation: 'Your friend shows you the jacket she just bought.', answer: 'casual', s: 0 }] },
  { hero: '기분', title: 'Feelings',
    cards: [['행복해요', 'happy'], ['슬퍼요', 'sad'], ['화났어요', 'angry']],
    sentences: [
      { ko: '오늘 진짜 행복해요', en: 'I’m really happy today.', casual: '오늘 진짜 행복해', parts: [['오늘', 'today'], ['진짜', 'really'], ['행복해요', 'happy', 1]] },
      { ko: '슬퍼요', en: 'I’m sad.', casual: '슬퍼', parts: [['슬퍼요', 'sad', 1]] },
      { ko: '화났어요?', en: 'Are you angry?', casual: '화났어?', parts: [['화났어요', 'angry', 1]] }],
    pattern: { title: 'Feelings work like describing words.', slots: [['a time'], ['진짜', 'really'], ['행복해요', 'happy']], foot: '행복해요 · 슬퍼요 · 피곤해요: each is a whole sentence' },
    buildFoot: 'Time, how much, then the feeling',
    style: [{ situation: 'Your friend has gone quiet after your joke.', answer: 'casual', s: 2 },
            { situation: 'A coworker you don’t know well slammed a door.', answer: 'polite', s: 2 }] },
  { hero: '가족', title: 'Family',
    cards: [['언니', 'older sister'], ['오빠', 'older brother'], ['동생', 'younger sibling']],
    sentences: [
      { ko: '언니가 있어요', en: 'I have an older sister.', casual: '언니 있어', parts: [['언니', 'older sister', 1], ['가', 'marks who'], ['있어요', 'there is']], note: 'A woman calls her older sister 언니' },
      { ko: '오빠 있어요?', en: 'Do you have an older brother?', casual: '오빠 있어?', parts: [['오빠', 'older brother', 1], ['있어요', 'there is']], note: 'A woman calls an older brother, or an older guy she’s close to, 오빠' },
      { ko: '동생이 두 명 있어요', en: 'I have two younger siblings.', casual: '동생 두 명 있어', parts: [['동생', 'younger sibling', 1], ['이', 'marks who'], ['두', 'two'], ['명', 'people'], ['있어요', 'there is']] }],
    pattern: { title: 'Having: who + 이 / 가 있어요.', slots: [['a person'], ['이 / 가', 'marks who'], ['있어요', 'there is, I have']], foot: 'Korean says “there is an older sister” to mean “I have one”' },
    buildFoot: 'Who, how many, then 있어요',
    style: [{ situation: 'A classmate your age asks about your family.', answer: 'casual', s: 1 },
            { situation: 'Your friend’s mother asks if you have siblings.', answer: 'polite', s: 0 }] },
  { hero: '바빠서', title: 'Giving reasons',
    cards: [['바빠요', 'busy'], ['아파요', 'sick, it hurts'], ['왜 안', 'why not']],
    sentences: [
      { ko: '왜 안 와요?', en: 'Why aren’t you coming?', casual: '왜 안 와?', parts: [['왜', 'why'], ['안', 'not'], ['와요', 'come']] },
      { ko: '바빠서 못 가요', en: 'I’m busy, so I can’t go.', casual: '바빠서 못 가', parts: [['바빠서', 'because I’m busy', 1], ['못', 'can’t'], ['가요', 'go']] },
      { ko: '아파서 못 가요', en: 'I’m sick, so I can’t go.', casual: '아파서 못 가', parts: [['아파서', 'because I’m sick', 1], ['못', 'can’t'], ['가요', 'go']] }],
    pattern: { title: '어서 links a reason, again.', slots: [['a reason'], ['어서', 'so'], ['못 가요', 'can’t go']], foot: '바빠요 busy → 바빠서 so · 아파요 sick → 아파서 so' },
    buildFoot: 'The reason comes first',
    style: [{ situation: 'Your friend asks why you’re skipping her party.', answer: 'casual', s: 1 },
            { situation: 'You message your teacher to say you can’t come because you’re sick.', answer: 'polite', s: 2 }] },
  { hero: '부탁', title: 'Asking for help',
    cards: [['천천히', 'slowly'], ['다시', 'again'], ['도와주세요', 'please help']],
    sentences: [
      { ko: '도와주세요', en: 'Please help me.', casual: '도와줘', parts: [['도와주세요', 'please help', 1]] },
      { ko: '천천히 말해 주세요', en: 'Please speak slowly.', casual: '천천히 말해 줘', parts: [['천천히', 'slowly', 1], ['말해', 'speak'], ['주세요', 'please (for me)']] },
      { ko: '다시 한번 말해 주세요', en: 'Please say it again.', casual: '다시 한번 말해 줘', parts: [['다시', 'again', 1], ['한번', 'once'], ['말해', 'speak'], ['주세요', 'please (for me)']] }],
    pattern: { title: 'Verb + 주세요 = please do it for me.', slots: [['a verb'], ['주세요', 'please, for me']], foot: '말해 주세요 please say it · 도와주세요 please help' },
    buildFoot: 'How, then the verb, then please',
    style: [{ situation: 'Your Korean friend is talking too fast for you.', answer: 'casual', s: 1 },
            { situation: 'A shop assistant explains something too fast.', answer: 'polite', s: 1 }] },
  { hero: '계획', title: 'Plans',
    cards: [['할 거예요', 'will do'], ['만날 거예요', 'will meet'], ['있을 거예요', 'will be']],
    sentences: [
      { ko: '내일 뭐 할 거예요?', en: 'What will you do tomorrow?', casual: '내일 뭐 할 거야?', parts: [['내일', 'tomorrow'], ['뭐', 'what'], ['할 거예요', 'will do', 1]] },
      { ko: '친구를 만날 거예요', en: 'I’m going to meet a friend.', casual: '친구 만날 거야', parts: [['친구', 'friend'], ['를', 'marks the thing'], ['만날 거예요', 'will meet', 1]] },
      { ko: '집에 있을 거예요', en: 'I’ll be at home.', casual: '집에 있을 거야', parts: [['집', 'home'], ['에', 'at'], ['있을 거예요', 'will be', 1]] }],
    pattern: { title: 'ㄹ / 을 거예요 = will.', slots: [['a verb'], ['ㄹ / 을', 'future'], ['거예요', 'will']], foot: '하다 → 할 거예요 · 만나다 → 만날 거예요 · 있다 → 있을 거예요' },
    buildFoot: 'Time, what, then “will”',
    style: [{ situation: 'Your sister asks what you’re doing tomorrow. You ask her back.', answer: 'casual', s: 0 },
            { situation: 'Your manager asks your plans for the holiday. You’ll be at home.', answer: 'polite', s: 2 }] },
  { hero: '사랑', title: 'Drama lines',
    cards: [['사랑해요', 'I love you'], ['가지 마요', 'don’t go'], ['믿어요', 'I believe you']],
    sentences: [
      { ko: '사랑해요', en: 'I love you.', casual: '사랑해', parts: [['사랑해요', 'I love you', 1]] },
      { ko: '가지 마요', en: 'Don’t go.', casual: '가지 마', parts: [['가지 마요', 'don’t go', 1]] },
      { ko: '믿어요', en: 'I believe you.', casual: '믿어', parts: [['믿어요', 'believe', 1]] }],
    pattern: { title: '지 마요 = don’t.', slots: [['a verb'], ['지 마요', 'don’t']], foot: '가다 → 가지 마요 don’t go · 울다 → 울지 마요 don’t cry' },
    buildFoot: '',
    style: [{ situation: 'The last episode: the lead says it to the person she loves.', answer: 'casual', s: 0 },
            { situation: 'Your grandmother is about to leave a family dinner early.', answer: 'polite', s: 1 }] }

];
const sentenceId = (day, i) => 's-' + day + '-' + i;

/* Markers and endings: shown in sentences, but not counted as words in the Words room. */
const GRAMMAR = new Set(['시', '명', 'ㄹ / 을', '거예요', '지 마요', '한번', '말해', '에', '을', '를', '을 / 를', '이에요', '예요', '이', '가', '도', '요', '에서', '한테', '고', '어서', '았 / 었', '잔', '살', '이에요 / 예요', '이 / 가', '는', '야', '이야']);

/* ================= Stage 3 · scenes =================
   A token is [what the line shows, its meaning, the word it counts as]; null means a grammar piece. */
const SCENES = [
  { id: 'home', title: 'Coming home', color: '#36B7F0', lines: [
    { ko: '다녀왔습니다!', en: 'I’m home!', t: [['다녀왔습니다', 'I’m back (said coming home)', '다녀왔습니다']] },
    { ko: '왔어? 밥 먹었어?', en: 'You’re back? Did you eat?', t: [['왔어', 'you came', '와요'], ['밥', 'a meal', '밥'], ['먹었어', 'ate', '먹었어요']] },
    { ko: '아니, 아직.', en: 'No, not yet.', t: [['아니', 'no', '아니'], ['아직', 'not yet', '아직']] },
    { ko: '같이 먹자!', en: 'Let’s eat together!', t: [['같이', 'together', '같이'], ['먹자', 'let’s eat', '먹어요']] }] },
  { id: 'cafe', title: 'At the café', color: '#FF8A1F', lines: [
    { ko: '뭐 마실래?', en: 'What do you want to drink?', t: [['뭐', 'what', '뭐'], ['마실래', 'want to drink?', '마셔요']] },
    { ko: '아이스 아메리카노.', en: 'An iced americano.', t: [['아이스 아메리카노', 'iced americano', '아이스 아메리카노']] },
    { ko: '또? 너 진짜 커피 좋아한다.', en: 'Again? You really like coffee.', t: [['또', 'again', '또'], ['너', 'you (casual)', '너'], ['진짜', 'really', '진짜'], ['커피', 'coffee', '커피'], ['좋아한다', 'like', '좋아해요']] },
    { ko: '응, 커피 없으면 못 살아.', en: 'Yeah, I can’t live without coffee.', t: [['응', 'yeah', '응'], ['커피', 'coffee', '커피'], ['없으면', 'if there isn’t', '없어요'], ['못', 'can’t', '못'], ['살아', 'live', '살아']] }] },
  { id: 'text', title: 'A text from a friend', color: '#7B4BF5', lines: [
    { ko: '어디야?', en: 'Where are you?', t: [['어디', 'where', '어디'], ['야', 'is (casual)', null]] },
    { ko: '집이야. 왜?', en: 'At home. Why?', t: [['집', 'home', '집'], ['이야', 'is (casual)', null], ['왜', 'why', '왜']] },
    { ko: '심심해. 나와!', en: 'I’m bored. Come out!', t: [['심심해', 'bored', '심심해'], ['나와', 'come out', '나와']] },
    { ko: '지금? 알았어, 갈게.', en: 'Now? Okay, I’ll come.', t: [['지금', 'now', '지금'], ['알았어', 'okay, got it', '알아요'], ['갈게', 'I’ll go', '가요']] }] },
  { id: 'late', title: 'Running late', color: '#3DBE5A', lines: [
    { ko: '미안, 늦었어!', en: 'Sorry, I’m late!', t: [['미안', 'sorry', '미안해요'], ['늦었어', 'I’m late', '늦어서']] },
    { ko: '괜찮아. 어디야?', en: 'It’s fine. Where are you?', t: [['괜찮아', 'it’s okay', '괜찮아요'], ['어디', 'where', '어디'], ['야', 'is', null]] },
    { ko: '거의 다 왔어. 잠깐만!', en: 'Almost there. Just a moment!', t: [['거의', 'almost', '거의'], ['다', 'all', '다'], ['왔어', 'came', '와요'], ['잠깐만', 'just a moment', '잠깐만']] }] },
  { id: 'snack', title: 'Late-night snack', color: '#F0412E', lines: [
    { ko: '배고파.', en: 'I’m hungry.', t: [['배고파', 'hungry', '배고파']] },
    { ko: '라면 먹을래?', en: 'Want some ramyeon?', t: [['라면', 'ramyeon (instant noodles)', '라면'], ['먹을래', 'want to eat?', '먹어요']] },
    { ko: '지금? 열두 시야.', en: 'Now? It’s midnight.', t: [['지금', 'now', '지금'], ['열두 시', 'twelve o’clock', '열두 시'], ['야', 'is', null]] },
    { ko: '괜찮아. 맛있잖아.', en: 'It’s fine. It’s tasty, isn’t it?', t: [['괜찮아', 'it’s okay', '괜찮아요'], ['맛있잖아', 'it’s tasty, you know', '맛있어요']] }] },
  { id: 'miss', title: 'Missing someone', color: '#2F7BEA', lines: [
    { ko: '뭐 해?', en: 'What are you doing?', t: [['뭐', 'what', '뭐'], ['해', 'do', '해요']] },
    { ko: '그냥 있어. 너는?', en: 'Just hanging around. You?', t: [['그냥', 'just', '그냥'], ['있어', 'am here', '있어요'], ['너', 'you (casual)', '너'], ['는', 'and you? (topic)', null]] },
    { ko: '나도 보고 싶어.', en: 'I miss you too.', t: [['나', 'I (casual)', '나'], ['도', 'also', null], ['보고', 'see', '보고'], ['싶어', 'want to', '싶어요']] }] },
  { id: 'cold', title: 'Cold morning', color: '#FFD62E', lines: [
    { ko: '오늘 진짜 추워.', en: 'It’s really cold today.', t: [['오늘', 'today', '오늘'], ['진짜', 'really', '진짜'], ['추워', 'cold', '추워요']] },
    { ko: '학교 안 가고 싶어.', en: 'I don’t want to go to school.', t: [['학교', 'school', '학교'], ['안', 'not', '안'], ['가고', 'go', '가요'], ['싶어', 'want to', '싶어요']] },
    { ko: '나도. 너무 피곤해.', en: 'Me too. I’m so tired.', t: [['나', 'I (casual)', '나'], ['도', 'also', null], ['너무', 'so', '너무'], ['피곤해', 'tired', '피곤해요']] },
    { ko: '그래도 가야지.', en: 'Still, we have to go.', t: [['그래도', 'still, even so', '그래도'], ['가야지', 'have to go', '가요']] }] },
  { id: 'meet', title: 'First meeting', color: '#F45FCB', lines: [
    { ko: '처음 뵙겠습니다.', en: 'Nice to meet you.', t: [['처음 뵙겠습니다', 'nice to meet you (formal)', '처음 뵙겠습니다']] },
    { ko: '저는 지수예요.', en: 'I’m Jisoo.', t: [['저', 'I (polite)', '저'], ['는', 'topic marker', null], ['지수', 'Jisoo, a name', null], ['예요', 'is', null]] },
    { ko: '반가워요.', en: 'Good to meet you.', t: [['반가워요', 'glad to meet you', '반가워요']] },
    { ko: '한국어 공부해요?', en: 'Do you study Korean?', t: [['한국어', 'the Korean language', '한국어'], ['공부해요', 'study', '공부']] }] },
  { id: 'market', title: 'At a market', color: '#FF8A1F', lines: [
    { ko: '이거 얼마예요?', en: 'How much is this?', t: [['이거', 'this', '이거'], ['얼마', 'how much', '얼마'], ['예요', 'is', null]] },
    { ko: '만 원이에요.', en: 'It’s ten thousand won.', t: [['만 원', 'ten thousand won', '만 원'], ['이에요', 'is', null]] },
    { ko: '너무 비싸요!', en: 'That’s too expensive!', t: [['너무', 'too', '너무'], ['비싸요', 'expensive', '비싸요']] },
    { ko: '그럼 이거 두 개 주세요.', en: 'Then two of these, please.', t: [['그럼', 'then', '그럼'], ['이거', 'this', '이거'], ['두', 'two', '두'], ['개', 'things (counter)', null], ['주세요', 'please give', '주세요']] }] },
  { id: 'weekend', title: 'Weekend plans', color: '#7B4BF5', lines: [
    { ko: '주말에 뭐 할 거야?', en: 'What are you doing this weekend?', t: [['주말', 'weekend', '주말'], ['에', 'at', null], ['뭐', 'what', '뭐'], ['할 거야', 'will do', '할 거예요']] },
    { ko: '영화 볼 거야. 같이 볼래?', en: 'I’m going to watch a film. Want to come?', t: [['영화', 'film', '영화'], ['볼 거야', 'will watch', '봐요'], ['같이', 'together', '같이'], ['볼래', 'want to watch?', '봐요']] },
    { ko: '좋아! 몇 시?', en: 'Sure! What time?', t: [['좋아', 'good', '좋아요'], ['몇 시', 'what time', '몇']] },
    { ko: '세 시에 만나.', en: 'Let’s meet at three.', t: [['세 시', 'three o’clock', '세'], ['에', 'at', null], ['만나', 'meet', '만나요']] }] },
  { id: 'lost', title: 'Lost in town', color: '#3DBE5A', lines: [
    { ko: '저기요, 화장실 어디예요?', en: 'Excuse me, where’s the toilet?', t: [['저기요', 'excuse me', '저기요'], ['화장실', 'toilet', '화장실'], ['어디', 'where', '어디'], ['예요', 'is', null]] },
    { ko: '저기 편의점 옆에 있어요.', en: 'Over there, next to the convenience store.', t: [['저기', 'over there', '저기'], ['편의점', 'convenience store', '편의점'], ['옆', 'next to', '옆'], ['에', 'at', null], ['있어요', 'it is', '있어요']] },
    { ko: '감사합니다!', en: 'Thank you!', t: [['감사합니다', 'thank you (formal)', '감사합니다']] }] },
  { id: 'dontgo', title: 'Don’t go', color: '#F45FCB', lines: [
    { ko: '가지 마.', en: 'Don’t go.', t: [['가지 마', 'don’t go', '가지 마요']] },
    { ko: '미안해. 가야 돼.', en: 'I’m sorry. I have to go.', t: [['미안해', 'sorry', '미안해요'], ['가야 돼', 'have to go', '가요']] },
    { ko: '사랑해.', en: 'I love you.', t: [['사랑해', 'I love you', '사랑해요']] },
    { ko: '나도... 사랑해.', en: 'Me too… I love you.', t: [['나', 'I (casual)', '나'], ['도', 'also', null], ['사랑해', 'I love you', '사랑해요']] }] }
];

/* ================= Stroke order =================
   Each letter is a list of strokes, each stroke a list of points on a 100 x 100 grid, drawn in order. */
const circle = (cx, cy, r) => Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 2 - i / 24 * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const STROKES = {
  'ㄱ': [[[20, 18], [80, 18], [76, 86]]],
  'ㄴ': [[[24, 14], [24, 80], [84, 80]]],
  'ㄷ': [[[20, 20], [80, 20]], [[20, 20], [20, 80], [82, 80]]],
  'ㄹ': [[[20, 14], [78, 14], [78, 48]], [[22, 48], [78, 48]], [[22, 48], [22, 86], [82, 86]]],
  'ㅁ': [[[22, 20], [22, 82]], [[22, 20], [78, 20], [78, 82]], [[22, 82], [78, 82]]],
  'ㅂ': [[[25, 14], [25, 86]], [[75, 14], [75, 86]], [[25, 50], [75, 50]], [[25, 86], [75, 86]]],
  'ㅅ': [[[52, 14], [18, 86]], [[46, 46], [84, 86]]],
  'ㅇ': [circle(50, 50, 32)],
  'ㅈ': [[[18, 20], [82, 20], [22, 88]], [[50, 52], [84, 88]]],
  'ㅊ': [[[50, 4], [50, 16]], [[18, 26], [82, 26], [22, 90]], [[50, 58], [84, 90]]],
  'ㅋ': [[[20, 18], [78, 18], [72, 86]], [[22, 50], [76, 50]]],
  'ㅌ': [[[22, 16], [78, 16]], [[22, 48], [78, 48]], [[22, 16], [22, 84], [80, 84]]],
  'ㅍ': [[[14, 18], [86, 18]], [[35, 18], [35, 82]], [[65, 18], [65, 82]], [[10, 82], [90, 82]]],
  'ㅎ': [[[50, 4], [50, 16]], [[18, 26], [82, 26]], circle(50, 64, 22)],
  'ㅏ': [[[40, 6], [40, 94]], [[40, 50], [72, 50]]],
  'ㅑ': [[[40, 6], [40, 94]], [[40, 38], [70, 38]], [[40, 62], [70, 62]]],
  'ㅓ': [[[28, 50], [60, 50]], [[60, 6], [60, 94]]],
  'ㅕ': [[[28, 38], [60, 38]], [[28, 62], [60, 62]], [[60, 6], [60, 94]]],
  'ㅗ': [[[50, 30], [50, 62]], [[8, 62], [92, 62]]],
  'ㅛ': [[[38, 30], [38, 62]], [[62, 30], [62, 62]], [[8, 62], [92, 62]]],
  'ㅜ': [[[8, 38], [92, 38]], [[50, 38], [50, 74]]],
  'ㅠ': [[[8, 38], [92, 38]], [[38, 38], [38, 74]], [[62, 38], [62, 74]]],
  'ㅡ': [[[8, 50], [92, 50]]],
  'ㅣ': [[[50, 6], [50, 94]]],
  'ㅐ': [[[30, 6], [30, 94]], [[30, 50], [54, 50]], [[68, 6], [68, 94]]],
  'ㅔ': [[[24, 50], [46, 50]], [[46, 6], [46, 94]], [[70, 6], [70, 94]]]
};
/* Doubled consonants are two narrow copies side by side. */
[['ㄲ', 'ㄱ'], ['ㄸ', 'ㄷ'], ['ㅃ', 'ㅂ'], ['ㅆ', 'ㅅ'], ['ㅉ', 'ㅈ']].forEach(([two, one]) => {
  const squash = (st, dx) => st.map(([x, y]) => [dx + x * 0.46, y]);
  STROKES[two] = [...STROKES[one].map(st => squash(st, 2)), ...STROKES[one].map(st => squash(st, 52))];
});
