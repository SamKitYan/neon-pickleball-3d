# NEON PICKLEBALL 3D · Harbour Cup

A browser pickleball game with a Hong Kong harbour title illustration, four robot loadouts, three courts, configurable controls and Traditional Chinese / English menus.

## Play this branch

Run `node server.js` from the project directory and open http://127.0.0.1:8787/ in a WebGL 2 browser. No build step is required. Three.js 0.170.0 and PeerJS 1.5.4 load from their CDNs. The [public game](https://samkityan.github.io/neon-pickleball-3d/) follows the deployment branch and can differ from this version.

- Select **Play vs AI** for a match with the current options. **Match setup** changes singles or doubles, difficulty, skills, score target, court, chassis and colours.
- Open **Match setup** → **Model views** to inspect your robot and paint from four angles. **Concept art** shows the corresponding illustration in the original colours. The suits in `js/chassis.js` use the existing animated skeleton. Reference artwork in `assets/sheets` loads only when the gallery opens.
- Open **Motion** beside the robot selector to rotate the equipped suit and loop its stance, forehand, point reactions and special move. The preview slows down swings and special moves. Match timing is unchanged.
- Pick paint, a stock, twin-stripe or checkered finish, a helmet, a paddle shape and a rim colour independently. These choices are cosmetic. A chassis starts with its own equipment when selected. Explicit paddle choices override the playstyle's suggested shape. Both peers use the same cosmetic IDs.
- Only a scoring rally triggers a win or loss pose. A change of server has no point reaction. The four rigs share locomotion clips, with separate upper-body motion in `js/motion.js`, cel shading in `js/ink.js` and hinged armour in `js/chassis.js`.
- Move and aim with WASD. Space serves or drives. Hold during a rally to charge. J dinks or drop-serves, K lobs, I spins and L smashes. Esc pauses solo play. Key assignments can be changed under Settings.
- On touch screens, use the left stick and the shot buttons on the right. Hold Hit to charge during a rally.
- In Skill mode, E dashes with 25 energy or activates the equipped special at 100. Classic mode hides those controls.
- Side-out scoring with a two-point margin applies at 7, 11, 15 or 21. Doubles opens at 0-0-2. The game includes timing assistance and arcade physics.
- For an online game, join the same room before the host starts. AI fills empty slots. Availability depends on PeerJS and a working WebRTC path between peers.

## Browser regression suite

Use Python 3.10+, Node and a Chromium build with WebGL 2. From the repository root run

```sh
python -m pip install playwright
python -m playwright install chromium
npm install --no-save --no-package-lock three@0.170.0 peerjs@1.5.4 peer@1.0.2
python tests/regression.py
```

The suite runs a local server on port 8787. It uses npm copies of the browser dependencies, advances simulation time explicitly and tests two tabs with a local message fixture. This covers the game's room protocol independently of WebRTC. To exercise real data channels on a machine with local ICE connectivity run `WEBRTC=1 python tests/regression.py` (also uses port 9001). Neither mode measures public matchmaking availability, end-to-end latency or device frame rate.
