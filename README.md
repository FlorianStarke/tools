# My tools

Small web apps that run in the browser. Nothing to install and no build step.

- `blanket/`: Blanket planner, for drawing crochet blanket charts square by square
- `tuner/`: Tuner for guitar, bass, ukulele, violin and more, or any note; uses the microphone
- `pdf-pages/`: PDF page workbench, for reordering, merging and splitting pages
- `scanner/`: Document scanner, turns photos or the live camera picture into a clean PDF
- `couch/`: Hot Soup, a game for one big screen with phones as controllers. `net.js` and
  `pad.html` handle the phones and can be reused for more games
- `party/`: Party games for adults, on one shared phone
- `qr/`: QR code maker, for links, text, Wi-Fi and contacts

`index.html` lists all the tools. To add one, put it in its own folder with an
`index.html` and copy one of the `<a>` blocks on the start page.

## Publishing

Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Data

Blankets are stored in the browser on the device you use. Save them as PNG to
keep a copy or move them to another device. The tuner does not record or send sound.
PDFs, scans and QR codes are made on the device and are not uploaded. The scanner keeps
its pages in the browser until you clear them.
The couch game uses the free public server of PeerJS (0.peerjs.com) to introduce the phones
to the big screen. Button presses and recorded
sounds then normally go straight between the devices. Recordings are not stored: they are gone when
the game is closed.

## Libraries

The page workbench contains pdf.js (Apache 2.0), pdf-lib and JSZip (MIT). The QR code maker uses
qrcode-generator by Kazuhiko Arase (MIT), and the couch game uses PeerJS (MIT). The font is
Gabarito; its license is in `fonts/`.
