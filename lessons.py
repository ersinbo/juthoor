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
    gloss=k if k in ('sugar','milk') else ('an ' if k=='imam' else 'a ')+k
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
(base/'dist/lessons.json').write_text(json.dumps(stories,ensure_ascii=False,indent=2)+'\n')
print([(x['id'],x['desc']) for x in stories])
