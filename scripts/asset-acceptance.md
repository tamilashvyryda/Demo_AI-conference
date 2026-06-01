# Asset acceptance criteria

Apply per generated source image before commit. Anything that fails a
**MUST** triggers regeneration. SHOULD failures are tuneable via prompt
adjustment but not auto-blocking.

## All assets

| Rule | Level |
|---|---|
| PNG with alpha channel (transparent background) | MUST |
| Subject isolated -- no surrounding surface, tabletop, marble, grey backdrop *outside* the subject's frame | MUST |
| No recognisable real human face | MUST |
| No real brand name, logo or trademark visible anywhere | MUST |
| No real publication masthead, copyright line or attribution | MUST |
| No watermark, stock-photo overlay or model-attribution glyph | MUST |
| Reads as the intended source type within ~1 second of glance | MUST |
| Sharp focus on the subject; soft / shallow DoF only where the prompt asks for it | SHOULD |
| Generated text is plausibly German where applicable (recipe titles, headings, brand names) | SHOULD |
| Lighting matches the prompt direction (warm natural / neutral overhead / etc.) | SHOULD |

## Per-asset

### handwritten-card

- MUST: handwritten cursive visible as the dominant content
- MUST: cardstock-and-not-modern-paper appearance (slightly yellowed, unlined)
- SHOULD: a faint coffee-cup ring stain present
- SHOULD: a small flour smudge present
- SHOULD: recipe title looks German (e.g. "Apfelkuchen ...")
- MUST NOT: any visible hand or finger in frame
- MUST NOT: a tabletop or wood-grain background behind the card

### blog-screenshot

- MUST: browser window chrome visible (window controls, tab bar, URL bar)
- MUST: fictional German food-blog domain in the URL (.de TLD, invented name)
- MUST: blog page below the browser chrome with a hero food photograph
- MUST: avatar in the upper-right of the page shows back-of-head only, no facial features
- SHOULD: cream / olive / terracotta palette
- SHOULD: "Zutaten" and "Zubereitung" section headings legible
- MUST NOT: any desktop wallpaper, OS dock or system context outside the browser window
- MUST NOT: any real domain name (no chefkoch.de, no .com domains of real chefs)

### magazine-spread

- MUST: two-page spread visible with the centre spine
- MUST: hero food photograph fills the left page edge-to-edge
- MUST: editorial recipe layout on the right page (headline, subhead, ingredients column, numbered steps)
- SHOULD: warm cream / olive / red / terracotta palette
- SHOULD: subtle paper-sheen indicating glossy magazine stock
- SHOULD: Italian-influenced typographic register (serif italic headline)
- MUST NOT: any magazine masthead, issue number or page number that looks real
- MUST NOT: surface / backdrop *behind* the spread (any surface should appear *inside* the hero photo on the left page only)

### cookbook-page

- MUST: open hardcover book visible
- MUST: large studio food photograph on one page
- MUST: clean modern recipe layout on the other page (sans-serif title, three small icons, ingredient column, numbered steps)
- SHOULD: one bold accent colour used sparingly (deep orange or red)
- SHOULD: page number visible
- MUST NOT: surface / tabletop *behind* the book (any background should appear *inside* the food photo on the left page only)
- MUST NOT: any real publisher name or ISBN

### tinned-food-label

- MUST: cylindrical curve of the tin visible at the edges
- MUST: two-colour print scheme (dark ink on light paper)
- MUST: fictional German brand name as the prominent label heading
- MUST: ingredients list with "Enthält:" allergen line in German
- SHOULD: nutritional information panel visible
- SHOULD: barcode visible
- MUST NOT: any backdrop / surface behind the tin
- MUST NOT: real brand name (no Mutti, no Cirio, no Italian flag references)

### dietary-guide

- MUST: A4-portrait leaflet visible as a single page
- MUST: four sections representing vegan, vegetarian, gluten-free, peanut-allergy
- MUST: clinical layout (sans-serif, deep blue ink on white, sober)
- SHOULD: small symbolic icons in the left margin per section
- SHOULD: fictional health-authority-style header
- MUST NOT: any real institutional name (no BMG, no DGE, no WHO, no NHS, no FDA)
- MUST NOT: surface / tabletop behind the leaflet

### sisig-youtube

- MUST: rectangular video-player frame visible (no surrounding browser/web chrome)
- MUST: sizzling sisig dish in the hero composition (chopped pork-belly, onion, chili, egg)
- MUST: invented channel-name overlay (e.g. "Tita Bernadette's Kitchen")
- MUST: any visible human is back-of-head only, no facial features
- SHOULD: video-player progress bar + timestamp visible
- MUST NOT: any real YouTube logo, subscribe button, or watermark
- MUST NOT: any real face

### stifado-cookbook

- MUST: open hardcover book visible
- MUST: hero stew photograph clearly readable as stifado (beef + pearl onions + dark red sauce)
- MUST: recipe layout on the other page with title "Stifado" (or similar)
- MUST: ingredient column legible enough to read at least 3 of: beef, onion, garlic, red wine, tomato passata, bay leaves, olive oil
- SHOULD: warm cream / red accent palette
- MUST NOT: surface / tabletop behind the book
- MUST NOT: any real publisher name or ISBN

### chickpea-blog

- MUST: browser window chrome visible (window controls, tab bar, URL bar)
- MUST: fictional weeknight-cooking domain in the URL (invented, must not match a real site)
- MUST: hero photograph of a chickpea curry bowl, top-down, golden colour
- MUST: avatar in the upper-right shows back-of-head only, no facial features
- SHOULD: ingredient list mentions chickpeas, coconut milk, curry spice
- MUST NOT: any desktop wallpaper, OS dock or system context outside the browser window
- MUST NOT: any real domain name

### pasta-package

- MUST: cylindrical cardboard pasta-box curve visible at the edges
- MUST: two-colour print scheme (dark ink on light paper)
- MUST: fictional German-sounding brand name as the prominent label heading
- MUST: ingredient / allergen line in German ("Enthält:" or "Kann Spuren von ...")
- SHOULD: nutritional information panel visible
- SHOULD: barcode visible
- SHOULD: net weight "500 g" visible
- MUST NOT: any backdrop / surface behind the box
- MUST NOT: real brand name (no Barilla, De Cecco, Buitoni, etc.)
- MUST NOT: Italian flag or any recognisable Italian-brand typography

### olive-oil-bottle

- MUST: tall slender bottle silhouette visible (dark-green-tinted glass)
- MUST: rectangular paper label affixed to the bottle
- MUST: two-colour print scheme on the label
- MUST: fictional Italian-sounding brand name on the label
- MUST: Italian ingredient / origin line ("olio extra vergine di oliva" or equivalent)
- SHOULD: barcode visible
- SHOULD: net volume "500 ml" visible
- MUST NOT: any backdrop / surface behind the bottle
- MUST NOT: real brand name (no Bertolli, Filippo Berio, Monini, etc.)
- MUST NOT: Italian flag or coat of arms

## Evaluation procedure

1. After generation, the eval pass loads each PNG via the Read tool and inspects against the criteria above.
2. Any MUST failure: regenerate with a prompt tweak addressing the specific failure mode (e.g. "no human hand in frame", "no surface behind the subject").
3. SHOULD failures: note for the next iteration; do not block commit.
4. After three regeneration attempts on a single asset without satisfying a MUST, escalate -- the prompt itself needs rethinking.
