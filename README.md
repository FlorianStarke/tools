# My tools

Small web apps that run in the browser. Nothing to install and no build step.

- `blanket/`: Blanket planner, for drawing crochet blanket charts square by square
- `tuner/`: Guitar tuner, uses the microphone
- `pdf-annotate/`: PDF annotator, for writing on PDFs with a pressure-sensitive pen
- `pdf-pages/`: PDF page workbench, for reordering, merging and splitting pages

`index.html` lists all the tools. To add one, put it in its own folder with an
`index.html` and copy one of the `<a>` blocks on the start page.

## Publishing

Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Data

Blankets are stored in the browser on the device you use. Save them as PNG to
keep a copy or move them to another device. The tuner does not record or send sound.
PDFs are processed on the device and are not uploaded. The annotator keeps
unsaved notes in the browser until you save or close the file.

## Libraries

The PDF tools use pdf.js (Apache 2.0) and pdf-lib (MIT); the page workbench also uses
JSZip (MIT). Fonts: Gabarito and Arimo. License texts are beside the files in
`fonts/` and `pdf-annotate/lib/`.
