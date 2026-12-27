// Explanations use the current occurrence, never the saved vocabulary card.
const fiqhExamples={
 'اللَّهُ رَبِّي.':['اللَّهُ is the topic (مبتدأ). Its final ḍamma marks the nominative.','رَبِّي is the predicate (خبر). The ي means “my”. The nominative ending is not audible before this suffix.'],
 'اللَّهُ وَاحِدٌ.':['اللَّهُ is the definite topic. Arabic needs no present-tense “is” here.','وَاحِدٌ is the predicate, telling us something about اللَّهُ. Its -un marks the nominative.'],
 'هُوَ رَبِّي وَرَبُّكَ.':['هُوَ is an independent pronoun serving as the topic.','رَبِّي supplies the predicate. The attached ي identifies the speaker as possessor.','وَ joins رَبُّكَ to رَبِّي. Both are predicates. The كَ means “your”.'],
 'لَا شَرِيكَ لَهُ.':['لَا negates the entire category (لا النافية للجنس). It rules out any partner.','شَرِيكَ is the noun of لَا. This singular form ends in fatḥa without tanwīn.','لِـ with the pronoun ـهُ forms لَهُ. This prepositional phrase supplies the predicate of لَا.'],
 'مَنْ خَلَقَ السَّمَاءَ؟':['مَنْ asks who performed the action. The following verbal clause tells us what is being asked.','خَلَقَ is a past verb. Its understood subject refers back to مَنْ.','السَّمَاءَ is the direct object of خَلَقَ. Its final fatḥa marks the accusative.'],
 'خَلَقَ اللَّهُ السَّمَاءَ وَالْأَرْضَ.':['The verb comes first. Read on to find its subject and two coordinated objects.','اللَّهُ is the subject (فاعل) of خَلَقَ. The final ḍamma identifies the doer.','السَّمَاءَ is the direct object of خَلَقَ. Its accusative ending contrasts with اللَّهُ.','وَ joins الْأَرْضَ to السَّمَاءَ, so both objects take the accusative.'],
 'هُوَ خَالِقُ كُلِّ شَيْءٍ.':['هُوَ is the topic. The following three words together describe Him.','خَالِقُ is the predicate and begins an iḍāfa. It has a ḍamma without tanwīn.','كُلِّ is genitive after خَالِقُ and itself governs شَيْءٍ. This links two iḍāfas.','شَيْءٍ closes the chain. It is genitive after كُلِّ, with the ending -in.'],
 'نَعْبُدُ اللَّهَ وَحْدَهُ.':['The prefix نَـ marks the subject “we”. No separate pronoun is needed.','اللَّهَ is the direct object of نَعْبُدُ. Compare the nominative اللَّهُ in خَلَقَ اللَّهُ.','وَحْدَهُ means “alone”. It is an accusative expression of state (حال) referring to اللَّهَ.']
}
const fiqhHints=[
 'Compare رَبِّي and رَبُّكَ. The suffix changes who is speaking or addressed.',
 'After قَالَ or قُلْتُ, the quoted question or answer forms a clause of its own.',
 'In خَلَقَ اللَّهُ السَّمَاءَ the subject ends in -u and the object ends in -a.',
 'In لَا نَعْبُدُ the negation leaves the verb indicative. Compare لَا شَرِيكَ, where لَا governs a noun.',
 'In وَالْقَمَرُ فِي السَّمَاءِ the clause after وَ describes the scene while the speaker got up.',
 'In اغْفِرْ لِي the imperative expresses a request. لِي identifies who asks to be forgiven.',
 'مَا فِي قَلْبِي means “what is in my heart”. This entire expression is the object of يَعْلَمُ.',
 'In الْعَلِيمُ بِمَا فِي الْقُلُوبِ the attached بِـ introduces what is known.',
 'يَسْمَعُ قِرَاءَتِي describes what the father was doing as he sat down.',
 'The suffix ـهُ in أَنْزَلَهُ refers back to الْقُرْآنَ in the question.',
 'In عَلَى رُسُلِهِ the preposition governs رُسُلِ and the suffix ـهِ means “His”.',
 'In وَإِنْ كُنَّا لَا نَرَاهُمْ the whole clause means “even though we do not see them”.',
 'In لَمْ يُرِدْ أَنْ يَرَاهُ, لَمْ governs the jussive and أَنْ introduces a subjunctive verb.',
 'The dual رَجُلَانِ follows the singular verb يُعْطِي. The dual suffix in عَمَلُهُمَا refers to both men.',
 'In قَادِرٌ عَلَى أَنْ يُحْيِيَهُمْ, the clause after عَلَى expresses what He is able to do.',
 'In مَنْ عَمِلَ خَيْرًا رَآهُ, the first verb sets a condition and the second gives its result.',
 'فَلَمَّا introduces the time clause. رَدَّ starts the account of what happened then.',
 'In إِذَا أَذْنَبَ … فَإِنَّهُ, the فَـ introduces the response to the condition.',
 'بَيْنَ links the two alternatives أَنْ يَصْدُقَ and أَنْ يَكْذِبَ.',
 'The بِـ in بِاللَّهِ also governs the coordinated nouns وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ.',
 'In إِنَّ فِي الْبَيْتِ كِتَابًا, the location comes first. كِتَابًا is the delayed accusative noun of إِنَّ.',
 'In الْعِلْمُ صِفَةٌ the first noun is the topic and the second is its predicate.',
 'لَمْ يَزَلْ عَالِمًا expresses continuity. عَالِمًا is the accusative predicate of يَزَلْ.',
 'In مَا يَجِبُ عَلَى الْمُؤْمِنِ أَنْ يُقِرَّ بِهِ the final pronoun ـهِ refers back to مَا.'
]
function syntaxPart(p){
 if(p.info?.length&&p.info.every(a=>a?.reviewed))return p.info
 const words=tokensOf(p.a),info=p.info||[]
 const breaks=p.a.split(tokenPattern)
 const nominal=t=>/^(noun|noun_prop|adj|N|PN|ADJ)$/.test(t)
 const rows=words.map((w,i)=>{
  const a=info[i]||{},pos=(a.pos||'').split(' + '),f=a.features||{}
  const codes=typeof f==='string'?f.split(' · '):[]
  const noun=pos.some(nominal),verb=pos.includes('verb')||pos.includes('V')
  const prep=pos.includes('P')||pos.includes('prep')||/_prep$/.test(f.prc1||'')
  const proper=pos.includes('noun_prop')||pos.includes('PN')
  const attached=f.enc0&& !['na','0'].includes(f.enc0)
  const ending=noun&&!attached&&w.match(/([ًٌٍَُِ])ا?$/u)?.[1]
  const cas=({NOM:'n',GEN:'g',ACC:'a'})[codes.find(t=>['GEN','ACC','NOM'].includes(t))]||
    (noun&&['n','a','g'].includes(f.cas)?f.cas:null)
  const features=typeof f==='string'?f:{...f}
  if(typeof features!=='string'){
   if(proper)features.stt='d'
   if(!noun&&features.stt==='i')delete features.stt
   if(noun&&!cas&&ending&&(norm(w).endsWith('الله')||/[ًٌٍ]/.test(ending)||f.prc0==='Al_det'))
    features.cas=({'ٌ':'n','ُ':'n','ٍ':'g','ِ':'g','ً':'a','َ':'a'})[ending]
  }
  return {w,a,pos,f:features,noun,verb,prep,proper,attached,cas:cas||features.cas,codes}
 })
 return rows.map(({w,a,pos,f,noun,verb,prep,proper,attached,cas,codes},i)=>{
  const prev=/[.؟!؛،:\n]/.test(breaks[i])?null:rows[i-1]
  const next=/[.؟!؛،:\n]/.test(breaks[i+1])?null:rows[i+1]
  const notes=[]
  const example=a.grammar||a.personal?'':fiqhExamples[p.a]?.[i]||(!a.pos&&!a.personal?gapNotes[w.normalize('NFC')]:'')
  if(example)notes.push(example)
  else if(!a.grammar){
   if(prep&&noun)notes.push('The preposition attached to '+w+' governs the noun within the same word.')
   else if(prev?.prep&&!prev.noun&&!prev.attached&&!prev.pos.includes('PRON')&&noun&&cas==='g')
    notes.push(prev.w+' governs '+w+' in the genitive. Read '+prev.w+' '+w+' as a prepositional phrase.')
   else if(noun&&cas==='g'&&prev?.f.stt==='c'&&!prev.attached)
    notes.push('In '+prev.w+' '+w+', '+w+' completes the iḍāfa and takes the genitive.')
   else if(noun&&f.stt==='c'&&!attached&&next?.cas==='g'&&next.noun)
    notes.push(w+' begins an iḍāfa with '+next.w+'. The first noun has no tanwīn.')
   else if(noun&&prev?.verb&&cas==='n'&&prev.f.vox==='a'&&prev.f.per==='3'&&!['كان','يكون','ليس','اصبح','صار'].includes(norm(prev.w)))
    notes.push(w+' is a likely subject of '+prev.w+'. Its nominative case supports that reading.')
   else if(noun&&cas==='a'&&prev?.pos.includes('part_inna'))
    notes.push(w+' is the accusative noun governed by '+prev.w+'.')
   else if(noun&&cas==='a'&&prev?.verb&&prev.f.vox==='a'&&!['كان','يكون','ليس','اصبح','صار'].includes(norm(prev.w)))
    notes.push('After '+prev.w+', check whether '+w+' answers “whom?” or “what?”. That would make it a direct object.')
   if(verb&&!a.personal){
    const imp=f.asp==='i'||codes.includes('IMPF')
    if(imp&&(codes.includes('JUS')||f.mod==='j'||/^(وَ|فَ)?لَمْ$/.test(prev?.w||'')))notes.push('Jussive (مجزوم)'+(prev?.w.endsWith('لَمْ')?' after '+prev.w+' negates a past action.':'.'))
    else if(imp&&(codes.includes('SUBJ')||f.mod==='s'||/^(أَنْ|لَنْ)$/.test(prev?.w||'')))notes.push('Subjunctive (منصوب)'+(['أَنْ','لَنْ'].includes(prev?.w)?' after '+prev.w+'.':'.'))
    if(f.per==='1')notes.push('The verb itself expresses the subject “'+(f.num==='p'?'we':'I')+'”.')
    if(f.asp==='c'||codes.includes('IMPV'))notes.push('The addressee is the understood subject of this command or request.')
   }
   if(attached)notes.push(verb?'The attached pronoun is an object of '+w+'.':noun?'The attached pronoun completes the possessive construction in '+w+'.':prep?'The attached pronoun is governed by the preposition.':'An attached pronoun is part of this word.')
   if(pos.includes('pron_dem')||pos.includes('DEM'))notes.push('This demonstrative points to a person or thing in the passage.')
   if(pos.includes('pron_interrog'))notes.push('This interrogative introduces a question.')
   if(pos.includes('pron_rel')||pos.includes('REL'))notes.push('Read the following clause with this relative pronoun to identify its referent.')
   if(pos.includes('conj')||pos.includes('CONJ')||/_conj$/.test(f.prc2||''))notes.push('The conjunction links this expression to what precedes it.')
   if(prep&&!noun&&!attached&&!pos.includes('PRON')&&next?.cas==='g')notes.push(w+' places '+next.w+' in the genitive.')
  }
  if(!a.grammar&&!notes.length){
   const role=pos.find(t=>Object.hasOwn(roleNotes,t))
   if(role)notes.push(roleNotes[role])
  }
  return {...a,...(!a.pos&&example?{source:'Editorial grammar note'}:{}),features:f,syntax:notes.join(' ')}
 })
}

// Editorial notes for token boundaries or spellings missing from the source
// analyzers. Keep these separate from corpus tags and vocabulary identities.
const gapNotes={}
function noteForms(forms,note){
 for(const form of forms.split(' '))gapNotes[form.normalize('NFC')]=note
}
noteForms('بَعْدَ','An accusative expression of time. The following مَا and clause specify what this comes after.')
noteForms('مَا','Read بَعْدَ مَا with the following clause as a single expression of time, “after …”.')
noteForms('هَا','An attention particle introducing the pronoun أَنتُمْ. It has no case ending.')
noteForms('أَنتُمْ','An independent second-person masculine plural pronoun. Here it is the topic after هَا.')
noteForms('آمَنَّا','A past verb. The ending ـنَا is the first-person plural subject, “we believed”.')
noteForms('يَا','A vocative particle introducing the person addressed.')
noteForms('ابْنَ','The noun addressed after يَا. Its fatḥa marks the accusative because it begins an iḍāfa.')
noteForms('أُمَّ','This completes ابْنَ أُمَّ, “son of my mother”. The possessive ي is omitted in this form of address.')
noteForms('إِسْرَائِيلَ','A proper name in the genitive after بَنِي. As a diptote it has a fatḥa here.')
noteForms('آتَانِيَ','A past verb with an attached first-person object, “gave me”. The following اللَّهُ is the subject.')
noteForms('إِلْ يَاسِينَ','Read إِلْ يَاسِينَ together as the expression governed by عَلَىٰ. The printed word boundary differs from the corpus.')
noteForms('بُرَآءُ','A plural predicate of إِنَّ in إِنَّا بُرَآءُ. Its ḍamma marks the nominative.')
noteForms('وَأَن','The conjunction وَ connects this clause to what precedes. أَنْ introduces the following conditional construction.')
noteForms('لَّوِ','A conditional particle. The final kasra allows a smooth connection to the next word in recitation.')
noteForms('ءامنتُ','First-person singular past verb. The suffix ـتُ is the speaker, “I believed”.')
noteForms('ءامنَ وءامنَ','Third-person masculine singular past verb, “he believed”. The spelling ءا corresponds to آ.')
noteForms('فالتخليقُ والترزيقُ والتخليقُ','A coordinated or introductory verbal noun. The final ḍamma marks the nominative.')
noteForms('بتخليقِهِ','بِـ governs the verbal noun تَخْلِيقِ in the genitive. The attached ـهِ means “His”.')
noteForms('والقرءانُ','وَ introduces a nominal clause. الْقُرْآنُ is its nominative topic.')
noteForms('بالقرءانِ','The attached بِـ puts الْقُرْآنِ in the genitive.')
noteForms('القرءانِ','A definite noun in the genitive, marked by final kasra. The spelling ءا corresponds to آ.')
noteForms('تكليماً','An accusative verbal noun reinforcing the verb from the same root (مفعول مطلق).')
noteForms('ءادمَ يأجوجَ ومأجوجَ','A proper name with a fatḥa. These names are diptotes, so fatḥa alone cannot distinguish accusative from genitive.')
noteForms('والطاعاتُ','وَ connects a definite sound feminine plural. Its ḍamma marks the nominative.')
noteForms('منزّهونَ متفاضلونَ','A nominative masculine plural predicate. The ending ـونَ marks the plural and nominative together.')
noteForms('ءالهِ','آلِ is a noun meaning “family”. It is genitive here and ـهِ means “his”.')
noteForms('الكوثري','A family name in the editorial phrase نُسْخَةِ الْكَوْثَرِيِّ. It completes the iḍāfa.')
noteForms('ءاياتٍ','A sound feminine plural. Its -in ending can mark either accusative or genitive.')
noteForms('وءاياتُ','The conjunction وَ introduces the plural noun آيَاتُ. Its ḍamma marks the nominative.')
noteForms('ءايةِ','A singular feminine noun in the genitive. Here ءا represents آ.')
noteForms('ورازقاً','وَ joins an accusative active participle, “providing”, to the preceding description.')
noteForms('متفضلٌ','An indefinite nominative active participle. The ending -un marks the nominative.')
noteForms('ينقُصُ','An indicative imperfect verb. لَا negates it without changing its mood.')
noteForms('وَالمؤمنونَ','وَ introduces a new clause. الْمُؤْمِنُونَ is its topic, a nominative masculine plural.')
noteForms('حَفْصٍ بَرْدِزبَه الْجُعْفِيُّ جُنَادَةَ الْبَدْرِيِّ الْأَشْعَرِيِّ الْغِفَارِيِّ الْعِرْبَاضِ الْخُشَنِيِّ الدَّارَقُطْنِيّ السَّاعِدِيّ الْخُدْرِيّ الْبَيْهَقِيّ الْعَاصِ','Part of a personal name or attribution in the transmission. Read the name together with the preceding title or name.')
noteForms('مُحَمَّدًا','A proper name in the accusative. Tanwīn here does not make the name indefinite.')
noteForms('الشَّاءِ','A definite collective noun for sheep. Its final kasra marks the genitive.')
noteForms('أَتَدْرِي','Interrogative أَ precedes the second-person imperfect verb تَدْرِي, “do you know?”')
noteForms('وَإِيتَاءِ','وَ joins a verbal noun in the genitive to the preceding expression.')
noteForms('الْمَصْدُوقُ','A definite passive participle with a nominative ending. It describes the person just mentioned.')
noteForms('فَوَاَللَّهِ','فَـ connects the clause. وَ is the oath particle and governs اللَّهِ in the genitive.')
noteForms('مُشْتَبِهَاتٌ','An indefinite sound feminine plural in the nominative, referring to doubtful matters.')
noteForms('وَرَيْحَانَتِهِ','وَ joins a genitive noun. The attached pronoun ـهِ indicates possession.')
noteForms('وَالتَّارِكُ','وَ joins a definite active participle. Its final ḍamma marks the nominative.')
noteForms('أَوْصِنِي','An imperative addressed to one person. ـنِي marks the speaker as object, “advise me”.')
noteForms('تَسْتَحِ','A second-person imperfect in the jussive after لَمْ. The final weak letter drops.')
noteForms('اسْتَقِمْ','A singular imperative with an understood subject أَنْتَ. Its final consonant has sukūn.')
noteForms('الْمَكْتُوبَاتِ','A definite feminine plural passive participle referring to obligatory prayers. The -i ending also marks the accusative in this plural.')
noteForms('أَزِدْ','First-person singular imperfect in the jussive. The middle weak vowel is shortened.')
noteForms('أَأَدْخُلُ','The first hamza asks a question. The second marks the first-person imperfect, “shall I enter?”')
noteForms('تَظَالَمُوا تَنَاجَشُوا','A plural verb after prohibitive لَا. Dropping the final ن marks the jussive. The و is the subject.')
noteForms('فَاسْتَكْسُونِي','فَـ introduces a plural imperative. The و identifies the addressees and ـنِي identifies the speaker as object.')
noteForms('الدُّثُورِ','A definite plural noun in the genitive, referring to abundant wealth.')
noteForms('أَوَلَيْسَ','Interrogative أَ and connective وَ precede لَيْسَ to form a negative question.')
noteForms('تَحْمِيدَةٍ','An indefinite noun referring to one act of praise. The -in ending marks genitive.')
noteForms('فَأَوْصِنَا','فَـ introduces the request. The imperative has an understood singular subject and ـنَا means “us”.')
noteForms('ثَكِلَتْك','A past verb with feminine ـتْ and an attached second-person object ـكَ. Its subject follows.')
noteForms('ضِرَارَ','The noun of categorical لَا. The singular noun takes fatḥa without tanwīn.')
noteForms('يَظْلِمُهُ','Third-person masculine singular imperfect with an attached direct object ـهُ.')
noteForms('هَاهُنَا','A demonstrative expression of place meaning “right here”.')
noteForms('لَأُعِيذَنَّهُ','The opening لَـ and emphatic نّ reinforce the verb. The subject is “I” and ـهُ is the object.')

const roleNotes={
 VOC:'Vocative particle introducing the person addressed.',
 INTG:'Interrogative particle introducing a question.',
 COND:'Conditional expression introducing the condition. Look for its result in the following clause.',
 RSLT:'Introduces the result of a preceding condition.',
 FUT:'Future particle attached to an imperfect verb.',
 EMPH:'Emphatic particle reinforcing the statement.',
 CERT:'Particle emphasizing the certainty or completion of the action.',
 PRP:'Marks purpose. Read the following action as a goal.',
 CIRC:'Introduces a clause describing the circumstances of the main action.',
 NEG:'Negates the following expression.',
 PRO:'Prohibition. The following imperfect verb is jussive.',
 REM:'Resumptive particle introducing a new clause.',
 SUB:'Subordinating particle introducing a dependent clause.',
 ACC:'This particle governs an accusative noun or attached pronoun and a predicate.',
 EXP:'An exception particle singling something out from a broader statement.',
 RES:'A restriction particle limiting the scope of the statement.',
 T:'Adverbial expression of time. It helps answer “when?”',
 LOC:'Adverbial expression of place. It helps answer “where?”',
 INL:'The separated letters at the opening of a surah. Read them as letter names.',
 adv:'Adverbial expression modifying the surrounding clause.',
 part_neg:'Negates the following expression.',
 part_voc:'Introduces a direct address.',
 part_interrog:'Introduces a question.',
 conj_sub:'Introduces a dependent clause.',
 pron:'An independent pronoun referring to a participant in the sentence.',
 noun_prop:'A proper name. It is definite without needing the article الـ.',
 PN:'A proper name referring to a particular person or place.'
}
