/* Modelo PULSO. Geometría, grabados y luces de estudio generados por código. */
function createClipper(canvas, context) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true});
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4,4,3,-3,.1,50);
  camera.position.z = 13;

  // White softboxes and tinted bounce cards, baked into a single reflection map.
  const studio = new T.Scene();
  const panel = (w,h,x,y,z,color,intensity) => {
    const lamp = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide}));
    lamp.position.set(x,y,z); lamp.lookAt(0,0,0); studio.add(lamp);
  };
  studio.background = new T.Color(0x191621);
  panel(2.4,10,-4,3,5,0xffecd9,2.6);
  panel(4.5,2.2,1,6,4,0xffffff,2.3);
  panel(1.4,9,4.2,1,2.8,0xc5adff,3.8);
  panel(5,1.4,0,-3,5,0xb4a2e4,.52);
  panel(3.5,2.4,-4.5,-5.8,3,0xf1f4ff,1.8);
  panel(2,7,2,3,-4,0xe2f88f,2.3);
  panel(5,5,-2,-1,-7,0x7443a6,1.4);
  const pmrem = new T.PMREMGenerator(renderer);
  const lightMap = pmrem.fromScene(studio,.025);
  scene.environment = lightMap.texture;
  studio.traverse(o => { if(o.isMesh){o.geometry.dispose();o.material.dispose();} });
  pmrem.dispose();
  scene.add(new T.HemisphereLight(0xf4e5ff,0x5a3589,.7));
  const key = new T.DirectionalLight(0xffeee3,1.35); key.position.set(-4,5,6); scene.add(key);
  const edge = new T.DirectionalLight(0xae8bff,1.05); edge.position.set(4,-1,1); scene.add(edge);

  // Fine directional grain, with faint machining scratches instead of a uniform sheen.
  let seed = 18;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
  const size = 256, grain = new Uint8Array(size*size*4);
  for(let y=0;y<size;y++){
    const streak = random() * 55;
    for(let x=0;x<size;x++){
      const at = (y*size+x)*4;
      grain[at]=grain[at+1]=grain[at+2]=140+streak+random()*20; grain[at+3]=255;
    }
  }
  const brush = new T.DataTexture(grain,size,size); brush.needsUpdate = true;
  brush.wrapS = brush.wrapT = T.RepeatWrapping; brush.minFilter = T.LinearFilter; brush.magFilter = T.LinearFilter;
  const mat = (color,metalness,roughness,extra={}) => new T.MeshPhysicalMaterial({color,metalness,roughness,...extra});
  // Keep the color in the alloy reflection; neutral clearcoat across the flat face washed out the engraving.
  const alloy=mat(0x382058,.84,.28,{envMapIntensity:.58,clearcoat:.19,clearcoatRoughness:.31,bumpMap:brush,bumpScale:.003});
  const face=mat(0x421c66,.84,.38,{envMapIntensity:.29,specularIntensity:.23,emissive:0x30124b,emissiveIntensity:.42,bumpMap:brush,bumpScale:.0018});
  // The flat enamel follows the same highlight ceiling at every angle and quality tier.
  // Apply it in linear space; retain the bevel reflections and the independent ink decal.
  function enamelHighlight(shader) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>',`
      float peak = max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
      float shoulder = max(peak - 0.085,0.0);
      gl_FragColor.rgb *= (min(peak,0.085) + shoulder/(1.0+shoulder/0.15)) / max(peak,0.0001);
      #include <tonemapping_fragment>
    `);
  }
  face.onBeforeCompile = enamelHighlight;
  // A little diffuse fill keeps the brushed blade alive between the studio reflections.
  const steel=mat(0xd4dae1,.82,.28,{envMapIntensity:.91,bumpMap:brush,bumpScale:.003});
  const chrome=mat(0xe3e4e9,.88,.19,{envMapIntensity:.95});
  const pale=mat(0xc5cdd6,.72,.33,{envMapIntensity:.82,bumpMap:brush,bumpScale:.004});
  const black=mat(0x100d16,.18,.56);
  const rubber=mat(0x0a0710,0,.83);
  const purple=mat(0x322047,.76,.3);
  const lime=mat(0xd3ef65,.46,.32);

  const obj = new T.Group(); scene.add(obj);
  const body = new T.Group(), blade = new T.Group(), lever = new T.Group();
  obj.add(body,blade,lever);
  const outline = (sx=1,sy=1) => {
    const s = new T.Shape();
    s.moveTo(-.52*sx,-2.03*sy); s.bezierCurveTo(-.76*sx,-1.94*sy,-.78*sx,-1.52*sy,-.76*sx,-1.08*sy);
    s.bezierCurveTo(-.74*sx,-.37*sy,-.83*sx,.43*sy,-.96*sx,.96*sy);
    s.bezierCurveTo(-1.02*sx,1.28*sy,-.85*sx,1.57*sy,-.64*sx,1.72*sy);
    s.quadraticCurveTo(0,1.86*sy,.64*sx,1.72*sy);
    s.bezierCurveTo(.85*sx,1.57*sy,1.02*sx,1.28*sy,.96*sx,.96*sy);
    s.bezierCurveTo(.83*sx,.43*sy,.74*sx,-.37*sy,.76*sx,-1.08*sy);
    s.bezierCurveTo(.78*sx,-1.52*sy,.76*sx,-1.94*sy,.52*sx,-2.03*sy);
    s.quadraticCurveTo(0,-2.20*sy,-.52*sx,-2.03*sy); return s;
  };
  const solid = (parent,shape,depth,bevel,m,x=0,y=0,z=0) => {
    const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,steps:1,curveSegments:15});
    const mesh=new T.Mesh(g,m); mesh.position.set(x,y,z); parent.add(mesh); return mesh;
  };
  const rounded = (w,h,r) => {
    const a=w/2,b=h/2,s=new T.Shape();
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s;
  };
  solid(body,outline(),.39,.15,alloy,0,0,-.29);
  solid(body,outline(.986,.997),.021,.046,purple,0,0,.16);
  solid(body,outline(.947,.965),.051,.10,alloy,0,.019,.219);
  solid(body,outline(.835,.922),.022,.031,face,0,.006,.357);
  solid(body,rounded(.86,.20,.07),.21,.035,black,0,-2.07,-.12);
  solid(body,rounded(.42,.085,.035),.014,.008,steel,0,-2.16,-.033);
  const port=solid(body,rounded(.31,.042,.018),.01,.003,rubber,0,-2.17,-.027); port.rotation.x=Math.PI/3;

  const stadium = (g,w,h,m,x,y,z,turn=0) => solid(g,rounded(w,h,Math.min(w,h)*.47),.012,.006,m,x,y,z).rotation.z=turn;
  for(const sign of [-1,1]) for(let i=0;i<11;i++){
    const y=-1.52+i*.13, x=(.68+Math.max(y+.7,0)*.071)*sign;
    stadium(body,.225,.035,black,x,y,.329,-sign*.30);
    stadium(body,.18,.010,alloy,x,y-.025,.336,-sign*.30);
  }
  solid(body,rounded(.49,.84,.23),.01,.016,purple,0,-.72,.404);
  solid(body,rounded(.393,.739,.19),.028,.021,rubber,0,-.72,.423);
  const tube=(group,points,radius,m)=>{
    const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    const mesh=new T.Mesh(new T.TubeGeometry(path,Math.max(8,points.length*4),radius,8,false),m); group.add(mesh); return mesh;
  };
  tube(body,[[.074,-.67,.478],[.1,-.73,.478],[.07,-.79,.478],[0,-.818,.478],[-.07,-.79,.478],[-.1,-.73,.478],[-.074,-.67,.478]],.008,steel);
  tube(body,[[0,-.62,.478],[0,-.734,.478]],.009,steel);
  stadium(body,.105,.024,lime,0,-1.39,.408);
  for(let i=0;i<3;i++)stadium(body,.029,.018,steel,(i-1)*.059,-1.52,.408);

  const label=document.createElement('canvas'); label.width=768; label.height=480;
  const pen=label.getContext('2d'); pen.fillStyle='#e4f48a';
  for(let i=0;i<3;i++){pen.beginPath();const x=300+i*51;pen.moveTo(x,137);pen.lineTo(x+40,61);pen.lineTo(x+64,61);pen.lineTo(x+24,137);pen.fill();}
  pen.fillStyle='#f6eadf'; pen.font='900 148px Barlow, Impact'; pen.textAlign='center'; pen.fillText('PULSO',384,282);
  pen.font='600 31px monospace';pen.fillText('P-01  /  BARBERÍA',384,353);
  const decalTex=new T.CanvasTexture(label);decalTex.encoding=T.sRGBEncoding;decalTex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const decal=new T.Mesh(new T.PlaneGeometry(1.26,.79),new T.MeshBasicMaterial({map:decalTex,transparent:true,depthWrite:false,toneMapped:false}));decal.position.set(0,.58,.414);body.add(decal);

  const collar=new T.Shape();collar.moveTo(-.65,1.39);collar.quadraticCurveTo(0,1.30,.65,1.39);collar.quadraticCurveTo(.91,1.52,.99,1.75);collar.lineTo(1.06,2.02);collar.lineTo(-1.06,2.02);collar.lineTo(-.99,1.75);collar.quadraticCurveTo(-.91,1.52,-.65,1.39);
  solid(blade,collar,.29,.072,chrome,0,0,-.17);
  const plate = (count,width,base,top,relief) => {
    const s=new T.Shape(), a=width/2, step=width/count;
    s.moveTo(-a+.15,base);s.lineTo(a-.15,base);s.quadraticCurveTo(a,base+.035,a,top-relief);
    for(let i=count-1;i>=0;i--){const x=-a+i*step;s.lineTo(x+step*.78,top-relief);s.lineTo(x+step*.64,top);s.lineTo(x+step*.27,top);s.lineTo(x+step*.11,top-relief);}
    s.lineTo(-a,top-relief);s.quadraticCurveTo(-a,base+.035,-a+.15,base);return s;
  };
  solid(blade,plate(31,2.26,1.83,2.40,.148),.082,.012,steel,0,0,-.14);
  solid(blade,plate(29,2.05,1.64,2.315,.146),.05,.009,pale,0,0,.194);
  const crown=solid(blade,rounded(1.88,.115,.035),.016,.012,chrome,0,2.087,.259);crown.rotation.x=-.15;
  function screw(parent,x,y,z,r){
    const bolt=new T.Mesh(new T.CylinderGeometry(r*.88,r,.043,28),chrome);bolt.rotation.x=Math.PI/2;bolt.position.set(x,y,z);parent.add(bolt);
    stadium(parent,r*1.14,r*.20,black,x,y,z+.023,x<0?.48:-.43);
  }
  screw(blade,-.49,1.844,.259,.119);screw(blade,.49,1.844,.259,.119);
  solid(blade,rounded(.33,.055,.017),.014,.009,black,0,1.82,.25);
  const handle=new T.Shape();handle.moveTo(-.91,1.22);handle.quadraticCurveTo(-1.12,1.25,-1.21,1.42);handle.lineTo(-1.33,1.71);handle.quadraticCurveTo(-1.36,1.77,-1.30,1.80);handle.lineTo(-1.18,1.84);handle.quadraticCurveTo(-1.11,1.86,-1.09,1.78);handle.lineTo(-1.03,1.59);handle.quadraticCurveTo(-.99,1.52,-.88,1.5);handle.quadraticCurveTo(-.78,1.34,-.91,1.22);
  solid(lever,handle,.14,.033,steel,0,0,.015);
  screw(lever,-.934,1.37,.174,.104);
  for(let i=0;i<3;i++)stadium(lever,.105,.020,black,-1.214+i*.018,1.744-i*.04,.169,.37);

  // Combine opaque pieces that share a material and move together into one draw call.
  for (const part of [body, blade, lever]) {
    const batches = new Map();
    for (const mesh of part.children) {
      if (mesh.material.transparent) continue;
      if (!batches.has(mesh.material)) batches.set(mesh.material,[]);
      batches.get(mesh.material).push(mesh);
    }
    for (const [material,meshes] of batches) {
      if (meshes.length < 2) continue;
      const pieces = meshes.map(mesh => {
        mesh.updateMatrix();
        const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
        return geometry.applyMatrix4(mesh.matrix);
      });
      const geometry = new T.BufferGeometry();
      for (const [name, itemSize] of [['position',3],['normal',3],['uv',2]]) {
        const arrays = pieces.map(g=>g.getAttribute(name).array);
        const data = new Float32Array(arrays.reduce((sum,a)=>sum+a.length,0));
        let offset=0;
        for (const a of arrays) { data.set(a,offset); offset+=a.length; }
        geometry.setAttribute(name,new T.BufferAttribute(data,itemSize));
      }
      part.add(new T.Mesh(geometry,material));
      meshes.forEach((mesh,i) => {
        part.remove(mesh);
        if (pieces[i]!==mesh.geometry) pieces[i].dispose();
        mesh.geometry.dispose();
      });
    }
  }

  // On slow displays keep the same animation, but drop clearcoat and bump shading.
  const originals = [];
  const simple = new Map();
  obj.traverse(mesh => {
    if (!mesh.isMesh || !mesh.material.isMeshPhysicalMaterial) return;
    const material = mesh.material;
    if (!simple.has(material)) {
      const basic = new T.MeshStandardMaterial({color:material.color,metalness:material.metalness,roughness:material.roughness,envMapIntensity:material.envMapIntensity,emissive:material.emissive,emissiveIntensity:material.emissiveIntensity});
      if (material===face) basic.onBeforeCompile = enamelHighlight;
      simple.set(material,basic);
    }
    originals.push([mesh,material]);
  });
  let lowQuality=false;
  function resize(w,h,scale=1,large=false){
    renderer.setPixelRatio(scale);renderer.setSize(w,h,false);
    const aspect=w/h; const sy=large?Math.max(2.72,2.36/aspect):3.03*Math.max(1,.85/aspect);
    camera.left=-sy*aspect;camera.right=sy*aspect;camera.top=sy;camera.bottom=-sy;camera.updateProjectionMatrix();
  }
  const lerp=T.MathUtils.lerp, v=new T.Vector3();
  const stops=[
    {x:.16,y:-.48,z:-.40,scale:.93,up:0,left:0,drop:0,base:0},
    {x:.33,y:.62,z:.43,scale:.98,up:.10,left:.83,drop:.01,base:-.14},
    {x:.49,y:-.36,z:-.33,scale:.91,up:.76,left:.37,drop:.26,base:-.18}
  ];
  const anchors=[new T.Vector3(.27,-.6,.5),new T.Vector3(-1.23,1.72,.21),new T.Vector3(.69,2.26,.27)];
  function draw(progress,pose,low=false){
    if (low!==lowQuality) {
      for(const [mesh,material] of originals) mesh.material=low?simple.get(material):material;
      lowQuality=low;
    }
    const phase=progress*2, at=Math.min(1,Math.floor(phase));
    const u=phase-at, t=u*u*(3-2*u), a=stops[at],b=stops[at+1];
    const val=k=>lerp(a[k],b[k],t);
    const closing=pose==='close', hero=pose==='hero';
    obj.rotation.set(hero?.26:closing?-.28:val('x'),hero?-.55:closing?.47:val('y'),hero?-.61:closing?1.14:val('z'));
    obj.position.set(0,hero?-.08:closing?.04:val('base'),0);obj.scale.setScalar(hero?1.15:closing?1.06:val('scale'));
    body.position.y=pose?0:-val('drop');blade.position.y=pose?0:val('up');lever.position.x=pose?0:-val('left');
    renderer.render(scene,camera);
    const i=Math.min(2,Math.floor(phase+.5));
    v.copy(anchors[i]);[body,lever,blade][i].localToWorld(v);v.project(camera);
    return {i,x:Math.max(4,Math.min(76,(v.x*.5+.5)*100)),y:Math.max(5,Math.min(95,(.5-v.y*.5)*100))};
  }
  return {draw,resize,dispose(){
    scene.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
    for(const m of [alloy,face,steel,chrome,pale,black,rubber,purple,lime,decal.material])m.dispose();
    for(const m of simple.values())m.dispose();
    brush.dispose();decalTex.dispose();lightMap.dispose();renderer.dispose();
  }};
}
