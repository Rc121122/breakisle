// 開打前先準備好：著色器、模型、動作、小地圖都在倒數時做完，打到一半才不會卡一下
(function () {
  const T3 = THREE, { V } = SF, kept = new WeakSet();
  // 編好的著色器留著，下一場直接用。three 在沒有材質使用時會丟掉，所以多記一次使用
  V.hold = (r) => { for (const p of r.info.programs) if (!kept.has(p)) { kept.add(p); p.usedTimes++; } };
  // 自己寫的著色器要留一份材質，three 才認得是同一支程式
  const rep = new Map(), src = (m) => m.vertexShader + m.fragmentShader; V.spare = (m) => m.isShaderMaterial && rep.get(src(m)) === m;
  // 打到一半才會第一次出現的東西各做一份樣品
  const samples = () => {
    const g = new T3.Group(), P = new T3.PlaneGeometry(1, 1), F = new V.FX(new T3.Scene(), { low: 1 }), flat = (o) => new T3.Mesh(P, new T3.MeshBasicMaterial(Object.assign({ color: 0xffffff }, o))), clear = { transparent: true, depthWrite: false };
    const r = V.reach(); r.visible = true; g.add(r, F.bubble(1), V.column(1, 1, 1, 0xffffff, { m: 0 }));
    g.add(flat({}), flat(clear), flat(Object.assign({ side: T3.DoubleSide }, clear)), flat(Object.assign({ fog: false }, clear)), flat(Object.assign({ fog: false, side: T3.DoubleSide }, clear)));
    g.add(new T3.InstancedMesh(P, new T3.MeshBasicMaterial(Object.assign({ fog: false }, clear)), 1)); const t = V.toon({ transparent: true }), q = V.propGeo('needle'); g.add(new T3.Mesh(q, t), new T3.Mesh(q, V.ghost(0)));
    for (const k in V.PROP) if (!/^m[A-Z]/.test(k)) g.add(V.prop(k));
    return g;
  };
  // 第一格畫面把所有東西都真的畫一次，還沒出場的縮到看不見：編譯著色器、上傳頂點都在這一刻做完
  let smp = null; const all = (o, f) => { f(o); for (const c of o.children) all(c, f); };
  V.View.prototype.warm = function (r, draw) {
    this.warmed = 1; smp = smp || samples(); const S = this.scene, back = [], tiny = 1e-6; S.add(smp);
    const walk = (o) => { if (o !== smp && o.visible) { if (o.isMesh) { const f = o.frustumCulled; back.push(() => (o.frustumCulled = f)); o.frustumCulled = false; } o.children.forEach(walk); return; } const { x, y, z } = o.scale; back.push(() => o.scale.set(x, y, z)); o.scale.set(tiny, tiny, tiny); all(o, (c) => { const v = c.visible, f = c.frustumCulled; back.push(() => { c.visible = v; c.frustumCulled = f; }); c.visible = true; c.frustumCulled = false; }); };
    S.children.slice().forEach((o) => { if (!o.isLight) walk(o); });
    const G = this.fx.p.geo, n = G.instanceCount; if (!n) G.instanceCount = 1; // 第一顆粒子的大小還是 0，畫了也看不到
    draw(); G.instanceCount = n; while (back.length) back.pop()(); S.traverse((o) => { const m = o.material; if (m && m.isShaderMaterial && !rep.has(src(m))) rep.set(src(m), m); }); S.remove(smp); V.hold(r);
  };
  // 倒數的每一格花兩毫秒：把這場角色的動作全部展開、把小地圖畫好。沒做完的，用到時再做
  V.View.prototype.prep = function () {
    if (this.todo && !this.todo.length) return; const clk = () => performance.now(), end = clk() + 2;
    if (!this.todo) { const m = this.w.stage.big && this.hero && SF.HUD ? (SF.HUD.mp = SF.HUD.mini(this.w)) : null, L = (this.todo = []); if (m) L.push(() => m.row && m.row()); for (const v of this.f) for (const k in v.m.c.h.clips) L.push(() => { v.m.clip(k); }); }
    while (this.todo.length && clk() < end) if (!this.todo[0]()) this.todo.shift();
  };
})();
