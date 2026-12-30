let ok=0, bad=[]; const T=(n,c,x)=>{ c?ok++:bad.push(n+(x!==undefined?' → '+JSON.stringify(x):'')); };
require('./base').go(async p => {
  const E=(f,a)=>p.evaluate(f,a), W=t=>p.waitForTimeout(t), box=await p.locator('#cv').boundingBox();
  const dot=(id,i)=>E(([id,i])=>{const f=F(),o=objOf(f,id);return toScr(dotsAt(f,o)[i])},[id,i]); const at=q=>[box.x+q[0],box.y+q[1]];
  const drag=async(a,b,keys=[],steps=6)=>{for(const k of keys)await p.keyboard.down(k);await p.mouse.move(...at(a));await p.mouse.down();await p.mouse.move(...at(b),{steps});await p.mouse.up();for(const k of keys)await p.keyboard.up(k);await W(60)};
  // sample + play
  await p.keyboard.press(' ');await W(500);T('space plays',await E(()=>!!S.play));T('playing moves',await E(()=>S.play.i>3));await p.keyboard.press(' ');await W(100);T('space stops',await E(()=>!S.play&&S.fi>0));
  // new project by dialog
  await p.click('text=Start my own').catch(()=>{});if(!await p.locator('dialog').count()){await E(()=>select([]));await p.click('#panel [data-c=new]')}
  await p.fill('#nd-name','Test film');await p.click('#dlg-ok');await W(300);T('new project',await E(()=>P.name==='Test film'&&P.frames.length===1&&F().o.length===1));
  const id=await E(()=>F().o[0].id);
  // pose
  let h=await dot(id,'hand1');await drag(h,[h[0]+60,h[1]-40]);let h2=await dot(id,'hand1');T('drag hand turns',Math.hypot(h2[0]-h[0],h2[1]-h[1])>20);T('length kept',await E(id=>Math.abs(dotOf(objOf(F(),id),'hand1').l-45)<1e-6,id));T('history',await E(()=>HIST[hi].name==='Pose'));
  await p.keyboard.press('Control+z');await W(60);let h3=await dot(id,'hand1');T('undo',Math.hypot(h3[0]-h[0],h3[1]-h[1])<.01);await p.keyboard.press('Control+Shift+z');await W(60);h3=await dot(id,'hand1');T('redo',Math.hypot(h3[0]-h2[0],h3[1]-h2[1])<.01);
  let f=await dot(id,'foot1');await drag(f,[f[0]+30,f[1]-40],['Control']);let f2=await dot(id,'foot1');T('reach follows the mouse',Math.hypot(f2[0]-f[0]-30,f2[1]-f[1]+40)<2,[f,f2]);
  await drag(await dot(id,'hand2'),[(await dot(id,'hand2'))[0]+70,(await dot(id,'hand2'))[1]],['Shift']);T('stretch',await E(id=>Math.abs(dotOf(objOf(F(),id),'hand2').l-45)>5,id));
  // move by root + pins
  await E(id=>{select([id],'foot1')},id);await p.keyboard.press('p');T('pinned',await E(id=>dotOf(objOf(F(),id),'foot1').pin===true,id));f=await dot(id,'foot1');let r=await dot(id,'hip');await drag(r,[r[0]+12,r[1]+14]);let r2=await dot(id,'hip');f2=await dot(id,'foot1');T('body moved',Math.abs(r2[0]-r[0]-12)<1&&Math.abs(r2[1]-r[1]-14)<1,[r,r2]);T('pinned foot stays',Math.hypot(f2[0]-f[0],f2[1]-f[1])<1,[f,f2]);
  await E(id=>select([id],'foot1'),id);await p.keyboard.press('p');
  // new frames + tween
  await p.keyboard.press('n');await W(60);T('new frame',await E(()=>P.frames.length===2&&S.fi===1));r=await dot(id,'hip');await drag(r,[r[0]+100,r[1]]);T('tween half way',await E(id=>{const a=objOf(P.frames[0],id).x,b=objOf(P.frames[1],id).x,m=objOf(mix(P.frames[0],P.frames[1],.5),id).x;return Math.abs(m-(a+b)/2)<1e-6&&b-a>50},id));T('plan',await E(()=>plan(P.frames).length===4));
  await p.keyboard.press('ArrowLeft');T('arrow',await E(()=>S.fi===0));await p.keyboard.press('ArrowRight');
  // handles
  await E(()=>{S.box=true});
  await E(id=>select([id]),id);const fr=()=>E(id=>{const f=F();return frameOf(f,objOf(f,id))},id);let q=await fr(),c=q[2],s0=await E(id=>objOf(F(),id).s,id);r=await dot(id,'hip');await drag(c,[r[0]+(c[0]-r[0])*1.4,r[1]+(c[1]-r[1])*1.4]);T('resize',await E(([id,s])=>Math.abs(objOf(F(),id).s/s-1.4)<.03,[id,s0]),await E(id=>objOf(F(),id).s,id));await p.keyboard.press('Control+z');
  q=await fr();const top=await E(q=>camTop(q),q);r=await dot(id,'hip');await drag(top,[r[0]+200,r[1]],['Shift']);T('rotate',await E(id=>Math.abs(objOf(F(),id).r-Math.PI/2)<.27,id),await E(id=>objOf(F(),id).r,id));await p.keyboard.press('Control+z');
  // flip
  await p.keyboard.press('h');T('flip',await E(id=>objOf(F(),id).fx<0,id));await p.keyboard.press('h');T('flip back',await E(id=>Math.abs(objOf(F(),id).fx-1)<1e-6,id));
  // sword into hand
  h=await dot(id,'hand1');await p.mouse.click(...at(h));await W(60);T('dot chosen',await E(()=>S.dot==='hand1'));await E(()=>openLib('add'));await p.click('[data-k="fig:sword"]');await W(100);await p.click('#lib .x');let sw=await E(()=>one().id);T('sword in the hand',await E(([sw,id])=>{const o=objOf(F(),sw);if(!o.j||o.j.o!==id||o.j.n!=='hand1')return false;const a=dotsAt(F(),o).grip,b=dotsAt(F(),objOf(F(),id)).hand1;return Math.hypot(a[0]-b[0],a[1]-b[1])<.01},[sw,id]));
  h=await dot(id,'arm1');await drag(h,[h[0]+50,h[1]-60]);T('sword follows',await E(([sw,id])=>{const a=dotsAt(F(),objOf(F(),sw)).grip,b=dotsAt(F(),objOf(F(),id)).hand1;return Math.hypot(a[0]-b[0],a[1]-b[1])<.01},[sw,id]));
  await E(sw=>select([sw]),sw);await p.click('#panel [data-c=unjoin]');await W(60);T('let go keeps place',await E(([sw,id])=>{const o=objOf(F(),sw),a=dotsAt(F(),o).grip,b=dotsAt(F(),objOf(F(),id)).hand1;return !o.j&&Math.hypot(a[0]-b[0],a[1]-b[1])<.01},[sw,id]));
  await p.keyboard.press('j');T('picking',await E(sw=>S.picking===sw,sw));await p.mouse.click(...at(await dot(id,'hand2')));await W(60);T('joined by click',await E(sw=>objOf(F(),sw).j?.n==='hand2',sw));
  await p.keyboard.press('Delete');T('delete',await E(sw=>!objOf(F(),sw),sw));
  // copy paste, dup, undo
  await E(id=>select([id]),id);await p.keyboard.press('Control+c');await p.keyboard.press('Control+v');T('paste',await E(()=>F().o.length===2));await p.keyboard.press('Control+Shift+Backspace').catch(()=>{});await E(()=>go(hi));await p.keyboard.press('Delete');T('gone again',await E(()=>F().o.length===1));
  // text, bubble
  await E(()=>openLib('add'));await p.click('#left >> text=Bubble');await p.click('#lib .x');await W(60);T('bubble',await E(()=>one()?.k==='say'));await p.fill('#q-str','Hello there <b>friend</b>');await p.locator('#q-str').blur();await W(80);T('bubble words',await E(()=>one().str==='Hello there <b>friend</b>'));const tl=await E(()=>toScr(ap(matOf(F(),one()),one().tx,one().ty)));await drag(tl,[tl[0]-60,tl[1]+30]);T('tail',await E(()=>one().tx<-90),await E(()=>one().tx));
  // colour etc via panel
  await E(id=>select([id]),id);await p.click('#panel .pal button[data-v="#e0483a"]');await W(80);T('colour in every frame',await E(id=>P.frames.every(f=>objOf(f,id).c==='#e0483a'),id));
  await p.fill('#n-s','0.5');await p.keyboard.press('Enter');await W(80);T('size typed',await E(id=>Math.abs(objOf(F(),id).s-.5)<1e-9,id),await E(id=>objOf(F(),id).s,id));await p.keyboard.press('Control+z');
  await E(()=>{const r=$('#q-ow');r.value=8;r.dispatchEvent(new Event('input',{bubbles:true}));r.value=10;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))});T('outline slider',await E(id=>P.frames.every(f=>objOf(f,id).ow===10),id));T('one history step',await E(()=>HIST[hi].name==='Outline'&&HIST[hi-1].name!=='Outline'));
  // frame settings
  await p.click('.fr[data-i="0"]');T('frame tools',/Frame Tools/.test(await p.textContent('#panel')));await p.fill('#n-tw','5');await p.keyboard.press('Enter');T('in-betweens',await E(()=>plan(P.frames).length===7),await E(()=>plan(P.frames).length));await p.fill('#n-hold','3');await p.keyboard.press('Enter');T('hold',await E(()=>plan(P.frames).length===10));
  // build
  await p.keyboard.press('b');T('build tool',await E(()=>S.tool==='build'));await p.keyboard.press('Escape');await E(()=>select([]));await drag([200,120],[260,170]);T('new figure',await E(()=>one()?.n.length===2&&one().name==='My figure'));const mine=await E(()=>one().id);let last=await E(id=>one().n[1].i,mine);let lp=await dot(mine,last);await drag(lp,[lp[0]+60,lp[1]-50]);T('second stick',await E(()=>one().n.length===3));const l2=await dot(mine,await E(()=>one().n[2].i));T('ends at mouse',Math.hypot(l2[0]-lp[0]-60,l2[1]-lp[1]+50)<1.5,[l2,lp]);
  const ds=await E(()=>one().n.map(n=>n.i));for(const d of ds){await p.keyboard.down('Shift');await p.mouse.click(...at(await dot(mine,d)));await p.keyboard.up('Shift')}await W(50);T('three picked',await E(()=>S.fillPick.length===3));await p.click('#q-fill');T('filled',await E(()=>one().f.length===1));
  await E(id=>{select([id]);window.NN=objOf(F(),id).n.length;},id);await W(50);h=await dot(id,'hand1');await drag(h,[h[0]+40,h[1]+10]);T('extra stick in every frame',await E(id=>P.frames.every(f=>objOf(f,id).n.length===NN+1),id));await p.keyboard.press('Delete');T('stick removed everywhere',await E(id=>P.frames.every(f=>objOf(f,id).n.length===NN),id));
  await p.keyboard.press('v');
  // moves
  await E(id=>{seek(P.frames.length-1);select([id])},id);const n0=await E(()=>P.frames.length);await E(()=>openLib('moves'));await W(100);await p.click('[data-mv=walk]');await W(150);await p.click('#lib .x');T('walk adds 16',await E(n=>P.frames.length===n+16,n0),await E(()=>P.frames.length));
  T('feet do not slide',await E(([id,n])=>{let worst=0;for(let i=n;i<P.frames.length-1;i++){const a=dotsAt(P.frames[i],objOf(P.frames[i],id)),b=dotsAt(P.frames[i+1],objOf(P.frames[i+1],id)),s=a.foot1[1]>a.foot2[1]?'foot1':'foot2';worst=Math.max(worst,Math.abs(a[s][0]-b[s][0]))}return worst<1},[id,n0]));
  // clip
  await E(n=>{S.range=[n,n+7];S.fi=n;bus('frame')},n0);await p.locator('.fr[data-i="'+n0+'"]').click({button:'right'});await p.click('#pop >> text=Turn into a movieclip');await W(100);T('clip made',await E(n=>P.frames.length===n+9&&F().o[0].k==='clip'&&Object.values(P.clips)[0].frames.length===8,n0));
  await E(()=>{select([F().o[0].id])});await p.click('#q-enter');await W(100);T('in clip',await E(()=>!!S.clip&&frames().length===8));await p.click('#b-leave');T('back out',await E(()=>!S.clip));
  // camera
  await p.keyboard.press('c');const cb=await E(()=>camBox(F()).map(toScr));await drag(cb[2],[cb[2][0]-120,cb[2][1]-68]);T('camera zoom',await E(()=>F().cam?.z>1.1),await E(()=>F().cam));const cm=await E(()=>{const c=camOf(F());return toScr([c.x,c.y])});await drag(cm,[cm[0]+40,cm[1]+20]);T('camera moved',await E(()=>F().cam.x>P.w/2+30));await p.keyboard.press('v');
  // sound, scene
  await E(()=>openLib('sounds'));await p.fill('#snd-find', 'explosion'); await p.click('[data-snd="b-boom"]');T('sound on frame',await E(()=>F().snd[0].id==='b-boom'));await p.click('#tab-scene');await p.click('[data-bg=city]');await W(80);T('background',await E(()=>P.bg.k==='city'));await p.click('#lib .x');await E(()=>{S.face=null;select([])});await p.selectOption('#q-fsize','1080x1920');await W(100);T('size changes',await E(()=>P.w===1080&&P.h===1920));await p.keyboard.press('Control+z').catch(()=>{});
  // project round trip
  T('round trip',await E(()=>{const j=JSON.parse(JSON.stringify(P)),q=tidy(j);const strip=o=>JSON.stringify(o.frames.map(f=>f.o.map(x=>[x.x,x.y,x.r,x.s,x.c,x.n?.map(n=>[n.i,n.a,n.l,n.w,n.t])])));return strip(q)===strip(P)}));
  // delete frames, copy frames
  const nn=await E(()=>P.frames.length);await E(()=>{select([]);seek(1)});await p.keyboard.press('Control+Shift+C');await p.keyboard.press('Control+Shift+V');T('paste frame',await E(n=>P.frames.length===n+1,nn));await p.keyboard.press('Control+Delete');T('delete frame',await E(n=>P.frames.length===n,nn));
  await p.waitForTimeout(1200);T('kept',(await p.textContent('#saved')).startsWith('Saved'));await p.reload();await p.waitForSelector('body.ready');await W(300);T('comes back after reload',await E(()=>P.name==='Test film'&&P.frames.length>5));
  await p.screenshot({path:'t1.png'});
  console.log(ok+' passed, '+bad.length+' failed');bad.forEach(b=>console.log('  FAIL '+b));
},{w:1440,h:860,light:true});
