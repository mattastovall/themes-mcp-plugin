# Character assets

Adapted from [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html), [Standard edition](https://quaternius.itch.io/universal-base-characters), CC0 1.0. See License_Standard.txt. The downloaded Standard ZIP had SHA-256 fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40.

adult-a uses Superhero Male and SimpleParted hair. adult-b uses Superhero Female and Buns hair. Both retain the humanoid skeleton, skinning and finger bones. The derivatives use flat materials in place of image maps, separate clothing regions, fitted hair and attached footwear. They are scale and movement references, with athletic proportions and no facial animation. See ../references/humanoid.md for the controls.

## Facial geometry

[Google GNM](https://github.com/google/gnm) commit 6a05f3d61b80f5d486a1587c180e56f306483cba supplies the unchanged sparse landmark table in gnm-landmarks.txt. See GNM-LICENSE.txt (Apache 2.0). The plugin fetches [Google GNM v3 OpenXR](https://huggingface.co/google/gnm-v3) on first face bake. The derived GLB includes fitted geometry, a trimmed neck, vertex colors, skinned joints, reduced morphs and a supplemental age control. Keep this notice and the license with redistributed derivatives. The optional local fitter uses Google's MediaPipe Face Landmarker float16 v1. Model URLs and checksums are pinned in the scripts.
