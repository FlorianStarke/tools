# My tools

Small web apps that run in the browser. Nothing to install and no build step.

- `blanket/`: Blanket planner, for drawing crochet blanket charts square by square
- `tuner/`: Tuner for guitar, bass, ukulele, violin and more, or any note; uses the microphone
- `play/`: Play Along, listens to your instrument (strings or piano) and scores how well you play a song. Songs come
  from chord sheets, text tabs, ABC, MIDI, MusicXML or your own playing
- `pdf-pages/`: PDF page workbench, for reordering, merging and splitting pages
- `dienstreise/`: in German and English (`dienstreise/?lang=en`), fills in the two travel forms of the TU Dresden (Dienstreiseantrag, Reisekostenabrechnung) from train
  tickets and an old or empty form. In German. The forms themselves are not part of this folder
- `scanner/`: Document scanner, turns photos or the live camera picture into a clean PDF
- `couch/`: Hot Soup, a game for one big screen with phones as controllers. `net.js` and
  `pad.html` handle the phones and can be reused for more games
- `zombies/`: Rotten Pixels, an incremental tower defence game for one player: a castle, fixed places to upgrade, and hordes of
  single-pixel zombies; saves in the browser
- `cow/`: Holy Cow!, a wagon full of cowboys on an open field against crowds of aliens, for one to eight players; uses the phone
  files from `couch/`
- `knife/`: Five Fingers, a cartoon knife game; uses the phone files from `couch/`
- `before/`: Everything was better before, a timeline of old complaints with sources and a guessing game; the quotes are in `quotes.js`, the second tab (bans explained with science) in `science.js`, the third (racism, eugenics and other abuse in medicine) in `grave.js`, and the German version of all three in `de.js`. `before/?de` opens it in German.
- `kitchen/`: Soufflé Emergency, a shouting game for 2 to 8 phones without a big screen; the phone that opens the kitchen runs the game.
  Uses the phone files from `couch/`. All the silly names are in `words.js`
- `party/`: Party games for adults, on one shared phone
- `qr/`: QR code maker, for links, text, Wi-Fi and contacts

`index.html` lists all the tools. To add one, put it in its own folder with an
`index.html` and copy one of the `<a>` blocks on the start page.

## Publishing

Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Data

Blankets are stored in the browser on the device you use. Save them as PNG to
keep a copy or move them to another device. The tuner and Play Along do not store or send sound; songs you add to Play Along stay in the browser.
PDFs, scans, travel forms and QR codes are made on the device and are not uploaded. The travel page only remembers
your data if you tick the box for it. The scanner keeps
its pages in the browser until you clear them.
The couch game uses the free public server of PeerJS (0.peerjs.com) to introduce the phones
to the big screen. Button presses and recorded
sounds then normally go straight between the devices. Recordings are not stored: they are gone when
the game is closed.

## Libraries

The page workbench contains pdf.js (Apache 2.0), pdf-lib and JSZip (MIT). The travel page uses pdf.js with the fonts that come with it. The QR code maker uses
qrcode-generator by Kazuhiko Arase (MIT), and the couch game uses PeerJS (MIT). The fonts are
Gabarito and, in Holy Cow! and Rotten Pixels, VT323 and Silkscreen; their license is in `fonts/`.
