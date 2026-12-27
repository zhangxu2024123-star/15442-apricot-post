System.register("chunks:///_virtual/Boot.ts",["./rollupPluginModLoBabelHelpers.js","cc"],(function(o){var e,t,r,n,i,a,l,s;return{setters:[function(o){e=o.inheritsLoose},function(o){t=o.cclegacy,r=o._decorator,n=o.Node,i=o.Graphics,a=o.Color,l=o.Label,s=o.Component}],execute:function(){var c;t._RF.push({},"84cddH8g59VQa7GRo0bcTIM","Boot",void 0);o("Boot",r.ccclass("Boot")(c=function(o){function t(){return o.apply(this,arguments)||this}return e(t,o),t.prototype.start=function(){var o=new n("Workshop");this.node.addChild(o),o.layer=this.node.layer;var e=o.addComponent(i);e.fillColor=new a(14,31,52),e.rect(-640,-360,1280,720),e.fill();var t=new n("Brief");this.node.addChild(t),t.layer=o.layer;var r=t.addComponent(l);r.string="WORKSHOP  /  15442     +     TODO   BUILD THE GAME",r.fontSize=32,console.log("Workshop ready")},t}(s))||c);t._RF.pop()}}}));

System.register("chunks:///_virtual/main",["./Boot.ts"],(function(){return{setters:[null],execute:function(){}}}));

(function(r) {
  r('virtual:///prerequisite-imports/main', 'chunks:///_virtual/main'); 
})(function(mid, cid) {
    System.register(mid, [cid], function (_export, _context) {
    return {
        setters: [function(_m) {
            var _exportObj = {};

            for (var _key in _m) {
              if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _m[_key];
            }
      
            _export(_exportObj);
        }],
        execute: function () { }
    };
    });
});