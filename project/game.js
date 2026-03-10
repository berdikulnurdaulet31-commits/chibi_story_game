(() => {
  const TILE = 64;
  const VIEW_WIDTH = 960;
  const VIEW_HEIGHT = 540;
  const PATH_HEIGHT = Math.round(VIEW_HEIGHT * 0.25);
  const PATH_TOP = Math.round(VIEW_HEIGHT * 0.58);
  const PLAYER_SIZE = 64;
  const PLAYER_SPEED = 210;
  const JOYSTICK_RADIUS = 42;
  const TYPE_SPEED = 0.035;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const startOverlay = document.getElementById("start-overlay");
  const startBtn = document.getElementById("start-btn");
  const rotateOverlay = document.getElementById("rotate-overlay");
  const joystick = document.getElementById("joystick");
  const joystickKnob = document.getElementById("joystick-knob");
  const interactBtn = document.getElementById("interact-btn");
  const dialoguePanel = document.getElementById("dialogue-panel");
  const dialogueText = document.getElementById("dialogue-text");

  const input = {
    keys: {
      ArrowLeft: false,
      ArrowRight: false,
      KeyA: false,
      KeyD: false,
    },
    joyX: 0,
  };

  const scenes = [
    {
      name: "Два города",
      widthTiles: 18,
      text:
        "Мы сейчас живём в разных городах.\nИ если подумать… последний раз виделись ещё в восьмом классе.",
    },
    {
      name: "Общение",
      widthTiles: 20,
      text:
        "С тех пор прошло много времени.\nМы общались с перерывами, иногда надолго пропадали.\nНо всё равно продолжали писать друг другу.",
    },
    {
      name: "Мысли и трансформация",
      widthTiles: 18,
      text:
        "После наших разговоров мир кажется чуть иначе.\nОбщение с тобой делает обычный день ярче, даже если просто переписываемся.",
    },
    {
      name: "Признательность",
      widthTiles: 18,
      text: "Твоё место в моей жизни действительно особенное.",
    },
    {
      name: "Неопределённость и уверенность",
      widthTiles: 18,
      text: "Я не знаю, куда приведёт это всё.\nНо знаю одну простую вещь.",
    },
    {
      name: "Финал",
      widthTiles: 16,
      text:
        "Мне нравится, что ты есть в моей жизни — и я благодарен тебе за это.\nС 8 марта.",
    },
  ];

  const state = {
    started: false,
    currentScene: 0,
    cameraX: 0,
    cameraY: 0,
    player: {
      x: 0,
      y: PATH_TOP + PATH_HEIGHT - PLAYER_SIZE - 6,
      facing: "right",
      moving: false,
      animTimer: 0,
      animFrame: 0,
    },
    dialogue: {
      text: "",
      shown: 0,
      timer: 0,
      done: false,
    },
    clouds: [],
    grass: [],
    npc: {
      dodo: { x: 0, y: 0, anim: 0, timer: 0 },
      madina: { x: 0, y: 0, anim: 0, timer: 0 },
    },
    sceneAnim: {
      timer: 0,
      frame: 0,
    },
    final: {
      triggered: false,
      fade: 0,
    },
    lastTs: 0,
  };

  const sprites = {};

  function makeSprite(w, h, drawFn) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const p = c.getContext("2d");
    p.imageSmoothingEnabled = false;
    drawFn(p, w, h);
    return c;
  }

  function px(p, x, y, w, h, color) {
    p.fillStyle = color;
    p.fillRect(x, y, w, h);
  }

  function createSprites() {
    sprites.madinaIdle = makeSprite(64, 64, (p) => {
      px(p, 24, 10, 16, 16, "#f4c6cf");
      px(p, 20, 26, 24, 24, "#e88aa2");
      px(p, 16, 22, 8, 8, "#5b3b5c");
      px(p, 40, 22, 8, 8, "#5b3b5c");
      px(p, 22, 48, 8, 12, "#2d4b7d");
      px(p, 34, 48, 8, 12, "#2d4b7d");
    });

    sprites.madinaWalk1 = makeSprite(64, 64, (p) => {
      px(p, 24, 10, 16, 16, "#f4c6cf");
      px(p, 20, 26, 24, 24, "#e88aa2");
      px(p, 18, 48, 8, 12, "#2d4b7d");
      px(p, 36, 48, 8, 12, "#2d4b7d");
      px(p, 16, 22, 8, 8, "#5b3b5c");
      px(p, 40, 22, 8, 8, "#5b3b5c");
    });

    sprites.madinaWalk2 = makeSprite(64, 64, (p) => {
      px(p, 24, 10, 16, 16, "#f4c6cf");
      px(p, 20, 26, 24, 24, "#e88aa2");
      px(p, 22, 48, 8, 12, "#2d4b7d");
      px(p, 38, 48, 8, 12, "#2d4b7d");
      px(p, 16, 22, 8, 8, "#5b3b5c");
      px(p, 40, 22, 8, 8, "#5b3b5c");
    });

    sprites.dodoIdle = makeSprite(64, 64, (p) => {
      px(p, 24, 12, 16, 16, "#f3d7b0");
      px(p, 20, 28, 24, 22, "#c47b4d");
      px(p, 22, 50, 8, 10, "#5c3a2d");
      px(p, 34, 50, 8, 10, "#5c3a2d");
    });

    sprites.dodoWalk1 = makeSprite(64, 64, (p) => {
      px(p, 24, 12, 16, 16, "#f3d7b0");
      px(p, 20, 28, 24, 22, "#c47b4d");
      px(p, 20, 50, 8, 10, "#5c3a2d");
      px(p, 36, 50, 8, 10, "#5c3a2d");
    });

    sprites.dodoWalk2 = makeSprite(64, 64, (p) => {
      px(p, 24, 12, 16, 16, "#f3d7b0");
      px(p, 20, 28, 24, 22, "#c47b4d");
      px(p, 24, 50, 8, 10, "#5c3a2d");
      px(p, 38, 50, 8, 10, "#5c3a2d");
    });

    sprites.dodoSit = makeSprite(64, 64, (p) => {
      px(p, 24, 12, 16, 16, "#f3d7b0");
      px(p, 18, 30, 28, 18, "#c47b4d");
      px(p, 20, 46, 20, 8, "#5c3a2d");
      px(p, 34, 40, 12, 10, "#1e2f52");
    });

    sprites.dodoKneel = makeSprite(64, 64, (p) => {
      px(p, 24, 10, 16, 16, "#f3d7b0");
      px(p, 20, 26, 24, 20, "#c47b4d");
      px(p, 18, 46, 28, 10, "#5c3a2d");
      px(p, 42, 34, 12, 12, "#f05d7b");
    });

    sprites.dodoBig = makeSprite(220, 220, (p) => {
      px(p, 90, 20, 40, 40, "#f3d7b0");
      px(p, 70, 62, 80, 70, "#c47b4d");
      px(p, 80, 140, 30, 40, "#5c3a2d");
      px(p, 110, 140, 30, 40, "#5c3a2d");
      px(p, 120, 90, 60, 40, "#f05d7b");
      px(p, 130, 98, 40, 24, "#8bd35a");
    });

    sprites.cloud1 = makeSprite(120, 60, (p) => {
      px(p, 10, 20, 80, 30, "#e2efff");
      px(p, 40, 10, 60, 30, "#f4f8ff");
    });
    sprites.cloud2 = makeSprite(120, 60, (p) => {
      px(p, 8, 24, 90, 28, "#e2efff");
      px(p, 44, 12, 60, 30, "#f6fbff");
    });

    sprites.grass1 = makeSprite(64, 32, (p) => {
      px(p, 0, 16, 64, 16, "#2e6b3a");
      px(p, 4, 8, 6, 10, "#3b8a4b");
      px(p, 16, 6, 6, 12, "#3b8a4b");
      px(p, 36, 8, 6, 10, "#3b8a4b");
    });
    sprites.grass2 = makeSprite(64, 32, (p) => {
      px(p, 0, 16, 64, 16, "#2c6336");
      px(p, 6, 8, 6, 10, "#3b8a4b");
      px(p, 20, 6, 6, 12, "#3b8a4b");
      px(p, 32, 8, 6, 10, "#3b8a4b");
    });

    sprites.school = makeSprite(160, 120, (p) => {
      px(p, 10, 40, 140, 70, "#9b5f4d");
      px(p, 30, 60, 30, 30, "#f9e2b2");
      px(p, 100, 60, 30, 30, "#f9e2b2");
      px(p, 60, 20, 40, 20, "#6c3f35");
    });

    sprites.university = makeSprite(160, 120, (p) => {
      px(p, 10, 30, 140, 80, "#6b7aa8");
      px(p, 30, 50, 20, 40, "#dfe7ff");
      px(p, 60, 50, 20, 40, "#dfe7ff");
      px(p, 90, 50, 20, 40, "#dfe7ff");
      px(p, 120, 50, 20, 40, "#dfe7ff");
    });

    sprites.city = makeSprite(200, 100, (p) => {
      px(p, 0, 40, 40, 60, "#344268");
      px(p, 40, 20, 50, 80, "#2b385a");
      px(p, 90, 50, 30, 50, "#3c486b");
      px(p, 120, 30, 60, 70, "#2f3d62");
    });

    sprites.mountains = makeSprite(240, 140, (p) => {
      px(p, 0, 60, 80, 80, "#47507a");
      px(p, 60, 40, 100, 100, "#3c456b");
      px(p, 140, 70, 100, 70, "#424b72");
    });

    sprites.bridge = makeSprite(220, 60, (p) => {
      px(p, 0, 20, 220, 16, "#5c4a3c");
      px(p, 0, 36, 220, 8, "#42352b");
      for (let i = 0; i < 6; i += 1) {
        px(p, 10 + i * 36, 0, 8, 20, "#3b2f26");
      }
    });

    sprites.bench = makeSprite(120, 40, (p) => {
      px(p, 0, 18, 120, 12, "#6b4a2f");
      px(p, 10, 30, 10, 10, "#4b3422");
      px(p, 90, 30, 10, 10, "#4b3422");
    });

    sprites.phone = makeSprite(26, 36, (p) => {
      px(p, 0, 0, 26, 36, "#2b2f3a");
      px(p, 4, 4, 18, 26, "#84d5ff");
    });

    sprites.sparkle1 = makeSprite(20, 20, (p) => {
      px(p, 8, 0, 4, 20, "#fdf3a1");
      px(p, 0, 8, 20, 4, "#fdf3a1");
    });
    sprites.sparkle2 = makeSprite(20, 20, (p) => {
      px(p, 8, 2, 4, 16, "#fdf3a1");
      px(p, 2, 8, 16, 4, "#fdf3a1");
    });

    sprites.thoughtBubble = makeSprite(120, 80, (p) => {
      px(p, 10, 20, 100, 50, "#f7f7f7");
      px(p, 30, 10, 60, 12, "#f7f7f7");
      px(p, 20, 68, 10, 10, "#f7f7f7");
      px(p, 8, 76, 8, 8, "#f7f7f7");
    });

    sprites.crowd = makeSprite(110, 50, (p) => {
      for (let i = 0; i < 6; i += 1) {
        px(p, 4 + i * 18, 20, 12, 20, "#3a3f52");
        px(p, 6 + i * 18, 12, 8, 8, "#3a3f52");
      }
      px(p, 52, 10, 10, 10, "#ffd7e4");
      px(p, 50, 22, 14, 18, "#f07aa4");
    });

    sprites.messageCloud = makeSprite(90, 50, (p) => {
      px(p, 0, 10, 90, 40, "#f8fbff");
      px(p, 10, 0, 50, 12, "#f8fbff");
      px(p, 20, 40, 10, 10, "#f8fbff");
    });

    sprites.signAlmaty = makeSprite(80, 40, (p) => {
      px(p, 0, 10, 80, 20, "#3b5d88");
      px(p, 8, 14, 64, 12, "#f7f7f7");
    });

    sprites.signShymkent = makeSprite(100, 40, (p) => {
      px(p, 0, 10, 100, 20, "#3b5d88");
      px(p, 10, 14, 80, 12, "#f7f7f7");
    });

    sprites.bouquetSmall = makeSprite(40, 40, (p) => {
      px(p, 10, 8, 20, 20, "#f05d7b");
      px(p, 14, 26, 12, 12, "#8bd35a");
    });

    sprites.bouquetBig = makeSprite(80, 80, (p) => {
      px(p, 20, 14, 40, 36, "#f05d7b");
      px(p, 26, 44, 28, 20, "#8bd35a");
    });
  }

  function sceneWidth() {
    return scenes[state.currentScene].widthTiles * TILE;
  }

  function enterScene(index, fromRight) {
    state.currentScene = Math.max(0, Math.min(scenes.length - 1, index));
    state.player.x = fromRight ? sceneWidth() - PLAYER_SIZE - 10 : 10;
    state.player.facing = fromRight ? "left" : "right";
    state.dialogue.text = scenes[state.currentScene].text;
    state.dialogue.shown = 0;
    state.dialogue.timer = 0;
    state.dialogue.done = false;
    dialogueText.textContent = "";

    setupSceneNPCs();
  }

  function setupSceneNPCs() {
    const width = sceneWidth();
    state.npc.dodo.x = width * 0.6;
    state.npc.dodo.y = PATH_TOP + PATH_HEIGHT - PLAYER_SIZE - 6;
    state.npc.madina.x = width * 0.75;
    state.npc.madina.y = PATH_TOP + PATH_HEIGHT - PLAYER_SIZE - 6;
    state.sceneAnim.timer = 0;
    state.sceneAnim.frame = 0;
    state.final.triggered = false;
    state.final.fade = 0;
  }

  function getInputX() {
    let x = input.joyX;
    if (input.keys.ArrowLeft || input.keys.KeyA) x -= 1;
    if (input.keys.ArrowRight || input.keys.KeyD) x += 1;
    if (Math.abs(x) < 0.12) return 0;
    return Math.max(-1, Math.min(1, x));
  }

  function updatePlayer(dt) {
    const moveX = getInputX();
    state.player.moving = moveX !== 0;
    if (moveX !== 0) {
      state.player.facing = moveX > 0 ? "right" : "left";
    }

    const nx = state.player.x + moveX * PLAYER_SPEED * dt;
    state.player.x = Math.max(0, Math.min(sceneWidth() - PLAYER_SIZE, nx));

    state.player.animTimer += dt;
    if (state.player.animTimer > 0.18) {
      state.player.animTimer = 0;
      state.player.animFrame = state.player.animFrame === 0 ? 1 : 0;
    }

    if (moveX > 0.6 && state.player.x >= sceneWidth() - PLAYER_SIZE - 4) {
      if (state.currentScene < scenes.length - 1) {
        enterScene(state.currentScene + 1, false);
      }
    }

    if (moveX < -0.6 && state.player.x <= 2) {
      if (state.currentScene > 0) {
        enterScene(state.currentScene - 1, true);
      }
    }
  }

  function updateDialogue(dt) {
    if (state.dialogue.done) return;
    state.dialogue.timer += dt;
    while (state.dialogue.timer >= TYPE_SPEED && state.dialogue.shown < state.dialogue.text.length) {
      state.dialogue.timer -= TYPE_SPEED;
      state.dialogue.shown += 1;
      dialogueText.textContent = state.dialogue.text.slice(0, state.dialogue.shown);
    }

    if (state.dialogue.shown >= state.dialogue.text.length) {
      state.dialogue.done = true;
    }
  }

  function updateSceneAnimations(dt) {
    state.sceneAnim.timer += dt;
    if (state.sceneAnim.timer > 0.45) {
      state.sceneAnim.timer = 0;
      state.sceneAnim.frame = state.sceneAnim.frame === 0 ? 1 : 0;
    }

    for (const cloud of state.clouds) {
      cloud.x += dt * 10;
      if (cloud.x - state.cameraX * 0.2 > VIEW_WIDTH + 160) {
        cloud.x = -120 + state.cameraX * 0.2;
      }
    }
  }

  function updateCamera(dt) {
    const ahead = state.player.facing === "right" ? VIEW_WIDTH * 0.15 : -VIEW_WIDTH * 0.12;
    const targetX = state.player.x - VIEW_WIDTH * 0.35 + ahead;
    state.cameraX += (targetX - state.cameraX) * Math.min(1, dt * 6);
    state.cameraX = Math.max(0, Math.min(sceneWidth() - VIEW_WIDTH, state.cameraX));
    state.cameraY = 0;
  }

  function updateFinal(dt) {
    if (state.currentScene !== scenes.length - 1) return;

    const dx = state.player.x - state.npc.dodo.x;
    if (!state.final.triggered && Math.abs(dx) < 80) {
      state.final.triggered = true;
    }

    if (state.final.triggered) {
      state.final.fade = Math.min(1, state.final.fade + dt * 0.5);
    }
  }

  function update(dt) {
    updatePlayer(dt);
    updateDialogue(dt);
    updateSceneAnimations(dt);
    updateCamera(dt);
    updateFinal(dt);
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    grad.addColorStop(0, "#1a2543");
    grad.addColorStop(1, "#06070d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    const mountainX = -state.cameraX * 0.2 + 40;
    ctx.drawImage(sprites.mountains, mountainX, 60);

    const cityX = -state.cameraX * 0.3 + 420;
    ctx.drawImage(sprites.city, cityX, 120);

    for (const cloud of state.clouds) {
      const frame = state.sceneAnim.frame === 0 ? sprites.cloud1 : sprites.cloud2;
      ctx.drawImage(frame, cloud.x - state.cameraX * 0.2, cloud.y);
    }
  }

  function drawPath() {
    ctx.fillStyle = "#3b6a3b";
    ctx.fillRect(-10, PATH_TOP + PATH_HEIGHT, VIEW_WIDTH + 20, VIEW_HEIGHT - PATH_TOP);

    ctx.fillStyle = "#7a5b3d";
    ctx.fillRect(0, PATH_TOP, VIEW_WIDTH, PATH_HEIGHT);

    ctx.fillStyle = "#5c432e";
    ctx.fillRect(0, PATH_TOP + PATH_HEIGHT - 10, VIEW_WIDTH, 10);

    for (const tuft of state.grass) {
      const frame = state.sceneAnim.frame === 0 ? sprites.grass1 : sprites.grass2;
      const sway = state.sceneAnim.frame === 0 ? 0 : 2;
      ctx.drawImage(frame, tuft.x - state.cameraX, PATH_TOP + PATH_HEIGHT - 24 - sway);
    }
  }

  function drawSceneObjects() {
    const scene = state.currentScene;
    const offsetX = -state.cameraX;

    if (scene === 0) {
      ctx.drawImage(sprites.school, offsetX + 120, PATH_TOP - 110);
      ctx.drawImage(sprites.signAlmaty, offsetX + 40, PATH_TOP - 40);
      ctx.drawImage(sprites.signShymkent, offsetX + 380, PATH_TOP - 40);
    }

    if (scene === 1) {
      ctx.drawImage(sprites.school, offsetX + 80, PATH_TOP - 110);
      ctx.drawImage(sprites.university, offsetX + 420, PATH_TOP - 120);
      ctx.drawImage(sprites.messageCloud, offsetX + 320, PATH_TOP - 160);
    }

    if (scene === 2) {
      ctx.drawImage(sprites.bench, offsetX + 220, PATH_TOP + 20);
      ctx.drawImage(sprites.sparkle1, offsetX + 270, PATH_TOP - 30);
      ctx.drawImage(sprites.sparkle2, offsetX + 290, PATH_TOP - 10);
    }

    if (scene === 3) {
      ctx.drawImage(sprites.thoughtBubble, offsetX + 280, PATH_TOP - 140);
      ctx.drawImage(sprites.crowd, offsetX + 310, PATH_TOP - 110);
    }

    if (scene === 4) {
      ctx.drawImage(sprites.bridge, offsetX + 140, PATH_TOP + 40);
    }

    if (scene === 5) {
      ctx.drawImage(sprites.bouquetSmall, offsetX + state.npc.dodo.x + 34, PATH_TOP + 10);
    }
  }

  function drawNPCs() {
    const scene = state.currentScene;
    const frame = state.sceneAnim.frame === 0 ? sprites.dodoWalk1 : sprites.dodoWalk2;

    if (scene === 1) {
      const animStage = Math.floor((state.sceneAnim.timer + state.sceneAnim.frame * 0.5) * 4) % 4;
      const x = state.npc.dodo.x - state.cameraX + 40;
      const y = state.npc.dodo.y - 16;
      ctx.drawImage(sprites.dodoIdle, x, y);
      if (animStage === 0) {
        ctx.drawImage(sprites.messageCloud, x + 40, y - 70);
      }
      if (animStage === 1) {
        ctx.drawImage(sprites.phone, x + 24, y + 26);
      }
      if (animStage === 2) {
        ctx.drawImage(sprites.phone, x + 20, y + 20);
        ctx.drawImage(sprites.phone, x + 30, y + 20);
      }
      if (animStage === 3) {
        ctx.drawImage(sprites.phone, x + 24, y + 20);
        ctx.fillStyle = "#f7f7f7";
        ctx.fillRect(x + 60, y + 10, 20, 8);
      }
    }

    if (scene === 2) {
      const x = state.npc.dodo.x - state.cameraX + 200;
      const y = state.npc.dodo.y + 10;
      ctx.drawImage(sprites.dodoSit, x, y);
      ctx.drawImage(sprites.phone, x + 30, y + 20);
    }

    if (scene === 3) {
      const x = state.npc.dodo.x - state.cameraX + 120;
      const y = state.npc.dodo.y;
      ctx.drawImage(frame, x, y);
    }

    if (scene === 4) {
      const x = state.npc.dodo.x - state.cameraX + 60;
      const y = state.npc.dodo.y - 6;
      ctx.drawImage(sprites.dodoIdle, x, y);
    }

    if (scene === 5) {
      const x = state.npc.dodo.x - state.cameraX + 80;
      const y = state.npc.dodo.y - 10;
      ctx.drawImage(sprites.dodoKneel, x, y);
    }
  }

  function drawPlayer() {
    const frame = state.player.moving
      ? state.player.animFrame === 0
        ? sprites.madinaWalk1
        : sprites.madinaWalk2
      : sprites.madinaIdle;

    ctx.drawImage(frame, Math.round(state.player.x - state.cameraX), state.player.y);
  }

  function drawFinalOverlay() {
    if (!state.final.triggered) return;

    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, state.final.fade)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    if (state.final.fade < 0.35) return;

    ctx.fillStyle = "rgba(15, 18, 26, 0.92)";
    ctx.fillRect(80, 80, VIEW_WIDTH - 160, VIEW_HEIGHT - 160);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(80, 80, VIEW_WIDTH - 160, VIEW_HEIGHT - 160);

    ctx.drawImage(sprites.dodoBig, 120, 140);
    ctx.drawImage(sprites.bouquetBig, 300, 250);

    ctx.fillStyle = "#ffffff";
    ctx.font = "28px 'Trebuchet MS', sans-serif";
    ctx.fillText("Мне нравится, что ты есть", 360, 180);
    ctx.fillText("в моей жизни —", 360, 220);
    ctx.fillText("я благодарен тебе.", 360, 260);
    ctx.fillText("С 8 марта.", 360, 320);
  }

  function render() {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawBackground();
    drawPath();
    drawSceneObjects();
    drawNPCs();
    drawPlayer();
    drawFinalOverlay();
  }

  function frame(ts) {
    if (!state.started) return;
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min((ts - state.lastTs) / 1000, 0.05);
    state.lastTs = ts;

    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function setKey(code, pressed) {
    if (code in input.keys) {
      input.keys[code] = pressed;
    }
  }

  window.addEventListener("keydown", (event) => {
    setKey(event.code, true);
    if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "KeyE"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === "Space" || event.code === "KeyE") {
      handleInteract();
    }
  });

  window.addEventListener("keyup", (event) => {
    setKey(event.code, false);
  });

  function resetJoystick() {
    input.joyX = 0;
    joystickKnob.style.left = "33px";
    joystickKnob.style.top = "33px";
  }

  function updateJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const point = event.touches ? event.touches[0] : event;
    let dx = point.clientX - centerX;
    let dy = point.clientY - centerY;

    const len = Math.hypot(dx, dy);
    if (len > JOYSTICK_RADIUS) {
      const k = JOYSTICK_RADIUS / len;
      dx *= k;
      dy *= k;
    }

    input.joyX = dx / JOYSTICK_RADIUS;
    joystickKnob.style.left = `${33 + dx}px`;
    joystickKnob.style.top = `${33 + dy}px`;
  }

  joystick.addEventListener("touchstart", (event) => {
    event.preventDefault();
    updateJoystick(event);
  });
  joystick.addEventListener("touchmove", (event) => {
    event.preventDefault();
    updateJoystick(event);
  });
  joystick.addEventListener("touchend", (event) => {
    event.preventDefault();
    resetJoystick();
  });

  joystick.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    joystick.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (event.pressure === 0) return;
    updateJoystick(event);
  });
  joystick.addEventListener("pointerup", () => {
    resetJoystick();
  });
  joystick.addEventListener("pointercancel", () => {
    resetJoystick();
  });

  function handleInteract() {
    if (!state.dialogue.done) {
      state.dialogue.shown = state.dialogue.text.length;
      dialogueText.textContent = state.dialogue.text;
      state.dialogue.done = true;
      return;
    }
  }

  interactBtn.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    handleInteract();
  });

  dialoguePanel.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    handleInteract();
  });

  function startGame() {
    if (state.started) return;
    state.started = true;
    startOverlay.classList.remove("visible");

    state.clouds = [
      { x: 120, y: 40 },
      { x: 420, y: 80 },
      { x: 720, y: 60 },
    ];

    state.grass = [];
    for (let i = 0; i < 30; i += 1) {
      state.grass.push({ x: i * 120 });
    }

    enterScene(0, false);
    requestAnimationFrame(frame);
  }

  startBtn.addEventListener("click", startGame);
  startOverlay.addEventListener("pointerdown", startGame);

  function updateOrientationOverlay() {
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    rotateOverlay.style.display = portrait ? "flex" : "none";
  }

  window.addEventListener("resize", updateOrientationOverlay);
  updateOrientationOverlay();

  createSprites();
  render();
})();
