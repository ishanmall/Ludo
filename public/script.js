/* ============================================================================
   ROYAL 3D LUDO — PC/MOBILE AUTO-FIT + OPTIONAL AI FILL + PREDATOR ENGINE
   ============================================================================ */

(() => {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. CRYPTOGRAPHICALLY STRONG RNG (TRUE RANDOM 1..6)
  // --------------------------------------------------------------------------
  function rand01() {
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function rollFairDice() {
    return Math.floor(rand01() * 6) + 1;
  }

  // --------------------------------------------------------------------------
  // 2. LUXURY JEWEL-TONE 8-COLOR PALETTE
  // --------------------------------------------------------------------------
  const COLORS = [
    { name: 'Crimson',  hex: '#dc2626', three: 0xc81e1e, pawn: 0xdc2626, light: 0xf87171, pad: 0x991b1b },
    { name: 'Emerald',  hex: '#16a34a', three: 0x15803d, pawn: 0x16a34a, light: 0x4ade80, pad: 0x14532d },
    { name: 'Gold',     hex: '#d97706', three: 0xd48b08, pawn: 0xe59f10, light: 0xfbbf24, pad: 0x92400e },
    { name: 'Sapphire', hex: '#2563eb', three: 0x1d4ed8, pawn: 0x2563eb, light: 0x60a5fa, pad: 0x1e3a8a },
    { name: 'Amethyst', hex: '#9333ea', three: 0x7e22ce, pawn: 0x9333ea, light: 0xc084fc, pad: 0x581c87 },
    { name: 'Copper',   hex: '#ea580c', three: 0xc2410c, pawn: 0xea580c, light: 0xfb923c, pad: 0x7c2d12 },
    { name: 'Teal',     hex: '#0891b2', three: 0x0e7490, pawn: 0x0891b2, light: 0x22d3ee, pad: 0x164e63 },
    { name: 'Magenta',  hex: '#db2777', three: 0xbe185d, pawn: 0xdb2777, light: 0xf472b6, pad: 0x831843 }
  ];

  // --------------------------------------------------------------------------
  // 3. PROCEDURAL WEB AUDIO ENGINE
  // --------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    tone(freq, dur, type = 'sine', vol = 0.1, slide = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) osc.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    }
    diceBounce(intensity = 1) {
      this.tone(175 + Math.random() * 120, 0.05, 'triangle', 0.1 * intensity, 68);
    }
    hop(step = 0) {
      this.tone(350 + step * 26, 0.068, 'sine', 0.085, 500 + step * 26);
    }
    capture() {
      this.tone(320, 0.16, 'sawtooth', 0.14, 70);
      setTimeout(() => this.tone(150, 0.24, 'square', 0.12, 48), 75);
    }
    safe() {
      this.tone(587.3, 0.11, 'triangle', 0.09);
      setTimeout(() => this.tone(880, 0.15, 'triangle', 0.09), 75);
    }
    home() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.18, 'triangle', 0.11), i * 70);
      });
    }
    win() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.32, 'triangle', 0.13), i * 100);
      });
    }
  }
  const sfx = new SoundEngine();

  // --------------------------------------------------------------------------
  // 4. PREDATOR-HUNTER MATH & PHYSICS AI ENGINE
  //    Works in both VS Computer AND Optional Computer slots in VS Player
  // --------------------------------------------------------------------------
  class ApexPredatorAI {
    constructor() {
      this.G_HUNT = 640.0;
      this.MU_YUKAWA = 0.14;
      this.G_HOME = 330.0;
      this.K_COULOMB = 215.0;
      this.MASS_TOKEN = 1.35;

      this.P_REACH = {};
      for (let d = 1; d <= 17; d++) {
        if (d <= 6) this.P_REACH[d] = 1 / 6;
        else if (d <= 12) this.P_REACH[d] = 1 / 36;
        else this.P_REACH[d] = 1 / 216;
      }
    }

    trackDelta(fromG, toG, trackLen) {
      return (toG - fromG + trackLen) % trackLen;
    }

    canReachGlobalTile(state, armIdx, progress, targetG) {
      if (progress < 0 || progress > state.mainTrackMax) return { reachable: false, dist: Infinity };
      const curG = state.getGlobalIndex(armIdx, progress);
      const dist = this.trackDelta(curG, targetG, state.trackLen);
      if (dist === 0) return { reachable: true, dist: 0 };
      if (progress + dist <= state.mainTrackMax) return { reachable: true, dist };
      return { reachable: false, dist: Infinity };
    }

    computeCaptureHazard(state, armIdx, progress) {
      if (progress < 0 || progress > state.mainTrackMax) return 0;
      const gIdx = state.getGlobalIndex(armIdx, progress);
      if (state.isSafeGlobalIndex(gIdx)) return 0;

      const ownerId = state.arms[armIdx].playerId;
      let survival = 1.0;

      for (const other of state.tokens) {
        if (other.playerId === ownerId) continue;
        if (state.players[ownerId].isAI && state.players[other.playerId].isAI) continue;
        const reach = this.canReachGlobalTile(state, other.armIndex, other.progress, gIdx);
        if (reach.reachable && reach.dist >= 1 && reach.dist <= 17) {
          survival *= (1 - (this.P_REACH[reach.dist] || 0));
        }
      }
      return 1 - survival;
    }

    computeMarkovET(state, progress) {
      if (progress === state.maxProgress) return 0;
      const avgStep = 4.2;
      if (progress < 0) return 6.0 + state.maxProgress / avgStep + 2.4;
      const rem = state.maxProgress - progress;
      return rem / avgStep + (rem <= 6 ? 4.8 : 2.1);
    }

    computeCoverageEntropy(state, armIdx, candidateTokId, candidateNewProg) {
      const toks = state.tokens.filter(t => t.armIndex === armIdx);
      const weights = toks.map(t => {
        const p = t.id === candidateTokId ? candidateNewProg : t.progress;
        return p < 0 ? 1 : (p === state.maxProgress ? 1.5 : p + 8);
      });
      const sum = weights.reduce((a, b) => a + b, 0);
      let H = 0;
      for (const w of weights) {
        const pr = w / sum;
        if (pr > 0) H -= pr * Math.log2(pr);
      }
      return H;
    }

    computeHumanThreatSigmoid(state) {
      let bestHumanScore = 0;
      let bestAiScore = 0;
      for (const p of state.players) {
        const sc = state.tokens
          .filter(t => t.playerId === p.id)
          .reduce((a, t) => a + (t.progress < 0 ? 0 : (t.progress === state.maxProgress ? state.maxProgress + 16 : t.progress + 5)), 0);
        if (!p.isAI) {
          if (sc > bestHumanScore) bestHumanScore = sc;
        } else if (sc > bestAiScore) {
          bestAiScore = sc;
        }
      }
      const norm = (state.maxProgress + 16) * 4;
      const z = (bestHumanScore - bestAiScore * 0.68) / (norm * 0.22);
      return 1 / (1 + Math.exp(-z));
    }

    getHumanPreyMass(state, humanToken) {
      if (humanToken.progress < 0 || humanToken.progress > state.mainTrackMax) return 0;
      const frac = humanToken.progress / state.mainTrackMax;
      return 1.2 + 4.8 * Math.pow(frac, 1.35) + (humanToken.progress > state.mainTrackMax - 12 ? 3.5 : 0);
    }

    getHuntableHumanTokens(state) {
      return state.tokens.filter(
        t => !state.players[t.playerId].isAI && t.progress >= 0 && t.progress <= state.mainTrackMax
      );
    }

    evaluateMove(state, token, diceVal) {
      const armIdx = token.armIndex;
      const ownerId = token.playerId;
      const curProg = token.progress;
      const newProg = curProg === -1 ? 0 : curProg + diceVal;
      if (newProg > state.maxProgress) return -1e9;

      const humanTargets = this.getHuntableHumanTokens(state);
      const anyVulnerableHuman = humanTargets.some(h => !state.isSafeGlobalIndex(state.getGlobalIndex(h.armIndex, h.progress)));
      const threat = this.computeHumanThreatSigmoid(state);

      const armTokens = state.tokens.filter(t => t.armIndex === armIdx);
      const deployedCount = armTokens.filter(t => t.progress >= 0 && t.progress < state.maxProgress).length;
      const finishedCount = armTokens.filter(t => t.progress === state.maxProgress).length;

      let isDesignatedHunter = false;
      if (newProg <= state.mainTrackMax && humanTargets.length > 0) {
        for (const h of humanTargets) {
          const hG = state.getGlobalIndex(h.armIndex, h.progress);
          const reach = this.canReachGlobalTile(state, armIdx, newProg, hG);
          if (reach.reachable && reach.dist <= 16) {
            isDesignatedHunter = true;
            break;
          }
        }
      }

      const v = curProg === -1 ? 8.5 : diceVal;
      const T_kinetic = 0.5 * this.MASS_TOKEN * v * v * 1.1;

      let killScore = 0;
      let yukawaHuntGain = 0;
      let stalkAmbushScore = 0;
      let pincerBonus = 0;
      let V_coulomb = 0;
      let friendlyFirePenalty = 0;

      if (newProg <= state.mainTrackMax) {
        const newG = state.getGlobalIndex(armIdx, newProg);
        const landingSafe = state.isSafeGlobalIndex(newG);

        for (const other of state.tokens) {
          if (other.playerId === ownerId) continue;
          if (other.progress < 0 || other.progress > state.mainTrackMax) continue;

          const otherG = state.getGlobalIndex(other.armIndex, other.progress);
          const isHuman = !state.players[other.playerId].isAI;
          const otherSafe = state.isSafeGlobalIndex(otherG);

          if (otherG === newG && !landingSafe) {
            if (isHuman) {
              const preyMass = this.getHumanPreyMass(state, other);
              killScore += 1550 + other.progress * 34 + preyMass * 250;
            } else {
              friendlyFirePenalty -= 950;
            }
          }

          if (!isHuman) continue;

          const preyMass = this.getHumanPreyMass(state, other);
          const reachAfter = this.canReachGlobalTile(state, armIdx, newProg, otherG);
          const reachBefore = curProg >= 0
            ? this.canReachGlobalTile(state, armIdx, curProg, otherG)
            : { reachable: false, dist: 24 };

          if (reachAfter.reachable && reachAfter.dist >= 1 && reachAfter.dist <= 20) {
            const d = reachAfter.dist;
            const V_after = -(this.G_HUNT * preyMass * Math.exp(-this.MU_YUKAWA * d)) / (d + 0.6);
            const V_before = (reachBefore.reachable && reachBefore.dist >= 1 && reachBefore.dist <= 20)
              ? -(this.G_HUNT * preyMass * Math.exp(-this.MU_YUKAWA * reachBefore.dist)) / (reachBefore.dist + 0.6)
              : -8;
            yukawaHuntGain += (V_before - V_after) * (otherSafe ? 0.62 : 1.18);

            if (d >= 1 && d <= 6) {
              const sniperPerch = landingSafe ? 200 : 0;
              stalkAmbushScore += (otherSafe ? 170 : 430) + (7 - d) * 40 + preyMass * 55 + sniperPerch;
            } else if (d >= 7 && d <= 12) {
              stalkAmbushScore += 115 + (13 - d) * 14 + preyMass * 22;
            }

            for (const ally of state.tokens) {
              if (ally.id === token.id || !state.players[ally.playerId].isAI) continue;
              const allyReach = this.canReachGlobalTile(state, ally.armIndex, ally.progress, otherG);
              if (allyReach.reachable && allyReach.dist >= 1 && allyReach.dist <= 12 && Math.abs(allyReach.dist - d) >= 2) {
                pincerBonus += 70;
                break;
              }
            }
          }

          if (!otherSafe && curProg >= 0 && reachBefore.reachable && reachBefore.dist >= 1 && reachBefore.dist <= 6) {
            if (diceVal > reachBefore.dist && otherG !== newG) {
              stalkAmbushScore -= 290 + preyMass * 50;
            }
          }

          if (!landingSafe) {
            const humanReachUs = this.canReachGlobalTile(state, other.armIndex, other.progress, newG);
            if (humanReachUs.reachable && humanReachUs.dist >= 1 && humanReachUs.dist <= 12) {
              const d = humanReachUs.dist;
              const vulnerability = 1 + (newProg / state.maxProgress) * 1.95;
              V_coulomb += (this.K_COULOMB * vulnerability) / (d * d);
            }
          }
        }

        if (landingSafe) V_coulomb -= 115;
      }

      const rBefore = curProg === -1 ? state.maxProgress + 12 : (state.maxProgress - curProg);
      const rAfter = state.maxProgress - newProg;
      const V_home_before = -(this.G_HOME * 9.81) / Math.pow(rBefore + 1.4, 1.2);
      const V_home_after = -(this.G_HOME * 9.81) / Math.pow(rAfter + 1.4, 1.2);
      const homeUrgency = anyVulnerableHuman && isDesignatedHunter ? 0.42 : (1.15 + finishedCount * 0.25);
      const homeGravGain = (V_home_before - V_home_after) * 2.2 * homeUrgency;

      let homeStretchScore = 0;
      if (newProg === state.maxProgress) {
        homeStretchScore = finishedCount === 3 ? 5200 : 540;
      } else if (newProg > state.mainTrackMax && curProg <= state.mainTrackMax) {
        homeStretchScore = 240 + (finishedCount >= 2 ? 120 : 0);
      } else if (newProg > state.mainTrackMax) {
        homeStretchScore = 75 + (newProg - state.mainTrackMax) * 16;
      }

      let deployScore = 0;
      if (curProg === -1 && diceVal === 6) {
        deployScore = deployedCount === 0 ? 500 : (deployedCount === 1 ? 340 : (deployedCount === 2 ? 200 : 110));
        const startG = state.getGlobalIndex(armIdx, 0);
        for (const h of humanTargets) {
          const hG = state.getGlobalIndex(h.armIndex, h.progress);
          const d = this.trackDelta(startG, hG, state.trackLen);
          if (d >= 1 && d <= 12) deployScore += 180;
        }
      }

      const hazBefore = this.computeCaptureHazard(state, armIdx, curProg);
      const hazAfter = this.computeCaptureHazard(state, armIdx, newProg);
      const riskScale = 1 + (Math.max(0, newProg) / state.maxProgress) * 2.2;
      const escapeScore = (hazBefore - hazAfter) * 280 * riskScale;

      const etBefore = this.computeMarkovET(state, curProg);
      const etAfter = this.computeMarkovET(state, newProg);
      const markovGain = (etBefore - etAfter) * (isDesignatedHunter ? 14 : 28);

      const H_entropy = this.computeCoverageEntropy(state, armIdx, token.id, newProg) * 32;

      return (
        killScore +
        yukawaHuntGain +
        stalkAmbushScore +
        pincerBonus +
        homeGravGain +
        homeStretchScore +
        deployScore +
        escapeScore +
        markovGain +
        T_kinetic +
        H_entropy +
        friendlyFirePenalty -
        V_coulomb * 0.65 +
        threat * (killScore > 0 ? 300 : 0)
      );
    }

    chooseBestMove(state, armIdx, diceVal) {
      const valid = state.getValidMoves(armIdx, diceVal);
      if (valid.length === 0) return null;
      let best = valid[0];
      let bestScore = -Infinity;
      for (const tok of valid) {
        const sc = this.evaluateMove(state, tok, diceVal);
        if (sc > bestScore) {
          bestScore = sc;
          best = tok;
        }
      }
      return best;
    }

    sampleStochasticAIDice(state, armIdx, consecutiveSixes) {
      const threat = this.computeHumanThreatSigmoid(state);
      const rawScores = [];

      for (let face = 1; face <= 6; face++) {
        const valid = state.getValidMoves(armIdx, face);
        if (valid.length === 0) {
          rawScores.push(-180);
        } else {
          let bestU = -Infinity;
          for (const tok of valid) {
            const u = this.evaluateMove(state, tok, face);
            if (u > bestU) bestU = u;
          }
          rawScores.push(bestU);
        }
      }

      const mean = rawScores.reduce((a, b) => a + b, 0) / 6;
      const variance = rawScores.reduce((a, b) => a + (b - mean) * (b - mean), 0) / 6;
      const std = Math.sqrt(variance) || 1;

      const beta = 0.52 + threat * 0.38;
      const gibbsWeights = rawScores.map((u, idx) => {
        const face = idx + 1;
        const z = Math.max(-1.6, Math.min(1.6, (u - mean) / std));
        let w = Math.exp(beta * z);
        if (face === 6 && consecutiveSixes === 1) w *= 0.35;
        if (face === 6 && consecutiveSixes >= 2) w *= 0.08;
        return w;
      });

      const sumG = gibbsWeights.reduce((a, b) => a + b, 0);
      const finalProbs = gibbsWeights.map(w => 0.55 * (1 / 6) + 0.45 * (w / sumG));
      const totalP = finalProbs.reduce((a, b) => a + b, 0);

      let r = rand01() * totalP;
      for (let i = 0; i < 6; i++) {
        r -= finalProbs[i];
        if (r <= 0) return i + 1;
      }
      return rollFairDice();
    }
  }

  // --------------------------------------------------------------------------
  // 5. PARAMETRIC BOARD LAYOUT (4, 6, OR 8 ARMS)
  // --------------------------------------------------------------------------
  function buildBoardGeometryData(numArms) {
    const tileSize = 1.0;
    const R_in = numArms === 4 ? 1.5 : (numArms === 6 ? 2.75 : 3.85);
    const armTilesLen = 6;
    const mainTrack = [];
    const homeStretches = [];
    const finishSlots = [];
    const yards = [];
    const armAngles = [];

    for (let k = 0; k < numArms; k++) {
      const theta = Math.PI / 2 + (k * 2 * Math.PI) / numArms;
      armAngles.push(theta);

      const ux = Math.cos(theta);
      const uz = Math.sin(theta);
      const tx = -Math.sin(theta);
      const tz = Math.cos(theta);

      const posAt = (r, lane) => {
        const rad = R_in + (r + 0.5) * tileSize;
        return {
          x: rad * ux + lane * tileSize * tx,
          z: rad * uz + lane * tileSize * tz,
          rotY: -theta + Math.PI / 2
        };
      };

      for (let r = 0; r < armTilesLen; r++) {
        mainTrack.push({ ...posAt(r, -1), arm: k, localIdx: r, isStart: false, isStar: r === 3 });
      }
      mainTrack.push({ ...posAt(armTilesLen - 1, 0), arm: k, localIdx: 6, isStart: false, isStar: false, isEntry: true });
      for (let i = 0; i < armTilesLen; i++) {
        const r = armTilesLen - 1 - i;
        const localIdx = 7 + i;
        mainTrack.push({ ...posAt(r, 1), arm: k, localIdx, isStart: localIdx === 8, isStar: false });
      }

      const stretch = [];
      for (let r = armTilesLen - 2; r >= 0; r--) {
        stretch.push({ ...posAt(r, 0), arm: k });
      }
      homeStretches.push(stretch);

      const finR = numArms === 4 ? R_in * 0.78 : R_in * 0.68;
      finishSlots.push({ x: finR * ux, z: finR * uz, ux, uz, tx, tz });

      const wedgeAngle = theta + Math.PI / numArms;
      const wx = Math.cos(wedgeAngle);
      const wz = Math.sin(wedgeAngle);

      if (numArms === 4) {
        const rYard = 6.364;
        const cx = rYard * wx;
        const cz = rYard * wz;
        const off = 1.04;
        yards.push({
          type: 'square',
          cx, cz,
          size: 5.05,
          slots: [
            { x: cx - off, z: cz - off },
            { x: cx + off, z: cz - off },
            { x: cx - off, z: cz + off },
            { x: cx + off, z: cz + off }
          ]
        });
      } else {
        const rYard = numArms === 6 ? 7.45 : 8.95;
        const radius = numArms === 6 ? 1.68 : 1.48;
        const slotR = numArms === 6 ? 0.78 : 0.68;
        const cx = rYard * wx;
        const cz = rYard * wz;
        const slots = [];
        for (let s = 0; s < 4; s++) {
          const a = wedgeAngle + Math.PI / 4 + (s * Math.PI) / 2;
          slots.push({ x: cx + slotR * Math.cos(a), z: cz + slotR * Math.sin(a) });
        }
        yards.push({ type: 'circle', cx, cz, radius, slots });
      }
    }

    const outerRadius = R_in + armTilesLen * tileSize + 1.25;
    // Exact half-extents for tight PC & Mobile camera framing
    const halfExtent = numArms === 4 ? 8.15 : (outerRadius + 0.85);

    return {
      numArms,
      tileSize,
      R_in,
      outerRadius,
      halfExtent,
      mainTrack,
      homeStretches,
      finishSlots,
      yards,
      armAngles,
      trackLen: numArms * 13,
      mainTrackMax: numArms * 13 - 2,
      maxProgress: numArms * 13 + 4
    };
  }

  // --------------------------------------------------------------------------
  // 6. MAIN 3D RENDERER (LARGE PC FRAMING + EDGE-TO-EDGE MOBILE OPTIMIZATION)
  // --------------------------------------------------------------------------
  class LudoBoard3D {
    constructor(container) {
      this.container = container;
      this.scene = new THREE.Scene();

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.camera = new THREE.PerspectiveCamera(40, w / Math.max(1, h), 0.1, 260);

      const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.04;
      container.appendChild(this.renderer.domElement);

      this.currentHalfExtent = 8.15;
      this.fitRadius = 22.5;
      this.lookAtZ = 0.45;
      this.cam = {
        theta: 0,
        phi: 0.46,
        radius: 22.5,
        targetTheta: 0,
        targetPhi: 0.46,
        targetRadius: 22.5
      };

      this.pointers = new Map();
      this.dragMoved = false;
      this.pinchDist = 0;

      this.boardGroup = new THREE.Group();
      this.tokensGroup = new THREE.Group();
      this.scene.add(this.boardGroup);
      this.scene.add(this.tokensGroup);

      this.tokenMeshes = new Map();
      this.highlightRings = [];
      this.tokenAnims = [];
      this.diceAnim = null;
      this.diceReadyPulse = false;

      this.starTexture = this.createStarTexture();
      this.tileTexture = this.createIvoryTileTexture();
      this.raycaster = new THREE.Raycaster();
      this.ndc = new THREE.Vector2();

      this.setupLights();
      this.createCenterDice3D();
      this.bindTouchAndMouse();

      if (window.ResizeObserver) {
        new ResizeObserver(() => this.onResize(false)).observe(container);
      }
      window.addEventListener('resize', () => this.onResize(false));

      this.clock = new THREE.Clock();
      this.animate();
    }

    setupLights() {
      const hemi = new THREE.HemisphereLight(0xfff6e8, 0x162033, 0.74);
      this.scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfffaf0, 0.96);
      key.position.set(11, 27, 13);
      key.castShadow = true;
      key.shadow.mapSize.width = 2048;
      key.shadow.mapSize.height = 2048;
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 75;
      const d = 17;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0005;
      this.scene.add(key);

      const fill = new THREE.DirectionalLight(0x93c5fd, 0.26);
      fill.position.set(-14, 12, -12);
      this.scene.add(fill);
    }

    // Exact Front-Edge Perspective Fit:
    // - On PC Landscape: fills ~88% of viewport height (much larger & closer!)
    // - On Mobile Portrait: fills ~94% of screen width cleanly without clipping!
    computeExactFit(halfExtent, phi) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const aspect = Math.max(0.35, w / Math.max(1, h));

      const halfV = THREE.MathUtils.degToRad(this.camera.fov) / 2;
      const tanV = Math.tan(halfV);
      const tanH = tanV * aspect;

      const isPortrait = aspect < 0.95;
      const padV = isPortrait ? 1.07 : 1.045;
      const padH = isPortrait ? 1.045 : 1.06;

      // Exact perspective distance so the closest front edge fits cleanly inside vertical & horizontal frustum
      const distV = halfExtent * ((Math.cos(phi) * padV) / tanV + Math.sin(phi));
      const distH = (halfExtent * padH) / tanH + halfExtent * Math.sin(phi);

      return Math.max(distV, distH);
    }

    getIdealPhi() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      return h > w ? 0.34 : 0.45;
    }

    fitCamera(halfExtent, phi = null, instant = false) {
      this.currentHalfExtent = halfExtent;
      const targetPhi = phi !== null ? phi : this.getIdealPhi();
      const dist = this.computeExactFit(halfExtent, targetPhi);
      this.fitRadius = dist;
      // Subtle forward lookAt shift balances front/back perspective margins
      this.lookAtZ = halfExtent * Math.sin(targetPhi) * 0.12;

      this.cam.targetTheta = 0;
      this.cam.targetPhi = targetPhi;
      this.cam.targetRadius = dist;

      if (instant) {
        this.cam.theta = 0;
        this.cam.phi = targetPhi;
        this.cam.radius = dist;
      }
    }

    createDiceFaceTexture(num) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      const grad = ctx.createRadialGradient(128, 118, 18, 128, 128, 180);
      grad.addColorStop(0, '#fffdf8');
      grad.addColorStop(1, '#e6dfd1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = '#c4b89f';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 242);

      const pipColor = num === 1 ? '#c81e1e' : (num === 6 ? '#1d4ed8' : '#111827');
      const r = num === 1 ? 30 : 21;
      const p = {
        c: [128, 128],
        tl: [66, 66], tr: [190, 66],
        ml: [66, 128], mr: [190, 128],
        bl: [66, 190], br: [190, 190]
      };
      const layouts = {
        1: [p.c],
        2: [p.tl, p.br],
        3: [p.tl, p.c, p.br],
        4: [p.tl, p.tr, p.bl, p.br],
        5: [p.tl, p.tr, p.c, p.bl, p.br],
        6: [p.tl, p.tr, p.ml, p.mr, p.bl, p.br]
      };

      for (const [x, y] of layouts[num]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = pipColor;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    createCenterDice3D() {
      const faceOrder = [3, 4, 1, 6, 2, 5];
      const mats = faceOrder.map(n => new THREE.MeshStandardMaterial({
        map: this.createDiceFaceTexture(n),
        roughness: 0.22,
        metalness: 0.06
      }));

      this.diceGroup = new THREE.Group();
      this.diceMesh = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 1.08), mats);
      this.diceMesh.castShadow = true;
      this.diceMesh.receiveShadow = true;
      this.diceMesh.position.set(0, 0.91, 0);
      this.diceGroup.add(this.diceMesh);

      this.diceHitbox = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.9, 1.9),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      this.diceHitbox.position.set(0, 0.95, 0);
      this.diceHitbox.userData = { isDice: true };
      this.diceGroup.add(this.diceHitbox);

      this.diceHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.88, 36),
        new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
      );
      this.diceHalo.rotation.x = -Math.PI / 2;
      this.diceHalo.position.set(0, 0.38, 0);
      this.diceGroup.add(this.diceHalo);

      this.scene.add(this.diceGroup);
    }

    setDiceReadyVisual(ready, colorHex) {
      this.diceReadyPulse = ready;
      this.diceHalo.material.color.set(colorHex);
      if (!ready) {
        this.diceHalo.scale.set(1, 1, 1);
        this.diceHalo.material.opacity = 0.55;
      }
    }

    getFaceQuaternion(faceNum, yawAngle) {
      const e = new THREE.Euler(0, 0, 0, 'XYZ');
      switch (faceNum) {
        case 1: e.set(0, 0, 0); break;
        case 6: e.set(Math.PI, 0, 0); break;
        case 2: e.set(-Math.PI / 2, 0, 0); break;
        case 5: e.set(Math.PI / 2, 0, 0); break;
        case 3: e.set(0, 0, Math.PI / 2); break;
        case 4: e.set(0, 0, -Math.PI / 2); break;
      }
      const qFace = new THREE.Quaternion().setFromEuler(e);
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawAngle);
      return qYaw.multiply(qFace);
    }

    rollDice3D(targetFace, colorHex, onComplete) {
      this.setDiceReadyVisual(false, colorHex);
      const yaw = (rand01() - 0.5) * Math.PI * 1.4;
      this.diceAnim = {
        elapsed: 0,
        duration: 0.84,
        targetQuat: this.getFaceQuaternion(targetFace, yaw),
        spinAxis: new THREE.Vector3(rand01() - 0.5, rand01() - 0.5, rand01() - 0.5).normalize(),
        bouncePlayed: [false, false, false],
        onComplete
      };
    }

    createIvoryTileTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f5f1e6';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#d6ccb8';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 122, 122);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    createStarTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f5f1e6';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#d4a017';
      ctx.lineWidth = 7;
      ctx.strokeRect(3, 3, 122, 122);

      ctx.save();
      ctx.translate(64, 64);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 40 : 17;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#78350f';
      ctx.stroke();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    createStartTileTexture(hexColor) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = hexColor;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 122, 122);

      ctx.save();
      ctx.translate(64, 64);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 34 : 15;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fill();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    clearGroup(grp) {
      while (grp.children.length > 0) {
        const obj = grp.children[0];
        grp.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
      }
    }

    buildBoard3D(layout, activeArmsSet) {
      this.clearGroup(this.boardGroup);
      this.clearGroup(this.tokensGroup);
      this.tokenMeshes.clear();
      this.highlightRings = [];

      const { numArms, R_in, outerRadius, halfExtent, mainTrack, homeStretches, yards, armAngles } = layout;

      this.fitCamera(halfExtent, null, true);

      // 1. Luxury Obsidian Base + Gold Rim
      if (numArms === 4) {
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(15.75, 0.56, 15.75),
          new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.48, metalness: 0.22 })
        );
        base.position.y = -0.28;
        base.receiveShadow = true;
        this.boardGroup.add(base);

        const goldFrame = new THREE.Mesh(
          new THREE.BoxGeometry(16.2, 0.42, 16.2),
          new THREE.MeshStandardMaterial({ color: 0xb8860b, roughness: 0.32, metalness: 0.68 })
        );
        goldFrame.position.y = -0.35;
        goldFrame.receiveShadow = true;
        this.boardGroup.add(goldFrame);
      } else {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(outerRadius + 0.65, outerRadius + 0.95, 0.58, numArms * 2),
          new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.48, metalness: 0.22 })
        );
        base.position.y = -0.29;
        base.receiveShadow = true;
        this.boardGroup.add(base);

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(outerRadius + 0.68, 0.16, 12, numArms * 6),
          new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.3, metalness: 0.7 })
        );
        rim.rotation.x = Math.PI / 2;
        this.boardGroup.add(rim);
      }

      // 2. Main Track Tiles
      const tileGeo = new THREE.BoxGeometry(0.93, 0.14, 0.93);
      const ivoryMat = new THREE.MeshStandardMaterial({ map: this.tileTexture, roughness: 0.42 });
      const starMat = new THREE.MeshStandardMaterial({ map: this.starTexture, roughness: 0.38 });
      const startMats = {};

      for (let k = 0; k < numArms; k++) {
        const isActive = activeArmsSet.has(k);
        startMats[k] = new THREE.MeshStandardMaterial({
          map: this.createStartTileTexture(isActive ? COLORS[k].hex : '#334155'),
          roughness: 0.35
        });
      }

      for (const t of mainTrack) {
        let mat = ivoryMat;
        if (t.isStart) mat = startMats[t.arm];
        else if (t.isStar) mat = starMat;

        const mesh = new THREE.Mesh(tileGeo, mat);
        mesh.position.set(t.x, 0.07, t.z);
        mesh.rotation.y = t.rotY;
        mesh.receiveShadow = true;
        this.boardGroup.add(mesh);
      }

      // 3. Home Stretch Lanes
      for (let k = 0; k < numArms; k++) {
        const isActive = activeArmsSet.has(k);
        const mat = new THREE.MeshStandardMaterial({
          color: isActive ? COLORS[k].three : 0x263145,
          roughness: 0.35,
          metalness: 0.1
        });
        for (const st of homeStretches[k]) {
          const mesh = new THREE.Mesh(tileGeo, mat);
          mesh.position.set(st.x, 0.08, st.z);
          mesh.rotation.y = st.rotY;
          mesh.receiveShadow = true;
          this.boardGroup.add(mesh);
        }
      }

      // 4. Center Colored Triangles + Center Dice Pedestal
      const wedgeStep = (2 * Math.PI) / numArms;
      const cornerR = R_in / Math.cos(wedgeStep / 2);

      for (let k = 0; k < numArms; k++) {
        const isActive = activeArmsSet.has(k);
        const a1 = armAngles[k] - wedgeStep / 2;
        const a2 = armAngles[k] + wedgeStep / 2;

        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(Math.cos(a1) * cornerR * 0.98, -Math.sin(a1) * cornerR * 0.98);
        shape.lineTo(Math.cos(a2) * cornerR * 0.98, -Math.sin(a2) * cornerR * 0.98);
        shape.closePath();

        const triMesh = new THREE.Mesh(
          new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false }),
          new THREE.MeshStandardMaterial({
            color: isActive ? COLORS[k].three : 0x243044,
            roughness: 0.32,
            metalness: 0.15
          })
        );
        triMesh.rotation.x = -Math.PI / 2;
        triMesh.position.y = 0.04;
        triMesh.receiveShadow = true;
        this.boardGroup.add(triMesh);
      }

      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.84, 0.18, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.24, metalness: 0.65 })
      );
      ped.position.y = 0.28;
      ped.receiveShadow = true;
      this.boardGroup.add(ped);

      const pedRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.73, 0.04, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.28, metalness: 0.78 })
      );
      pedRim.rotation.x = Math.PI / 2;
      pedRim.position.y = 0.37;
      this.boardGroup.add(pedRim);

      // 5. Home Yards
      for (let k = 0; k < numArms; k++) {
        const yd = yards[k];
        const col = COLORS[k];
        const isActive = activeArmsSet.has(k);

        const outerColor = isActive ? col.three : 0x1e293b;
        const innerColor = isActive ? 0xf8f4ec : 0x273449;
        const padColor = isActive ? col.three : 0x334155;

        if (yd.type === 'square') {
          const yardMesh = new THREE.Mesh(
            new THREE.BoxGeometry(yd.size, 0.2, yd.size),
            new THREE.MeshStandardMaterial({ color: outerColor, roughness: 0.36, metalness: 0.1 })
          );
          yardMesh.position.set(yd.cx, 0.1, yd.cz);
          yardMesh.receiveShadow = true;
          this.boardGroup.add(yardMesh);

          const innerMesh = new THREE.Mesh(
            new THREE.BoxGeometry(yd.size - 1.0, 0.22, yd.size - 1.0),
            new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.45 })
          );
          innerMesh.position.set(yd.cx, 0.11, yd.cz);
          innerMesh.receiveShadow = true;
          this.boardGroup.add(innerMesh);
        } else {
          const yardMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(yd.radius, yd.radius + 0.1, 0.22, 32),
            new THREE.MeshStandardMaterial({ color: outerColor, roughness: 0.36, metalness: 0.1 })
          );
          yardMesh.position.set(yd.cx, 0.11, yd.cz);
          yardMesh.receiveShadow = true;
          this.boardGroup.add(yardMesh);

          const innerMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(yd.radius * 0.78, yd.radius * 0.78, 0.24, 32),
            new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.45 })
          );
          innerMesh.position.set(yd.cx, 0.12, yd.cz);
          innerMesh.receiveShadow = true;
          this.boardGroup.add(innerMesh);
        }

        const padGeo = new THREE.CylinderGeometry(0.36, 0.39, 0.05, 24);
        const padMat = new THREE.MeshStandardMaterial({ color: padColor, roughness: 0.32, metalness: 0.12 });
        const ringGeo = new THREE.TorusGeometry(0.38, 0.035, 8, 24);
        const ringMat = new THREE.MeshStandardMaterial({
          color: isActive ? 0xd4a017 : 0x475569,
          roughness: 0.3,
          metalness: 0.6
        });

        for (const s of yd.slots) {
          const pad = new THREE.Mesh(padGeo, padMat);
          pad.position.set(s.x, 0.24, s.z);
          pad.receiveShadow = true;
          this.boardGroup.add(pad);

          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(s.x, 0.26, s.z);
          this.boardGroup.add(ring);
        }
      }
    }

    createTokenMesh(token) {
      const col = COLORS[token.armIndex];
      const group = new THREE.Group();

      const bodyMat = new THREE.MeshStandardMaterial({
        color: col.pawn,
        roughness: 0.2,
        metalness: 0.25
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.22,
        metalness: 0.78
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.14, 24), bodyMat);
      base.position.y = 0.07;
      base.castShadow = true;
      group.add(base);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.032, 10, 24), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.14;
      group.add(rim);

      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.25, 0.46, 24), bodyMat);
      cone.position.y = 0.36;
      cone.castShadow = true;
      group.add(cone);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.035, 10, 22), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.58;
      group.add(collar);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 24, 24), bodyMat);
      head.position.y = 0.74;
      head.castShadow = true;
      group.add(head);

      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 1.15, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.55;
      hit.userData = { tokenId: token.id };
      group.add(hit);

      const glow = new THREE.Mesh(
        new THREE.RingGeometry(0.37, 0.52, 28),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.04;
      glow.visible = false;
      group.add(glow);

      group.userData = { tokenId: token.id, glowRing: glow, baseY: 0.22 };
      this.tokensGroup.add(group);
      this.tokenMeshes.set(token.id, group);
      return group;
    }

    setMovableHighlights(validIds) {
      const set = new Set(validIds);
      this.highlightRings = [];
      for (const [id, grp] of this.tokenMeshes.entries()) {
        const active = set.has(id);
        grp.userData.glowRing.visible = active;
        if (!active && !this.tokenAnims.some(a => a.mesh === grp)) {
          grp.position.y = grp.userData.baseY;
        }
        if (active) this.highlightRings.push(grp);
      }
    }

    animateTokenPath(tokenId, waypoints, onDone) {
      const mesh = this.tokenMeshes.get(tokenId);
      if (!mesh || waypoints.length === 0) {
        if (onDone) onDone();
        return;
      }
      this.tokenAnims.push({
        mesh,
        waypoints,
        segIndex: 0,
        segProgress: 0,
        segDuration: waypoints.length > 1 ? 0.135 : 0.22,
        startPos: mesh.position.clone(),
        onDone
      });
    }

    bindTouchAndMouse() {
      const el = this.renderer.domElement;

      el.addEventListener('pointerdown', (e) => {
        el.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.pointers.size === 1) {
          this.dragMoved = false;
        } else if (this.pointers.size === 2) {
          const pts = [...this.pointers.values()];
          this.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.dragMoved = true;
        }
      });

      el.addEventListener('pointermove', (e) => {
        if (!this.pointers.has(e.pointerId)) return;
        const prev = this.pointers.get(e.pointerId);
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.pointers.size === 1) {
          if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
          this.cam.targetTheta -= dx * 0.0065;
          this.cam.targetPhi = Math.max(0.08, Math.min(1.18, this.cam.targetPhi - dy * 0.0065));
        } else if (this.pointers.size === 2) {
          const pts = [...this.pointers.values()];
          const newDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          const delta = this.pinchDist - newDist;
          this.pinchDist = newDist;
          const minR = Math.max(9, this.fitRadius * 0.45);
          const maxR = Math.max(48, this.fitRadius * 1.75);
          this.cam.targetRadius = Math.max(minR, Math.min(maxR, this.cam.targetRadius + delta * 0.06));
        }
      });

      const endPointer = (e) => {
        const wasTap = this.pointers.size === 1 && !this.dragMoved;
        this.pointers.delete(e.pointerId);
        if (wasTap && this.onSceneTap) {
          this.handleRaycast(e);
        }
      };

      el.addEventListener('pointerup', endPointer);
      el.addEventListener('pointercancel', endPointer);

      el.addEventListener('wheel', (e) => {
        e.preventDefault();
        const minR = Math.max(9, this.fitRadius * 0.45);
        const maxR = Math.max(48, this.fitRadius * 1.75);
        this.cam.targetRadius = Math.max(minR, Math.min(maxR, this.cam.targetRadius + e.deltaY * 0.015));
      }, { passive: false });
    }

    handleRaycast(e) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.ndc, this.camera);

      const diceHits = this.raycaster.intersectObjects([this.diceHitbox, this.diceMesh], false);
      const tokenHits = this.raycaster.intersectObjects(this.tokensGroup.children, true);

      let tokenId = null;
      for (const h of tokenHits) {
        let obj = h.object;
        while (obj && obj.userData.tokenId === undefined) obj = obj.parent;
        if (obj && obj.userData.tokenId !== undefined) {
          tokenId = obj.userData.tokenId;
          break;
        }
      }

      this.onSceneTap({ hitDice: diceHits.length > 0, tokenId });
    }

    resetCamera() {
      this.fitCamera(this.currentHalfExtent, this.getIdealPhi(), false);
    }

    topDownCamera() {
      this.fitCamera(this.currentHalfExtent, 0.08, false);
    }

    onResize(instant = false) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.fitCamera(this.currentHalfExtent, this.getIdealPhi(), instant);
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      this.cam.theta += (this.cam.targetTheta - this.cam.theta) * 0.12;
      this.cam.phi += (this.cam.targetPhi - this.cam.phi) * 0.12;
      this.cam.radius += (this.cam.targetRadius - this.cam.radius) * 0.12;

      const sinP = Math.sin(this.cam.phi);
      this.camera.position.set(
        this.cam.radius * sinP * Math.sin(this.cam.theta),
        this.cam.radius * Math.cos(this.cam.phi),
        this.lookAtZ + this.cam.radius * sinP * Math.cos(this.cam.theta)
      );
      this.camera.lookAt(0, 0.12, this.lookAtZ);

      if (this.diceReadyPulse && !this.diceAnim) {
        const s = 1 + Math.sin(t * 5.5) * 0.14;
        this.diceHalo.scale.set(s, s, 1);
        this.diceHalo.material.opacity = 0.65 + Math.sin(t * 5.5) * 0.25;
      }

      for (const grp of this.highlightRings) {
        const s = 1 + Math.sin(t * 7.5) * 0.15;
        grp.userData.glowRing.scale.set(s, s, 1);
        if (!this.tokenAnims.some(a => a.mesh === grp)) {
          grp.position.y = grp.userData.baseY + Math.abs(Math.sin(t * 5.2)) * 0.24;
        }
      }

      if (this.diceAnim) {
        const a = this.diceAnim;
        a.elapsed += dt;
        const u = Math.min(1, a.elapsed / a.duration);
        const baseY = 0.91;
        let y = baseY;

        if (u < 0.54) {
          const p = u / 0.54;
          y = baseY + 4.0 * 3.1 * p * (1 - p);
        } else if (u < 0.79) {
          if (!a.bouncePlayed[0]) { a.bouncePlayed[0] = true; sfx.diceBounce(1.0); }
          const p = (u - 0.54) / 0.25;
          y = baseY + 4.0 * 1.05 * p * (1 - p);
        } else if (u < 0.94) {
          if (!a.bouncePlayed[1]) { a.bouncePlayed[1] = true; sfx.diceBounce(0.55); }
          const p = (u - 0.79) / 0.15;
          y = baseY + 4.0 * 0.28 * p * (1 - p);
        } else {
          if (!a.bouncePlayed[2]) { a.bouncePlayed[2] = true; sfx.diceBounce(0.28); }
          y = baseY;
        }

        const wobble = (1 - u) * 0.38;
        this.diceMesh.position.set(
          Math.sin(u * Math.PI * 3) * wobble,
          y,
          Math.cos(u * Math.PI * 2.5) * wobble
        );

        if (u < 0.70) {
          this.diceMesh.rotateOnAxis(a.spinAxis, dt * 17.5);
          this.diceMesh.rotation.x += dt * 9.5;
        } else {
          const slerpT = (u - 0.70) / 0.30;
          this.diceMesh.quaternion.slerp(a.targetQuat, Math.min(1, slerpT * 0.36 + 0.14));
        }

        if (u >= 1) {
          this.diceMesh.position.set(0, baseY, 0);
          this.diceMesh.quaternion.copy(a.targetQuat);
          const cb = a.onComplete;
          this.diceAnim = null;
          if (cb) cb();
        }
      }

      for (let i = this.tokenAnims.length - 1; i >= 0; i--) {
        const a = this.tokenAnims[i];
        a.segProgress += dt / a.segDuration;
        const target = a.waypoints[a.segIndex];
        const p = Math.min(1, a.segProgress);

        a.mesh.position.x = a.startPos.x + (target.x - a.startPos.x) * p;
        a.mesh.position.z = a.startPos.z + (target.z - a.startPos.z) * p;
        const baseY = a.startPos.y + (target.y - a.startPos.y) * p;
        a.mesh.position.y = baseY + Math.sin(p * Math.PI) * 0.82;

        if (p >= 1) {
          sfx.hop(a.segIndex);
          a.mesh.position.set(target.x, target.y, target.z);
          a.startPos.copy(a.mesh.position);
          a.segIndex++;
          a.segProgress = 0;

          if (a.segIndex >= a.waypoints.length) {
            const cb = a.onDone;
            this.tokenAnims.splice(i, 1);
            if (cb) cb();
          }
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  // --------------------------------------------------------------------------
  // 7. CORE LUDO GAME CONTROLLER (WITH OPTIONAL AI FILL FOR EMPTY PVP SLOTS)
  // --------------------------------------------------------------------------
  class LudoGame {
    constructor() {
      this.board3D = new LudoBoard3D(document.getElementById('board-viewport'));
      this.ai = new ApexPredatorAI();

      this.setup = {
        mode: 'computer',
        cpuCount: 3,
        pvpPlayers: 2,
        dualColors: false,
        slotAssignments: [] // Array of length numArms: { type: 'human'|'ai'|'blank', playerIndex?: number }
      };

      this.state = null;
      this.phase = 'IDLE';
      this.currentDice = null;
      this.consecutiveSixes = 0;
      this.aiTimer = null;

      this.board3D.onSceneTap = (hit) => this.handleSceneTap(hit);
      this.bindUI();
      this.rebuildPvpSlots(0);
      this.syncSetupUI();

      const preview = buildBoardGeometryData(4);
      this.board3D.buildBoard3D(preview, new Set([0, 1, 2, 3]));
    }

    getPvpBoardShape(playerCount, dualColors) {
      if (dualColors && playerCount <= 4) {
        const numArms = playerCount * 2;
        return {
          numArms,
          defaultHumanArms: Array.from({ length: numArms }, (_, i) => i),
          emptyArmIndices: []
        };
      }
      if (playerCount === 2) return { numArms: 4, defaultHumanArms: [0, 2], emptyArmIndices: [1, 3] };
      if (playerCount === 3) return { numArms: 4, defaultHumanArms: [0, 1, 2], emptyArmIndices: [3] };
      if (playerCount === 4) return { numArms: 4, defaultHumanArms: [0, 1, 2, 3], emptyArmIndices: [] };
      if (playerCount === 5) return { numArms: 6, defaultHumanArms: [0, 1, 2, 3, 4], emptyArmIndices: [5] };
      if (playerCount === 6) return { numArms: 6, defaultHumanArms: [0, 1, 2, 3, 4, 5], emptyArmIndices: [] };
      if (playerCount === 7) return { numArms: 8, defaultHumanArms: [0, 1, 2, 3, 4, 5, 6], emptyArmIndices: [7] };
      return { numArms: 8, defaultHumanArms: [0, 1, 2, 3, 4, 5, 6, 7], emptyArmIndices: [] };
    }

    rebuildPvpSlots(aiFillCount = 0) {
      const { numArms, defaultHumanArms, emptyArmIndices } = this.getPvpBoardShape(
        this.setup.pvpPlayers,
        this.setup.dualColors
      );
      const slots = new Array(numArms).fill(null).map(() => ({ type: 'blank' }));

      defaultHumanArms.forEach((armIdx, idx) => {
        slots[armIdx] = { type: 'human', playerIndex: idx % this.setup.pvpPlayers };
      });

      const fillN = Math.min(aiFillCount, emptyArmIndices.length);
      for (let i = 0; i < fillN; i++) {
        slots[emptyArmIndices[i]] = { type: 'ai' };
      }

      this.setup.slotAssignments = slots;
    }

    syncSetupUI() {
      const isCpu = this.setup.mode === 'computer';
      document.getElementById('mode-cpu').classList.toggle('active', isCpu);
      document.getElementById('mode-pvp').classList.toggle('active', !isCpu);
      document.getElementById('cpu-config').classList.toggle('hidden', !isCpu);
      document.getElementById('pvp-config').classList.toggle('hidden', isCpu);

      document.querySelectorAll('#cpu-config .opt-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.cpu) === this.setup.cpuCount);
      });
      document.querySelectorAll('#player-count-buttons .num-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.players) === this.setup.pvpPlayers);
      });

      // Dual Alternate Colors (2P->4C, 3P->6C, 4P->8C)
      const canDual = this.setup.pvpPlayers <= 4;
      const chkDual = document.getElementById('chk-dual-colors');
      if (!canDual) {
        this.setup.dualColors = false;
        chkDual.checked = false;
      }
      document.getElementById('dual-color-box').classList.toggle('hidden', !canDual);
      if (canDual) {
        const total = this.setup.pvpPlayers * 2;
        document.getElementById('dual-title').textContent =
          `Dual Alternate Colors (${this.setup.pvpPlayers}P → ${total} Colors)`;
      }

      const { numArms, emptyArmIndices } = this.getPvpBoardShape(this.setup.pvpPlayers, this.setup.dualColors);
      if (this.setup.slotAssignments.length !== numArms) {
        this.rebuildPvpSlots(0);
      }

      // Optional Computer Fill for Empty Slots (Only when empty slots exist!)
      const maxEmpty = emptyArmIndices.length;
      const aiFillBox = document.getElementById('ai-fill-box');
      aiFillBox.classList.toggle('hidden', maxEmpty === 0);

      const currentAiCount = this.setup.slotAssignments.filter(s => s.type === 'ai').length;
      const currentBlankCount = this.setup.slotAssignments.filter(s => s.type === 'blank').length;

      if (maxEmpty > 0) {
        document.getElementById('ai-fill-title').textContent =
          maxEmpty === 1
            ? '1 Empty Slot Left — Add Computer?'
            : `${maxEmpty} Empty Slots Left — Add Computer?`;
        document.getElementById('ai-fill-desc').textContent =
          'Your choice: keep remaining seat(s) blank or fill with Predator AI.';

        const btnWrap = document.getElementById('ai-fill-buttons');
        btnWrap.innerHTML = '';
        for (let n = 0; n <= maxEmpty; n++) {
          const btn = document.createElement('button');
          btn.className = `fill-opt-btn${currentAiCount === n ? ' active' : ''}`;
          btn.textContent = n === 0 ? 'Leave Blank' : `+${n} Computer${n > 1 ? 's' : ''}`;
          btn.addEventListener('click', () => {
            this.rebuildPvpSlots(n);
            this.syncSetupUI();
          });
          btnWrap.appendChild(btn);
        }
      }

      const activeTotal = numArms - currentBlankCount;
      document.getElementById('board-layout-info').textContent =
        `${numArms}-Arm Board (${activeTotal} Active${currentBlankCount > 0 ? `, ${currentBlankCount} Blank` : ''})`;
      document.getElementById('btn-fix-alternate').classList.toggle('hidden', !this.setup.dualColors);

      const grid = document.getElementById('color-slots-grid');
      grid.innerHTML = '';
      let aiSeq = 1;

      this.setup.slotAssignments.forEach((slot, armIdx) => {
        const col = COLORS[armIdx];
        const chip = document.createElement('button');
        chip.className = `color-chip${slot.type === 'blank' ? ' is-blank' : ''}${slot.type === 'ai' ? ' is-ai' : ''}`;
        chip.style.borderColor = slot.type === 'blank' ? '#475569' : col.hex;

        let ownerLabel = 'Blank';
        if (slot.type === 'human') ownerLabel = `P${slot.playerIndex + 1}`;
        else if (slot.type === 'ai') ownerLabel = `🤖 AI ${aiSeq++}`;

        chip.innerHTML = `
          <div class="chip-head">
            <span class="mini-swatch" style="background:${slot.type === 'blank' ? '#475569' : col.hex}"></span>
            <span>${col.name}</span>
          </div>
          <span class="chip-owner">${ownerLabel}</span>
        `;

        chip.addEventListener('click', () => {
          if (slot.type === 'blank') {
            slot.type = 'ai';
          } else if (slot.type === 'ai') {
            slot.type = 'blank';
          } else if (slot.type === 'human') {
            if (this.setup.dualColors) {
              slot.playerIndex = (slot.playerIndex + 1) % this.setup.pvpPlayers;
            } else {
              // Swap colors smoothly with next human slot
              const nextHumanIdx = this.setup.slotAssignments.findIndex(
                (s, i) => i > armIdx && s.type === 'human'
              );
              const fallbackIdx = this.setup.slotAssignments.findIndex(s => s.type === 'human');
              const swapIdx = nextHumanIdx !== -1 ? nextHumanIdx : fallbackIdx;
              if (swapIdx !== -1 && swapIdx !== armIdx) {
                const tmp = this.setup.slotAssignments[swapIdx].playerIndex;
                this.setup.slotAssignments[swapIdx].playerIndex = slot.playerIndex;
                slot.playerIndex = tmp;
              }
            }
          }
          this.syncSetupUI();
        });
        grid.appendChild(chip);
      });
    }

    bindUI() {
      document.getElementById('mode-cpu').addEventListener('click', () => {
        this.setup.mode = 'computer';
        this.syncSetupUI();
      });
      document.getElementById('mode-pvp').addEventListener('click', () => {
        this.setup.mode = 'player';
        this.rebuildPvpSlots(0);
        this.syncSetupUI();
      });

      document.querySelectorAll('#cpu-config .opt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.setup.cpuCount = Number(btn.dataset.cpu);
          this.syncSetupUI();
        });
      });

      document.querySelectorAll('#player-count-buttons .num-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.setup.pvpPlayers = Number(btn.dataset.players);
          if (this.setup.pvpPlayers > 4) this.setup.dualColors = false;
          document.getElementById('chk-dual-colors').checked = this.setup.dualColors;
          this.rebuildPvpSlots(0); // Default empty slots to Blank (optional!)
          this.syncSetupUI();
        });
      });

      document.getElementById('chk-dual-colors').addEventListener('change', (e) => {
        this.setup.dualColors = e.target.checked;
        this.rebuildPvpSlots(0);
        this.syncSetupUI();
      });

      document.getElementById('btn-fix-alternate').addEventListener('click', () => {
        this.rebuildPvpSlots(0);
        this.syncSetupUI();
      });

      document.getElementById('btn-start-match').addEventListener('click', () => this.startMatch());
      document.getElementById('btn-rematch').addEventListener('click', () => this.startMatch());
      document.getElementById('btn-back-setup').addEventListener('click', () => this.openSetup());
      document.getElementById('btn-new-game').addEventListener('click', () => this.openSetup());

      document.getElementById('fab-dice').addEventListener('click', () => this.requestRoll());
      document.getElementById('btn-cam-reset').addEventListener('click', () => this.board3D.resetCamera());
      document.getElementById('btn-cam-top').addEventListener('click', () => this.board3D.topDownCamera());
      document.getElementById('btn-sound').addEventListener('click', (e) => {
        sfx.enabled = !sfx.enabled;
        e.target.textContent = sfx.enabled ? '🔊' : '🔇';
      });

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && this.phase === 'WAIT_ROLL') {
          const arm = this.getCurrentArm();
          if (arm && !this.state.players[arm.playerId].isAI) {
            e.preventDefault();
            this.requestRoll();
          }
        }
      });
    }

    openSetup() {
      clearTimeout(this.aiTimer);
      this.phase = 'IDLE';
      document.getElementById('winner-overlay').classList.add('hidden');
      document.getElementById('top-bar').classList.add('hidden');
      document.getElementById('fab-dice').classList.add('hidden');
      document.getElementById('setup-overlay').classList.remove('hidden');
      this.syncSetupUI();
      requestAnimationFrame(() => this.board3D.onResize(true));
    }

    startMatch() {
      clearTimeout(this.aiTimer);

      let numArms, activeArms, players, armOwners;

      if (this.setup.mode === 'computer') {
        numArms = 4;
        if (this.setup.cpuCount === 1) activeArms = [0, 2];
        else if (this.setup.cpuCount === 2) activeArms = [0, 1, 2];
        else activeArms = [0, 1, 2, 3];

        players = [{ id: 0, name: 'You', isAI: false, arms: [0], captures: 0 }];
        armOwners = { 0: 0 };
        for (let i = 1; i < activeArms.length; i++) {
          const armIdx = activeArms[i];
          players.push({ id: i, name: `AI ${i}`, isAI: true, arms: [armIdx], captures: 0 });
          armOwners[armIdx] = i;
        }
      } else {
        const shape = this.getPvpBoardShape(this.setup.pvpPlayers, this.setup.dualColors);
        numArms = shape.numArms;

        // Validate every human player has at least 1 arm (fallback if user unassigned all of one player)
        const humanArmCounts = new Array(this.setup.pvpPlayers).fill(0);
        this.setup.slotAssignments.forEach(s => {
          if (s.type === 'human') humanArmCounts[s.playerIndex]++;
        });
        if (humanArmCounts.some(c => c === 0)) {
          const prevAi = this.setup.slotAssignments.filter(s => s.type === 'ai').length;
          this.rebuildPvpSlots(prevAi);
        }

        players = [];
        for (let p = 0; p < this.setup.pvpPlayers; p++) {
          players.push({ id: p, name: `P${p + 1}`, isAI: false, arms: [], captures: 0 });
        }

        activeArms = [];
        armOwners = {};
        let aiCounter = 1;

        this.setup.slotAssignments.forEach((slot, armIdx) => {
          if (slot.type === 'human') {
            activeArms.push(armIdx);
            armOwners[armIdx] = slot.playerIndex;
            players[slot.playerIndex].arms.push(armIdx);
          } else if (slot.type === 'ai') {
            const aiPlayerId = players.length;
            players.push({ id: aiPlayerId, name: `AI ${aiCounter++}`, isAI: true, arms: [armIdx], captures: 0 });
            activeArms.push(armIdx);
            armOwners[armIdx] = aiPlayerId;
          }
          // slot.type === 'blank' stays completely empty/inactive
        });
      }

      const layout = buildBoardGeometryData(numArms);
      const arms = {};
      for (let k = 0; k < numArms; k++) {
        arms[k] = {
          armIndex: k,
          active: activeArms.includes(k),
          playerId: armOwners[k] !== undefined ? armOwners[k] : -1
        };
      }

      const tokens = [];
      let nextId = 0;
      for (const armIdx of activeArms) {
        const playerId = armOwners[armIdx];
        for (let slot = 0; slot < 4; slot++) {
          tokens.push({ id: nextId++, armIndex: armIdx, playerId, slot, progress: -1 });
        }
      }

      this.state = {
        mode: this.setup.mode,
        numArms,
        layout,
        activeArms,
        turnOrder: [...activeArms],
        turnCursor: 0,
        players,
        arms,
        tokens,
        trackLen: layout.trackLen,
        mainTrackMax: layout.mainTrackMax,
        maxProgress: layout.maxProgress,

        getGlobalIndex: (armIdx, progress) => (armIdx * 13 + 8 + progress) % layout.trackLen,
        isSafeGlobalIndex: (gIdx) => {
          const t = layout.mainTrack[gIdx];
          return Boolean(t && (t.isStart || t.isStar));
        },
        getValidMoves: (armIdx, diceVal) => {
          return tokens.filter(tok => {
            if (tok.armIndex !== armIdx) return false;
            if (tok.progress === layout.maxProgress) return false;
            if (tok.progress === -1) return diceVal === 6;
            return tok.progress + diceVal <= layout.maxProgress;
          });
        }
      };

      document.getElementById('setup-overlay').classList.add('hidden');
      document.getElementById('winner-overlay').classList.add('hidden');
      document.getElementById('top-bar').classList.remove('hidden');
      document.getElementById('fab-dice').classList.remove('hidden');

      this.board3D.buildBoard3D(layout, new Set(activeArms));
      for (const tok of tokens) this.board3D.createTokenMesh(tok);
      this.repositionAllTokensInstant();

      // Re-fit immediately after top-bar becomes visible so board fills viewport cleanly
      requestAnimationFrame(() => this.board3D.onResize(true));

      this.consecutiveSixes = 0;
      this.currentDice = null;
      this.beginTurn();
    }

    getCurrentArm() {
      if (!this.state) return null;
      return this.state.arms[this.state.turnOrder[this.state.turnCursor]];
    }

    getTokenWorldPos(tok, customProgress = null) {
      const prog = customProgress !== null ? customProgress : tok.progress;
      const { layout } = this.state;

      if (prog === -1) {
        const s = layout.yards[tok.armIndex].slots[tok.slot];
        return { x: s.x, y: 0.27, z: s.z };
      }
      if (prog === this.state.maxProgress) {
        const f = layout.finishSlots[tok.armIndex];
        const off = (tok.slot - 1.5) * 0.25;
        return { x: f.x + f.tx * off, y: 0.22, z: f.z + f.tz * off };
      }
      if (prog > this.state.mainTrackMax) {
        const stIdx = prog - (this.state.mainTrackMax + 1);
        const st = layout.homeStretches[tok.armIndex][stIdx];
        return { x: st.x, y: 0.16, z: st.z };
      }
      const gIdx = this.state.getGlobalIndex(tok.armIndex, prog);
      const t = layout.mainTrack[gIdx];
      return { x: t.x, y: 0.15, z: t.z };
    }

    repositionAllTokensInstant() {
      const groups = new Map();
      for (const tok of this.state.tokens) {
        let key;
        if (tok.progress === -1) key = `yard_${tok.id}`;
        else if (tok.progress === this.state.maxProgress) key = `home_${tok.id}`;
        else if (tok.progress > this.state.mainTrackMax) key = `hs_${tok.armIndex}_${tok.progress}`;
        else key = `main_${this.state.getGlobalIndex(tok.armIndex, tok.progress)}`;

        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(tok);
      }

      for (const list of groups.values()) {
        const n = list.length;
        list.forEach((tok, idx) => {
          const base = this.getTokenWorldPos(tok);
          const mesh = this.board3D.tokenMeshes.get(tok.id);
          if (!mesh) return;

          if (n === 1) {
            mesh.position.set(base.x, base.y, base.z);
            mesh.scale.set(1, 1, 1);
          } else {
            const angle = (idx * 2 * Math.PI) / n + Math.PI / 4;
            const spread = n === 2 ? 0.22 : 0.26;
            const sc = n === 2 ? 0.84 : (n <= 4 ? 0.74 : 0.64);
            mesh.position.set(base.x + Math.cos(angle) * spread, base.y, base.z + Math.sin(angle) * spread);
            mesh.scale.set(sc, sc, sc);
          }
          mesh.userData.baseY = base.y;
        });
      }
    }

    setFabState(ready, colorHex, valText = '—') {
      const fab = document.getElementById('fab-dice');
      fab.disabled = !ready;
      fab.classList.toggle('ready', ready);
      fab.style.setProperty('--fab-color', colorHex);
      fab.style.setProperty('--fab-glow', colorHex + '88');
      document.getElementById('fab-val').textContent = valText;
    }

    beginTurn() {
      if (!this.state) return;
      this.board3D.setMovableHighlights([]);

      let safety = 0;
      while (safety < this.state.turnOrder.length) {
        const arm = this.getCurrentArm();
        const rem = this.state.tokens.filter(t => t.armIndex === arm.armIndex && t.progress < this.state.maxProgress).length;
        if (rem > 0) break;
        this.state.turnCursor = (this.state.turnCursor + 1) % this.state.turnOrder.length;
        safety++;
      }

      const arm = this.getCurrentArm();
      const player = this.state.players[arm.playerId];
      const col = COLORS[arm.armIndex];

      this.phase = 'WAIT_ROLL';
      this.updateTopBar();
      this.setFabState(!player.isAI, col.hex, '—');
      this.board3D.setDiceReadyVisual(!player.isAI, col.hex);

      if (player.isAI) {
        this.aiTimer = setTimeout(() => this.requestRoll(), 420);
      }
    }

    requestRoll() {
      if (this.phase !== 'WAIT_ROLL') return;
      const arm = this.getCurrentArm();
      const player = this.state.players[arm.playerId];
      const col = COLORS[arm.armIndex];

      this.phase = 'ROLLING';
      this.setFabState(false, col.hex, '•');

      // Pure Fair Random Dice for Humans; Gibbs-Boltzmann Stochastic Random Dice for any AI seat
      const rolled = player.isAI
        ? this.ai.sampleStochasticAIDice(this.state, arm.armIndex, this.consecutiveSixes)
        : rollFairDice();

      this.currentDice = rolled;
      this.board3D.rollDice3D(rolled, col.hex, () => this.onDiceLanded(rolled));
    }

    onDiceLanded(rolled) {
      const arm = this.getCurrentArm();
      const player = this.state.players[arm.playerId];
      const col = COLORS[arm.armIndex];

      this.setFabState(false, col.hex, String(rolled));

      if (rolled === 6) {
        this.consecutiveSixes++;
        if (this.consecutiveSixes >= 3) {
          this.consecutiveSixes = 0;
          this.aiTimer = setTimeout(() => this.advanceTurn(), 650);
          return;
        }
      } else {
        this.consecutiveSixes = 0;
      }

      const validMoves = this.state.getValidMoves(arm.armIndex, rolled);
      if (validMoves.length === 0) {
        this.consecutiveSixes = 0;
        this.aiTimer = setTimeout(() => this.advanceTurn(), 580);
        return;
      }

      this.phase = 'WAIT_MOVE';

      if (player.isAI) {
        const chosen = this.ai.chooseBestMove(this.state, arm.armIndex, rolled);
        this.aiTimer = setTimeout(() => this.executeMove(chosen), 320);
        return;
      }

      this.board3D.setMovableHighlights(validMoves.map(t => t.id));
      const allInYard = validMoves.every(t => t.progress === -1);
      if (validMoves.length === 1 || allInYard) {
        this.aiTimer = setTimeout(() => this.executeMove(validMoves[0]), 260);
      }
    }

    handleSceneTap(hit) {
      if (!this.state) return;
      const arm = this.getCurrentArm();
      if (this.state.players[arm.playerId].isAI) return;

      if (this.phase === 'WAIT_ROLL' && hit.hitDice) {
        this.requestRoll();
        return;
      }

      if (this.phase === 'WAIT_MOVE' && hit.tokenId !== null) {
        const valid = this.state.getValidMoves(arm.armIndex, this.currentDice);
        const found = valid.find(t => t.id === hit.tokenId);
        if (found) this.executeMove(found);
      }
    }

    executeMove(token) {
      if (this.phase !== 'WAIT_MOVE') return;
      this.phase = 'ANIMATING';
      this.board3D.setMovableHighlights([]);

      const oldProg = token.progress;
      const dice = this.currentDice;
      const newProg = oldProg === -1 ? 0 : oldProg + dice;

      const waypoints = [];
      if (oldProg === -1) {
        waypoints.push(this.getTokenWorldPos(token, 0));
      } else {
        for (let p = oldProg + 1; p <= newProg; p++) {
          waypoints.push(this.getTokenWorldPos(token, p));
        }
      }

      const mesh = this.board3D.tokenMeshes.get(token.id);
      if (mesh) mesh.scale.set(1, 1, 1);

      this.board3D.animateTokenPath(token.id, waypoints, () => {
        token.progress = newProg;

        let capturedAny = false;
        const reachedHome = newProg === this.state.maxProgress;

        if (newProg <= this.state.mainTrackMax) {
          const gIdx = this.state.getGlobalIndex(token.armIndex, newProg);
          const safe = this.state.isSafeGlobalIndex(gIdx);

          if (!safe) {
            const victims = this.state.tokens.filter(
              other =>
                other.playerId !== token.playerId &&
                other.progress >= 0 &&
                other.progress <= this.state.mainTrackMax &&
                this.state.getGlobalIndex(other.armIndex, other.progress) === gIdx
            );
            if (victims.length > 0) {
              capturedAny = true;
              this.state.players[token.playerId].captures += victims.length;
              for (const v of victims) v.progress = -1;
              sfx.capture();
            }
          } else if (oldProg !== -1) {
            sfx.safe();
          }
        }

        if (reachedHome) sfx.home();

        this.repositionAllTokensInstant();
        this.updateTopBar();

        const owner = this.state.players[token.playerId];
        const ownerTokens = this.state.tokens.filter(t => t.playerId === owner.id);
        const finishedCount = ownerTokens.filter(t => t.progress === this.state.maxProgress).length;

        if (finishedCount === ownerTokens.length) {
          this.triggerVictory(owner);
          return;
        }

        if (dice === 6 || capturedAny || reachedHome) {
          this.aiTimer = setTimeout(() => this.beginTurn(), 440);
        } else {
          this.advanceTurn();
        }
      });
    }

    advanceTurn() {
      this.consecutiveSixes = 0;
      this.state.turnCursor = (this.state.turnCursor + 1) % this.state.turnOrder.length;
      this.beginTurn();
    }

    triggerVictory(winner) {
      this.phase = 'GAME_OVER';
      sfx.win();

      document.getElementById('winner-title').textContent = `${winner.name} Wins!`;
      const names = winner.arms.map(a => COLORS[a].name).join(' & ');
      document.getElementById('winner-sub').textContent = `${names} completed the board.`;

      document.getElementById('winner-stats').innerHTML = this.state.players.map(p => {
        const toks = this.state.tokens.filter(t => t.playerId === p.id);
        const home = toks.filter(t => t.progress === this.state.maxProgress).length;
        return `<div style="display:flex;justify-content:space-between;">
          <span>${p.name} (${p.arms.map(a => COLORS[a].name).join('+')})</span>
          <strong>${home}/${toks.length} Home • ${p.captures} Cuts</strong>
        </div>`;
      }).join('');

      document.getElementById('winner-overlay').classList.remove('hidden');
    }

    updateTopBar() {
      const arm = this.getCurrentArm();
      const player = this.state.players[arm.playerId];
      const col = COLORS[arm.armIndex];

      const dot = document.getElementById('turn-color-dot');
      dot.style.background = col.hex;
      dot.style.color = col.hex;
      document.getElementById('turn-name').textContent = `${player.name} • ${col.name}`;

      const sb = document.getElementById('scoreboard');
      sb.innerHTML = '';
      for (const p of this.state.players) {
        const toks = this.state.tokens.filter(t => t.playerId === p.id);
        const home = toks.filter(t => t.progress === this.state.maxProgress).length;
        const chip = document.createElement('div');
        chip.className = `score-chip${p.id === player.id ? ' active' : ''}`;
        const swatches = p.arms
          .map(a => `<span class="mini-swatch" style="background:${COLORS[a].hex}"></span>`)
          .join('');
        chip.innerHTML = `
          <div class="mini-swatches">${swatches}</div>
          <span>${p.name}</span>
          <span class="score-count">${home}/${toks.length}</span>
        `;
        sb.appendChild(chip);
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.ludoApp = new LudoGame();
  });
})();