"""Deterministic browser checks. See README for the three npm fixtures and Playwright."""
import os
from contextlib import nullcontext
import subprocess
from contextlib import contextmanager
from pathlib import Path
from time import sleep
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MODULES = Path(os.environ.get("FIXTURES", ROOT / "node_modules")).resolve()
URL = "http://127.0.0.1:8787/"
REAL_RTC = os.getenv("WEBRTC") == "1"


@contextmanager
def server(cmd, url):
    proc = subprocess.Popen(cmd, cwd=ROOT)
    try:
        for _ in range(80):
            if proc.poll() is not None:
                raise RuntimeError("Test server exited")
            try:
                with urlopen(url, timeout=1):
                    break
            except OSError:
                sleep(0.1)
        else:
            raise RuntimeError("Test server did not start")
        yield
    finally:
        proc.terminate()
        proc.wait()


def new_client(browser, errors, touch=False):
    page = browser.new_page()
    page.set_viewport_size({"width": 390 if touch else 1100, "height": 844})
    if not touch:
        page.context.new_cdp_session(page).send('Emulation.setTouchEmulationEnabled', {'enabled': False})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text)
            if msg.type == "error" and "Shader Error" in msg.text else None)
    # Same libraries as the import map, without needing the public CDN or PeerJS cloud.
    page.route("https://cdn.jsdelivr.net/npm/three@0.170.0/**", lambda r: r.fulfill(
        path=MODULES / "three" / r.request.url.split("0.170.0/")[1]))
    page.route("https://unpkg.com/**", lambda r: r.fulfill(
        path=MODULES / "peerjs/dist/peerjs.min.js" if REAL_RTC else ROOT / "tests/peer-fixture.js"))
    network = (ROOT / "js/network.js").read_text().replace(
        "{ debug: 0 }", "{ host:'127.0.0.1', port:9001, path:'/', secure:false, config:{ iceServers:[] } }")
    page.route("**/js/network.js", lambda r: r.fulfill(body=network, content_type="text/javascript"))
    # Advance the real game loop by hand to avoid depending on GPU speed.
    main = (ROOT / "js/main.js").read_text().replace("const game = new PickleballGame",
        "PickleballGame.prototype._animate = () => {}; const game = window.game = new PickleballGame")
    page.route("**/js/main.js", lambda r: r.fulfill(body=main, content_type="text/javascript"))
    page.goto(URL)
    page.wait_for_selector("#quick-play:enabled")
    return page


def solo(p):
    p.click("#home-help")
    p.keyboard.press("Escape")
    assert p.is_hidden("#rules-modal")
    p.keyboard.press("j")
    p.click("#quick-play")
    p.evaluate("game._stepSimulation(1/60)")
    assert p.evaluate("game.state.phase") == "serve"
    p.click("#settings-menu-btn")
    p.click("#keys-btn")
    p.click('[data-kb-action="drive"]')
    p.keyboard.press("l")
    p.keyboard.press("Escape")
    assert p.evaluate("game.keybinds.smash") == "Space"
    assert "[L]" in p.inner_text("#serve-prompt")
    p.click("#btn-resume")
    p.keyboard.press("l")
    p.evaluate("game._stepSimulation(1/60)")
    assert p.evaluate("game.ball.active && game.state.phase === 'rally'")
    p.keyboard.down("w")
    p.keyboard.down("l")
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    assert p.evaluate("game.state.phase === 'paused' && !game.spaceHeld && !game.keys.size")
    p.keyboard.up("w")
    p.keyboard.up("l")
    p.keyboard.press("Escape")
    p.evaluate("for(let i=0;i<300 && game.state.phase==='rally';i++) game._stepSimulation(1/60)")
    assert p.evaluate("game.state.phase") == "point_end"
    print("PASS solo, serve, key swap, blur, pause, AI rally")
    p.click("#btn-hud-menu")
    p.click("#home-setup")
    p.click('[data-gear="technique"]')
    p.click('[data-gear="teardrop"]')
    p.click('[data-gear="sprint"]')
    p.click('#custom-armor-row button:nth-child(5)')
    p.click('#custom-paddle-row button:nth-child(7)')
    p.click("#view-motion")
    p.wait_for_selector('#stage-frame canvas')
    for action in ['swing', 'win', 'loss', 'skill', 'idle']:
        button = p.locator(f'#stage-actions [data-preview="{action}"]')
        button.click()
        assert button.get_attribute('aria-pressed') == 'true'
    p.click("#show-model")
    assert p.locator("#stage-frame canvas").count() == 0
    p.wait_for_function("""() => {
      const images = [...document.querySelectorAll('#suit-views figure img')];
      return images.length === 4 && images.every(i => i.naturalWidth && i.src.startsWith('data:image/png'));
    }""")
    p.click("#show-art")
    p.wait_for_function("document.querySelector('#suit-art').naturalWidth > 0")
    p.keyboard.press("Escape")
    p.wait_for_selector("#suit-gallery", state="hidden")
    assert p.is_visible("#setup-panel")
    for attr, val in [("format","2v2"), ("mode","classic"), ("court","sunset"), ("score","7")]:
        p.click(f'[data-{attr}="{val}"]')
    assert p.is_hidden("#skill-section")
    p.click("#btn-start-ai")
    assert p.inner_text("#official-score-call") == "0 - 0 - 2"
    p.evaluate("""async () => {
      await Promise.all(game.players.map(p => p.ready));
      const {PLAYSTYLES} = await import('./js/config.js');
      const c = game.players[0].charConfig;
      if (c.id!=='power' || c.helmetId!=='technique' || c.paddleShape!=='teardrop' ||
          c.pattern!=='sprint' || c.armorTint!==0x10b981 || c.paddleAccentHex!==0xfb7185 ||
          c.power!==PLAYSTYLES[0].power) throw Error('Cosmetic or stats mismatch');
      const poses = () => new Set(game.players.map(p => {
        p.updateVisuals(0,0,false);
        return p.bones.RightUpperArm.quaternion.toArray().join();
      })).size;
      if(poses()!==4) throw Error('Expected four ready poses');
      for(const p of game.players) {
        p.triggerSwing();
        p.swingTimer=p.swingDuration*.57;
      }
      if(poses()!==4) throw Error('Expected four contact poses');
      for(const p of game.players) p.resetPose();
      window.finish = team => {
        game.state.phase = 'rally';
        const scored = game.state.servingTeam === team;
        game._resolveRallyOutcome(team, 'doubleBounce');
        for (const p of game.players) {
          const expected = scored ? (p.team===team?'win':'loss') : null;
          if(p.reaction!==expected) throw Error('Wrong reaction: '+p.reaction);
        }
        if(game.state.phase === 'point_end') game._resetPositionsForServe();
      };
      finish('red');
    }""")
    assert p.evaluate("[game.state.serverSlot,game.state.serverNumber,game.state.scoreRed]") == [1,1,0]
    p.evaluate("finish('red')")
    assert p.evaluate("[game.state.scoreRed,game.state.serveFromRight]") == [1,False]
    p.evaluate("finish('blue')")
    assert p.evaluate("[game.state.serverSlot,game.state.serverNumber]") == [3,2]
    p.evaluate("game.state.iceZoneTimer=5; game.stadium.iceZone.visible=true; finish('blue')")
    assert p.evaluate("game.state.iceZoneTimer === 0 && !game.stadium.iceZone.visible")
    p.evaluate("game.state.scoreBlue=6; game.state.scoreRed=6; finish('blue')")
    assert p.is_hidden("#match-end-overlay")
    p.evaluate("finish('blue')")
    assert p.inner_text("#match-end-score").split() == ["8", "—", "6"]
    p.click("#btn-play-again")
    assert p.inner_text("#official-score-call") == "0 - 0 - 2"
    p.click("#btn-hud-menu")
    print("PASS cosmetics, motion viewer, four idle and stroke poses, scoring reactions")
    print("PASS doubles side-out, rotation, ice reset, win by two, replay")


def skills(p):
    p.evaluate("""async () => {
      const {SKILLS, PLAYSTYLES} = await import('./js/config.js');
      const cfg = { ...game.config };
      for (const skill of SKILLS) {
        Object.assign(game.config, {format:'1v1', mode:'fever', skillId:skill.id, courtTheme:'sunny'});
        game.config.charId = PLAYSTYLES.find(c=>c.defaultSkill===skill.id).id;
        game.startMatch();
        const player = game.players[0];
        await player.ready;
        game.state.phase = 'rally';
        player.fever = 100;
        game.ball.pos.set(player.x, 1.2, player.z - 0.4);
        Object.assign(game.ball, {active:true, lastHitTeam:'red', rallyHits:3, bouncesOnSide:1});
        game.pressKey(game.keybinds.skill);
        game._stepSimulation(1/60);
        if (player.armorTimer<=0 || player.deployment<=0 || game._buildSnapshot().ps[0].armor<=0)
          throw Error('Missing armor activation or snapshot');
        if (player.fever !== 0) throw Error('Skill did not activate: ' + skill.id);
        if (skill.id === 'volt_zone') {
          if (!player.overdriveTimer) throw Error('Overdrive missing');
          Object.assign(game.state, {hitstop:0, iceZoneTimer:1, iceZoneTeam:'red',
            iceZonePos:{x:player.x,z:player.z}});
          game._stepSimulation(1/60);
          if (player.slowTimer > 0) throw Error('Overdrive failed to resist ice');
        } else if (game.ball.skillTag !== skill.id) throw Error('Wrong shot: ' + skill.id);
        for (let i=0;i<90;i++) game._stepSimulation(1/60);
        player.overdriveTimer=0;
        for(let i=0;i<48;i++) player.updateVisuals(.05,i*.05,true);
        if(player.deployment!==0) throw Error('Armor failed to close');
      }
      game.config = cfg;
      game.returnToMenu();
    }""")
    print("PASS four skill activations, armor deployment and retraction, ice immunity")


def online(host, guest):
    guest.click("#home-setup")
    guest.click('[data-gear="defense"]')
    guest.click('[data-gear="control"]')
    guest.click('[data-gear="check"]')
    guest.click('#back-home')
    for p in (host, guest):
        p.click("#home-online")
    host.click("#btn-create-room")
    host.wait_for_selector("#online-lobby-view")
    guest.fill("#join-code-input",host.inner_text("#display-room-code"))
    guest.click("#btn-join-room")
    guest.wait_for_selector("#online-lobby-view",timeout=14000)
    guest.click("#btn-switch-team")
    host.wait_for_function("game.net.roster.some(r=>r.slot===2)")
    guest.click("#btn-switch-team")
    host.wait_for_function("game.net.roster.some(r=>r.slot===1)")
    host.click('[data-lobby-format="1v1"]')
    guest.wait_for_function("game.net.format==='1v1'")
    host.click("#btn-start-online")
    guest.wait_for_selector("#hud")
    for client in (host, guest):
        assert client.evaluate("""game.players.map(p => {
          const c = p.charConfig;
          return [c.helmetId, c.paddleShape, c.pattern];
        })""") == [['technique', 'teardrop', 'sprint'], ['defense', 'control', 'check']]
    assert guest.evaluate("game.localSlot === 1 && game.config.courtTheme === 'sunset' && game.camera.position.z < 0")
    host.evaluate("game.pressKey(game.keybinds.drive); game._stepSimulation(0.04)")
    guest.wait_for_function("game.state.phase==='rally'")
    assert not guest.evaluate("game.stadium.serviceBoxHighlight.visible")
    host.evaluate("finish('red'); game._stepSimulation(.04)")
    guest.wait_for_function("game.state.phase==='serve' && game.state.serverSlot===1")
    assert guest.evaluate("game.stadium.serviceBoxHighlight.visible && game.stadium.serviceBoxHighlight.position.x>0")
    guest.tap('[data-action=drive]')
    guest.evaluate("game._stepSimulation(.04)")
    host.wait_for_function("[...game.net.guestInputs.values()].some(input => input.swingDrive)")
    host.evaluate("game._stepSimulation(.04)")
    assert host.evaluate("game.state.phase") == "rally"
    host.evaluate("game._resolveRallyOutcome('red', 'doubleBounce'); game._stepSimulation(.04)")
    guest.wait_for_function("game.state.scoreRed===1")
    assert guest.evaluate("game.players.map(p=>p.reaction)") == ["loss", "win"]
    host.evaluate("game._resetPositionsForServe(); game._stepSimulation(.04)")
    guest.wait_for_function("game.state.phase==='serve' && game.players.every(p=>p.reaction===null)")
    assert guest.evaluate("game.stadium.serviceBoxHighlight.position.x < 0")
    guest.click("#btn-hud-menu")
    host.wait_for_function("game.net.roster.length===1")
    host.evaluate("for(let i=0;i<60;i++) game._stepSimulation(1/60)")
    assert host.evaluate("game.state.phase") == "rally"
    print("PASS", "WebRTC" if REAL_RTC else "simulated transport", "room, switches, guest camera, touch serve, score, highlight, AI takeover")


if __name__ == "__main__":
    rtc = server(
        [MODULES/".bin/peerjs", "--port","9001","--host","127.0.0.1"], "http://127.0.0.1:9001/") if REAL_RTC else nullcontext()
    with server(["node","server.js"], URL), rtc, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROME"), args=["--enable-unsafe-swiftshader", "--allow-loopback-in-peer-connection"])
        errors = []
        context = browser.new_context(has_touch=True)
        host = new_client(context, errors)
        solo(host)
        skills(host)
        guest = new_client(context, errors, touch=True)
        online(host, guest)
        browser.close()
        assert not errors, errors
