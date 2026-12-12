// Generates every texture that is NOT in the reference JPGs, drawn from
// scratch in scripts/art/city-originals.mjs (city palette sampled from /refs).
// Reference-derived textures (hero/bandit/boss sheets, grounds, city props,
// hero portrait) come from `npm run import:refs`.
import path from 'node:path';
import { makeCityTileset } from './art/city-tiles.mjs';
import * as A from './art/city-originals.mjs';

const OUT = path.resolve('public/assets/city');
const at = (file) => path.join(OUT, file);

console.log('Generando texturas originales de la ciudad nevada...');

makeCityTileset().save(at('tileset.png'));

// characters + portraits (from scratch, based on the reference characters)
A.makeElderSheet().save(at('elder.png'));
A.makeSpiritSheet().save(at('spirit.png'));
A.makeVillagerSheet().save(at('villager.png'));
A.makeElderPortrait().save(at('portrait-elder.png'));
A.makeSpiritPortrait().save(at('portrait-spirit.png'));
A.makeVillagerPortrait().save(at('portrait-villager.png'));

// props
A.makeTree().save(at('tree.png'));
A.makeBush().save(at('bush.png'));
A.makeRock().save(at('rock.png'));
A.makeStump().save(at('stump.png'));
A.makeHouse().save(at('house.png'));
A.makeWell().save(at('well.png'));
A.makeFence().save(at('fence.png'));
A.makeSign().save(at('sign.png'));
A.makeBramble().save(at('bramble.png'));
A.makeChest(false).save(at('chest.png'));
A.makeChest(true).save(at('chest-open.png'));
A.makeTorch(false).save(at('torch-off.png'));
A.makeTorch(true).save(at('torch-lit.png'));
A.makePost().save(at('post.png'));
A.makeBlock().save(at('block.png'));
A.makePlate(false).save(at('plate.png'));
A.makePlate(true).save(at('plate-on.png'));
A.makeDoor(false).save(at('door.png'));
A.makeDoor(true).save(at('door-open.png'));
A.makeTablet().save(at('tablet.png'));
A.makeAltar().save(at('altar.png'));
A.makeSpectralBridge().save(at('spectral-bridge.png'));
A.makeFlowerPatch(0).save(at('flower-patch-0.png'));
A.makeFlowerPatch(1).save(at('flower-patch-1.png'));
A.makeFlowerPatch(2).save(at('flower-patch-2.png'));
A.makePebbles().save(at('pebbles.png'));
A.makeGrassTuft().save(at('grass-tuft.png'));
A.makeMushroomCluster().save(at('mushrooms.png'));
A.makeFallenLog().save(at('fallen-log.png'));
A.makeLilyPad().save(at('lily-pad.png'));
A.makeCattail().save(at('cattail.png'));
A.makePot().save(at('pot.png'));
A.makeBarrel().save(at('barrel.png'));
A.makeBerryBush(true).save(at('berry-bush.png'));
A.makeBerryBush(false).save(at('berry-bush-empty.png'));
A.makeCampfire().save(at('campfire.png'));
A.makeLanternPost().save(at('lantern-post.png'));
A.makeStatue().save(at('statue.png'));

// UI + FX
A.makeHeart(true).save(at('heart-full.png'));
A.makeHeart(false).save(at('heart-empty.png'));
A.makeLampIcon('warm').save(at('lamp-warm.png'));
A.makeLampIcon('spectral').save(at('lamp-spectral.png'));
A.makeWhipIcon().save(at('whip.png'));
A.makeScrollIcon().save(at('scroll.png'));
A.makeBigLantern().save(at('lantern-big.png'));
A.makeAmberShard().save(at('amber.png'));
A.makeGlow().save(at('glow.png'));
A.makeSpark().save(at('spark.png'));
A.makeEmber().save(at('ember.png'));
A.makeFog().save(at('fog.png'));
A.makeShadow().save(at('shadow.png'));
A.makeSnowflake().save(at('leaf.png'));
A.makeVignette().save(at('vignette.png'));
A.makeLightShaft().save(at('light-shaft.png'));
A.makeReticle().save(at('reticle.png'));

console.log('Listo.');
