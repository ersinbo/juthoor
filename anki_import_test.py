"""Run in a separate process with the anki Python package."""
from anki.collection import Collection, ImportAnkiPackageRequest
from pathlib import Path
import tempfile,sys
package=str(Path(sys.argv[1]).resolve())
with tempfile.TemporaryDirectory() as d:
 col=Collection(d+'/test.anki2')
 try:
  for _ in range(2):
   col.import_anki_package(ImportAnkiPackageRequest(package_path=package))
   assert col.card_count()==1
   assert len(col.find_cards('deck:"Arabic practice"'))==1
   note=col.get_note(col.find_notes('')[0])
   assert note['Audio'].startswith('[sound:') and col.media.have(note['Audio'][7:-1])
   assert col.get_card(col.find_cards('')[0]).question_av_tags()[0].filename==note['Audio'][7:-1]
   print(note['Arabic'],note['English'],note['Audio'],col.card_count())
 finally:col.close()
