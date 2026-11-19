// Sanskrit verses shown on the realm, graha and time pages. The Devanagari and the IAST romanization
// follow the standard text of the Bhagavata Purana (Srimad Bhagavatam), the Bhagavad Gita and the Rig Veda.
// The English renderings are Lokdharshan's own, made from the Sanskrit; they stay close to the text and
// keep its names and numbers.

const vb = (ref) => `https://vedabase.io/en/library/sb/${ref.replace(/\./g, '/')}/`;

export const VERSES = [
  {
    id: 'sb-2.5.38', ref: 'Bhagavata Purana 2.5.38', url: vb('2.5.38'), for: ['bhur', 'bhuvar', 'svar', 'mahar'],
    dev: 'भूर्लोक: कल्पित: पद्भ्यां भुवर्लोकोऽस्य नाभित: ।\nहृदा स्वर्लोक उरसा महर्लोको महात्मन: ॥ ३८ ॥',
    iast: 'bhūrlokaḥ kalpitaḥ padbhyāṁ\nbhuvarloko ’sya nābhitaḥ\nhṛdā svarloka urasā\nmaharloko mahātmanaḥ',
    en: 'In the body of the Great Being, Bhurloka is pictured at his feet and Bhuvarloka at his navel; Svarloka at his heart, and Maharloka at his chest.',
    note: 'Brahma describes the worlds as the limbs of the universal form, the virat-purusha.',
  },
  {
    id: 'sb-2.5.39', ref: 'Bhagavata Purana 2.5.39', url: vb('2.5.39'), for: ['jana', 'tapa', 'satya'],
    dev: 'ग्रीवायां जनलोकोऽस्य तपोलोक: स्तनद्वयात् ।\nमूर्धभि: सत्यलोकस्तु ब्रह्मलोक: सनातन: ॥ ३९ ॥',
    iast: 'grīvāyāṁ janaloko ’sya\ntapolokaḥ stana-dvayāt\nmūrdhabhiḥ satyalokas tu\nbrahmalokaḥ sanātanaḥ',
    en: 'Janaloka is at his neck and Tapoloka at his two breasts. Satyaloka is at his heads, while Brahmaloka is eternal.',
    note: 'The last line sets the eternal Brahmaloka apart from Satyaloka, which ends with Brahma’s life.',
  },
  {
    id: 'sb-2.5.40', ref: 'Bhagavata Purana 2.5.40–41', url: 'https://vedabase.io/en/library/sb/2/5/40-41/', for: ['atala', 'patala'],
    dev: 'तत्कट्यां चातलं क्लृप्तमूरुभ्यां वितलं विभो: ।\nजानुभ्यां सुतलं शुद्धं जङ्घाभ्यां तु तलातलम् ॥ ४० ॥\nमहातलं तु गुल्फाभ्यां प्रपदाभ्यां रसातलम् ।\nपातालं पादतलत इति लोकमय: पुमान् ॥ ४१ ॥',
    iast: 'tat-kaṭyāṁ cātalaṁ kḷptam\nūrubhyāṁ vitalaṁ vibhoḥ\njānubhyāṁ sutalaṁ śuddhaṁ\njaṅghābhyāṁ tu talātalam\n\nmahātalaṁ tu gulphābhyāṁ\nprapadābhyāṁ rasātalam\npātālaṁ pāda-talata\niti lokamayaḥ pumān',
    en: 'Atala is placed at the Lord’s waist and Vitala at his thighs; pure Sutala at his knees and Talatala at his shanks; Mahatala at his ankles, Rasatala at the upper part of his feet, and Patala at their soles. So the Person is made of the worlds.',
  },
  {
    id: 'sb-5.16.7', ref: 'Bhagavata Purana 5.16.7', url: vb('5.16.7'), for: ['bhur', 'bhumandala'],
    dev: 'एषां मध्ये इलावृतं नामाभ्यन्तरवर्षं यस्य नाभ्यामवस्थित: सर्वत: सौवर्ण: कुलगिरिराजो मेरुर्द्वीपायामसमुन्नाह: कर्णिकाभूत: कुवलयकमलस्य मूर्धनि द्वात्रिंशत् सहस्रयोजनविततो मूले षोडशसहस्रं तावतान्तर्भूम्यां प्रविष्ट: ॥ ७ ॥',
    iast: 'eṣāṁ madhye ilāvṛtaṁ nāmābhyantara-varṣaṁ yasya nābhyām avasthitaḥ sarvataḥ sauvarṇaḥ kula-giri-rājo merur dvīpāyāma-samunnāhaḥ karṇikā-bhūtaḥ kuvalaya-kamalasya mūrdhani dvā-triṁśat sahasra-yojana-vitato mūle ṣoḍaśa-sahasraṁ tāvat āntar-bhūmyāṁ praviṣṭaḥ',
    en: 'In the middle of these lies the inner region called Ilavrita. At its navel stands Meru, king of mountains, golden on every side, as tall as the island is wide, like the seed-pod at the heart of the lotus of the earth. At its summit it is 32,000 yojanas across; at its foot 16,000; and as much again sinks below the ground.',
  },
  {
    id: 'sb-5.20.2', ref: 'Bhagavata Purana 5.20.2', url: vb('5.20.2'), for: ['bhumandala'],
    dev: 'जम्बूद्वीपोऽयं यावत्प्रमाणविस्तारस्तावता क्षारोदधिना परिवेष्टितो यथा मेरुर्जम्ब्वाख्येन लवणोदधिरपि ततो द्विगुणविशालेन प्लक्षाख्येन परिक्षिप्तो यथा परिखा बाह्योपवनेन । प्लक्षो जम्बूप्रमाणो द्वीपाख्याकरो हिरण्मय उत्थितो यत्राग्निरुपास्ते सप्तजिह्वस्तस्याधिपति: प्रियव्रतात्मज इध्मजिह्व: स्वं द्वीपं सप्तवर्षाणि विभज्य सप्तवर्षनामभ्य आत्मजेभ्य आकलय्य स्वयमात्मयोगेनोपरराम ॥ २ ॥',
    iast: 'jambūdvīpo ’yaṁ yāvat-pramāṇa-vistāras tāvatā kṣārodadhinā pariveṣṭito yathā merur jambv-ākhyena lavaṇodadhir api tato dvi-guṇa-viśālena plakṣākhyena parikṣipto yathā parikhā bāhyopavanena; plakṣo jambū-pramāṇo dvīpākhyākaro hiraṇmaya utthito yatrāgnir upāste sapta-jihvas tasyādhipatiḥ priyavratātmaja idhmajihvaḥ svaṁ dvīpaṁ sapta-varṣāṇi vibhajya sapta-varṣa-nāmabhya ātmajebhya ākalayya svayam ātma-yogenopararāma',
    en: 'This Jambudvipa is encircled by an ocean of salt water as wide as itself, just as Meru is encircled by Jambudvipa. The salt ocean in turn is encircled by Plakshadvipa, twice as broad, like a moat ringed by an outer garden. There a golden plaksha tree, as tall as the jambu tree, gives the island its name, and at its root the seven-tongued Fire is worshipped. Its ruler Idhmajihva, son of Priyavrata, divided it into seven regions for his seven sons and then withdrew into the yoga of the self.',
  },
  {
    id: 'sb-5.21.13', ref: 'Bhagavata Purana 5.21.13', url: vb('5.21.13'), for: ['surya'],
    dev: 'यस्यैकं चक्रं द्वादशारं षण्नेमि त्रिणाभि संवत्सरात्मकं समामनन्ति तस्याक्षो मेरोर्मूर्धनि कृतो मानसोत्तरे कृतेतरभागो यत्र प्रोतं रविरथचक्रं तैलयन्त्रचक्रवद् भ्रमन्मानसोत्तरगिरौ परिभ्रमति ॥ १३ ॥',
    iast: 'yasyaikaṁ cakraṁ dvādaśāraṁ ṣaṇ-nemi tri-ṇābhi saṁvatsarātmakaṁ samāmananti tasyākṣo meror mūrdhani kṛto mānasottare kṛtetara-bhāgo yatra protaṁ ravi-ratha-cakraṁ taila-yantra-cakravad bhraman mānasottara-girau paribhramati',
    en: 'The sages declare that the chariot has a single wheel, which is the year, with twelve spokes, six rims and three naves. One end of its axle rests on the summit of Meru and the other on Manasottara. Fixed to it, the wheel of the Sun’s chariot turns like the wheel of an oil press, circling along the Manasottara mountain.',
    note: 'Twelve spokes for the months, six rims for the seasons, three naves for the three four-month periods.',
  },
  {
    id: 'sb-5.22.8', ref: 'Bhagavata Purana 5.22.8', url: vb('5.22.8'), for: ['chandra'],
    dev: 'एवं चन्द्रमा अर्कगभस्तिभ्य उपरिष्टाल्लक्षयोजनत उपलभ्यमानोऽर्कस्य संवत्सरभुक्तिं पक्षाभ्यां मासभुक्तिं सपादर्क्षाभ्यां दिनेनैव पक्षभुक्तिमग्रचारी द्रुततरगमनो भुङ्क्ते ॥ ८ ॥',
    iast: 'evaṁ candramā arka-gabhastibhya upariṣṭāl lakṣa-yojanata upalabhyamāno ’rkasya saṁvatsara-bhuktiṁ pakṣābhyāṁ māsa-bhuktiṁ sapādarkṣābhyāṁ dinenaiva pakṣa-bhuktim agracārī drutatara-gamano bhuṅkte',
    en: 'The Moon is seen a hundred thousand yojanas above the rays of the Sun. Moving faster and ahead of it, the Moon covers in two fortnights what the Sun covers in a year, in two and a quarter days what the Sun covers in a month, and in a single day what the Sun covers in a fortnight.',
  },
  {
    id: 'sb-5.22.12', ref: 'Bhagavata Purana 5.22.12', url: vb('5.22.12'), for: ['shukra', 'nakshatra'],
    dev: 'तत उपरिष्टादुशना द्विलक्षयोजनत उपलभ्यते पुरत: पश्चात्सहैव वार्कस्य शैघ्र्यमान्द्यसाम्याभिर्गतिभिरर्कवच्चरति लोकानां नित्यदानुकूल एव प्रायेण वर्षयंश्चारेणानुमीयते स वृष्टिविष्टम्भग्रहोपशमन: ॥ १२ ॥',
    iast: 'tata upariṣṭād uśanā dvi-lakṣa-yojanata upalabhyate purataḥ paścāt sahaiva vārkasya śaighrya-māndya-sāmyābhir gatibhir arkavac carati lokānāṁ nityadānukūla eva prāyeṇa varṣayaṁś cāreṇānumīyate sa vṛṣṭi-viṣṭambha-grahopaśamanaḥ',
    en: 'Two hundred thousand yojanas above that, Ushanas (Shukra) is seen. Moving fast, slow or evenly, now ahead of the Sun, now behind, now beside it, he travels like the Sun. He is almost always kind to the worlds: by his course he is known to bring rain, and he calms the planets that hold it back.',
  },
  {
    id: 'sb-5.22.13', ref: 'Bhagavata Purana 5.22.13', url: vb('5.22.13'), for: ['budha'],
    dev: 'उशनसा बुधो व्याख्यातस्तत उपरिष्टाद्विलक्षयोजनतो बुध: सोमसुत उपलभ्यमान: प्रायेण शुभकृद्यदार्काद् व्यतिरिच्येत तदातिवाताभ्रप्रायानावृष्ट्यादिभयमाशंसते ॥ १३ ॥',
    iast: 'uśanasā budho vyākhyātas tata upariṣṭād dvi-lakṣa-yojanato budhaḥ soma-suta upalabhyamānaḥ prāyeṇa śubha-kṛd yadārkād vyatiricyeta tadātivātābhra-prāyānāvṛṣṭy-ādi-bhayam āśaṁsate',
    en: 'Budha is described like Ushanas. Two hundred thousand yojanas above him is seen Budha, son of Soma, who is mostly auspicious. But when he moves apart from the Sun he foretells fear: great winds, clouded skies, drought and the like.',
  },
  {
    id: 'sb-5.22.14', ref: 'Bhagavata Purana 5.22.14', url: vb('5.22.14'), for: ['mangala'],
    dev: 'अत ऊर्ध्वमङ्गारकोऽपि योजनलक्षद्वितय उपलभ्यमानस्त्रिभिस्त्रिभि: पक्षैरेकैकशो राशीन्द्वादशानुभुङ्क्ते यदि न वक्रेणाभिवर्तते प्रायेणाशुभग्रहोऽघशंस: ॥ १४ ॥',
    iast: 'ata ūrdhvam aṅgārako ’pi yojana-lakṣa-dvitaya upalabhyamānas tribhis tribhiḥ pakṣair ekaikaśo rāśīn dvādaśānubhuṅkte yadi na vakreṇābhivartate prāyeṇāśubha-graho ’gha-śaṁsaḥ',
    en: 'Above that, two hundred thousand yojanas higher, Angaraka is seen. Unless his course turns back, he passes through the twelve signs one by one, three fortnights in each. He is mostly an inauspicious graha who foretells misfortune.',
  },
  {
    id: 'sb-5.22.15', ref: 'Bhagavata Purana 5.22.15', url: vb('5.22.15'), for: ['brihaspati'],
    dev: 'तत उपरिष्टाद्विलक्षयोजनान्तरगता भगवान् बृहस्पतिरेकैकस्मिन् राशौ परिवत्सरं परिवत्सरं चरति यदि न वक्रः स्यात्प्रायेणानुकूलो ब्राह्मणकुलस्य ॥ १५ ॥',
    iast: 'tata upariṣṭād dvi-lakṣa-yojanāntara-gatā bhagavān bṛhaspatir ekaikasmin rāśau parivatsaraṁ parivatsaraṁ carati yadi na vakraḥ syāt prāyeṇānukūlo brāhmaṇa-kulasya',
    en: 'Two hundred thousand yojanas above that moves the revered Brihaspati, spending a parivatsara in each sign. Unless his course turns back, he is mostly favourable to the brahmanas.',
  },
  {
    id: 'sb-5.22.16', ref: 'Bhagavata Purana 5.22.16', url: vb('5.22.16'), for: ['shani'],
    dev: 'तत उपरिष्टाद्योजनलक्षद्वयात्प्रतीयमान: शनैश्चर एकैकस्मिन् राशौ त्रिंशन्मासान् विलम्बमान: सर्वानेवानुपर्येति तावद्भिरनुवत्सरै: प्रायेण हि सर्वेषामशान्तिकर: ॥ १६ ॥',
    iast: 'tata upariṣṭād yojana-lakṣa-dvayāt pratīyamānaḥ śanaiścara ekaikasmin rāśau triṁśan māsān vilambamānaḥ sarvān evānuparyeti tāvadbhir anuvatsaraiḥ prāyeṇa hi sarveṣām aśāntikaraḥ',
    en: 'Two hundred thousand yojanas above that, Shanaishchara is seen. Lingering thirty months in each sign, he passes through them all in as many anuvatsaras. He is mostly a disturber of everyone’s peace.',
  },
  {
    id: 'sb-5.22.17', ref: 'Bhagavata Purana 5.22.17', url: vb('5.22.17'), for: ['saptarishi'],
    dev: 'तत उत्तरस्मादृषय एकादशलक्षयोजनान्तर उपलभ्यन्ते य एव लोकानां शमनुभावयन्तो भगवतो विष्णोर्यत्परमं पदं प्रदक्षिणं प्रक्रमन्ति ॥ १७ ॥',
    iast: 'tata uttarasmād ṛṣaya ekādaśa-lakṣa-yojanāntara upalabhyante ya eva lokānāṁ śam anubhāvayanto bhagavato viṣṇor yat paramaṁ padaṁ pradakṣiṇaṁ prakramanti',
    en: 'Eleven hundred thousand yojanas beyond that, the Seven Sages are seen. Ever wishing peace for the worlds, they move around the supreme abode of the Lord Vishnu, keeping it on their right.',
  },
  {
    id: 'sb-5.23.1', ref: 'Bhagavata Purana 5.23.1', url: vb('5.23.1'), for: ['dhruva', 'dhruvaloka'],
    dev: 'श्रीशुक उवाच\nअथ तस्मात्परतस्त्रयोदशलक्षयोजनान्तरतो यत्तद्विष्णो: परमं पदमभिवदन्ति यत्र ह महाभागवतो ध्रुव औत्तानपादिरग्निनेन्द्रेण प्रजापतिना कश्यपेन धर्मेण च समकालयुग्भि: सबहुमानं दक्षिणत: क्रियमाण इदानीमपि कल्पजीविनामाजीव्य उपास्ते तस्येहानुभाव उपवर्णित: ॥ १ ॥',
    iast: 'śrī-śuka uvāca\natha tasmāt paratas trayodaśa-lakṣa-yojanāntarato yat tad viṣṇoḥ paramaṁ padam abhivadanti yatra ha mahā-bhāgavato dhruva auttānapādir agninendreṇa prajāpatinā kaśyapena dharmeṇa ca samakāla-yugbhiḥ sabahu-mānaṁ dakṣiṇataḥ kriyamāṇa idānīm api kalpa-jīvinām ājīvya upāste tasyehānubhāva upavarṇitaḥ',
    en: 'Shri Shuka said: Thirteen hundred thousand yojanas beyond them is the place called the supreme abode of Vishnu. There the great devotee Dhruva, son of Uttanapada, still lives as the support of all who live for a kalpa. Agni, Indra, Prajapati, Kashyapa and Dharma, all moving together, honour him and keep him on their right. His greatness has been told already.',
  },
  {
    id: 'sb-5.24.1', ref: 'Bhagavata Purana 5.24.1', url: vb('5.24.1'), for: ['rahu', 'bhuvar'],
    dev: 'श्रीशुक उवाच\nअधस्तात्सवितुर्योजनायुते स्वर्भानुर्नक्षत्रवच्चरतीत्येके योऽसावमरत्वं ग्रहत्वं चालभत भगवदनुकम्पया स्वयमसुरापसद: सैंहिकेयो ह्यतदर्हस्तस्य तात जन्म कर्माणि चोपरिष्टाद्वक्ष्याम: ॥ १ ॥',
    iast: 'śrī-śuka uvāca\nadhastāt savitur yojanāyute svarbhānur nakṣatravac caratīty eke yo ’sāv amaratvaṁ grahatvaṁ cālabhata bhagavad-anukampayā svayam asurāpasadaḥ saiṁhikeyo hy atad-arhas tasya tāta janma karmāṇi copariṣṭād vakṣyāmaḥ',
    en: 'Shri Shuka said: Some say that ten thousand yojanas below the Sun, Svarbhanu moves like a star. Though he, the son of Simhika, was the lowest of the asuras and unworthy of it, by the Lord’s compassion he gained immortality and the rank of a graha. My dear king, I will tell of his birth and deeds later.',
  },
  {
    id: 'sb-5.24.7', ref: 'Bhagavata Purana 5.24.7', url: vb('5.24.7'), for: ['atala', 'patala'],
    dev: 'उपवर्णितं भूमेर्यथासन्निवेशावस्थानमवनेरप्यधस्तात् सप्त भूविवरा एकैकशो योजनायुतान्तरेणायामविस्तारेणोपक्लृप्ता अतलं वितलं सुतलं तलातलं महातलं रसातलं पातालमिति ॥ ७ ॥',
    iast: 'upavarṇitaṁ bhūmer yathā-sanniveśāvasthānam avaner apy adhastāt sapta bhū-vivarā ekaikaśo yojanāyutāntareṇāyāma-vistāreṇopakḷptā atalaṁ vitalaṁ sutalaṁ talātalaṁ mahātalaṁ rasātalaṁ pātālam iti',
    en: 'The layout of the earth has been described. Beneath it lie seven hollows in the earth, each ten thousand yojanas below the last, and each as long and broad as the earth: Atala, Vitala, Sutala, Talatala, Mahatala, Rasatala and Patala.',
  },
  {
    id: 'sb-5.24.16', ref: 'Bhagavata Purana 5.24.16', url: vb('5.24.16'), for: ['atala'],
    dev: 'अथातले मयपुत्रोऽसुरो बलो निवसति येन ह वा इह सृष्टा: षण्णवतिर्माया: काश्चनाद्यापि मायाविनो धारयन्ति यस्य च जृम्भमाणस्य मुखतस्त्रय: स्त्रीगणा उदपद्यन्त स्वैरिण्य: कामिन्य: पुंश्चल्य इति या वै बिलायनं प्रविष्टं पुरुषं रसेन हाटकाख्येन साधयित्वा स्वविलासावलोकनानुरागस्मितसंलापोपगूहनादिभि: स्वैरं किल रमयन्ति यस्मिन्नुपयुक्ते पुरुष ईश्वरोऽहं सिद्धोऽहमित्ययुतमहागजबलमात्मानमभिमन्यमान: कत्थते मदान्ध इव ॥ १६ ॥',
    iast: 'athātale maya-putro ’suro balo nivasati yena ha vā iha sṛṣṭāḥ ṣaṇ-ṇavatir māyāḥ kāścanādyāpi māyāvino dhārayanti yasya ca jṛmbhamāṇasya mukhatas trayaḥ strī-gaṇā udapadyanta svairiṇyaḥ kāminyaḥ puṁścalya iti yā vai bilāyanaṁ praviṣṭaṁ puruṣaṁ rasena hāṭakākhyena sādhayitvā sva-vilāsāvalokanānurāga-smita-saṁlāpopagūhanādibhiḥ svairaṁ kila ramayanti yasminn upayukte puruṣa īśvaro ’haṁ siddho ’ham ity ayuta-mahā-gaja-balam ātmānam abhimanyamānaḥ katthate madāndha iva',
    en: 'In Atala lives the asura Bala, son of Maya, who created ninety-six kinds of illusion; some magicians still use them today. When he yawned, three companies of women came from his mouth, the svairinis, the kaminis and the pumshchalis. With a drink called hataka they win over any man who enters that underground world and keep him entertained. Under its spell he boasts like one blind with pride, "I am a lord, I am perfected," and imagines himself as strong as ten thousand great elephants.',
  },
  {
    id: 'sb-5.24.17', ref: 'Bhagavata Purana 5.24.17', url: vb('5.24.17'), for: ['vitala'],
    dev: 'ततोऽधस्ताद्वितले हरो भगवान् हाटकेश्वर: स्वपार्षदभूतगणावृत: प्रजापतिसर्गोपबृंहणाय भवो भवान्या सह मिथुनीभूत आस्ते यत: प्रवृत्ता सरित्प्रवरा हाटकी नाम भवयोर्वीर्येण यत्र चित्रभानुर्मातरिश्वना समिध्यमान ओजसा पिबति तन्निष्ठ्यूतं हाटकाख्यं सुवर्णं भूषणेनासुरेन्द्रावरोधेषु पुरुषा: सह पुरुषीभिर्धारयन्ति ॥ १७ ॥',
    iast: 'tato ’dhastād vitale haro bhagavān hāṭakeśvaraḥ sva-pārṣada-bhūta-gaṇāvṛtaḥ prajāpati-sargopabṛṁhaṇāya bhavo bhavānyā saha mithunī-bhūta āste yataḥ pravṛttā sarit-pravarā hāṭakī nāma bhavayor vīryeṇa yatra citrabhānur mātariśvanā samidhyamāna ojasā pibati tan niṣṭhyūtaṁ hāṭakākhyaṁ suvarṇaṁ bhūṣaṇenāsurendrāvarodheṣu puruṣāḥ saha puruṣībhir dhārayanti',
    en: 'Below that, in Vitala, the Lord Hara, Hatakeshvara, dwells with Bhavani, surrounded by his own attendants the bhuta-ganas, to increase the creation of Prajapati. From their union flows the Hataki, best of rivers. Fire, kindled by the wind, drinks it with force and casts it out as the gold called hataka, which the men and women in the palaces of the asura kings wear as ornaments.',
  },
  {
    id: 'sb-5.24.18', ref: 'Bhagavata Purana 5.24.18', url: vb('5.24.18'), for: ['sutala'],
    dev: 'ततोऽधस्तात्सुतले उदारश्रवा: पुण्यश्लोको विरोचनात्मजो बलिर्भगवता महेन्द्रस्य प्रियं चिकीर्षमाणेनादितेर्लब्धकायो भूत्वा वटुवामनरूपेण पराक्षिप्तलोकत्रयो भगवदनुकम्पयैव पुन: प्रवेशित इन्द्रादिष्वविद्यमानया सुसमृद्धया श्रियाभिजुष्ट: स्वधर्मेणाराधयंस्तमेव भगवन्तमाराधनीयमपगतसाध्वस आस्तेऽधुनापि ॥ १८ ॥',
    iast: 'tato ’dhastāt sutale udāra-śravāḥ puṇya-śloko virocanātmajo balir bhagavatā mahendrasya priyaṁ cikīrṣamāṇenāditer labdha-kāyo bhūtvā vaṭu-vāmana-rūpeṇa parākṣipta-loka-trayo bhagavad-anukampayaiva punaḥ praveśita indrādiṣv avidyamānayā susamṛddhayā śriyābhijuṣṭaḥ sva-dharmeṇārādhayaṁs tam eva bhagavantam ārādhanīyam apagata-sādhvasa āste ’dhunāpi',
    en: 'Below that, in Sutala, lives Bali, son of Virochana, famed for his generosity and of holy renown. Wishing to please great Indra, the Lord took birth from Aditi as the boy Vamana and took the three worlds from Bali. Then, out of the Lord’s own compassion, Bali was placed here, blessed with a wealth that even Indra does not have. Free of fear, he lives here still, worshipping that same Lord through his own dharma.',
  },
  {
    id: 'sb-5.24.28', ref: 'Bhagavata Purana 5.24.28', url: vb('5.24.28'), for: ['talatala'],
    dev: 'ततोऽधस्तात्तलातले मयो नाम दानवेन्द्रस्त्रिपुराधिपतिर्भगवता पुरारिणा त्रिलोकीशं चिकीर्षुणा निर्दग्धस्वपुरत्रयस्तत्प्रसादाल्लब्धपदो मायाविनामाचार्यो महादेवेन परिरक्षितो विगतसुदर्शनभयो महीयते ॥ २८ ॥',
    iast: 'tato ’dhastāt talātale mayo nāma dānavendras tri-purādhipatir bhagavatā purāriṇā tri-lokī-śaṁ cikīrṣuṇā nirdagdha-sva-pura-trayas tat-prasādāl labdha-pado māyāvinām ācāryo mahādevena parirakṣito vigata-sudarśana-bhayo mahīyate',
    en: 'Below that, in Talatala, is Maya, king of the Danavas and lord of the three cities. The Lord Purari, wishing peace for the three worlds, burned his three cities, but by that same Lord’s grace Maya received this realm. Teacher of all masters of illusion and protected by Mahadeva, he no longer fears the Sudarshana and is honoured there.',
  },
  {
    id: 'sb-5.24.29', ref: 'Bhagavata Purana 5.24.29', url: vb('5.24.29'), for: ['mahatala'],
    dev: 'ततोऽधस्तान्महातले काद्रवेयाणां सर्पाणां नैकशिरसां क्रोधवशो नाम गण: कुहकतक्षककालियसुषेणादिप्रधाना महाभोगवन्त: पतत्त्रिराजाधिपते: पुरुषवाहादनवरतमुद्विजमाना: स्वकलत्रापत्यसुहृत्कुटुम्बसङ्गेन क्वचित्प्रमत्ता विहरन्ति ॥ २९ ॥',
    iast: 'tato ’dhastān mahātale kādraveyāṇāṁ sarpāṇāṁ naika-śirasāṁ krodhavaśo nāma gaṇaḥ kuhaka-takṣaka-kāliya-suṣeṇādi-pradhānā mahā-bhogavantaḥ patattri-rājādhipateḥ puruṣa-vāhād anavaratam udvijamānāḥ sva-kalatrāpatya-suhṛt-kuṭumba-saṅgena kvacit pramattā viharanti',
    en: 'Below that, in Mahatala, lives the clan called Krodhavasha, many-headed serpents born of Kadru, led by Kuhaka, Takshaka, Kaliya, Sushena and others. Their coils are vast. Ever in dread of the king of birds, the carrier of the Supreme Person, they sometimes still forget their fear in the company of their wives, children, friends and families.',
  },
  {
    id: 'sb-5.24.30', ref: 'Bhagavata Purana 5.24.30', url: vb('5.24.30'), for: ['rasatala'],
    dev: 'ततोऽधस्ताद्रसातले दैतेया दानवा: पणयो नाम निवातकवचा: कालेया हिरण्यपुरवासिन इति विबुधप्रत्यनीका उत्पत्त्या महौजसो महासाहसिनो भगवत: सकललोकानुभावस्य हरेरेव तेजसा प्रतिहतबलावलेपा बिलेशया इव वसन्ति ये वै सरमयेन्द्रदूत्या वाग्भिर्मन्त्रवर्णाभिरिन्द्राद्बिभ्यति ॥ ३० ॥',
    iast: 'tato ’dhastād rasātale daiteyā dānavāḥ paṇayo nāma nivāta-kavacāḥ kāleyā hiraṇya-puravāsina iti vibudha-pratyanīkā utpattyā mahaujaso mahā-sāhasino bhagavataḥ sakala-lokānubhāvasya harer eva tejasā pratihata-balāvalepā bileśayā iva vasanti ye vai saramayendra-dūtyā vāgbhir mantra-varṇābhir indrād bibhyati',
    en: 'Below that, in Rasatala, live the Daityas and Danavas called the Panis, the Nivata-kavachas, the Kaleyas and the dwellers of Hiranyapura, enemies of the devas by birth, mighty and daring. Their pride in their strength has been broken by the radiance of Hari, whose power fills all the worlds, and they live like snakes in burrows. They fear Indra because of the mantra-like words of Sarama, Indra’s messenger.',
  },
  {
    id: 'sb-5.24.31', ref: 'Bhagavata Purana 5.24.31', url: vb('5.24.31'), for: ['patala'],
    dev: 'ततोऽधस्तात्पाताले नागलोकपतयो वासुकिप्रमुखा: शङ्खकुलिकमहाशङ्खश्वेतधनञ्जयधृतराष्ट्रशङ्खचूडकम्बलाश्वतरदेवदत्तादयो महाभोगिनो महामर्षा निवसन्ति येषामु ह वै पञ्चसप्तदशशतसहस्रशीर्षाणां फणासु विरचिता महामणयो रोचिष्णव: पातालविवरतिमिरनिकरं स्वरोचिषा विधमन्ति ॥ ३१ ॥',
    iast: 'tato ’dhastāt pātāle nāga-loka-patayo vāsuki-pramukhāḥ śaṅkha-kulika-mahāśaṅkha-śveta-dhanañjaya-dhṛtarāṣṭra-śaṅkhacūḍa-kambalāśvatara-devadattādayo mahā-bhogino mahāmarṣā nivasanti yeṣām u ha vai pañca-sapta-daśa-śata-sahasra-śīrṣāṇāṁ phaṇāsu viracitā mahā-maṇayo rociṣṇavaḥ pātāla-vivara-timira-nikaraṁ sva-rociṣā vidhamanti',
    en: 'Below that, in Patala, live the lords of the Naga world, led by Vasuki: Shankha, Kulika, Mahashankha, Shveta, Dhananjaya, Dhritarashtra, Shankhachuda, Kambala, Ashvatara, Devadatta and others, great-coiled and quick to anger. Some have five heads, some seven, ten, a hundred or a thousand, and the great jewels set on their hoods shine so brightly that their light scatters all the darkness of Patala’s caverns.',
  },
  {
    id: 'sb-5.25.1', ref: 'Bhagavata Purana 5.25.1', url: vb('5.25.1'), for: ['ananta'],
    dev: 'श्रीशुक उवाच\nतस्य मूलदेशे त्रिंशद्योजनसहस्रान्तर आस्ते या वै कला भगवतस्तामसी समाख्यातानन्त इति सात्वतीया द्रष्टृदृश्ययो: सङ्कर्षणमहमित्यभिमानलक्षणं यं सङ्कर्षणमित्याचक्षते ॥ १ ॥',
    iast: 'śrī-śuka uvāca\ntasya mūla-deśe triṁśad-yojana-sahasrāntara āste yā vai kalā bhagavatas tāmasī samākhyātānanta iti sātvatīyā draṣṭṛ-dṛśyayoḥ saṅkarṣaṇam aham ity abhimāna-lakṣaṇaṁ yaṁ saṅkarṣaṇam ity ācakṣate',
    en: 'Shri Shuka said: Thirty thousand yojanas below its base dwells a portion of the Lord, associated with tamas, whom the devotees call Ananta. Because he draws together the seer and the seen in the sense of "I", which is the mark of ego, he is called Sankarshana.',
  },
  {
    id: 'sb-5.26.5', ref: 'Bhagavata Purana 5.26.5', url: vb('5.26.5'), for: ['pitriloka'],
    dev: 'ऋषिरुवाच\nअन्तराल एव त्रिजगत्यास्तु दिशि दक्षिणस्यामधस्ताद्भूमेरुपरिष्टाच्च जलाद्यस्यामग्निष्वात्तादय: पितृगणा दिशि स्वानां गोत्राणां परमेण समाधिना सत्या एवाशिष आशासाना निवसन्ति ॥ ५ ॥',
    iast: 'ṛṣir uvāca\nantarāla eva tri-jagatyās tu diśi dakṣiṇasyām adhastād bhūmer upariṣṭāc ca jalād yasyām agniṣvāttādayaḥ pitṛ-gaṇā diśi svānāṁ gotrāṇāṁ parameṇa samādhinā satyā evāśiṣa āśāsānā nivasanti',
    en: 'The sage said: They lie within the three worlds themselves, in the southern direction, below the earth and above the waters. In that same direction live the pitris led by the Agnishvattas, who in deep meditation wish only true blessings for their own descendants.',
  },
  {
    id: 'bg-8.17', ref: 'Bhagavad Gita 8.17', url: 'https://vedabase.io/en/library/bg/8/17/', for: ['kala', 'satya'],
    dev: 'सहस्रयुगपर्यन्तमहर्यद्ब्रह्मणो विदुः ।\nरात्रिं युगसहस्रान्तां तेऽहोरात्रविदो जनाः ॥ १७ ॥',
    iast: 'sahasra-yuga-paryantam\nahar yad brahmaṇo viduḥ\nrātriṁ yuga-sahasrāntāṁ\nte ’ho-rātra-vido janāḥ',
    en: 'Those who know that a day of Brahma lasts a thousand yugas, and that his night ends only after a thousand yugas, truly know day and night.',
  },
  {
    id: 'rv-10.121.1', ref: 'Rig Veda 10.121.1', url: 'https://sacred-texts.com/hin/rigveda/rv10121.htm', for: ['garbhodaka', 'about'],
    dev: 'हिरण्यगर्भः समवर्तताग्रे भूतस्य जातः पतिरेक आसीत् ।\nस दाधार पृथिवीं द्यामुतेमां कस्मै देवाय हविषा विधेम ॥',
    iast: 'hiraṇyagarbhaḥ sam avartatāgre\nbhūtasya jātaḥ patir eka āsīt\nsa dādhāra pṛthivīṁ dyām utemāṁ\nkasmai devāya haviṣā vidhema',
    en: 'In the beginning arose the Golden Womb. Once born, he was the one lord of all that is. He upheld the earth and this sky. To which god shall we offer our worship?',
    note: 'The Hiranyagarbha hymn, the Vedic root of the golden cosmic egg.',
  },
];

export const versesFor = (key) => VERSES.filter((v) => v.for.includes(key));
