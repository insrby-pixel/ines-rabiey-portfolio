# Ines Rabiey, portfolio

My portfolio is a desk. The console holds my game projects, the computer my UX work, the phone my marketing work, and a book on the shelf is for freelance. You pick up an object, and it shows you the projects inside.

**Live site:** [inesrabiey.com](https://inesrabiey.com), also [in French](https://inesrabiey.com/fr/)

![The desk: a console, a computer, a phone, a name plate, a shelf with a book and a diploma, and sticky notes](docs/desk.jpg)

## Why a desk

I work in three fields that usually need three portfolios: game design, UX and marketing. Most visitors only care about one of them, and they have very little time. So I needed one page where everyone finds their door in a few seconds, and where the page itself already says something about how I work.

A few rules guided every decision:

- **A soft landing.** A short loading screen shares one fact about me, a different one each visit, while the 3D gets ready. Behind it there is already a still picture of the desk, so the page works even if the 3D never arrives.
- **Nobody gets stuck.** Every project is also in a plain list ("Show Outline"), the resume and email are one click away from anywhere, and Escape always goes back.
- **The text is real text.** Nothing important is only inside the 3D. Search engines, screen readers and people without 3D get everything.
- **Both languages are equal.** French is written, not translated word for word.

## How it works

| | |
|---|---|
| ![The console turned on its side, showing a phone game](docs/console.jpg) | ![The computer, showing Plush Parade in a folder window](docs/computer.jpg) |

1. `build.mjs` turns the text in `content/` into two complete HTML pages, one per language.
2. The browser shows the loading screen, then a still picture of the desk with invisible buttons placed over each object.
3. Once the page has loaded, `src/desk/` starts the 3D scene in the same position and fades it in.
4. When you open an object, the device leaves the desk and floats in front of you. Scrolling moves from one project to the next, and one more scroll after the last project takes you back to the desk.

Some details I like:

- **The console turns on its side for phone games.** Reckless Rivals is a mobile game, so its screenshots are tall. The console rotates to fit them, then turns back for its wide key art.
- **Phones get their own layout.** The desk becomes a tall picture with my name plate hanging above the shelf, the three portfolios stay under your thumb, and a project is one swipe away. I rebuilt it after testing on my own iPhone.

  ![The phone version: the desk, the console, the phone and a case study](docs/phone.jpg)

- **The screens are live drawings.** The console, the phone and the computer are 2D canvases mapped onto the 3D models. That is why folders can open and emotes can pop in.
- **No real-time light.** The evening light is baked into textures in Blender, so the graphics card only has to show pictures.
- **Nothing moves, nothing is drawn.** The desk stops rendering when it is still, and a slow computer automatically gets fewer pixels.
- **The case studies fit on one laptop screen.** That meant cutting a lot of words.

## The process

1. **Sketches.** I compared several scenes, including a top-down view, then picked the desk because every object could be a door to one part of my work.
2. **Grey blocks, then a first 3D version.** Enough to test the camera and the idea before spending time on details.
3. **Ten previews.** After each one I wrote down what felt wrong and changed it. Some of what I learned:
   - The early version was pretty but slow. Going from about 75,000 to 26,000 triangles, and from a 2 MB to a 0.6 MB model, changed everything.
   - I removed a light switch with a day and a night mode. It was fun, but it cost loading time and helped nobody.
   - Labels that were always on made the desk noisy. Now objects explain themselves when you get close.
   - The freelance book used to turn pages. It now opens on a single spread, because someone who wants a price should not have to play with a book.
4. **Writing.** All the text went through a spreadsheet, English and French side by side, until both sounded natural.
5. **Testing.** A script walks through every project, in both languages and on three screen sizes, before each release.

The 3D models are a first version. The plan is to remake them one by one, starting with the console.

## Find your way around

```
content/          every word on the site (en.json, fr.json) and which pictures go where
src/
  html.mjs        turns the content into HTML
  loader.mjs      the loading screen and its small scenes
  page.js         opening, closing, scrolling, the keyboard, the book and its form
  desk/
    desk.js       the 3D scene
    layout.js     where things sit, how they tilt, background colours
    load.js       the model, pictures and videos
    screens/      what the console, phone, computer and papers show
  styles/         one file per part of the page
public/           pictures, videos, the 3D model, and redirects from my old site
blender/          the desk, as a Blender file
tools/            scripts that redraw the lettering and the still pictures
tests/            the walk-through test
```

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev        # http://localhost:8080
```

To change a text, edit `content/en.json` and `content/fr.json`, then build again. To run the test:

```bash
npx playwright install chromium
npm run preview && npm test
```

## Built with

Blender for the scene, [three.js](https://threejs.org) for the 3D in the browser, plain JavaScript and CSS for the rest, and [esbuild](https://esbuild.github.io) to pack it. The type is Marcellus and Geist, with Bebas Neue on the name plate and Caveat Brush on the sticky notes. It is hosted on Cloudflare.

## Credits and rights

Screenshots, key art and gameplay videos belong to their studios: Artifact 5 and Overcut (Reckless Rivals, Lucky Me) and Cozy Bee Games (Plush Parade, The Ranch of Rivershine). Logos belong to their brands. You are welcome to read the code and learn from it, but please don't reuse the design, the text or the pictures.

## Say hi

[inesrabiey@yahoo.com](mailto:inesrabiey@yahoo.com) | [LinkedIn](https://www.linkedin.com/in/irbey/)
