"""Rebuild the empty legacy Anki package database with genanki 0.13.1."""
import genanki,json,zipfile,tempfile,pathlib
root=pathlib.Path('dist')
t=json.loads((root/'extras.json').read_text())['templates']
fields='JuthoorID Arabic English ExampleArabic ExampleEnglish Root PartOfSpeech Source WordFormation Audio'.split()
model=genanki.Model(1830402151,'Juthoor Arabic',fields=[dict(name=f) for f in fields],templates=[dict(name='Arabic',qfmt=t['front.html']+'{{Audio}}',afmt=t['back.html'])],css=t['style.css'],sort_field_index=1)
deck=genanki.Deck(1830402152,'Juthoor')
deck.add_model(model)
with tempfile.TemporaryDirectory() as d:
 p=d+'/empty.apkg'
 genanki.Package(deck).write_to_file(p,timestamp=1735689600)
 (root/'vendor/anki-template.bin').write_bytes(zipfile.ZipFile(p).read('collection.anki2'))
