# Theme design checkpoint — December 15, 2026

## Approved and implemented
Sacred Colors: Techelet, Argaman, Tola'at Shani, Malchus. Mishkan: Precious Metals (curved sculpted metalwork), Atzei Shittim (natural knots and joinery), Choshen (four rows of three stones, gold chains, gemstone progress), Bigdei Kehunah (linen neckline and sash in light mode; blue Me'il hem with bells and woven pomegranates in dark mode). All source refinements are in app/theme-navigation.css through commit 209de0d045628dfd50d7a7238b0cab9dae56fc4a.

## Kiddush — artwork approved, implementation pending
Approved reference: generated becher image, generation ID 08922f52-165c-4546-a8a1-091b167d724e, original conversation attachment file_00000000043481f598e15558d7cbdcda. Preserve exact silhouette and proportions: tall gently flared bowl, broad concave polished silver panels, narrow ornate rim, visible gold lining, stepped collar, slender stem, faceted pedestal, wide scalloped flower-shaped saucer. User approved the rendering but asked for slightly less photorealistic treatment. Do not substitute a generic trophy or simplify proportions in header. Use the same artwork scaled down, normal navigation height, burgundy palette, bordered controls and existing wine progress. Reference image itself is not included in this text commit.

## Havdalah — composition direction only; artwork not approved
Light mode full ritual set; dark mode hand holding braided candle upright with warm flame. Stay within normal header height, elegant SVG-style artwork, existing logo and typography, consistent controls. Rejected photorealistic advertising-style banner must not be implemented.

## Shared design rules
Normal nav height for all except immersive Seasons. Artwork fills available header space naturally without a rectangular boundary, controls remain legible and tappable, no unnecessary layout changes. Verify mobile and desktop actual rendering after deploy.
