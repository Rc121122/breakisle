// Ways to leave one part of the picture out. The time it saves is what that part costs. Shared by the cloud benchmark and the device page.
(typeof module === 'object' ? module : {}).exports = globalThis.BENCH_VARIANTS = (g) => {
  const v = g.view, r = g.r, p = g.post, hide = (test) => { const L = []; return { on() { v.scene.traverse((o) => { if (o.isMesh && o.visible && test(o)) { L.push([o, o.material.visible]); } }); for (const [o] of L) o.layers.disableAll(); }, off() { for (const [o] of L) o.layers.enable(0); L.length = 0; } }; }, key = (o) => (o.material.customProgramCacheKey ? o.material.customProgramCacheKey() : ''), draw = () => g.draw3(v);
  return {
    full: { on() {}, off() {}, draw },
    ...(globalThis.SF && SF.V.LK && r.capabilities ? { classic: { on() { this.u = SF.V.LK.uLook.value; SF.V.LK.uLook.value = 0; }, off() { SF.V.LK.uLook.value = this.u; }, draw }, noCloud: { on() { this.u = SF.V.LK.uCloud.value; SF.V.LK.uCloud.value = 0; }, off() { SF.V.LK.uCloud.value = this.u; }, draw } } : {}),
    noShadowPass: { on() { r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; }, off() { r.shadowMap.autoUpdate = true; }, draw },
    noOutline: Object.assign(hide((o) => /^outl/.test(key(o))), { draw }),
    noXray: Object.assign(hide((o) => o.material.depthFunc === THREE.GreaterDepth), { draw }),
    noEffects: Object.assign(hide((o) => o.material.isShaderMaterial && o.material.transparent), { draw }),
    noShadowRead: { on() { v.scene.traverse((o) => { if (o.receiveShadow) { o.receiveShadow = false; o.rs0 = 1; } }); }, off() { v.scene.traverse((o) => { if (o.rs0) { o.receiveShadow = true; o.rs0 = 0; } }); }, draw },
    noMSAA: { on() { this.s = [p.w, p.h, p.ms]; p.size(p.w, p.h, 0, true); draw(); }, off() { p.size(...this.s, true); draw(); }, draw },
    postOnly: { on() {}, off() {}, draw() { const s = v.scene.children.slice(), b = v.scene.background; v.scene.children.length = 0; void b; r.shadowMap.autoUpdate = false; p.render(v.scene, v.cam); r.shadowMap.autoUpdate = true; v.scene.children.push(...s); } },
  };
};
