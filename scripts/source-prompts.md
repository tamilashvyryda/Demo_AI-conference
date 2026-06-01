# Source-document image generation prompts

Prompts for `gpt-image-2` to generate the vignette-A source documents.
Strict no-IP discipline: describe the *style and layout* in detail,
never name a chef, never reference a real publication, never produce
recognisable faces or logos.

In vignette A each generated source is shown one at a time, near-
fullscreen, while the audience watches its entities extract into graph
nodes. The asset is on screen for several seconds per beat -- the
*visual signature* of "this is a recipe blog" / "this is a cookbook
page" / "this is a magazine spread" carries the moment; readable
recipe text is not the goal.

**All assets generate against a transparent background** so they
composite cleanly onto the demo canvas. Every prompt declares its
subject isolated against transparency -- no studio surface, no marble
tabletop, no grey backdrop. The `gpt-image-2` API call sets
`background: 'transparent'` and the prompt reinforces this with
"transparent background" or "isolated subject" wording. Drop shadows
come from the demo's CSS, not from the asset.

Per-asset notes are below each prompt. Iterate freely.

---

## 1. handwritten-card

Plays as: a hand-written family recipe card for "Apfelkuchen nach Omas Art",
the kind kept in a tin under the spice rack.

```
A small hand-written recipe card, isolated on a fully transparent
background. The card is plain unlined cardstock, slightly yellowed with
age, photographed from directly above. Handwritten in dark blue
fountain-pen ink in a slightly slanted feminine German cursive (Sütterlin-
adjacent). The title at the top centred reads "Apfelkuchen nach Omas
Art" in larger cursive. Below the title, an ingredients column on the
left listing in cursive German: "4 Äpfel, 250 g Mehl, 150 g Butter,
120 g Zucker, 1 TL Zimt"; on the right, four numbered preparation
steps in shorter cursive sentences ("1. Butter und Zucker schaumig
rühren", "2. Mehl unterheben", "3. Äpfel schälen und schneiden", "4. Bei
180°C ca. 50 Minuten backen"). A faint round coffee-cup stain mark in
the lower right corner. A small smudge of flour on the bottom edge.
The card itself is sharp and fully in focus. No surrounding surface, no
countertop, no wood grain, no background context -- only the card
itself against transparency. No printed text, no logos, no faces, no
visible hand or finger.
```

Notes: ratio 4:3. Title is locked to "Apfelkuchen nach Omas Art" so the
asset matches the graph's `recipe-apfelkuchen`. Watch for the gen model
accidentally rendering a woman's hand or face in frame -- ban it
explicitly if it happens.

---

## 2. blog-screenshot

Plays as: Tim Mälzer's German cooking blog showing a fennel-pasta recipe.
Modern, approachable, slightly bro-energy TV-chef register.

```
A flat-render screenshot of a modern German cooking blog viewed in a
desktop web browser, featuring a recipe for "Pasta mit Fenchelsauce".
The browser window itself is isolated on a fully transparent background
-- no desktop wallpaper, no surrounding operating-system context, just
the browser window with its rectangular edges crisp against
transparency. The browser chrome is visible at the top: a clean modern
browser frame in light grey with three small window controls in the
upper left corner, a single tab labelled "Pasta mit Fenchelsauce", a
URL bar below the tab row showing a fictional German food-blog domain
(e.g. "kuechenliebe.de/rezepte/pasta-fenchel" -- invented domain,
German-sounding, must NOT match any real website). Below the browser
chrome: the blog page itself, cream background, dark olive headings,
terracotta accents.
At the top of the page: the recipe title "Pasta mit Fenchelsauce" in a
hand-written-style display font, then a short conversational paragraph
in a sans-serif body. Below: a large hero photograph of a plate of
spaghetti tangled with thinly sliced fennel bulb and pale-green fennel
fronds, finely grated parmesan on top, on a rustic wooden table,
top-down view, warm natural light, no people visible. Below the photo:
a left sidebar with small icons showing prep time, cook time, servings,
difficulty; a main column with the bold heading "Zutaten" followed by a
bulleted ingredient list in German that clearly includes "Fenchel",
"Pasta", "Zwiebel", "Knoblauch", "Weißwein", "Gemüsebrühe", "Olivenöl",
"Parmesan", "Zitronenschale"; then "Zubereitung" with six numbered
preparation steps. In the upper right corner: a small circular avatar
showing only the back of a person's head wearing a knit beanie -- no
facial features visible. No logos, no real brand names, no recognisable
faces, no advertising.
```

Notes: 16:10 ratio for "browser screenshot" feel. Title + hero photo
locked to fennel-pasta so the asset matches `recipe-pasta-fennel`. The
"back of head" avatar dodges the likeness problem while keeping the
"this is a real chef's blog" feel. If gpt-image-2 keeps inserting a
face, swap the avatar for a logo monogram instead.

---

## 3. magazine-spread

Plays as: a glossy two-page recipe feature in a high-end German food
magazine, Italian-influenced editorial register.

```
A two-page open magazine spread isolated on a fully transparent
background, photographed flat from directly above, slight glossy sheen
on the paper visible. No surrounding surface, no studio backdrop --
only the spread itself against transparency. The left page is filled
edge-to-edge with a hero food photograph: a rustic terracotta baking
dish containing a Mediterranean vegetable preparation, photographed on
a marble surface surrounded by olive branches and a glass of white wine
in soft focus. (The marble surface appears *within* the hero
photograph on the left page only -- not as the magazine's background.)
Soft natural side-lighting in the hero photograph. The right page contains the recipe in
editorial layout: a large italic serif headline in Italian style at the
top, a three-line italic subhead beneath, a column of ingredients in
small caps with quantities aligned right, then six numbered preparation
steps in a clean serif body font. A small square inset image in the
upper right of the right page shows a closeup of one ingredient. The
spine of the magazine runs down the centre. Colour palette: warm cream,
olive green, deep red, terracotta. No logos, no real brand names, no
faces, no page numbers from a real magazine.
```

Notes: 3:2 ratio for the spread. The Italian-by-way-of-Hamburg
register is the target. Real-text quality unimportant; the visual
weight of the hero photo carries the page.

---

## 4. cookbook-page

Plays as: a single page from a hardcover modern German cookbook --
clean studio photography, accessible TV-chef layout.

```
An open page spread from a hardcover modern cookbook, isolated on a
fully transparent background, photographed from directly above with
neutral overhead light. No surrounding surface, no tabletop -- only
the open book itself against transparency. The left page contains a
single large studio food photograph: a single main course on a matte
white plate, dramatically lit with strong directional side-light, the
dish photographed at a slight three-quarter angle. (The dark grey
background appears *within* the food photograph on the left page only
-- not as the page's background.) The right page contains the recipe in a clean modern
layout: a bold sans-serif recipe title at the top, three small grey
icons showing time, difficulty and servings, an ingredient column on
the left in a clean vertical list with quantities in a different
weight, and five numbered preparation steps on the right in a friendly
readable serif body. Page number in the bottom corner, recipe section
title in small caps at the top corner. Subtle paper texture. Colour
scheme: white background with one bold accent colour used sparingly
(deep orange or red). No logos, no faces, no real brand names.
```

Notes: 4:3 ratio. The "TV chef cookbook" register is the target --
big food photo + clean recipe layout, no fine-dining elegance.

---

## 5. tinned-food-label

Plays as: the back of a tin of canned tomatoes (or similar Mediterranean
staple) -- the source we extract ingredient + allergen knowledge from.

```
A close-up macro photograph of the back label area of a cylindrical
canned food product, isolated on a fully transparent background. No
studio backdrop, no surrounding surface -- only the tin itself against
transparency. The cylindrical curve of the tin is visible at the
edges. The
label is printed in a two-colour scheme of dark green ink on a white
matte paper. From top to bottom the label shows: a fictional German-
sounding brand name in bold sans-serif at the top (invent something like
"Marigold Konserven" or "Hofgarten Toscana"), a one-line product
description in German italic, a small nutritional information panel as
a clean two-column table with values per 100 g and per portion, an
ingredients list with allergens highlighted in bold ("Enthält: Tomaten,
Salz, Basilikum, kann Spuren von Sellerie enthalten"), a barcode in the
lower left, a small fictional manufacturer address in the lower right
with a net-weight indication. Slight tin reflection visible at the
curved edges. No real brand names, no real logos, no faces.
```

Notes: 1:1 ratio. The brand name must be invented; we explicitly want
this to read as a real label, but the brand cannot exist. Worth
generating three variants with different invented brand names and
picking the one that reads least like a real product.

---

## 6. dietary-guide

Plays as: a one-pager from a fictional dietary / allergen guide, the
kind a doctor or nutritionist hands out -- the source for the
DietaryRule nodes (vegan, vegetarian, gluten-free, peanut-allergy).

```
A printed A4 information leaflet, isolated on a fully transparent
background, photographed flat from directly above with neutral diffuse
light. No surrounding surface, no tabletop -- only the leaflet itself
against transparency. The leaflet is printed in a clean clinical layout in two colours:
deep blue ink on white paper. The header at the top of the page reads
in a sober sans-serif: a fictional health-authority style heading in
German. Below: a brief introductory paragraph, then four sections each
with a small icon in the left margin, a section heading in bold deep
blue, and a short body paragraph. The four sections represent vegan,
vegetarian, gluten-free, and peanut-allergy. The bottom of the page
shows a small fictional contact box. The page is clean, uncluttered,
non-promotional, clinical. No real institutional logos, no faces, no
real brand names. The icons in the margin should be simple symbolic
glyphs (a leaf, a wheat sheaf with a strike-through, etc.) not
photographs.
```

Notes: 1:1.4 (A4-ish) ratio. The "clinical health-authority leaflet"
register is the target. The fictional institution name in the header
matters -- we want it to *look* official without actually being any
real body (BMG, DGE, etc. are off-limits).

---

## 7. sisig-youtube

Plays as: a paused YouTube video frame of a Filipino home-cooking show
showing a finished bowl of sisig. Hand-held, casual, kitchen-shot
register -- the kind of clip a home cook finds at the top of a "sisig
recipe" search.

```
A flat-render of a paused YouTube-style video frame, isolated on a
fully transparent background. The video player itself is the only thing
visible -- no surrounding browser window, no web-page chrome, just the
rectangular video frame against transparency. The frame is in
16:9 aspect.

Inside the video frame: a paused shot of a Filipino home-cooking
scene. The hero composition is a sizzling cast-iron platter of finished
sisig (chopped pork belly with onion, chili and a raw egg yolk cracked
on top) photographed from a three-quarter angle on a wooden kitchen
counter, steam rising. In the background, slightly out of focus, the
back of a home cook's head and shoulders is visible -- back of head
only, no face, no profile, dark hair in a low bun. Warm, slightly
yellow indoor light.

Bottom of the frame: a thin progress bar showing the playhead about
35% along, a small white play-triangle icon on the left, time stamp
"4:12 / 11:48" in white. Lower-left of the frame, a title overlay
in a clean white sans-serif: "Lola's Crispy Sisig — Tita Bernadette's
Kitchen". Lower-right: a tiny circular channel avatar (back-of-head
silhouette only, no facial features). No real YouTube logo, no real
channel name (Tita Bernadette's Kitchen is invented), no real human
face, no watermark, no subscribe button.
```

Notes: 16:9 ratio (1536x1024 is close). Title locked to "Lola's Crispy
Sisig — Tita Bernadette's Kitchen". If model inserts a real face,
regenerate with "the cook's face is OFF-FRAME entirely; only the back
of the head and shoulders are visible".

---

## 8. stifado-cookbook

Plays as: a single page from a Greek-influenced modern cookbook showing
a stifado recipe. Mediterranean register, warmer than the existing
German cookbook-page asset.

```
An open page spread from a modern hardcover cookbook with a
Greek-influenced visual register, isolated on a fully transparent
background, photographed from directly above with neutral overhead
light. No surrounding surface, no tabletop -- only the open book itself
against transparency. The left page contains a single large studio
food photograph of a Greek stifado: a deep dish of slow-braised beef
in a glossy dark red wine sauce with whole pearl onions, bay leaves
visible on top, photographed at a slight three-quarter angle. (The
warm rustic backdrop appears *within* the food photograph on the left
page only -- not as the page's background.) The right page contains
the recipe in a clean modern layout: a bold serif recipe title at the
top reading "Stifado" with the subtitle "Greek beef and pearl-onion
stew", three small grey icons showing time, difficulty and servings;
an ingredient column on the left in a clean vertical list with
quantities in a different weight, clearly including "beef shank",
"pearl onions", "garlic", "red wine", "tomato passata", "bay leaves",
"olive oil"; and five to six numbered preparation steps on the right
in a friendly readable serif body. Page number in the bottom corner.
Subtle paper texture. Colour scheme: warm cream with a single deep
red accent. No logos, no faces, no real publisher names, no ISBN.
```

Notes: 3:2 ratio (1536x1024). The title "Stifado" is locked; the
ingredient column must include beef-shank, pearl-onion (read as
"onion"), garlic, red-wine, tomato-passata, bay-leaves, olive-oil to
match `recipe-stifado`.

---

## 9. chickpea-blog

Plays as: a modern weeknight-cooking blog screenshot showing a
chickpea curry recipe. Bright, friendly, mid-budget visual register.

```
A flat-render screenshot of a modern English-language weeknight
cooking blog viewed in a desktop web browser, featuring a recipe for
"15-minute chickpea curry". The browser window itself is isolated on
a fully transparent background -- no desktop wallpaper, no
surrounding operating-system context, just the browser window with
its rectangular edges crisp against transparency. The browser chrome
is visible at the top: a clean modern browser frame in light grey
with three small window controls in the upper left corner, a single
tab labelled "15-minute chickpea curry", a URL bar below the tab row
showing a fictional weeknight food-blog domain (e.g.
"weeknightbowl.com/recipes/chickpea-curry" -- invented domain, must
NOT match any real website). Below the browser chrome: the blog page
itself, soft warm-white background, bright orange section headings.

At the top of the page: the recipe title "15-minute chickpea curry"
in a confident sans-serif display font, then a single short
conversational paragraph. Below: a large hero photograph of a deep
ceramic bowl of golden chickpea curry, visible whole chickpeas, a
swirl of coconut milk on the surface, fresh coriander leaves on top,
on a light marble countertop, top-down view, bright natural light, no
people visible. Below the photo: small icons for prep, cook,
servings, difficulty; a main column with the heading "Ingredients"
followed by a bulleted list that clearly includes "chickpeas",
"coconut milk", "curry spice mix", "onion", "garlic", "tomato",
"olive oil"; then "Method" with six numbered preparation steps. In
the upper right corner: a small circular avatar showing only the
back of a person's head -- no facial features visible. No logos, no
real brand names, no recognisable faces, no advertising.
```

Notes: 16:10 ratio (1536x1024). Title "15-minute chickpea curry"
locked. Ingredient list must include chickpeas, coconut-milk,
curry-spice, onion, garlic, tomato to match `recipe-chickpea-curry`.

---

## 10. pasta-package

Plays as: the FRONT of a flat rectangular cardboard pasta box, the
ingredient-label-style source for the pasta ingredient node. German-
feeling brand register.

```
A close-up product photograph of the FRONT FACE of a flat,
rectangular cardboard box of dried spaghetti, photographed at a
three-quarter angle so the front face is the dominant surface and
one short side is faintly visible at the edge. The box is a clear
rectangular cuboid -- a flat folded carton package, the standard
shape used by supermarket dried-pasta brands such as Barilla, De
Cecco or Mutti. It is NOT a tube. It is NOT a cylinder. It is NOT a
tin, can, canister or drum. It has no curved surfaces.

The box is isolated on a fully transparent background. No studio
backdrop, no surrounding surface -- only the box itself against
transparency. Subtle paper-and-board sheen on the front face.

The front face is printed in a two-colour scheme of warm dark red ink
on cream uncoated card. From top to bottom the front of the box
shows: a fictional German-sounding brand name in bold sans-serif at
the top (invent something like "Pastoria Hartweizen" or "Mühlenstolz
Pasta"); a one-line product description in German italic
("Italienische Spaghetti aus 100% Hartweizengrieß"); a stylised
illustration of a small bundle of long spaghetti strands across the
middle of the front face; an allergens line in German near the
bottom ("Enthält: Hartweizengrieß. Kann Spuren von Gluten
enthalten."); a small net-weight indication "500 g" in the lower
corner.

No real brand names, no real logos, no faces, no Italian flag, no
recognisable Italian-brand typography. Do NOT render the package as
a cylinder, tube, tin, can, canister or drum -- only as a flat
rectangular cardboard box.
```

Notes: 1:1 ratio (1024x1024). Brand name must be invented and
German-feeling. The package must read as a flat rectangular carton,
not a cylindrical container. If a generation accidentally renders a
real Italian flag, any "Barilla / De Cecco" cues, or any
cylindrical / tubular / canister-shaped container, regenerate.

---

## 11. olive-oil-bottle

Plays as: the back of a tall olive-oil bottle, the ingredient-label
source for the olive-oil ingredient node. Rustic Italian-feeling
register but no real brand.

```
A close-up product photograph of the back of a tall slender glass
olive-oil bottle, isolated on a fully transparent background. The
bottle is dark green-tinted glass; the contents are not visible
through the back-of-bottle viewpoint. No studio backdrop, no
surrounding surface -- only the bottle itself against transparency.
The curve of the bottle is visible at the edges; subtle glass sheen.

A rectangular paper label is affixed to the back, printed in a
two-colour scheme of dark olive green ink on cream uncoated paper.
From top to bottom the label shows: a fictional Italian-sounding
brand name in elegant serif at the top (invent something like
"Olivara di Toscana" or "Fattoria della Quercia" -- must NOT match
any real brand); a one-line product description in Italian italic
("Olio extra vergine di oliva -- prima spremitura a freddo"); a small
nutritional information panel as a clean two-column table with
values per 100 ml and per portion; an ingredients line ("Ingredienti:
olio extra vergine di oliva 100%"); an allergen / origin note ("Olive
italiane. Prodotto in Italia."); a barcode in the lower left; a small
fictional bottler's address in the lower right with a net-volume
indication "500 ml".

No real brand names, no real logos, no faces, no Italian flag, no
recognisable real-producer typography or coat of arms.
```

Notes: 1024x1536 portrait ratio to match the tall bottle shape.
Brand name must be invented Italian-feeling. If a generation
accidentally renders a real flag or a recognisable producer mark,
regenerate.

---

## Optional 12. heritage-cookbook

Plays as: a 19th-century German cookbook page, vintage heritage anchor
for the source mix. Only generate if we decide to include it.

```
An open page spread from a 19th-century German cookbook, the paper
yellowed and slightly foxed with age, isolated on a fully transparent
background, photographed flat from directly above with warm natural
light. No surrounding surface, no tabletop -- only the open book
itself against transparency. The left page shows a chapter
heading in ornate Fraktur display type at the top, a recipe title below
in a serif Antiqua headline, and the recipe body printed in small
serif type in formal 19th-century German prose written as continuous
paragraphs rather than ingredient lists. A small simple black-and-white
woodcut illustration in the upper right corner shows a single kitchen
utensil or ingredient. Page numbers in the lower corners. Slight ink
bleed where the antique press impressed the type. No modern
photography, no logos, no faces. The page should read as authentically
Victorian-era German.
```

Notes: 4:3 ratio. Optional. Adds a "heritage" anchor to the source mix
but at the cost of one more generation pass and one more visual style
to tune.

---

## 13. connector-calendar

Plays as: a square line-art icon for the Calendar connector panel in
vignette D. Reads as a generic productivity-app calendar at glance.

```
A clean, modern, minimalist line-art icon of a wall calendar, square
1:1 framing, isolated on a perfectly flat, perfectly uniform pure
chromakey green (#00FF00) background. The icon is rendered in a single
clean stroke at uniform 8-pixel weight, dark teal colour. No fill, no
shading, no gradient — just a vector outline. The calendar shape: a
square card with two small clip rings at the top, a header band, and a
3×4 grid of small empty cells. One cell in the grid is highlighted with
a small filled dot to indicate "today". No text, no day names, no
month name, no logos. Crisp edges. The icon fills approximately 70% of
the canvas, centred.
```

Notes: 1:1 ratio. Stroke weight matters — needs to read at projection
distance.

---

## 14. connector-pantry

Plays as: a square line-art icon for the Pantry connector panel.
Reads as a kitchen cupboard at glance.

```
A clean, modern, minimalist line-art icon of a kitchen pantry cupboard,
square 1:1 framing, isolated on a perfectly flat, perfectly uniform
pure chromakey green (#00FF00) background. The icon is rendered in a
single clean stroke at uniform 8-pixel weight, dark teal colour. No
fill, no shading, no gradient — just a vector outline. The cupboard
shape: an upright rectangular cabinet with two doors split down the
middle, two small round door knobs, three horizontal shelves visible
through faint outline. On the shelves: three small abstract
silhouettes representing jars and cans (no labels, no text). No
visible food, no logos. Crisp edges. The icon fills approximately 70%
of the canvas, centred.
```

Notes: 1:1 ratio.

---

## 15. connector-shopping

Plays as: a square line-art icon for the Shopping List connector panel.

```
A clean, modern, minimalist line-art icon of a shopping list on a
clipboard, square 1:1 framing, isolated on a perfectly flat, perfectly
uniform pure chromakey green (#00FF00) background. The icon is
rendered in a single clean stroke at uniform 8-pixel weight, dark teal
colour. No fill, no shading, no gradient — just a vector outline. The
clipboard shape: a rectangular board with a small clip at the top
holding a sheet of paper. On the paper: four horizontal lines
suggesting list items, with three having a small filled tick-mark
checkbox to the left, and the fourth having an empty checkbox. No
text on the lines, no logos. Crisp edges. The icon fills approximately
70% of the canvas, centred.
```

Notes: 1:1 ratio.

---

## 16. connector-budget

Plays as: a square line-art icon for the Budget connector panel.

```
A clean, modern, minimalist line-art icon of a budget tracker, square
1:1 framing, isolated on a perfectly flat, perfectly uniform pure
chromakey green (#00FF00) background. The icon is rendered in a single
clean stroke at uniform 8-pixel weight, dark teal colour. No fill, no
shading, no gradient — just a vector outline. The icon shape: a
stylised wallet card outline with a simple bar chart inside it (three
vertical bars of decreasing height). No currency symbol, no numbers,
no logos. Crisp edges. The icon fills approximately 70% of the canvas,
centred.
```

Notes: 1:1 ratio. Avoids any specific currency to stay
internationally neutral.

---

## Generation discipline

For every prompt, **regenerate** if the result contains:
- a recognisable human face
- any real brand name or logo
- text that reads as a real publication's masthead or copyright
- watermarks, stock-photo overlays, or model-attribution glyphs

If the model keeps inserting a face after a regeneration, add an
explicit "no faces, no people, no hands visible" line to the prompt.
If it keeps inserting branding, add "no logos, no brand marks, no
typography matching any real cookbook publisher."

The output target is **plausibility from one second of glance**, not
fidelity to a real publication.
