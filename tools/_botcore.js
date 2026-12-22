module.exports = () => {
  window.__bot = {
    stats: null,
    reset() { this.stats = { played: {}, active: 0, activeTurns: [], wasted: 0, turns: 0, unitsLost: 0, warPrep: 0, failed: {} }; this.tried = new Set(); },
    empties() { const s = []; for (let i = 0; i < 6; i++) if (!B.allies.some((u) => u.slot === i)) s.push(i); return s; },
    slotOrder() {
      const cap = R.company * 3 + R.captain;
      if (cap === 7) return [0, 2, 4, 5, 3, 1]; // Exile: keep units apart
      return [2, 3, 1, 4, 0, 5];
    },
    nextSlot(id) {
      const e = this.empties(), order = this.slotOrder();
      const c = id && C[id];
      if (!c || c.type !== 'unit' || !e.length) return order.find((s) => e.includes(s));
      // position like a player would (2026-12-22): Handlers beside beasts, loners apart, Guards in front of the hardest hitter
      const at = (s) => B.allies.find((u) => u.hp > 0 && u.slot === s);
      const isH = (x) => !!(x.handler || x.role === 'handler');
      const cap = R.company * 3 + R.captain;
      const val = (s) => {
        let v = -order.indexOf(s) * 0.1;
        const near = [at(s - 1), at(s + 1)].filter(Boolean), nc = near.map((u) => C[u.cardId || u.id] || {});
        if (isH(c)) v += 3 * nc.filter((x) => x.beast).length + [s - 1, s + 1].filter((x) => x >= 0 && x < 6 && !at(x)).length;
        if (c.beast) v += 3 * nc.filter(isH).length;
        if (/next to it|adjacent|beside it/i.test(c.text || '')) v += near.length;
        if (cap === 7 || /Alone/.test(c.text || '')) v -= 3 * near.length;
        const f = B.foes.find((x) => x.hp > 0 && x.slot === s);
        if (c.guard && f) v += enemyAttack(f) * 0.3;
        return v;
      };
      return e.slice().sort((a, b) => val(b) - val(a))[0];
    },
    val(u) { return effectiveAttack(u) + u.hp; },
    pickFoe(dmg) {
      const foes = B.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0);
      if (!foes.length) return -1;
      const kill = foes.filter(([f]) => f.hp <= dmg).sort((a, b) => enemyAttack(b[0]) - enemyAttack(a[0]));
      if (kill.length) return kill[0][1];
      return foes.sort((a, b) => enemyAttack(b[0]) - enemyAttack(a[0]))[0][1];
    },
    pickAlly(c) {
      const al = B.allies.map((u, i) => [u, i]).filter(([u]) => u.hp > 0);
      if (!al.length) return -1;
      const eff = c.effect, tgt = c.target;
      if (['sacrifice', 'nova'].includes(eff) || /sacrific/i.test(c.text || '')) return al.sort((a, b) => this.val(a[0]) - this.val(b[0]))[0][1];
      let pool = al;
      if (['command', 'bond'].includes(eff) || tgt === 'beast' || /a beast/i.test(c.text || '')) pool = al.filter(([u]) => C[u.id].beast);
      if (!pool.length) return -1;
      if (['tend', 'fielddressing'].includes(eff) || /heal/i.test(c.text || '') && !/attack/i.test(c.text || ''))
        return pool.sort((a, b) => (b[0].max - b[0].hp) - (a[0].max - a[0].hp))[0][1];
      if (eff === 'command' || /ready/i.test(c.text || '')) { const nr = pool.filter(([u]) => !u.ready); if (nr.length) pool = nr; }
      return pool.sort((a, b) => effectiveAttack(b[0]) - effectiveAttack(a[0]))[0][1];
    },
    resolveTargets() {
      for (let k = 0; k < 6 && B; k++) {
        if (B.archerShots > 0 && B.foes.some((u) => u.hp > 0)) { enemyTarget(this.pickFoe(1)); continue; }
        if (B.fieldVolley) {
          const order = B.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0).sort((a, b) => enemyAttack(b[0]) - enemyAttack(a[0]));
          const chosen = B.fieldVolley.fields || [];
          const nxt = order.find(([f]) => !chosen.includes(f.slot));
          if (nxt) enemyTarget(nxt[1]); else delete B.fieldVolley;
          continue;
        }
        break;
      }
    },
    resolvePending() {
      for (let k = 0; k < 6 && B; k++) { const s = this.nextSlot(); if (s === undefined) break; window.tsPickSummonSlot(s); }
    },
    // decide whether a card is worth playing now
    wants(id) {
      const c = C[id], t = (c.text || '') + ' ' + (c.effect || '');
      if (c.type === 'unit') return this.empties().length > 0;
      if (/heal your captain/i.test(c.text || '') && !/damage/i.test(c.text || '') && B.hp > R.max - 3) return false;
      if (/Sacrifice an ally/i.test(c.text || '')) {
        if (!B.allies.length) return false;
        const cheap = B.allies.some((u) => C[u.id].cost <= 1 || u.id === 'free_recruit');
        return cheap || B.allies.length >= 3;
      }
      if (/Lose \d health/i.test(c.text || '') && B.hp < 12) return false;
      if (/living handler/i.test(c.text || '') && !B.allies.some((u) => u.hp > 0 && (C[u.id].role === 'handler' || /^Handler/.test(C[u.id].text || '')))) return false;
      if (/beast/i.test(c.text || '') && c.type !== 'unit' && !/Deploy|Draw|Summon/i.test(c.text || '') && !B.allies.some((u) => C[u.id].beast)) return false;
      if (/Requires two open spaces|Deploy two/i.test(c.text || '') && this.empties().length < 2) return false;
      if (/(Give|an) (an )?ally|allied unit|a beast|all beasts|every ally|all allied/i.test(c.text || '') && !B.allies.length) return false;
      return true;
    },
    score(id) {
      const c = C[id];
      let s = battleCardCost(id) * 10;
      if (/Draw \d|draw \d|Draw a/i.test(c.text || '') && c.type !== 'unit') s += 25; // card draw first
      if (c.type === 'unit') s += 5;
      if (/Sacrifice an ally/i.test(c.text || '')) s += 30; // energy first
      return s;
    },
    cardStep() {
      const capk = R.company * 3 + R.captain;
      const reserve = [7, 8, 10, 11].includes(capk) && !B.tsCaptainUsed && B.turn >= 2 && B.allies.filter((u) => u.hp > 0).length >= 3 ? 2 : 0; // with a thin field, deploy first
      const order = B.hand.map((id, i) => [id, i]).filter(([id, i]) => battleCardCost(id) <= B.energy - reserve && !this.tried.has(id + ':' + B.turn + ':' + B.hand.length) && this.wants(id))
        .sort((a, b) => this.score(b[0]) - this.score(a[0]));
      for (const [id, i] of order) {
        const n = B.hand.length, e = B.energy, c = C[id], sig = JSON.stringify([B.hand, B.discard.length, B.pile.length, B.allies.length]);
        this.tried.add(id + ':' + B.turn + ':' + n);
        play(i);
        if (!B) return true;
        if (tsDeployChoice !== null) { tsSelectDeployment(this.nextSlot(id)); }
        if (B && targeting) {
          if (isEnemyEffect(c)) { const dmg = c.effect === 'targetShot' ? (c.amount ?? 6) : c.effect === 'duel' ? 2 * Math.max(0, ...B.allies.map((u) => effectiveAttack(u))) : 4; enemyTarget(this.pickFoe(dmg)); }
          else { const a = this.pickAlly(c); if (a >= 0) allyTarget(a); }
          if (B && targeting) { cancelTarget(); this.stats.failed[id] = (this.stats.failed[id] || 0) + 1; continue; }
        }
        if (B) this.resolveTargets();
        if (B) this.resolvePending();
        if (!B) return true;
        if (B.hand.length !== n || B.energy !== e || JSON.stringify([B.hand, B.discard.length, B.pile.length, B.allies.length]) !== sig) { this.stats.played[id] = (this.stats.played[id] || 0) + 1; return true; }
        this.stats.failed[id] = (this.stats.failed[id] || 0) + 1;
      }
      return false;
    },
    activeWanted(phase) {
      if (B.tsCaptainUsed) return false;
      const cap = R.company * 3 + R.captain, need = cap === 0 ? 1 : 2;
      if (B.energy < need) return false;
      const foes = B.foes.filter((f) => f.hp > 0), al = B.allies.filter((u) => u.hp > 0), e = this.empties().length;
      const beasts = al.filter((u) => C[u.id].beast);
      const isolated = (u) => !al.some((x) => x !== u && Math.abs(x.slot - u.slot) === 1);
      switch (cap) {
        case 0: return phase === 'pre' && e > 0 && al.some((u) => /deploy/i.test((C[u.id].text || '') + (C[u.id].entry || '')) || ['archer', 'scout', 'ts_cap_1'].includes(u.id));
        case 1: return phase === 'pre' && e >= 2;
        case 2: return phase === 'pre' && foes.some(unitGuard) && al.some((u) => u.ready);
        case 3: return phase === 'pre' && foes.length >= 2 && B.hp > 10;
        case 4: return phase === 'pre' && al.some((u) => C[u.id].cost <= 1 || u.id === 'free_recruit');
        case 5: return phase === 'pre' && foes.length > 0;
        case 6: return phase === 'pre' && foes.length > 0 && al.length > 0;
        case 7: return phase === 'post' && al.some((u) => !u.ready && isolated(u)) && foes.length > 0;
        case 8: return phase === 'post' && al.reduce((s, u) => s + (u.max - u.hp), 0) >= 6;
        case 9: return phase === 'pre' && e > 0 && foes.length > 0;
        case 10: return phase === 'post' && beasts.some((u) => u.max - u.hp >= 4);
        case 11: return phase === 'post' && beasts.filter((u) => !u.ready).length >= 2 && foes.length + 1 > 0;
      }
      return false;
    },
    useActive() {
      const cap = R.company * 3 + R.captain;
      const e0 = B.energy;
      if (cap === 0) {
        tsCaptainPower();
        const i = B.allies.findIndex((u) => ['archer', 'scout', 'ts_cap_1'].includes(u.id) || /deploy/i.test(C[u.id].text || ''));
        if (i >= 0) { allyTarget(i); commanderRedeployTo(this.nextSlot()); this.resolveTargets(); }
        if (B && B.commanderRedeploy) { delete B.commanderRedeploy; }
      } else if (cap === 1) {
        tsCaptainPower();
        if (B.tsRecruitRallyPending) { B.tsRecruitRallySlots = this.empties().slice(0, 3); tsRecruitRallyFinish(); }
      } else if (cap === 2) {
        tsCaptainPower();
        const best = B.allies.filter((u) => u.ready).sort((a, b) => effectiveAttack(b) - effectiveAttack(a))[0];
        const els = document.querySelectorAll('.battle .allied-formation .formation-slot');
        if (best && els[best.slot]) els[best.slot].click();
      } else {
        tsCaptainPower();
        if (B && B.rwCapPick) {
          if (B.rwCapPick === 'foe') enemyTarget(this.pickFoe(2));
          else {
            const al = B.allies.map((u, i) => [u, i]).filter(([u]) => B.rwCapPick !== 'beast' || C[u.id].beast);
            let pick;
            if (cap === 4) pick = al.sort((a, b) => this.val(a[0]) - this.val(b[0]))[0];
            else if (cap === 7) pick = al.filter(([u]) => !u.ready && !B.allies.some((x) => x !== u && Math.abs(x.slot - u.slot) === 1)).sort((a, b) => effectiveAttack(b[0]) - effectiveAttack(a[0]))[0] || al[0];
            else if (cap === 10) pick = al.sort((a, b) => (b[0].max - b[0].hp) - (a[0].max - a[0].hp))[0];
            else pick = al.sort((a, b) => b[0].hp - a[0].hp)[0];
            if (pick) allyTarget(pick[1]);
          }
          if (B && B.rwCapPick) delete B.rwCapPick;
        }
        this.resolvePending();
      }
      if (B && B.tsCaptainUsed) { this.stats.active++; this.stats.activeTurns.push(B.turn); return true; }
      return false;
    },
    attackStep() {
      const ready = B.allies.map((u, i) => [u, i]).filter(([u]) => u.ready && u.hp > 0 && effectiveAttack(u) > 0 && !u.hunt && !C[u.id].hunt && !this.tried.has('atk:' + u.uid + ':' + B.turn)).sort((a, b) => effectiveAttack(b[0]) - effectiveAttack(a[0]));
      for (const [u, i] of ready) {
        const a = effectiveAttack(u);
        const foes = B.foes.map((f, j) => [f, j]).filter(([f]) => f.hp > 0);
        const guards = foes.filter(([f]) => unitGuard(f));
        let target;
        const pool = guards.length && !unitSneaks(u) ? guards : foes;
        const kill = pool.filter(([f]) => f.hp <= a).sort((x, y) => enemyAttack(y[0]) - enemyAttack(x[0]));
        if (kill.length) target = kill[0][1];
        else if (guards.length && !unitSneaks(u)) target = guards.sort((x, y) => x[0].hp - y[0].hp)[0][1];
        else {
          const safe = foes.filter(([f]) => enemyAttack(f) < u.hp).sort((x, y) => enemyAttack(y[0]) - enemyAttack(x[0]));
          // hit the enemy captain when the board is clear or the enemy captain is low; otherwise trade
          // aggressive: units that cannot kill anything go for the enemy captain,
          // unless a big enemy would otherwise go unanswered and we can survive hitting it
          const big = safe.filter(([f]) => enemyAttack(f) >= 4);
          // race the commander while the captain can take what's coming (2026-12-22); trade only when hurt
          const incoming = foes.reduce((n, [f]) => n + enemyAttack(f), 0);
          target = big.length && B.enemy > a * 3 && B.hp - incoming < R.max * 0.35 ? big[0][1] : -1;
        }
        // a boss who took the field can't fall while he stands there: bring him down before the last health
        if (B.tsBoss && B.tsBoss.openTurn === B.turn && !guards.length && B.enemy > 1) target = -1; // his opening
        const lord = foes.find(([f]) => /_unit$/.test(f.id) && B.tsBoss);
        if (lord && B.enemy <= 14 && (!guards.length || unitSneaks(u) || unitGuard(lord[0]))) target = lord[1];
        const before = JSON.stringify([B.enemy, B.foes.map((f) => f.hp)]);
        const e0 = B.enemy, n0 = B.foes.length;
        this.tried.add('atk:' + u.uid + ':' + B.turn);
        allyTarget(i);
        enemyTarget(target);
        if (B) (this.stats.atk ||= []).push(B.turn + ':' + C[u.id].name.slice(0, 8) + '>' + target + '=' + (e0 - B.enemy) + (u.ready ? 'STILLREADY' : ''));
        if (B && attack !== null) { attack = null; }
        return true;
      }
      return false;
    },
    // one decision per call; returns a label
    step() {
      if (!B || typeof screen !== 'undefined' && !document.querySelector('section.battle')) return 'over';
      if (targeting) cancelTarget();
      this.resolveTargets(); this.resolvePending();
      if (!B) return 'over';
      const maxE = Math.min(6, 3 + (B.warPreparations || 0));
      if (B.energy >= 2 && !B.warPreparedThisTurn && (B.warPreparations || 0) < 3 && B.hand.some((id) => battleCardCost(id) > maxE) && B.turn <= 6) { const e = B.energy; tsWarPrepare(); if (B.energy < e) { this.stats.warPrep++; return 'prep'; } }
      if (this.activeWanted('pre') && this.useActive()) return 'active';
      if (this.cardStep()) return 'card';
      if (this.attackStep()) return 'attack';
      if (this.activeWanted('post') && this.useActive()) return 'active';
      if (this.attackStep()) return 'attack';
      if (this.cardStep()) return 'card';
      if (B.energy >= 2 && (B.warPreparations || 0) < 2 && B.turn <= 5 && !B.warPreparedThisTurn && typeof tsWarPrepare === 'function') { const e = B.energy; tsWarPrepare(); if (B.energy < e) { this.stats.warPrep++; return 'prep'; } }
      this.stats.wasted += B.energy; this.stats.turns++;
      (this.stats.trace ||= []).push('T' + B.turn + ' hp' + B.hp + ' cmd' + B.enemy + ' E' + B.energy + ' hand' + B.hand.length + (B.energy >= 3 ? '(' + B.hand.join(',') + ')' : '') + ' pile' + B.pile.length + ' foes[' + B.foes.map((f) => C[f.id].name.slice(0, 10) + ' ' + enemyAttack(f) + '/' + f.hp + (unitGuard(f) ? 'G' : '')).join(', ') + '] allies[' + B.allies.map((u) => C[u.id].name.slice(0, 10) + ' ' + effectiveAttack(u) + '/' + u.hp).join(', ') + ']');
      const lost = B.discard.length;
      endTurn();
      return 'end';
    },
  };
};

