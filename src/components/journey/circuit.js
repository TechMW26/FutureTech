import * as T from 'three'

export function mountCircuit(root, circuit, lenisRef) {
  const find = selector => root.querySelector(selector);
  const canvas = find('.city-view canvas');
  const renderer = new T.WebGLRenderer({canvas, antialias:true});
  renderer.setClearColor(0xffffff);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0xffffff);

  const camera = new T.OrthographicCamera(-1,1,1,-1,1,220);
  scene.add(new T.HemisphereLight(0xffffff,0xe0e5ee,2.1));
  const sun = new T.DirectionalLight(0xfffaf0,1.42);
  sun.position.set(-24,42,16);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = .025;
  scene.add(sun);

  const city = new T.Group();

  scene.add(city);
  const white = 0xffffff;

  const cube = new T.BoxGeometry();
  const edges = new T.EdgesGeometry(cube).attributes.position;
  const pen = new T.LineBasicMaterial({color:0x233d5d,transparent:true,opacity:.88});
  const paper = new T.MeshBasicMaterial({side:T.DoubleSide});
  paper.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 faceDir;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      faceDir = normal;
    `);
    shader.fragmentShader = 'varying vec3 faceDir;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(faceDir.z > .6) diffuseColor.rgb *= .64;
      else if(abs(faceDir.x) > .5) diffuseColor.rgb *= .89;
    `);
  };
  const batches = new Map();
  function box(x,y,z,w,h,d,color=white,group=scene,angle=0,outline=true){
    if(!batches.has(group)) batches.set(group,{blocks:[],lines:[]});
    const batch = batches.get(group);
    const transform = new T.Object3D();
    transform.position.set(x,y+h/2,z);
    transform.scale.set(w,h,d);
    transform.rotation.y = angle;
    transform.updateMatrix();
    batch.blocks.push([transform.matrix,new T.Color(color)]);
    if(!outline) return;
    const point = new T.Vector3();
    for(let i=0;i<edges.count;i++){
      point.fromBufferAttribute(edges,i).applyMatrix4(transform.matrix);
      batch.lines.push(point.x,point.y,point.z);
    }
  }
  let seed = 47;
  function random(){
    seed = seed*16807%2147483647;
    return seed/2147483647;
  }
  const ink=0x18365a, blue=0x2074ed, sand=0xc4e4ff;
  const iso=Math.PI/4;
  function svgTexture(source){
    const map=new T.TextureLoader().load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source),()=>dirty=true);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=8;
    return map;
  }
  // Each repeating SVG tile is one city block, with streets shared at its edges.
  const paving=svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 140 140">
    <rect width="140" height="140" fill="#284566"/>
    <rect x="10" y="10" width="120" height="120" rx="11" fill="white"/>
    <rect x="14" y="14" width="112" height="112" rx="8" fill="#eaf4ff"/>
    <path d="M20 41H120M20 93H120" stroke="#fff" stroke-width="36"/>
    <path d="M43 12V128M95 12V128" stroke="#fff" stroke-width="10"/>
    <path d="M18 119H58M82 119H122" stroke="#c5c8cc" stroke-width="7" stroke-dasharray=".55 5"/>
    <path d="M24 0H116M0 24V116M140 24V116M24 140H116" stroke="#fff" stroke-width="1.3" stroke-dasharray="6 5"/>
    <path d="M14 0V8M0 14H8M126 0V8M132 14H140M14 132V140M0 126H8M126 132V140M132 126H140" stroke="#fff" stroke-width="4" stroke-dasharray="1 1.5"/>
  </svg>`);
  paving.wrapS=paving.wrapT=T.RepeatWrapping;
  paving.repeat.set(16,16);
  const surface=new T.Mesh(new T.PlaneGeometry(224,224),new T.MeshBasicMaterial({map:paving}));
  surface.position.y=-.035;
  surface.rotation.x=-Math.PI/2;
  scene.add(surface);
  const contact=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.16}));
  contact.rotation.x=-Math.PI/2;
  contact.position.y=-.02;
  contact.receiveShadow=true;
  scene.add(contact);
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;

  // Industrial blocks use the same street setbacks as the central facilities.
  const glass=0x6299ca;
  function tower(x,z,w,d,floors){
    const height=floors*.84;
    box(x,0,z,w,height,d,glass);
    for(let level=0;level<=floors;level++){
      box(x,level*.84,z,w+.15,.15,d+.15,white);
    }
    for(const side of [-1,1]){
      for(let k=0;k<=5;k++){
        box(x+w*(k/5-.5),0,z+side*d/2,.075,height,.08,white);
        box(x+side*w/2,0,z+d*(k/5-.5),.08,height,.075,white);
      }
    }
    box(x,height+.15,z,w*.77,.18,d*.74,sand);
    for(const dx of [-.58,.58]) box(x+dx,height+.33,z,1,.42,1.25,white);
  }
  const porcelain=new T.MeshStandardMaterial({color:0xe6f2ff,roughness:.42});
  function vessel(x,z,r,h){
    const body=new T.Mesh(new T.CylinderGeometry(r,r,h,32),porcelain);
    body.position.set(x,h/2,z);
    body.castShadow=true;
    city.add(body);
    for(const y of [.15,h*.76,h]){
      const rim=new T.Mesh(new T.CylinderGeometry(r+.04,r+.04,.12,32),new T.MeshBasicMaterial({color:y===h?ink:blue}));
      rim.position.set(x,y,z);
      city.add(rim);
    }
    const lid=new T.Mesh(new T.CylinderGeometry(r*.82,r*.89,.16,32),porcelain);
    lid.position.set(x,h+.1,z);
    city.add(lid);
  }
  const dishes=[], arrays=[], fans=[], indicators=[];
  const packages=[], robots=[];
  const train=new T.Group();
  scene.add(train);

  function satellite(x,z){
    vessel(x,z,.84,1.8);
    const dish=new T.Group();
    dish.position.set(x,2.1,z);
    dish.rotation.z=.58;
    city.add(dish);
    dishes.push(dish);
    const bowl=new T.Mesh(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.8,.1),new T.Vector2(1.5,.36),new T.Vector2(2,.78)],48),
      new T.MeshStandardMaterial({color:0xc6e3ff,side:T.DoubleSide}));
    dish.add(bowl);
    const rim=new T.Mesh(new T.TorusGeometry(2,.05,8,48),new T.MeshBasicMaterial({color:ink}));
    rim.rotation.x=iso*2;
    rim.position.y=.78;
    dish.add(rim);
    box(0,0,0,.085,2,.085,ink,dish);
    box(0,1.94,0,.32,.38,.32,blue,dish);
  }
  function solar(x,z){
    for(let row=0;row<4;row++){
      const rack=new T.Group();
      rack.position.set(x,.55,z+row*1.45-2.2);
      rack.rotation.x=.32;
      city.add(rack);
      arrays.push(rack);
      for(let col=-3;col<=3;col++){
        box(col*1.14,0,0,1.09,.08,1.28,0x366694,rack);
        box(col*1.14,.082,0,.02,.01,1.27,white,rack,0,false);
      }
      for(const dx of [-3,0,3]) box(x+dx,0,rack.position.z,.09,.53,.09,ink);
    }
  }
  for(let i=-3;i<3;i++){
    for(let j=-3;j<3;j++){
      const x=i*14+7,z=j*14+7;
      if(Math.abs(x)===7 && Math.abs(z)===7) continue;
      const type=(i*3+j+16+(j<0?1:0))%4;
      if(type===0){
        satellite(x-2,z-1);
        satellite(x+2,z+2);
        building(x+2.8,z-2.8,3,2,1);
      } else if(type===1){
        solar(x,z-1);
        for(let k=-2;k<=2;k++) box(x+k*1.65,0,z+3,1.32,1.12,1.7,white);
      } else if(type===2){
        for(const dx of [-2.7,0,2.7]){
          for(const dz of [-2,1]) vessel(x+dx,z+dz,1.16,2.64);
          box(x+dx,2.98,z-.5,.15,.15,3.2,blue);
        }
        box(x,2.98,z-.5,5.55,.15,.15,blue);
      } else {
        tower(x-2.2,z-1,3.9,5,5);
        tower(x+2.4,z+1.4,3.8,4.7,3);
        box(x,1.6,z,1,.75,1.2,glass);
      }
    }
  }
  const fanMap=svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-50 -50 100 100">
    <circle r="48" fill="#292729"/><circle r="42" fill="none" stroke="#eef8ff" stroke-width="2"/>
    <path id="blade" d="M0 0Q-24 -9 -9 -36Q9 -42 15 -32Z" fill="#eef8ff"/>
    <use href="#blade" transform="rotate(90)"/><use href="#blade" transform="rotate(180)"/><use href="#blade" transform="rotate(270)"/>
    <circle r="8" fill="#2074ed"/>
  </svg>`);

  for(let i=0;i<5;i++){
    const fan=new T.Mesh(new T.PlaneGeometry(1.06,1.06),new T.MeshBasicMaterial({map:fanMap,alphaTest:.5}));
    fan.rotation.x=-Math.PI/2;
    fan.position.set(-9.6+i*1.3,2.49,-8.2);

    scene.add(fan);
    fans.push(fan);
  }
  function building(x,z,w,d,floors,accent=false){
    const h=floors*.86+.22;
    box(x,.02,z,w,h,d);
    box(x,.04,z+d/2,w,.86*floors,.04,ink);
    for(let floor=0;floor<floors;floor++){
      for(let k=.42;k<w-.2;k+=.78)
        box(x-w/2+k,.28+floor*.86,z+d/2+.03,.52,.43,.045,white);
      for(let k=.4;k<d-.1;k+=.74)
        box(x+w/2,.28+floor*.86,z-d/2+k,.04,.43,.49,ink);
    }
    box(x,h+.02,z,w+.12,.1,d+.12);
    if(z!==-8.2 && z!==-8.22) box(x-.4,h+.12,z-.24,.78,.27,.64);
    box(x,.04,z+d/2+.08,.68,.85,.16,accent?blue:ink);
    box(x,.91,z+d/2+.24,1,.08,.58);
  }
  const treeMaterial=new T.MeshLambertMaterial({color:white});
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    for(const [x,z] of [[2,9],[2,10],[3,11],[5,11],[7,10.8],[11.9,3],[12.2,4.2],[12,5.5],[11.4,6.7]]){
      const tree=new T.Mesh(new T.SphereGeometry(.43,12,8),treeMaterial);
      tree.position.set(sx*x,.67,sz*z);
      tree.scale.y=1.3+random();
      city.add(tree);
      box(sx*x,0,sz*z,.09,.4,.09,ink);
    }
  }
  // Rooftop photovoltaic panels and a covered link between the two production halls.
  building(-8.9,5.3,3.4,4.6,3);
  for(let row=0;row<4;row++){
    for(let col=0;col<3;col++){
      box(-9.85+col*.94,3.21,3.87+row*.94,.86,.08,.85,ink);
    }
  }
  box(-6.98,1.42,4.72,.76,.78,1.12,ink);
  box(-6.98,2.2,4.72,.86,.1,1.24,white);
  tower(-5.2,4.2,3.3,2.4,4);
  satellite(-5.2,8.3);
  tower(7.35,5.45,7.3,2.65,4);
  for(const x of [4.5,9.5]) tower(x,8.55,2.24,2.8,2);
  // Server aisles and rooftop cooling banks.
  building(-7,-8.2,7.4,2.3,2);
  box(-7,.02,-5,7.65,.16,4.1,sand);
  for(let row=0;row<6;row++){
    const x=-10+row*1.18;
    const lamp=new T.Mesh(new T.BoxGeometry(.78,.05,.09),
      new T.MeshBasicMaterial({color:0x55eaff,transparent:true}));
    lamp.position.set(x,1.8,-3.17);
    scene.add(lamp);
    indicators.push(lamp);
    box(x,.18,-5,.88,1.54,3.55,ink);
    box(x,1.72,-5,.92,.09,3.6,row===0?blue:white);
    for(let n=0;n<6;n++){
      box(x,.32+n*.22,-3.21,.72,.07,.04,white);
      box(x+.24,.32+n*.22,-3.17,.09,.07,.04,blue);
    }
  }
  building(6.9,-8.22,7.58,2.2,2);
  for(let i=0;i<3;i++){
    const shape=new T.Shape();
    shape.moveTo(0,0);
    shape.lineTo(2.5,0);
    shape.lineTo(2.5,1.06);
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:2.55,bevelEnabled:false});
    const roof=new T.Mesh(geo,paper);
    roof.position.set(3.12+2.5*i,2.06,-9.52);
    roof.add(new T.LineSegments(new T.EdgesGeometry(geo),pen));
    scene.add(roof);
  }
  // Exhaust stacks, banded caps and the service gantry behind the assembly line.
  for(const x of [3.6,4.62]){
    for(const [y,height,radius,color] of [[0,3.85,.34,white],[3.85,.34,.36,blue],[4.19,.22,.36,white],[4.41,.1,.39,ink]]){
      const stack=new T.Mesh(new T.CylinderGeometry(radius,radius,height,24),new T.MeshLambertMaterial({color}));
      stack.position.set(x,y+height/2,-10.14);
      scene.add(stack);
    }
  }
  box(4.12,2.55,-10.14,2.1,.12,1.03,ink);
  for(let i=0;i<8;i++) box(8.15+i*.34,2.1,-6.91,.08,.71,.09,ink);

  for(const [lane,z] of [-6.2,-3.55].entries()){
    box(7,.05,z,7.72,.57,1,ink);
    for(let i=0;i<26;i++) box(3.25+i*.3,.62,z,.25,.07,.95);
    for(let i=0;i<4;i++){
      const part=new T.Mesh(new T.BoxGeometry(.72,.45,.66),new T.MeshBasicMaterial({color:blue}));
      part.position.set(4.25+i*1.8,.925,z);
      packages.push({part,station:i,lane});

      scene.add(part);
    }
  }
  for(let i=0;i<4;i++){
    const arm=new T.Group();
    arm.position.set(4.25+i*1.8,0,-4.9);

    scene.add(arm);
    const side=i%2?1:-1;
    box(0,0,0,.75,.55,.74,ink,arm);
    box(0,.55,0,.39,1.48,.42,blue,arm);
    box(0,1.82,.61*side,.42,.35,1.62,blue,arm);
    const tool=new T.Group();
    arm.add(tool);
    box(0,1.53,1.3*side,.24,.48,.27,ink,tool);
    const light=new T.Mesh(new T.BoxGeometry(.32,.08,.34),new T.MeshBasicMaterial({color:0x299cff}));
    light.position.set(0,1.55,side*1.3);
    tool.add(light);
    robots.push({arm,tool,light,lane:i%2,station:i});
  }
  for(let i=0;i<4;i++){
    const coach=new T.Group();
    coach.position.set(14,0,(i-1.5)*4.06);
    train.add(coach);
    box(0,.1,0,1.35,1.24,3.87,white,coach);
    box(0,1.34,0,1.25,.12,3.84,white,coach);
    for(const side of [-1,1]){
      box(side*.68,.28,0,.035,.12,3.83,blue,coach);
      for(let j=-3;j<=3;j++) box(side*.68,.67,j*.51,.04,.43,.38,ink,coach);
    }
    box(0,.7,1.94,1.1,.4,.04,ink,coach);
  }
  for(const x of [13.55,14.45]) box(x,.01,0,.065,.03,90,white);
  for(let z=-45;z<45;z+=.5) box(14,.005,z,1.3,.02,.07,0x88a9cb);
  for(let lane=0;lane<2;lane++){
    for(let i=0;i<4;i++){
      const car=new T.Group();
      scene.add(car);
      box(0,.15,0,1.65,.44,.8,white,car);
      box(-.08,.59,0,1.06,.37,.77,ink,car);
      box(-.08,.96,0,1.05,.055,.8,white,car);
      for(const s of [-1,1]){
        box(.83,.27,s*.23,.04,.14,.14,ink,car);
        box(-.83,.32,s*.24,.04,.15,.17,blue,car);
        for(const axle of [-.54,.54]){
          const wheel=new T.Mesh(new T.CylinderGeometry(.22,.22,.17,16),new T.MeshBasicMaterial({color:ink}));
          wheel.rotation.x=Math.PI/2;
          wheel.position.set(axle,.225,s*.39);
          car.add(wheel);
          box(axle,.16,s*.48,.14,.14,.02,white,car);
        }
      }
      const along=[-10,-4,5,10][i];
      const side=i%2===0?.52:-.52;
      if(lane===0) car.position.set(along,0,side);
      else car.position.set(side,0,along);
      car.rotation.y=lane*2*iso+(i%2)*Math.PI;
    }
  }
  for(const [group,{blocks,lines}] of batches){
    const mesh=new T.InstancedMesh(cube,paper,blocks.length);
    blocks.forEach(([matrix,color],index)=>{
      mesh.setMatrixAt(index,matrix);
      mesh.setColorAt(index,color);
    });
    // Only fixed geometry contributes to the cached shadow map.
    mesh.castShadow=group===scene || group===city;
    mesh.receiveShadow=true;
    group.add(mesh);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3));
    group.add(new T.LineSegments(geometry,pen));
  }

  const overlay=document.createElement('canvas');
  const ctx=overlay.getContext('2d');
  const ease=(v,a,b)=>T.MathUtils.smoothstep(v,a,b);
  function trace(points,amount,width,color){
    if(amount<=0) return;
    const path=new Path2D();
    let length=0;
    points.forEach(([x,y],i)=>{
      if(i===0) path.moveTo(x,y);
      else {
        path.lineTo(x,y);
        length+=Math.hypot(x-points[i-1][0],y-points[i-1][1]);
      }
    });
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.lineDashOffset=0;
    ctx.setLineDash([length*amount,length+1]);
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke(path);
    ctx.setLineDash([]);
    ctx.setLineDash([length*Math.min(.13,amount),length*2]);
    ctx.lineDashOffset=-length*Math.max(0,amount-.13);
    ctx.strokeStyle='#9ceaff';
    ctx.shadowColor='#2074ed';
    ctx.shadowBlur=12;
    ctx.lineWidth=width+1;
    ctx.stroke(path);
    ctx.shadowBlur=0;
    ctx.setLineDash([]);
  }
  // Project the junctions so the current follows the roads as the camera turns.
  function streetPoint(x,z){
    const point=new T.Vector3(x,0,z).project(camera);
    return [(1+point.x)*canvas.clientWidth/2,(1-point.y)*canvas.clientHeight/2];
  }
  // Paint a white veil and cut soft openings along the energized streets.
  function revealCity(seconds,w,h,routes){
    if(seconds>=3.55) return;
    ctx.save();
    ctx.fillStyle='#fff';
    ctx.globalAlpha=1-ease(seconds,2.42,3.55);
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='destination-out';
    ctx.globalAlpha=1;
    for(const {from,to,start,duration} of routes){
      if(seconds<=start) continue;
      const distance=Math.hypot(to[0]-from[0],to[1]-from[1]);
      const count=14;
      for(let i=0;i<=count;i++){
        const fraction=i/count;
        const age=seconds-start-duration*fraction;
        if(age<=0) break;
        const x=T.MathUtils.lerp(from[0],to[0],fraction);
        const y=T.MathUtils.lerp(from[1],to[1],fraction);
        const radius=distance*(.09+.86*ease(age,0,1.45));
        const feather=ctx.createRadialGradient(x,y,0,x,y,radius);
        feather.addColorStop(0,'#000');
        feather.addColorStop(1,'#0000');
        ctx.fillStyle=feather;
        ctx.globalAlpha=.48*ease(age,0,.24);
        ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
      }
    }
    ctx.restore();
  }
  // During the reveal, composite the veil behind the cable in the same WebGL
  // context. After docking, the entire assembly belongs to the city scene.
  const revealScene=new T.Scene();
  const revealCamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const veil=new T.CanvasTexture(overlay);
  veil.colorSpace=T.SRGBColorSpace;
  veil.generateMipmaps=false;
  veil.minFilter=T.LinearFilter;
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:veil,transparent:true,depthTest:false,depthWrite:false
  }));
  screen.position.z=-1;
  revealScene.add(screen);

  const entryScene=new T.Scene();
  const key=sun.clone();
  key.castShadow=false;
  entryScene.add(key,new T.HemisphereLight(0xffffff,0xe0e5ee,2.1));
  const harness=new T.Group();
  const plug=new T.Group();
  harness.add(plug);
  entryScene.add(harness);
  const graphite=new T.MeshStandardMaterial({color:0x142b4b,metalness:.32,roughness:.32});
  const alloy=new T.MeshStandardMaterial({color:0xb5cce3,metalness:.4,roughness:.24});
  const beacon=new T.MeshBasicMaterial({color:0x72e6ff});
  function sleeve(parent,y,radius,height,material,top=radius){
    const mesh=new T.Mesh(new T.CylinderGeometry(top,radius,height,32),material);
    mesh.position.y=y;
    parent.add(mesh);
    return mesh;
  }
  const socket=new T.Group();
  scene.add(socket);
  sleeve(socket,.025,.75,.10,graphite);
  sleeve(socket,.096,.68,.055,alloy);
  sleeve(socket,.142,.55,.052,beacon);
  sleeve(socket,.196,.44,.095,graphite,.38);
  sleeve(plug,.11,.23,.22,alloy);
  sleeve(plug,.25,.33,.12,graphite);
  sleeve(plug,.33,.34,.044,beacon);
  sleeve(plug,.47,.34,.24,alloy,.30);
  sleeve(plug,.65,.30,.16,graphite,.245);
  for(let i=0;i<3;i++) sleeve(plug,.74+i*.066,.244-i*.009,.045,alloy);

  // The neck ferrule uses the same materials and sleeve profile as the plug.
  const ferrule=new T.Group();
  harness.add(ferrule);
  sleeve(ferrule,.04,1.15,.36,graphite,1.26);
  sleeve(ferrule,-.14,1.15,.09,alloy);
  sleeve(ferrule,-.23,.86,.10,beacon);
  sleeve(ferrule,-.44,.28,.34,graphite,.86);
  sleeve(ferrule,-.61,.29,.10,alloy);

  const strandColors=[0x1266e4,0x62cbff,0x134bca,0x2e98fa,0x114cb5,0x85deff];
  const segments=256;
  const sides=10;
  const strands=strandColors.map((color,index)=>{
    const points=[];
    for(let j=0;j<=segments;j++){
      const height=.83+j*.36;
      const twist=index*Math.PI/3+height*.38;
      points.push(new T.Vector3(.137*Math.cos(twist),height,.137*Math.sin(twist)));
    }
    const geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,.071,sides,false);
    const position=geometry.attributes.position;
    position.setUsage(T.DynamicDrawUsage);
    geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
    const rest=position.array.slice();
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
      color,roughness:.29,metalness:.12
    }));
    harness.add(mesh);
    mesh.frustumCulled=false;
    return {geometry,position,rest};
  });
  const bands=[];
  for(let height=3.2;height<92;height+=4.8){
    const band=new T.Group();
    sleeve(band,0,.231,.19,graphite);
    sleeve(band,.012,.237,.108,alloy);
    harness.add(band);
    bands.push({height,band});
  }
  const vertical=new T.Vector3(0,1,0);
  const leadScreens=1.45;
  const dockTime=1.12;
  const revealEnd=3.7;
  const settleTime=2.85;
  let lastCableTime=-1;
  function updateHarness(seconds){
    if(lastCableTime===settleTime && seconds>=settleTime) return;
    const time=Math.min(seconds,settleTime);
    lastCableTime=time;
    const travel=ease(time,0,dockTime);
    const slack=1-ease(time,dockTime,settleTime);
    const projection=Math.hypot(camera.position.x,camera.position.z)/camera.position.length();
    // Convert the projected neck to the campus camera's vertical plane.
    // The hero moves up by one screen while the plug descends to the socket.
    const neckY=(circuit.neck.y+2*lift)*camera.top/projection;
    const neckX=circuit.neck.x*camera.right;
    const startY=-camera.top/projection-1.68;
    harness.position.y=T.MathUtils.lerp(startY,.19,travel);
    const length=neckY-harness.position.y;
    const attached=lift<1;
    const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
    ferrule.visible=attached;
    ferrule.position.set(0,length,0).addScaledVector(right,neckX);
    // Match the collar to the face scale, including narrow phone viewports.
    const width=Math.max(1,camera.top*.09);
    ferrule.scale.set(width,Math.sqrt(width),width);
    const rings=attached?clamp(Math.ceil((length-.83)/.36),0,segments):segments;
    for(const {geometry} of strands) geometry.setDrawRange(0,rings*sides*6);
    // A short strain relief keeps the bottom tangent vertical. The offset
    // varies along both horizontal axes so orbiting reveals the cable's depth.
    function center(h){
      const reach=attached?ease(h,.8,length-.5)*(1-ease(lift,.82,1)):0;
      const flex=ease(h,.8,6)*(1-reach);

      const wave=slack*Math.sin(h*.69-time*5.6);
      return new T.Vector3(
        flex*(1.28*Math.sin(h*.34-.7)+.65*wave),
        h,
        flex*(.93*Math.sin(h*.47+.5)+.46*wave)
      ).addScaledVector(right,reach*neckX);
    }
    for(const {height,band} of bands){
      band.visible=!attached || height<length-.8;
      band.position.copy(center(height));
      const tangent=center(height+.02).sub(center(height-.02)).normalize();
      band.quaternion.setFromUnitVectors(vertical,tangent);
    }
    // Translate each ring from its rest pose, reusing the GPU buffers.
    for(let j=0;j<=segments;j++){
      const offset=center(.83+j*.36);
      for(const {position,rest} of strands){
        for(let k=0;k<=sides;k++){
          const p=3*(j*(sides+1)+k);
          position.array[p]=rest[p]+offset.x;
          position.array[p+2]=rest[p+2]+offset.z;
        }
      }
    }
    for(const {geometry,position} of strands){
      position.needsUpdate=true;
      geometry.computeVertexNormals();
    }
  }
  function renderIntroduction(){
    electricity(elapsed,canvas.clientWidth,canvas.clientHeight);
    veil.needsUpdate=true;
    renderer.autoClear=false;
    renderer.render(revealScene,revealCamera);
    renderer.clearDepth();
    renderer.render(entryScene,camera);
    renderer.autoClear=true;
  }
  function electricity(seconds,w,h){
    ctx.clearRect(0,0,w,h);
    const center=streetPoint(0,0);
    const [x,y]=center;
    const routes=[];
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const next=streetPoint(14*dx,14*dz);
      routes.push({from:center,to:next,start:1.22,duration:.88});
      for(const side of [-1,1]){
        const end=streetPoint(14*(dx+side*dz),14*(dz+side*dx));
        routes.push({from:next,to:end,start:2.1,duration:.86});
      }
    }
    revealCity(seconds,w,h,routes);

    ctx.globalAlpha=1-ease(seconds,2.85,revealEnd);
    for(const {from,to,start,duration} of routes){
      const progress=T.MathUtils.clamp((seconds-start)/duration,0,1);
      trace([from,to],progress,2.7,'#298bff');
    }
    const power=ease(seconds,dockTime-.08,dockTime+.10)*(1-ease(seconds,1.58,2.38));
    if(power>0){
      ctx.globalAlpha=power;
      const radius=Math.min(w,h)*(.075+.14*ease(seconds,1,1.85));
      const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
      glow.addColorStop(0,'#ffffff');
      glow.addColorStop(.09,'#93eeff');
      glow.addColorStop(.29,'#278cffbb');
      glow.addColorStop(1,'#218aff00');
      ctx.fillStyle=glow;
      ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
      ctx.beginPath();
      ctx.arc(x,y,6,0,Math.PI*2);
      ctx.fillStyle='#fff';
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  const stops=[
    ['Make complex work','feel simple.',iso],
    ['Turn data into','clear decisions.',iso+.46],
    ['Keep production','moving.',iso+1.48],
    ['Bring teams','together.',iso+2.48]
  ];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=T.MathUtils.clamp;
  let index=-1, orbit=0, tilt=0, drag=null;
  let dirty=true;
  let elapsed=0;
  let lift=0;
  let lastUpdate=0;
  const lastNeck=new T.Vector3();
  let visible=false;
  // Hold the page at the socket and discard any remaining smooth-scroll
  // momentum. The first camera move should start from a fresh scroll.
  let holding=false;
  let pausedScroll=null;
  function releaseScroll(){
    holding=false;
    pausedScroll?.start();
    pausedScroll=null;
  }
  function trackScroll(){
    dirty=true;
    if(reduced.matches || elapsed>=revealEnd) return;
    const lead=canvas.clientHeight*leadScreens;
    const offset=root.getBoundingClientRect().top+lead;
    if(!lead || (!holding && offset>0)) return;
    if(!holding){
      holding=true;
      lastUpdate=performance.now();
      const lenis=lenisRef?.current;
      if(lenis && !lenis.isStopped){
        pausedScroll=lenis;
        lenis.stop();
      }
    }
    // Native touch momentum, keyboard scrolling and resizes can overshoot.
    if(Math.abs(offset)>=1) window.scrollTo({top:Math.ceil(window.scrollY+offset),behavior:'instant'});
  }
  canvas.onpointerdown=e=>{
    if(elapsed<revealEnd) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,orbit,tilt};
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointermove=e=>{
    if(!drag) return;
    orbit=drag.orbit-(e.clientX-drag.x)*.007;
    tilt=clamp(drag.tilt+(e.clientY-drag.y)*.004,-.25,.46);
    dirty=true;
  };

  function draw(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const lead=height*leadScreens;
    const scroll=holding?lead:-root.getBoundingClientRect().top;
    const distance=Math.max(1,root.offsetHeight-height-lead);
    const progress=elapsed<revealEnd && !reduced.matches ? 0 : clamp((scroll-lead)/distance*3,0,3);
    const opening=clamp(scroll/lead,0,1);
    lift=clamp((opening-.12)/.88,0,1);
    circuit.pullBack=ease(opening,0,.35);
    root.style.setProperty('--face-lift',(-100*lift)+'%');
    root.style.setProperty('--backdrop-opacity',1-ease(opening,0,.35));
    root.style.setProperty('--edge',(100-18*ease(opening,0,.16))+'%');
    root.style.setProperty('--copy-opacity',1-ease(opening,0,.17));
    if(opening<1){
      elapsed=dockTime*opening;
      root.classList.remove('revealed');
      if(harness.parent!==entryScene) entryScene.add(harness);
    }
    const current=Math.round(progress);
    if(current!==index){
      index=current;
      if(root.classList.contains('revealed') && !reduced.matches){
        find('.campus-heading').animate([{opacity:.2,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:300,easing:'ease-out'});
      }
      find('.campus-heading span').textContent=stops[index][0];
      find('.campus-heading strong').textContent=stops[index][1];
    }
    const start=Math.min(2,Math.floor(progress));
    const t=reduced.matches?index-start:ease(progress-start,0,1);
    const heading=find('.campus-heading');
    const visibility=reduced.matches?1:1-.18*ease(Math.abs(progress-current),.32,.5);
    heading.style.setProperty('--strength',String(visibility));
    const angle=T.MathUtils.lerp(stops[start][2],stops[start+1][2],t)+orbit;
    const aspect=width/height;
    const span=Math.max(25,(aspect<1?32:42)/aspect);
    Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2});
    camera.updateProjectionMatrix();
    const focus=new T.Vector3(0,0,0);
    const elevation=Math.atan(1/Math.sqrt(2))+tilt;
    camera.position.setFromSphericalCoords(108,Math.PI/2-elevation,angle).add(focus);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    lastUpdate=performance.now();
    dirty=true;
  });
  observer.observe(canvas);
  // Both lanes index one station per cycle. The tool only descends while the belt is stopped.
  function runAssembly(time){
    const cycle=time/3.8;
    for(const {part,station,lane} of packages){
      const phase=(cycle+lane*.5)%1;
      const advance=ease(phase,.49,.98);
      // A recessed lift at each end returns the part under the belt.
      const position=station+advance;
      const returning=position>3.5;
      const slot=returning?position-4:position;
      part.position.x=4.25+T.MathUtils.clamp(slot,-.38,3.38)*1.8;
      const drop=Math.max(slot-3,-slot,0);
      part.position.y=.925-.69*ease(drop,.26,.48);
    }
    for(const {arm,tool,light,lane,station} of robots){
      const phase=(cycle+lane*.5)%1;
      const press=ease(phase,.06,.19)*(1-ease(phase,.31,.45));
      arm.rotation.y=.33*Math.sin(Math.PI*ease(phase,.48,.99))*(station<2?1:-1);
      tool.position.y=-.38*press;
      light.material.color.setRGB(.04+.46*press,.42+.56*press,1);
    }
  }
  function animateCity(time){
    dishes.forEach((dish,i)=>{
      dish.rotation.y=.72*Math.sin(time*.38+i*1.7);
      dish.rotation.z=.57+.13*Math.sin(time*.53+i);
    });
    arrays.forEach((rack,i)=>{
      rack.rotation.x=.32+.16*Math.sin(time*.36+i*.19);
    });
    fans.forEach((fan,i)=>fan.rotation.z=time*(1.65+i*.11));
    indicators.forEach((lamp,i)=>{
      const phase=(time*.42+i*.12)%1;
      lamp.material.opacity=.12+.88*Math.sin(Math.PI*phase)**8;
    });
    runAssembly(time);
    // Pause at the central station on each pass.
    const trip=time%32;
    const direction=trip<16?1:-1;
    const leg=trip%16;
    const distance=ease(leg,0,7)+ease(leg,9,16)-1;
    train.position.z=direction*18*distance;
  }
  let cityTime=0;
  const invalidate=()=>{ dirty=true; };
  reduced.addEventListener('change',invalidate);
  let animationFrame;

  function frame(now){
    if(visible && !document.hidden){
      const seconds=Math.max(0,(now-lastUpdate)/1000);
      const dt=Math.min(.08,seconds);
      // The face can keep rotating after scrolling stops. Redraw its cable
      // only while the projected attachment is moving or the user scrolls.
      if(lift<1 && !dirty && lastNeck.equals(circuit.neck)){
        lastUpdate=now;
        animationFrame=requestAnimationFrame(frame);
        return;
      }
      lastNeck.copy(circuit.neck);
      const moving=!reduced.matches && elapsed>=1.22;
      if(moving){
        cityTime+=dt;
        animateCity(cityTime);
      }
      if(dirty) draw();
      const introducing=elapsed<revealEnd;
      // Keep the reveal on its original timeline even on slower GPUs.
      if(lift===1){
        elapsed=reduced.matches ? revealEnd : Math.min(revealEnd,Math.max(dockTime,elapsed)+seconds);
      }

      updateHarness(elapsed);
      if(elapsed>=revealEnd && harness.parent!==scene){
        scene.add(harness);
        dirty=true;
      }
      if(elapsed<dockTime-.1){
        renderer.render(entryScene,camera);
      }else if(dirty || moving || introducing){
        renderer.render(scene,camera);
        if(elapsed<revealEnd) renderIntroduction();
      }
      dirty=false;
      if(holding && elapsed>=revealEnd) releaseScroll();
      if(elapsed>=3.1 && !root.classList.contains('revealed')) root.classList.add('revealed');
      if(!canvas.style.visibility) canvas.style.visibility='visible';
    }
    lastUpdate=now;
    animationFrame=requestAnimationFrame(frame);
  }
  const resize=new ResizeObserver(()=>{
    const ratio=renderer.getPixelRatio();
    overlay.width=canvas.clientWidth*ratio;
    overlay.height=canvas.clientHeight*ratio;
    ctx.scale(ratio,ratio);
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    if(holding) trackScroll();
    dirty=true;
  });
  resize.observe(canvas);
  // Lenis emits before paint, while the browser's scroll event may arrive
  // a frame later, after a fast wheel gesture has already passed the city.
  const unsubscribe=lenisRef?.current?.on('scroll',trackScroll);
  window.addEventListener('scroll',trackScroll,{passive:true});
  animationFrame=requestAnimationFrame(frame);

  return ()=>{
    cancelAnimationFrame(animationFrame);
    observer.disconnect();
    resize.disconnect();
    reduced.removeEventListener('change',invalidate);
    unsubscribe?.();
    window.removeEventListener('scroll',trackScroll);
    releaseScroll();
    canvas.onpointerdown=canvas.onlostpointercapture=canvas.onpointermove=null;
    const resources=new Set();
    for(const layer of [scene,entryScene,revealScene]){
      layer.traverse(object=>{
        if(object.geometry) resources.add(object.geometry);
        if(object.material) resources.add(object.material);
        if(object.material?.map) resources.add(object.material.map);
        if(object.isInstancedMesh) resources.add(object);
      });
    }
    for(const resource of resources) resource.dispose();
    sun.shadow.dispose();
    renderer.dispose();
  };
}
