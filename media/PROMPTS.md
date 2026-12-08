# Media guide: Mistora

Generate or shoot each item, save it under the folder shown, then run `node scripts/media.mjs import`.

## Rules for realistic results

- **Real brands (Armaf, Lattafa, Rasasi, Davidoff, Ajmal, Fogg, Bella Vita…)**: use the **official product photos** from the brand or your distributor. AI tools change logos and bottle shapes, which misleads buyers and can create trademark problems. Only use AI for your own **Mistora** products, lifestyle backgrounds and banners.
- Photos: **4:5 portrait, at least 1600×2000**, bottle centred, the nozzle clearly visible. Photo 1 = hero shot, 2 = lifestyle/ingredients, 3 = box/packaging.
- Spray videos: **4:5 or 1:1, 3–6 seconds, MP4 (H.264), no audio, under 10 MB**, locked-off camera, same framing as photo 1 so the switch is seamless.
- Banners: **16:9, 1920×1080 or larger**. Keep the **left third calm and darker**, because the headline sits there. Videos: 6–15 s, loopable, under 15 MB.
- Avoid: cartoon or 3D-render looks, text or watermarks inside the image, warped hands, extra bottles.

## Cinematic banners → `media/banners/<NN>-<name>/`

Each folder holds `desktop.jpg` (16:9), optional `mobile.jpg` (9:16), optional `video.mp4`, and `banner.json`:
```json
{ "title": "Find your signature scent", "subtitle": "EDPs, attars and body mists from Arabian, Indian and designer houses.", "cta": "Shop perfumes", "href": "/perfumes", "eyebrow": "New season" }
```

1. `01-signature`: *Cinematic product photograph of a luxurious dark glass perfume bottle standing on black volcanic rock, misty mountain silhouette at dusk behind it, moody low-key lighting, soft rim light outlining the bottle, ultra realistic, 85mm lens, shallow depth of field, empty dark negative space on the left third, 16:9.*
   Video: *Slow cinematic push-in on the same bottle on black rock, drifting fog, a single fine perfume mist sprays from the atomiser and catches the rim light, 8 seconds, photorealistic, no text.*
2. `02-attar`: *Overhead-lit still life of ornate cut-glass attar bottles with golden oil, saffron threads, rose petals and oud wood chips on dark green marble, warm candle light, editorial luxury photography, calm empty space on the left, 16:9.*
3. `03-body-mist`: *Bright airy photograph of pastel body mist bottles on a pink pedestal, soft fabric backdrop, fresh peaches and flowers, gentle mist in the air, high-end beauty advertising, negative space on the left, 16:9.*
4. `04-gifting`: *Luxury perfume gift box opened on a dark green marble table, three amber perfume bottles inside, a white lotus flower beside it, soft window light, premium editorial photography, space for text on the left, 16:9.*

## Products → `media/products/<folder>/`

### Ajmal Oud Attar Mukhallat Attar 12ml Unisex · Attar
Folder: `media/products/ajmal-oud-attar-mukhallat-12ml/`
> Real brand: use the official Ajmal photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a gold small cut-glass attar bottle with a long glass dip-stick stopper (Ajmal Oud Attar Mukhallat Attar 12ml Unisex), dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with saffron, rose, agarwood arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the glass dip-stick lifts out with a glistening drop of golden oil and dabs onto a wrist, the oil sheen spreading, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Ajmal Shamamatul Amber Attar 10ml Unisex · Attar
Folder: `media/products/ajmal-shamamatul-amber-10ml/`
> Real brand: use the official Ajmal photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of an amber small cut-glass attar bottle with a long glass dip-stick stopper (Ajmal Shamamatul Amber Attar 10ml Unisex), warm gold and amber glow, saffron threads, dark velvet, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with cardamom, clove, saffron, rose arranged around it, warm gold and amber glow, saffron threads, dark velvet, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the glass dip-stick lifts out with a glistening drop of golden oil and dabs onto a wrist, the oil sheen spreading, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Ajmal White Musk Roll-on Roll-on 10ml Unisex · Roll-on
Folder: `media/products/ajmal-white-musk-roll-on-10ml/`
> Real brand: use the official Ajmal photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a blush small glass roll-on perfume oil with a steel rollerball (Ajmal White Musk Roll-on Roll-on 10ml Unisex), creamy beige cashmere, soft diffused light, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with aldehydes, white musk, lily arranged around it, creamy beige cashmere, soft diffused light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the rollerball glides across a wrist leaving a glossy oil trail, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Armaf Club de Nuit Intense Eau de Parfum 105ml for Men · Spray Bottle
Folder: `media/products/armaf-club-de-nuit-intense-105ml/`
> Real brand: use the official Armaf photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a black glass perfume spray bottle with atomiser cap (Armaf Club de Nuit Intense Eau de Parfum 105ml for Men), dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with lemon, pineapple, bergamot, birch arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Armaf Club de Nuit Woman Eau de Parfum 105ml for Women · Spray Bottle
Folder: `media/products/armaf-club-de-nuit-woman-105ml/`
> Real brand: use the official Armaf photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a rose glass perfume spray bottle with atomiser cap (Armaf Club de Nuit Woman Eau de Parfum 105ml for Women), soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with orange, bergamot, rose, jasmine arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Armaf Tag Him Uomo Rosso Eau de Toilette 100ml for Men · Spray Bottle
Folder: `media/products/armaf-tag-him-uomo-rosso-100ml/`
> Real brand: use the official Armaf photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a red glass perfume spray bottle with atomiser cap (Armaf Tag Him Uomo Rosso Eau de Toilette 100ml for Men), deep red and black, cinnamon sticks, star anise, dramatic rim light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with cinnamon, lemon, cardamom, lavender arranged around it, deep red and black, cinnamon sticks, star anise, dramatic rim light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Bella Vita CEO Man Eau de Parfum 100ml for Men · Spray Bottle
Folder: `media/products/bella-vita-ceo-man-100ml/`
> Real brand: use the official Bella Vita photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a brown glass perfume spray bottle with atomiser cap (Bella Vita CEO Man Eau de Parfum 100ml for Men), dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with grapefruit, lemon, lavender, cardamom arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Bella Vita Glam Woman Eau de Parfum 100ml for Women · Spray Bottle
Folder: `media/products/bella-vita-glam-woman-100ml/`
> Real brand: use the official Bella Vita photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a rose glass perfume spray bottle with atomiser cap (Bella Vita Glam Woman Eau de Parfum 100ml for Women), soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with raspberry, mandarin, rose, jasmine arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Bella Vita His & Hers Gift Box Gift Set 80ml Unisex · Gift Set
Folder: `media/products/bella-vita-his-hers-gift-box-80ml/`
> Real brand: use the official Bella Vita photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a purple luxury perfume gift box set with bottles (Bella Vita His & Hers Gift Box Gift Set 80ml Unisex), peach and vanilla tones, ripe fruit, caramel drizzle, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with apple, mandarin, rose, lavender arranged around it, peach and vanilla tones, ripe fruit, caramel drizzle, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the box lid lifts and one bottle sprays a fine mist, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Bella Vita Strawberry Crush Body Mist Body Mist 250ml for Women · Body Mist
Folder: `media/products/bella-vita-strawberry-crush-body-mist-250ml/`
> Real brand: use the official Bella Vita photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a pink tall plastic body mist spray bottle (Bella Vita Strawberry Crush Body Mist Body Mist 250ml for Women), peach and vanilla tones, ripe fruit, caramel drizzle, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with strawberry, pear, peony arranged around it, peach and vanilla tones, ripe fruit, caramel drizzle, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand pumps the bottle and a wide, soft, airy cloud of mist blooms and drifts, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Davidoff Cool Water Eau de Toilette 125ml for Men · Spray Bottle
Folder: `media/products/davidoff-cool-water-125ml/`
> Real brand: use the official Davidoff photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a blue glass perfume spray bottle with atomiser cap (Davidoff Cool Water Eau de Toilette 125ml for Men), deep ocean blue, splashing water, wet stones, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with mint, lavender, sea notes, geranium arranged around it, deep ocean blue, splashing water, wet stones, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Davidoff Cool Water Woman Eau de Toilette 100ml for Women · Spray Bottle
Folder: `media/products/davidoff-cool-water-woman-100ml/`
> Real brand: use the official Davidoff photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of an aqua glass perfume spray bottle with atomiser cap (Davidoff Cool Water Woman Eau de Toilette 100ml for Women), bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with melon, lemon, pineapple, lotus arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Fogg Fogg Marco Deodorant 150ml for Men · Deodorant
Folder: `media/products/fogg-fogg-marco-150ml/`
> Real brand: use the official Fogg photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a black aluminium deodorant aerosol can (Fogg Fogg Marco Deodorant 150ml for Men), bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with lemon, mint, lavender arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the aerosol releases a continuous dense jet of fine spray, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Fogg Fogg Napoleon Deodorant 150ml for Men · Deodorant
Folder: `media/products/fogg-fogg-napoleon-150ml/`
> Real brand: use the official Fogg photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a brown aluminium deodorant aerosol can (Fogg Fogg Napoleon Deodorant 150ml for Men), dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with bergamot, geranium arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the aerosol releases a continuous dense jet of fine spray, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Lattafa Asad Eau de Parfum 100ml for Men · Spray Bottle
Folder: `media/products/lattafa-asad-100ml/`
> Real brand: use the official Lattafa photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of an amber glass perfume spray bottle with atomiser cap (Lattafa Asad Eau de Parfum 100ml for Men), deep red and black, cinnamon sticks, star anise, dramatic rim light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with black pepper, pineapple, tobacco, coffee arranged around it, deep red and black, cinnamon sticks, star anise, dramatic rim light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Lattafa Khamrah Eau de Parfum 100ml Unisex · Spray Bottle
Folder: `media/products/lattafa-khamrah-100ml/`
> Real brand: use the official Lattafa photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a gold glass perfume spray bottle with atomiser cap (Lattafa Khamrah Eau de Parfum 100ml Unisex), warm gold and amber glow, saffron threads, dark velvet, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with cinnamon, nutmeg, bergamot, dates arranged around it, warm gold and amber glow, saffron threads, dark velvet, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Lattafa Yara Eau de Parfum 100ml for Women · Spray Bottle
Folder: `media/products/lattafa-yara-100ml/`
> Real brand: use the official Lattafa photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a pink glass perfume spray bottle with atomiser cap (Lattafa Yara Eau de Parfum 100ml for Women), peach and vanilla tones, ripe fruit, caramel drizzle, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with orchid, heliotrope, mandarin, tropical fruits arranged around it, peach and vanilla tones, ripe fruit, caramel drizzle, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Ambre Nuit Eau de Parfum 100ml Unisex · Spray Bottle
Folder: `media/products/mistora-ambre-nuit-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of an amber glass perfume spray bottle with atomiser cap, warm gold and amber glow, saffron threads, dark velvet, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with saffron, cardamom, bergamot, labdanum arranged around it, warm gold and amber glow, saffron threads, dark velvet, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Cèdre Bleu Eau de Parfum 100ml for Men · Spray Bottle
Folder: `media/products/mistora-cedre-bleu-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of a blue glass perfume spray bottle with atomiser cap, deep ocean blue, splashing water, wet stones, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with sea notes, grapefruit, mint, lavender arranged around it, deep ocean blue, splashing water, wet stones, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Iris Poudré Eau de Parfum 100ml for Women · Spray Bottle
Folder: `media/products/mistora-iris-poudre-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of a violet glass perfume spray bottle with atomiser cap, creamy beige cashmere, soft diffused light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pear, pink pepper, iris, violet arranged around it, creamy beige cashmere, soft diffused light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Néroli Soleil Eau de Parfum 100ml Unisex · Spray Bottle
Folder: `media/products/mistora-neroli-soleil-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of an orange glass perfume spray bottle with atomiser cap, bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with neroli, bergamot, mandarin, orange blossom arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Oud Impérial Extrait de Parfum 50ml for Men · Spray Bottle
Folder: `media/products/mistora-oud-imperial-extrait-50ml/`
- **1.jpg**: *Ultra realistic product photograph of a black glass perfume spray bottle with atomiser cap, dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with saffron, pink pepper, oud, rose arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Rose Velours Eau de Parfum 100ml for Women · Spray Bottle
Folder: `media/products/mistora-rose-velours-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of a rose glass perfume spray bottle with atomiser cap, soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with lychee, bergamot, pink pepper, damask rose arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Santal Musc Eau de Parfum 100ml Unisex · Spray Bottle
Folder: `media/products/mistora-santal-musc-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of a gold glass perfume spray bottle with atomiser cap, creamy beige cashmere, soft diffused light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pear, cardamom, iris, sandalwood arranged around it, creamy beige cashmere, soft diffused light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Amber Woods Reed Diffuser Room & Car 200ml Unisex · Room & Car
Folder: `media/products/mistora-select-amber-woods-reed-diffuser-200ml/`
- **1.jpg**: *Ultra realistic product photograph of an amber glass reed diffuser with rattan sticks, dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with orange, cinnamon, clove arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: fragrant wisps rise softly from the reeds, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Coconut Lime Mist Body Mist 200ml Unisex · Body Mist
Folder: `media/products/mistora-select-coconut-lime-mist-200ml/`
- **1.jpg**: *Ultra realistic product photograph of a lime tall plastic body mist spray bottle, bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with lime, coconut water, jasmine arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand pumps the bottle and a wide, soft, airy cloud of mist blooms and drifts, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Discovery Miniature Vial Miniature 5ml Unisex · Miniature
Folder: `media/products/mistora-select-discovery-miniature-vial-5ml/`
- **1.jpg**: *Ultra realistic product photograph of a violet tiny 5 ml perfume miniature vial, creamy beige cashmere, soft diffused light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pear, iris arranged around it, creamy beige cashmere, soft diffused light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a fingertip presses the tiny atomiser and a short, delicate mist puffs out, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Elixir Oud Royale Parfum 50ml Unisex · Spray Bottle
Folder: `media/products/mistora-select-elixir-oud-royale-50ml/`
- **1.jpg**: *Ultra realistic product photograph of a brown glass perfume spray bottle with atomiser cap, dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with saffron, pink pepper, oud, rose arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Jasmine Solid Perfume Solid Perfume 15ml for Women · Solid Perfume
Folder: `media/products/mistora-select-jasmine-solid-perfume-15ml/`
- **1.jpg**: *Ultra realistic product photograph of a gold round metal solid perfume compact, lid open showing the balm, soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with bergamot, jasmine sambac arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a fingertip swirls the balm and touches the wrist, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Kannauj Gulab Ittar Attar 8ml for Women · Attar
Folder: `media/products/mistora-select-kannauj-gulab-ittar-8ml/`
- **1.jpg**: *Ultra realistic product photograph of a rose small cut-glass attar bottle with a long glass dip-stick stopper, soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with rose, rose, geranium arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the glass dip-stick lifts out with a glistening drop of golden oil and dabs onto a wrist, the oil sheen spreading, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Luxury Discovery Trio Gift Set 90ml Unisex · Gift Set
Folder: `media/products/mistora-select-luxury-discovery-trio-90ml/`
- **1.jpg**: *Ultra realistic product photograph of a rose luxury perfume gift box set with bottles, soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with bergamot, pear, rose, oud arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the box lid lifts and one bottle sprays a fine mist, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Neroli Breeze Cologne Eau de Cologne 150ml Unisex · Spray Bottle
Folder: `media/products/mistora-select-neroli-breeze-cologne-150ml/`
- **1.jpg**: *Ultra realistic product photograph of a lime glass perfume spray bottle with atomiser cap, bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with neroli, lemon, bergamot, orange blossom arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Rose Oud Pocket Perfume Pocket Spray 18ml Unisex · Pocket Spray
Folder: `media/products/mistora-select-rose-oud-pocket-perfume-18ml/`
- **1.jpg**: *Ultra realistic product photograph of a red slim pocket perfume spray, 20 ml, dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with saffron, rose arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a thumb presses the pocket spray and a fine mist puffs out sideways, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Sandal Roll-on Roll-on 8ml for Men · Roll-on
Folder: `media/products/mistora-select-sandal-roll-on-8ml/`
- **1.jpg**: *Ultra realistic product photograph of an amber small glass roll-on perfume oil with a steel rollerball, dark walnut wood, smoky amber light, sandalwood chips, studio lighting, crisp reflections on the glass, centred, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with cardamom, sandalwood arranged around it, dark walnut wood, smoky amber light, sandalwood chips, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the rollerball glides across a wrist leaving a glossy oil trail, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Silk Petal Hair Mist Hair Mist 100ml for Women · Hair Mist
Folder: `media/products/mistora-select-silk-petal-hair-mist-100ml/`
- **1.jpg**: *Ultra realistic product photograph of a blush elegant hair mist spray bottle, soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pear, freesia, peony, rose arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a gentle veil of soft mist floats down over glossy hair, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Vanilla Cashmere Mist Body Mist 250ml for Women · Body Mist
Folder: `media/products/mistora-select-vanilla-cashmere-mist-250ml/`
- **1.jpg**: *Ultra realistic product photograph of an orange tall plastic body mist spray bottle, warm gold and amber glow, saffron threads, dark velvet, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pear, vanilla orchid arranged around it, warm gold and amber glow, saffron threads, dark velvet, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand pumps the bottle and a wide, soft, airy cloud of mist blooms and drifts, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Select Velvet Iris Extrait Parfum 50ml for Women · Spray Bottle
Folder: `media/products/mistora-select-velvet-iris-extrait-50ml/`
- **1.jpg**: *Ultra realistic product photograph of a violet glass perfume spray bottle with atomiser cap, creamy beige cashmere, soft diffused light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pear, pink pepper, iris, violet arranged around it, creamy beige cashmere, soft diffused light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Mistora Thé Vert Eau de Parfum 100ml Unisex · Spray Bottle
Folder: `media/products/mistora-the-vert-edp-100ml/`
- **1.jpg**: *Ultra realistic product photograph of a green glass perfume spray bottle with atomiser cap, bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with green tea, lemon, mint, jasmine arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Nike Nike Up or Down Women Deodorant 200ml for Women · Deodorant
Folder: `media/products/nike-nike-up-or-down-women-200ml/`
> Real brand: use the official Nike photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a violet aluminium deodorant aerosol can (Nike Nike Up or Down Women Deodorant 200ml for Women), soft blush pink silk, rose petals, morning light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with peach, rose, freesia arranged around it, soft blush pink silk, rose petals, morning light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the aerosol releases a continuous dense jet of fine spray, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Park Avenue Park Avenue Voyage Deodorant 150ml for Men · Deodorant
Folder: `media/products/park-avenue-park-avenue-voyage-150ml/`
> Real brand: use the official Park Avenue photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a blue aluminium deodorant aerosol can (Park Avenue Park Avenue Voyage Deodorant 150ml for Men), deep ocean blue, splashing water, wet stones, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with sea notes, lemon, lavender arranged around it, deep ocean blue, splashing water, wet stones, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the aerosol releases a continuous dense jet of fine spray, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Rasasi Hawas Ice Eau de Parfum 100ml for Men · Spray Bottle
Folder: `media/products/rasasi-hawas-ice-100ml/`
> Real brand: use the official Rasasi photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of an aqua glass perfume spray bottle with atomiser cap (Rasasi Hawas Ice Eau de Parfum 100ml for Men), bright daylight, sliced citrus, water droplets, mint leaves, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with mint, lemon, apple, sea notes arranged around it, bright daylight, sliced citrus, water droplets, mint leaves, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a soft light background, slow motion, photorealistic, 4 seconds, no text.*

### Rasasi Hawas Pocket Spray Pocket Spray 20ml for Men · Pocket Spray
Folder: `media/products/rasasi-hawas-pocket-spray-20ml/`
> Real brand: use the official Rasasi photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a blue slim pocket perfume spray, 20 ml (Rasasi Hawas Pocket Spray Pocket Spray 20ml for Men), deep ocean blue, splashing water, wet stones, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with bergamot, apple, sea notes arranged around it, deep ocean blue, splashing water, wet stones, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a thumb presses the pocket spray and a fine mist puffs out sideways, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Rasasi Hawas for Him Eau de Parfum 100ml for Men · Spray Bottle
Folder: `media/products/rasasi-hawas-for-him-100ml/`
> Real brand: use the official Rasasi photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a blue glass perfume spray bottle with atomiser cap (Rasasi Hawas for Him Eau de Parfum 100ml for Men), deep ocean blue, splashing water, wet stones, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with bergamot, apple, cinnamon, sea notes arranged around it, deep ocean blue, splashing water, wet stones, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: a hand presses the atomiser and a fine, glittering mist of tiny droplets bursts sideways in a cone, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*

### Wild Stone Wild Stone Edge Deodorant 150ml for Men · Deodorant
Folder: `media/products/wild-stone-wild-stone-edge-150ml/`
> Real brand: use the official Wild Stone photos for 1.jpg and 3.jpg. AI is fine for the 2.jpg lifestyle background only.
- **1.jpg**: *Ultra realistic product photograph of a red aluminium deodorant aerosol can (Wild Stone Wild Stone Edge Deodorant 150ml for Men), deep red and black, cinnamon sticks, star anise, dramatic rim light, studio lighting, crisp reflections on the glass, centred, nozzle clearly visible, 4:5, no text.*
- **2.jpg**: *Lifestyle photo of the same bottle with pink pepper, grapefruit, cardamom arranged around it, deep red and black, cinnamon sticks, star anise, dramatic rim light, editorial beauty photography, 4:5.*
- **spray.mp4**: *Locked-off macro shot, same framing as photo 1: the aerosol releases a continuous dense jet of fine spray, droplets catching the light against a dark background, slow motion, photorealistic, 4 seconds, no text.*
