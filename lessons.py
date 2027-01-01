"""Original controlled readings. Construct each line from the vocabulary introduced so far."""
from pathlib import Path
import json,re
base=Path(__file__).parent
nouns="""house بَيْتٌ بيت
mosque مَسْجِدٌ سجد
door بَابٌ بوب
book كِتَابٌ كتب
pen قَلَمٌ قلم
key مِفْتَاحٌ فتح
chair كُرْسِيٌّ كرسي
desk مَكْتَبٌ كتب
bed سَرِيرٌ سرر
shirt قَمِيصٌ قمص
star نَجْمٌ نجم
doctor طَبِيبٌ طبب
boy وَلَدٌ ولد
student طَالِبٌ طلب
man رَجُلٌ رجل
merchant تَاجِرٌ تجر
teacher مُدَرِّسٌ درس
handkerchief مِنْدِيلٌ ندل
dog كَلْبٌ كلب
cat قِطٌّ قطط
donkey حِمَارٌ حمر
horse حِصَانٌ حصن
rooster دِيكٌ ديك
camel جَمَلٌ جمل
milk لَبَنٌ لبن
sugar سُكَّرٌ سكر
stone حَجَرٌ حجر
imam إِمَامٌ امم"""
lex={k:(ar,root) for k,ar,root in (row.split() for row in nouns.splitlines())}
second={'milk','sugar','stone','imam'}
people={'doctor','boy','student','man','merchant','teacher','imam'}
def token(word,en,lemma,pos,grammar,root=''):
    return (word,en,dict(lemma=lemma,pos=pos,gloss=en,root=root,grammar=grammar,source='Juthoor · lesson notes',features={},reviewed=True))
def noun(k,lesson):
    assert lesson==2 or k not in second
    w,r=lex[k]
    gloss=k if k in ('sugar','milk','water','paper') else ('an ' if k=='imam' else 'a ')+k
    note='The predicate names '+('the person' if k in people else 'what is being pointed out')+'. It is indefinite and nominative. The ending ـٌ is pronounced -un in connected speech.'
    return token(w,gloss,w[:-1],'noun',note,r)
def clause(code,lesson,join=False):
    far=code.startswith('>')
    if far:code=code[1:]
    assert lesson==2 or not (far or join)
    ask=code.startswith('?')
    if ask:code=code[1:]
    assert not (join and ask)
    pron='ذَٰلِكَ' if far else 'هَٰذَا'
    this='that' if far else 'this'
    note='This demonstrative points to a '+('more distant' if far else 'nearby')+' person or thing. It is masculine and singular.'
    items=[]
    if code in ('who','what'):
        assert not ask
        q='مَنْ' if code=='who' else 'مَا'
        items.append(token(('وَ' if join else '')+q,('and ' if join else '')+code,q,'pron_interrog',('The attached وَ means “and”. ' if join else '')+('Use مَنْ to ask about a person.' if code=='who' else 'Use مَا to ask what a thing or animal is.')))
        items.append(token(pron,'is '+this,pron,'pron_dem',note+' The present-tense “is” is understood.'))
    else:
        pre='أَ' if ask else 'وَ' if join else ''
        intro='The question prefix أَ invites a yes or no answer. ' if ask else 'The attached وَ joins two statements and means “and”. ' if join else ''
        phrase='is '+this if ask else ('and ' if join else '')+this+' is'
        items=[token(pre+pron,phrase,pron,'pron_dem',intro+note+' Arabic needs no separate verb for “is” here.'),noun(code,lesson)]
    return items,ask or code in ('who','what')
def line(source,lesson):
    lead=[]
    if source[0] in '+-':
        yes=source.startswith('+')
        source=source[1:]
        w='نَعَمْ' if yes else 'لَا'
        lead=[token(w,'yes' if yes else 'no',w,'part' if yes else 'part_neg','This reply '+('confirms' if yes else 'rejects')+' the previous guess.')]
    chunks=source.split('/')
    groups=[clause(c,lesson,i>0) for i,c in enumerate(chunks)]
    assert len(set(q for _,q in groups))==1 and len(groups)<=2
    question=groups[0][1]
    assert not(question and lead)
    parts=lead+[item for row,_ in groups for item in row]
    ar=' '.join(t[0]+('،' if lead and i==0 else '') for i,t in enumerate(parts))+('؟' if question else '.')
    en=' '.join(t[1]+(',' if lead and i==0 else '') for i,t in enumerate(parts))+('?' if question else '.')
    en=en[0].upper()+en[1:]
    info=[];start=0
    for w,gloss,meta in parts:
        end=start+len(gloss.split())
        meta['englishPositions']=list(range(start,end))
        if meta['pos']=='pron_dem':
            meta['gloss']=gloss.removeprefix('is ').removesuffix(' is')
            if w.startswith('أَ'):meta['gloss']=gloss
        info.append(meta);start=end
    return dict(a=ar,b=en,info=info)
stories=[]
def reading(lesson,title,setting,scenes,check,language):
    parts=[]
    for cue,script in scenes:
        turns=script.split()
        assert len(turns)%2==0
        for i,source in enumerate(turns):
            p=line(source,lesson)
            if i==0:p['scene']=cue
            p['speaker']='A' if not i%2 else 'B'
            parts.append(p)
    key='m'+str(len(stories)+1)
    count=sum(len(p['info']) for p in parts)
    assert 42<=count<=100,(title,count)
    questions=[]
    for s in [check,language]:
        prompt,right,a,b,explain=s.split('|')
        questions.append(dict(prompt=prompt,choices=[right,a,b],explain=explain))
    anchors=['book','man','+cat','mosque','milk/>sugar','teacher/>imam','book/>pen','what/>what']
    anchor=line(anchors[len(stories)],lesson)['a']
    stories.append(dict(id=key,lesson=lesson,level='Lesson '+str(lesson),en=title,ar=parts[0]['a'],setting=setting,
        desc=f'Lesson {lesson} · {count} words',parts=parts,practice=dict(topic='Pointing and asking' if lesson==1 else 'Near and far',phrase=anchor,questions=questions)))
reading(1,'The mystery bag','A teacher pulls objects from a bag. Guess each one before reading the reply.',[
 ('The first two objects','what book ?pen -key ?key +key'),
 ('Something made of cloth','?shirt -handkerchief what handkerchief ?shirt +shirt'),
 ('The last object','?key -pen ?pen +pen what pen')],
 'Which object did the learner mistake for a shirt?|A handkerchief|A book|A key|The reply begins with لَا and names a handkerchief. A real shirt appears in the next guess.',
 'How do you turn “This is a book” into a yes-or-no question?|أَهَٰذَا كِتَابٌ؟|مَا هَٰذَا؟|مَنْ هَٰذَا؟|Attach أَ to the beginning of هَٰذَا. The word order stays the same.')
reading(1,'The costume rehearsal','Two classmates look at photographs from a school play. The costumes make some roles hard to guess.',[
 ('The first photograph','who boy ?student +student ?teacher -student'),
 ('Two more costumes','who man ?doctor -merchant ?merchant +merchant'),
 ('The last two photographs','?merchant -teacher who teacher ?doctor +doctor')],
 'Which role was mistaken for a doctor in the middle scene?|A merchant|A student|A teacher|Look at the answer after أَهَٰذَا طَبِيبٌ؟ in the middle scene. The reply names a merchant.',
 'Which question asks about a person?|مَنْ هَٰذَا؟|مَا هَٰذَا؟|أَهَٰذَا قَلَمٌ؟|مَنْ asks “who”. Use مَا when you want to identify an object.')
reading(1,'Shadows on the wall','One child makes animal shadows. The other tries to identify them as the shapes change.',[
 ('Two small animals','?dog -cat ?cat +cat what dog'),
 ('A long neck and two ears','?horse -camel ?camel +camel ?horse -donkey'),
 ('A surprise at the end','what horse ?dog -rooster ?rooster +rooster')],
 'Which animal appears last?|A rooster|A dog|A donkey|The final two answers both name a rooster. The dog was a guess.',
 'What does نَعَمْ do in an answer?|Confirms a guess|Rejects a guess|Asks for a name|It means “yes”. In this exchange it is followed by a full sentence repeating the correct guess.')
reading(1,'A model village','Two friends unpack a model village. Follow the buildings, the furniture and the tiny paper shapes.',[
 ('The buildings','what mosque ?house -mosque ?house +house'),
 ('Inside the model house','what door ?desk -bed ?chair +chair what desk'),
 ('The paper shapes','?book +book ?key -star what star')],
 'What is the final paper shape?|A star|A key|A door|The friend guesses a key. The other friend corrects the guess with نَجْمٌ.',
 'Which ending do the naming words share here?|ـٌ|ـٍ|ـً|The naming word is a nominative indefinite predicate. Its two ḍammas indicate -un in connected speech.')
reading(2,'Two stalls at the market','A child points to items on a nearby counter and a stall across the lane. Track which item is close and which is farther away.',[
 ('Food and drink','what/>what milk/>sugar >?milk ->sugar ?milk +milk'),
 ('Two white things','what/>what sugar/>stone >?sugar ->stone ?sugar +sugar'),
 ('The people at the stalls','who/>who merchant/>doctor >?merchant ->doctor ?merchant +merchant')],
 'In the second scene, what is farther away?|A stone|Sugar|Milk|The near item is sugar. The word ذَٰلِكَ points across the lane to the stone.',
 'Which word means “and that”?|وَذَٰلِكَ|أَذَٰلِكَ|هَٰذَا|وَ joins the two descriptions. The prefix أَ instead turns a statement into a question.')
reading(2,'Across the village square','Two visitors compare what they see beside them with what they see across the square.',[
 ('Two buildings','what/>what house/>mosque >?house ->mosque ?house +house'),
 ('At the two doors','who/>who teacher/>imam >?teacher ->imam ?teacher +teacher'),
 ('A group of animals','what/>what horse/>donkey >?horse ->donkey ?horse +horse'),
 ('One last pair','what/>what dog/>cat >?cat +>cat')],
 'Who stands farther away at the doors?|The imam|The teacher|The student|The speaker names the teacher with هَٰذَا and the imam with ذَٰلِكَ.',
 'How do you ask who the more distant person is?|مَنْ ذَٰلِكَ؟|مَا ذَٰلِكَ؟|مَنْ هَٰذَا؟|مَنْ asks about a person and ذَٰلِكَ selects the person farther away.')
reading(2,'The mixed-up classroom','Two classmates put a classroom display back together. The near and far positions change between rounds.',[
 ('Before the swap','what/>what book/>pen >?book ->pen ?book +book'),
 ('After the swap','what/>what pen/>book >?book +>book ?book -pen'),
 ('The furniture','what/>what desk/>chair >?desk ->chair ?desk +desk'),
 ('Two people arrive','who/>who student/>teacher >?teacher +>teacher')],
 'Which item moves from near to far after the swap?|The book|The chair|The pen|The book is first introduced with هَٰذَا. After the swap, it follows وَذَٰلِكَ.',
 'Which phrase points to the nearer pen?|هَٰذَا قَلَمٌ|ذَٰلِكَ قَلَمٌ|أَذَٰلِكَ قَلَمٌ؟|هَٰذَا identifies the closer object. The first vowel of أَذَٰلِكَ introduces a yes-or-no question about something farther away.')
reading(2,'The picture quiz','A player has four pairs of picture cards. Try to answer each question from memory before reading the reply.',[
 ('Clothing','what/>what shirt/>handkerchief >?shirt ->handkerchief ?shirt +shirt'),
 ('On the road','what/>what donkey/>camel >?camel +>camel ?horse -donkey'),
 ('The visitors','who/>who man/>boy >?man ->boy ?man +man'),
 ('Final round','what/>what rooster/>horse >?rooster ->horse ?rooster +rooster')],
 'Which pair appears in the final round?|A rooster and a horse|A donkey and a camel|A dog and a cat|The last pair is دِيكٌ nearby and حِصَانٌ farther away.',
 'Which word joins the two questions in مَا هَٰذَا وَمَا ذَٰلِكَ؟|وَ|مَا|ذَٰلِكَ|وَ is attached to the second مَا. It connects the two questions just as it connects two statements.')
assert {a['lemma'] for x in stories for p in x['parts'] for a in p['info'] if a['pos']=='noun'}=={w[:-1] for w,r in lex.values()}
# Lessons 3–4. A compact vocabulary and sentence patterns keep the Arabic,
# English alignment and word notes in sync when a scene is revised.
def entries(rows):
    return {k:(ar,root) for k,ar,root in (row.split() for row in rows.splitlines())}
lex.update(entries("""water مَاءٌ موه
paper وَرَقٌ ورق
moon قَمَرٌ قمر
shop دُكَّانٌ دكن
apples تُفَّاحٌ تفح
garden بُسْتَانٌ بستن
room غُرْفَةٌ غرف
kitchen مَطْبَخٌ طبخ
watch سَاعَةٌ سوع
school مَدْرَسَةٌ درس
classroom فَصْلٌ فصل
university جَامِعَةٌ جمع
hospital مُسْتَشْفًى شفي
engineer مُهَنْدِسٌ هندس
nurse مُمَرِّضَةٌ مرض
pupil طَالِبَةٌ طلب
physician طَبِيبَةٌ طبب
field حَقْلٌ حقل
lion أَسَدٌ أسد
rock صَخْرٌ صخر
sky سَمَاءٌ سمو
crescent هِلَالٌ هلل"""))
descriptions=entries("""open مَفْتُوحٌ فتح
broken مَكْسُورٌ كسر
sitting جَالِسٌ جلس
standing وَاقِفٌ وقف
new جَدِيدٌ جدد
old قَدِيمٌ قدم
small صَغِيرٌ صغر
big كَبِيرٌ كبر
clean نَظِيفٌ نظف
dirty وَسِخٌ وسخ
cold بَارِدٌ برد
hot حَارٌّ حرر
beautiful جَمِيلٌ جمل
near قَرِيبٌ قرب
far بَعِيدٌ بعد
heavy ثَقِيلٌ ثقل
light خَفِيفٌ خفف
sweet حُلْوٌ حلو
ill مَرِيضٌ مرض
long طَوِيلٌ طول
tall طَوِيلٌ طول
short قَصِيرٌ قصر
rich غَنِيٌّ غني
poor فَقِيرٌ فقر
diligent مُجْتَهِدٌ جهد
clever ذَكِيٌّ ذكو""")
names={'Ahmad':'أَحْمَدُ','Muhammad':'مُحَمَّدٌ','Yasir':'يَاسِرٌ','Khalid':'خَالِدٌ','Amina':'آمِنَةُ','Fatima':'فَاطِمَةُ'}
pronouns={'I':'أَنَا','he':'هُوَ','she':'هِيَ','you':'أَنْتَ','youF':'أَنْتِ'}
places={'India':'الْهِنْدِ','China':'الصِّينِ','Japan':'الْيَابَانِ'}
preps={'in':'فِي','on':'عَلَى','from':'مِنْ','to':'إِلَى'}
verbs={'went':('ذَهَبَ','ذهب'),'left':('خَرَجَ','خرج'),'ate':('أَكَلَ','أكل'),'drank':('شَرِبَ','شرب')}
def subject(k,gen=False):
    if k in names:
        ar=names[k]
        return token(ar,k,ar[:-1],'noun_prop','This name is nominative. It names the person the sentence is about or the person doing the action.')
    if k in pronouns:
        ar=pronouns[k]
        return token(ar,k.rstrip('F'),ar,'pron','An independent subject pronoun. '+{'I':'The speaker can be male or female.','he':'It refers to one male person here.','she':'It refers to one female person here.','you':'This form addresses one male listener.','youF':'This form addresses one female listener.'}[k])
    if k in places:
        assert gen
        return token(places[k],k,places[k][:-1],'noun_prop','The country name is genitive after the preposition. The final kasra marks this case.')
    ar,root=lex[k]
    stem=ar[:-1] if k!='hospital' else 'مُسْتَشْفَى'
    sun=stem[0] in 'تثدذرزسشصضطظلن'
    word=('ال'+stem[0]+'ّ'+stem[1:] if sun else 'الْ'+stem)+('' if k=='hospital' else 'ِ' if gen else 'ُ')
    gloss={'water':'the water','paper':'the paper','apples':'the apples','crescent':'the crescent moon'}.get(k,'the '+k)
    note=('The article makes this noun definite. '+('The lām blends into the following sun letter. The shadda marks the doubled sound.' if sun else 'The lām is pronounced before this moon letter.'))
    note+=(' The preposition makes the noun genitive.' if gen else ' The noun is nominative as the subject.')
    if k=='hospital':note+=' The final alif hides the case ending.'
    return token(word,gloss,stem,'noun',note,root)
def location(prep,k):
    ar='مِنَ' if prep=='from' else preps[prep]
    return [token(ar,prep,preps[prep],'prep','This preposition makes the following noun genitive.'+(' Before the definite article, مِنْ is pronounced مِـنَ in connected speech.' if prep=='from' else '')),subject(k,True)]
def description(k):
    if k in descriptions:
        ar,root=descriptions[k]
        return token(ar,{'near':'nearby','far':'far away'}.get(k,k),ar[:-1],'adj','This adjective is the predicate. It is indefinite and nominative. It tells us something about the subject.',root)
    ar,root=lex[k]
    en={'pupil':'a student','physician':'a doctor','engineer':'an engineer'}.get(k,'a '+k)
    return token(ar,en,ar[:-1],'noun','This indefinite nominative noun gives the person’s role.'+(' The ending ة marks the feminine form.' if ar.endswith('ةٌ') else ''),root)
def phrase(script,lesson):
    if script.startswith('~'):return grammar_line(script)
    if script.startswith('@'):return line(script[1:],2)
    question=script.startswith('?')
    script=script.lstrip('?')
    words=[];english=[]
    def add(t,en=None):
        ar,g,m=t
        en=g if en is None else en
        m['englishPositions']=list(range(len(english),len(english)+len(en.split())))
        english.extend(en.split())
        words.append([ar,m])
    def verb(k):
        a,r=verbs[k]
        return token(a,k,a,'verb','A past-tense verb for one male subject. '+('The following noun names the person who acted.' if not words else 'The subject is understood from the name at the start.'),r)
    for i,chunk in enumerate(script.split('/')):
        start=len(words)
        k,*rest=chunk.split(':')
        if i:english.append('and')
        if k in ('where','who','what','origin'):
            assert lesson==4 and question
            if k=='where':
                add(token('أَيْنَ','where','أَيْنَ','adv_interrog','Ask about a location with أَيْنَ. The answer can begin with a preposition.'),'where is')
                add(subject(rest[0]))
            elif k=='origin':
                add(token('مِنْ','from','مِنْ','prep','With أَيْنَ this asks where someone comes from.'),'')
                add(token('أَيْنَ','where','أَيْنَ','adv_interrog','After مِنْ this question asks about origin.'),'where are')
                add(subject(rest[0]))
                words[-3][1]['englishPositions']=[len(english)]
                english.append('from')
            else:
                q='مَنْ' if k=='who' else 'مَاذَا'
                add(token(q,k,q,'pron_interrog','Ask about '+('a person' if k=='who' else 'a thing')+' with '+q+'.'),k+' is')
                for t in location(*rest):add(t)
        elif k in verbs or rest[0] in verbs:
            assert lesson==4
            if k in verbs:
                v=k
                a,b=verb(v),subject(rest.pop(0))
                add(b);add(a)
                words[-2:]=words[-2:][::-1]
            else:
                v=rest.pop(0)
                add(subject(k));add(verb(v))
            if v in ('ate','drank'):
                obj=rest[0]
                ar,r=lex[obj]
                add(token(ar[:-1]+'ً'+('' if obj=='water' else 'ا'),obj,ar[:-1],'noun','This is the direct object of the verb. The ending ـً marks the indefinite accusative.',r))
            else:
                pre,dest=location(*rest)
                if v=='left':
                    add(pre,'')
                    words[-1][1]['englishPositions']=[len(english)-1]
                    add(dest)
                elif rest==['to','house']:
                    add(pre,'')
                    words[-1][1]['englishPositions']=[len(english)]
                    add(dest,'home')
                else:
                    add(pre);add(dest)
        else:
            assert not question
            s=subject(k)
            add(s,s[1]+' '+('am' if k=='I' else 'are' if k in ('you','youF','apples') else 'is'))
            if rest[0] in preps:
                assert lesson==4
                pre,dest=location(*rest)
                add(pre,'at' if rest==['in','university'] else pre[1])
                add(dest)
            else:add(description(rest[0]))
        if i:
            words[start][0]='وَ'+words[start][0]
            m=words[start][1]
            m['grammar']='The attached وَ means “and”. '+m['grammar']
            m['gloss']='and '+m['gloss']
            m['englishPositions'].insert(0,min(words[start][1]['englishPositions'])-1)
    en=' '.join(english)
    return dict(a=' '.join(w for w,m in words)+('؟' if question else '.'),b=en[0].upper()+en[1:]+('?' if question else '.'),info=[m for w,m in words])
def story(n,title,setting,scenes,anchor,topic,checks):
    parts=[]
    for scene,script in scenes:
        for i,s in enumerate(script.split()):
            part=phrase(s,n)
            if not i:part['scene']=scene
            if s==anchor:focus=part['a']
            parts.append(part)
    for p in parts:
        assert len(p['info'])==len(p['a'].split())
        covered=set()
        for w in p['info']:
            assert w['englishPositions'] and w['grammar'] and w['gloss']
            covered.update(w['englishPositions'])
        assert covered==set(range(len(p['b'].split()))),p['b']
    total=sum(len(p['info']) for p in parts)
    assert 52<=total<=110,(title,total)
    questions=[]
    for q in checks:
        prompt,right,b,c,explain=q.split('|')
        questions.append(dict(prompt=prompt,choices=[right,b,c],explain=explain))
    assert len(questions)==2
    stories.append(dict(id='m'+str(len(stories)+1),lesson=n,level='Lesson '+str(n),en=title,setting=setting,ar=parts[0]['a'],desc=f'Lesson {n} · {total} words',parts=parts,practice=dict(topic=topic,phrase=focus,questions=questions)))
story(3,'The desk by the door','A student is looking for a place to sit. Picture the furniture and notice which things need repair.',[
 ('At the entrance','@what @door door:open @who @teacher teacher:standing/student:standing'),
 ('The first desk','@what @desk desk:old/chair:broken @?pen @+pen pen:broken/book:new'),
 ('Across the room','@what/>what @desk/>chair desk:new/chair:big @?book @-pen pen:new'),
 ('Ready to begin','teacher:standing/student:sitting book:open/paper:clean')],
 'desk:old/chair:broken','Describing a subject',[
 'What is wrong with the first chair?|It is broken.|It is dirty.|It is small.|The first chair is described as مَكْسُورٌ. The student sits down in the last scene.',
 'Why does الْمَكْتَبُ start with الْ while قَدِيمٌ has no article?|The desk is the subject and “old” describes it.|Both words are names.|The article turns a word into a question.|The definite subject names the desk. The indefinite predicate tells us that it is old.'])
story(3,'Two shops at dusk','Two friends compare the shop close to home with one farther away. Keep track of which shop has the hot milk.',[
 ('The nearer shop','@what @house house:small/shop:near shop:open @who @merchant merchant:standing'),
 ('At the counter','@what/>what @milk/>water milk:cold/water:cold @?sugar @+sugar sugar:sweet'),
 ('The farther shop','@>what @>shop shop:far shop:big door:open/merchant:sitting'),
 ('A warm drink','@?water @-milk milk:hot/apples:sweet moon:beautiful')],
 'milk:hot/apples:sweet','Sun letters',[
 'Which drink is hot at the farther shop?|Milk|Water|Neither drink|The final correction names milk. The next sentence describes it as حَارٌّ.',
 'Why is the ل in اللَّبَنُ doubled in speech?|The noun starts with a sun letter.|The noun is plural.|The milk is hot.|The article’s lām merges with the first letter of لَبَنٌ, which is itself a lām.'])
story(3,'A suitcase of clues','Two children sort items for a trip. One guesses what each item is, and the other describes it.',[
 ('The clothes','@what @shirt shirt:clean @?shirt @-handkerchief handkerchief:dirty/shirt:new'),
 ('A heavy surprise','@what/>what @book/>paper book:heavy/paper:light @?book @-stone stone:heavy'),
 ('Two long shapes','@what @pen pen:long @>what @>key key:short/pen:old'),
 ('Time to leave','@who @boy boy:standing/door:open @?key @+key key:small')],
 'book:heavy/paper:light','Moon letters',[
 'Which two things are heavy?|The book and the stone|The stone and the paper|The key and the book|ثَقِيلٌ describes both the book and the stone. The paper is خَفِيفٌ.',
 'How do you pronounce the article in الْكِتَابُ?|Pronounce the lām clearly.|Double the kāf.|Skip both the lām and the kāf.|The kāf is a moon letter, so the lām is heard.'])
story(3,'The animal show','A child identifies animals at a village show. Use the clues about size and posture to follow the changing scene.',[
 ('By the gate','@what @door door:open @who @boy boy:short/man:tall'),
 ('The first pair','@what/>what @cat/>dog cat:small/dog:big cat:sitting/dog:standing'),
 ('The next pair','@?horse @-donkey @>what @>horse donkey:small/horse:big horse:beautiful'),
 ('The final guess','@>?horse @->camel camel:tall @?cat @-rooster rooster:small/camel:big boy:sitting/man:standing')],
 'cat:sitting/dog:standing','Joining descriptions',[
 'Which animal is sitting in the first pair?|The cat|The dog|The horse|The phrase الْقِطُّ جَالِسٌ describes the cat. The dog is standing.',
 'What does وَ connect here?|Two complete descriptions|Two questions|One noun and its article|Each half has a subject and a predicate. وَ joins them into one sentence.'])
story(4,'Where is the key?','Amina and Yasir are looking for a key. Follow the questions from the kitchen to the bedroom.',[
 ('Who is at home?','?where:Amina Amina:in:kitchen ?where:Yasir Yasir:in:room ?who:in:kitchen Amina:in:kitchen'),
 ('On the bed','?where:watch watch:on:bed ?what:on:bed watch:on:bed/shirt:on:bed shirt:clean'),
 ('At the desk','?where:book book:on:desk book:open ?what:on:book key:on:book'),
 ('The answer','?where:key key:on:book book:on:desk ?where:Yasir left:Yasir:from:room went:Yasir:to:kitchen')],
 'key:on:book','A noun after عَلَى',[
 'What is directly under the key?|The book|The watch|The bed|The key is on the book. The book itself is on the desk.',
 'Why does الْكِتَابِ end in a kasra?|It follows عَلَى.|It is the subject.|It is a past-tense verb.|The preposition عَلَى puts the following noun in the genitive case.'])
story(4,'Three visitors','Three visitors introduce themselves. Listen for changes in the form of “you” and match each person to a country.',[
 ('Ahmad introduces himself','I:student I:from:India ?where:Ahmad Ahmad:in:university he:diligent'),
 ('Amina introduces herself','?origin:youF I:from:Japan I:physician ?where:Amina Amina:in:hospital she:physician'),
 ('Khalid introduces himself','?origin:you I:from:China I:engineer ?where:Khalid Khalid:in:university he:engineer'),
 ('At the end of the day','left:Ahmad:from:university went:Ahmad:to:hospital ?who:in:hospital Amina:in:hospital/Ahmad:in:hospital')],
 '?origin:youF','Addressing one person',[
 'Who is from Japan?|Amina|Ahmad|Khalid|Amina answers the question addressed to a woman. She says she is from Japan and is a doctor.',
 'Which form of “you” addresses a woman here?|أَنْتِ|أَنْتَ|أَنَا|The final kasra in أَنْتِ marks a single female listener. أَنْتَ addresses a single male listener.'])
story(4,'From school to the garden','Two students leave school for different places. Follow their routes and find out where they meet again.',[
 ('The classroom','Ahmad:student/Yasir:student Ahmad:sitting/Yasir:standing teacher:in:classroom book:on:desk'),
 ('Two routes','left:Ahmad:from:classroom went:Ahmad:to:garden left:Yasir:from:school went:Yasir:to:shop'),
 ('A stop at the shop','shop:open merchant:in:shop water:cold/apples:sweet drank:Yasir:water left:Yasir:from:shop'),
 ('Together again','?where:Ahmad he:in:garden went:Yasir:to:garden Ahmad:in:garden/Yasir:in:garden ate:Ahmad:apples')],
 'went:Yasir:to:shop','Past-tense word order',[
 'Where does Yasir go before the garden?|The shop|The hospital|The university|Yasir goes to the shop and drinks water before joining Ahmad in the garden.',
 'Which word names the person who went?|يَاسِرٌ|ذَهَبَ|الدُّكَّانِ|The sentence starts with the verb ذَهَبَ. The nominative name يَاسِرٌ is the subject.'])
story(4,'A visit to the hospital','Muhammad feels ill at school. Trace his journey and find out what he eats and drinks.',[
 ('At school','Muhammad:student he:diligent ?where:Muhammad Muhammad:in:classroom teacher:standing/Muhammad:sitting Muhammad:ill'),
 ('Leaving school','left:Muhammad:from:classroom left:Muhammad:from:school Muhammad:went:to:hospital ?where:Muhammad he:in:hospital'),
 ('In the room','?who:in:room Fatima:in:room she:nurse Khalid:doctor doctor:standing/Muhammad:sitting'),
 ('A drink and a snack','?what:on:desk water:on:desk/apples:on:desk drank:Muhammad:water ate:Muhammad:apples left:Muhammad:from:hospital went:Muhammad:to:house')],
 'drank:Muhammad:water','Direct objects',[
 'Where does Muhammad go after leaving the hospital?|Home|To the garden|To the shop|The last destination is الْبَيْتِ, the house.',
 'Which word tells us what Muhammad drank?|مَاءً|مُحَمَّدٌ|شَرِبَ|مَاءً is the direct object. The two fatḥas mark the accusative ending.'])
# Lessons 5–6 introduce attributive adjectives and the construct state.
# Each record carries the Arabic word and its aligned English positions.
def grammar_line(script):
    fields=script[1:].split(':')
    construct=fields[0]=='id'
    if construct:
        _,head,owner,kind,value=fields
        adj=None
    else:
        head,adj,kind,value=fields
    feminine={'room','watch','school','university','pupil','physician','sky'}
    def adjective(k,fem,definite=False):
        ar,root=descriptions[k]
        stem=ar[:-1]+('َة' if fem else '')
        if definite:
            sun=stem[0] in 'تثدذرزسشصضطظلن'
            word=('ال'+stem[0]+'ّ'+stem[1:] if sun else 'الْ'+stem)+'ُ'
        else:word=stem+'ٌ'
        return word,root
    def definite(k,case='nom'):
        ar,root=lex[k]
        stem=ar[:-1]
        sun=stem[0] in 'تثدذرزسشصضطظلن'
        word=('ال'+stem[0]+'ّ'+stem[1:] if sun else 'الْ'+stem)+('ِ' if case=='gen' else 'ُ')
        return word,root
    records=[]
    english=[]
    def add(ar,gloss,lemma,pos,note,root='',positions=None):
        if positions is None:
            positions=list(range(len(english),len(english)+len(gloss.split())))
            english.extend(gloss.split())
        t=token(ar,gloss,lemma,pos,note,root)[2]
        t['englishPositions']=positions
        records.append((ar,t))
    if construct:
        ar,root=lex[head]
        owner_indef=owner.startswith('!')
        if owner_indef:owner=owner[1:]
        # The first noun has no tanwīn in an iḍāfa.
        headword=ar[:-1]+'ُ'
        ownerword,ownerroot=lex[owner] if owner_indef else definite(owner,'gen')
        if owner_indef:ownerword=ownerword[:-1]+'ٍ'
        headgloss='a '+head if owner_indef else 'the '+head
        ownergloss=('a ' if owner_indef else 'the ')+owner
        # English places “of” between the two nouns.
        add(headword,headgloss,ar[:-1],'noun','This is the first noun of an iḍāfa. It has no tanwīn. Here it is nominative as the subject.',root)
        english.append('of')
        add(ownerword,'of '+ownergloss,lex[owner][0][:-1],'noun','The second noun of an iḍāfa is genitive. '+('It is indefinite, so the whole phrase is indefinite.' if owner_indef else 'It is definite, making the whole phrase definite.'),ownerroot,
            [len(english)-1]+list(range(len(english),len(english)+2)))
        english.extend(ownergloss.split())
    else:
        ar,root=definite(head)
        add(ar,'the '+head,lex[head][0][:-1],'noun','The definite noun is the subject of this sentence.',root,
            [0,2])
        english.extend(['the',adj,head])
        a,r=adjective(adj,head in feminine,True)
        add(a,adj,descriptions[adj][0][:-1],'adj','This adjective describes the preceding noun. It agrees in definiteness, gender, number and case.',r,[1])
    if kind=='pred':
        a,r=adjective(value,head in feminine)
        add(a,'is '+value,descriptions[value][0][:-1],'adj','This indefinite nominative adjective is the predicate. It agrees with the subject in gender and number.',r)
    else:
        assert kind=='on'
        add('عَلَى','is on','عَلَى','prep','The preposition عَلَى makes the following noun genitive.')
        a,r=definite(value,'gen')
        add(a,'the '+value,lex[value][0][:-1],'noun','This noun is genitive after عَلَى. The final kasra marks its case.',r)
    en=' '.join(english)
    return dict(a=' '.join(w for w,_ in records)+'.',b=en[0].upper()+en[1:]+'.',info=[m for _,m in records])

story(5,'The new reading room','A librarian describes the objects in a reading room. Notice how the adjective follows the noun it describes.',[
 ('On the desk','~book:new:on:desk ~pen:long:on:desk ~key:small:on:desk'),
 ('By the door','~door:old:pred:open ~chair:small:pred:clean ~desk:old:pred:heavy'),
 ('The next room','~room:small:pred:clean ~book:old:on:chair ~paper:clean:on:desk'),
 ('A final look','~chair:new:pred:heavy ~door:small:pred:open ~book:new:pred:light'),
 ('The shelves','~pen:small:pred:clean ~key:old:pred:heavy ~chair:old:pred:light ~room:big:pred:clean')],
 '~book:new:on:desk','Definite adjective agreement',[
 'Which book is on the desk?|The new book|The old book|The light book|The first sentence describes the book as الْجَدِيدُ and places it on the desk.',
 'Why does الْجَدِيدُ have ال in الْكِتَابُ الْجَدِيدُ?|It describes a definite noun.|It is a verb.|It follows a preposition.|An attributive adjective agrees with its noun in definiteness. Both words are definite here.'])
story(5,'A walk through the school','Two pupils look around their school. Compare descriptions of masculine and feminine nouns.',[
 ('At the entrance','~school:old:pred:clean ~door:big:pred:open ~room:small:pred:clean'),
 ('In the classroom','~book:new:on:desk ~chair:small:on:desk ~paper:clean:on:desk'),
 ('At the kitchen','~kitchen:small:pred:clean ~water:cold:on:desk ~milk:hot:on:desk'),
 ('Before leaving','~room:old:pred:clean ~door:small:pred:open ~book:old:on:chair'),
 ('The garden entrance','~garden:small:pred:beautiful ~shop:big:pred:open ~room:small:pred:clean ~door:old:pred:open')],
 '~room:small:pred:clean','Gender in adjective agreement',[
 'What do the pupils notice about the small room?|It is clean.|It is dark.|It is locked.|In الْغُرْفَةُ الصَّغِيرَةُ نَظِيفَةٌ, the last word tells us that the room is clean.',
 'Which definite adjective agrees with الْغُرْفَةُ?|الصَّغِيرَةُ|الصَّغِيرُ|الصَّغِيرَةَ|The feminine adjective takes the ending ة. It is definite and nominative, matching الْغُرْفَةُ.'])
story(6,'The teacher’s desk','A teacher sorts the belongings of students and staff. Follow the first noun and the person who owns it.',[
 ('At the desk','~id:book:student:on:desk ~id:pen:teacher:on:desk ~id:key:teacher:on:book'),
 ('At the door','~id:door:room:pred:open ~id:chair:student:pred:small ~id:desk:teacher:pred:old'),
 ('Two more objects','~id:book:teacher:on:chair ~id:pen:student:on:book ~id:shirt:boy:on:bed'),
 ('In the room','~id:door:house:pred:open ~id:chair:teacher:pred:clean ~id:key:student:on:desk'),
 ('At the end','~id:book:student:on:chair ~id:pen:teacher:on:book ~id:door:room:pred:open')],
 '~id:book:student:on:desk','The construct state',[
 'Whose book is on the desk at the start?|The student’s|The teacher’s|The boy’s|كِتَابُ الطَّالِبِ means “the student’s book”. The second noun identifies the owner.',
 'Why does كِتَابُ have no tanwīn in كِتَابُ الطَّالِبِ?|It is the first noun of an iḍāfa.|It is a verb.|It follows عَلَى.|The first noun of an iḍāfa drops tanwīn. The second noun is genitive.'])
story(6,'Doors and keys','A visitor compares the doors of several buildings. Notice how a definite owner changes the meaning of the whole phrase.',[
 ('At the house','~id:door:house:pred:open ~id:key:house:on:desk ~id:room:house:pred:small'),
 ('At the school','~id:door:school:pred:open ~id:book:teacher:on:desk ~id:chair:student:pred:clean'),
 ('A different building','~id:door:shop:pred:big ~id:key:shop:on:chair ~id:door:room:pred:open'),
 ('A house on the road','~id:door:!house:pred:small ~id:room:!house:pred:clean ~id:key:!house:on:desk'),
 ('One last stop','~id:door:!shop:pred:big ~id:key:!room:on:chair ~id:door:school:pred:open ~id:key:house:on:book')],
 '~id:door:!house:pred:small','Definite and indefinite iḍāfa',[
 'What does بَابُ بَيْتٍ mean?|A door of a house|The door of the house|A door of the school|بَيْتٍ is indefinite and genitive. The entire construct phrase is indefinite.',
 'Which ending marks the second noun in بَابُ الْبَيْتِ?|Kasra|Ḍamma|Fatḥa|The second noun of a construct phrase is genitive. الْبَيْتِ ends in kasra.'])
(base/'dist/lessons.json').write_text(json.dumps(stories,ensure_ascii=False,indent=2)+'\n')
print([(x['id'],x['desc']) for x in stories])
