/* Песни леса: живое зодчество. Стволы, плетень, кроны, полы, мебель, шалаш. Подключать после art.js и art2.js.
 Рисуется так: c.drawImage(p, x * T - p.px, y * T - p.py, p.w, p.h), где x, y — левая верхняя клетка.
 Порядок: полы, потом по рядам сверху вниз стволы, плетень, мебель и эльфы, в конце кроны (см. rmRoom). */
const {rmTop,rmDoor,rmTrunk,rmCrown,rmBraid,rmFloor,rmItem,rmHut,rmRoom,rmIcon}=(()=>{
 const D0='#4e2c38',D1='#5f3a30',D2='#8a5a3c',D3='#a8744e',D4='#c99a66',D5='#e3b878',D6='#f0cf95',L0='#2f6b45',L1='#4b9457',L2='#8cc46c',AMB='#ffb84d',GOLD='#ffd45c',ST='#8d8199',RED='#e8564a',CR='#fff3d6',SL='#ddd6e3',SD='#6d617c',DK='#3a1f2a',YE='#ffe28a',SN='#cfdcec';
 /* текущий холст: ставит mk, им пользуются все помощники */
 const {cos,sin,min,max,PI}=Math;
 let c;const clip=(...a)=>{c.save();c.beginPath();c.rect(...a);c.clip()},on=f=>(...a)=>f()(c,...a),P=on(()=>pth),E=on(()=>el),XL=on(()=>xLeaf),GL=on(()=>xGlow),FL=on(()=>xFlower),SP=on(()=>xSpark),PU=on(()=>xPuff),SH=on(()=>shade);
 const mk=(key,w,h,px,py,fn)=>{const k='rm'+key;return sprites[k]||xAt(spr(k,w,h,g=>{c=g;c.translate(px,py);fn()}),px,py)};
 const post=(x,a,b,w)=>{P(`M${x} ${a}V${b}`,0,D1,w);P(`M${x-.7} ${a-1}V${b}`,0,D3,w*.55)};
 const leaf=(x,y,r,z=1,i=0)=>XL(x,y,9*z,5.5*z,r,i?L0:L1,i?L1:L2);
 const snow=(x,y,a,b)=>{E(x,y,a,b,SN);E(x-a*.1,y-b*.25,a*.85,b*.7,'#fff')};
 const flame=(x,y,k,cols=['#e8562f','#ffb34d','#fff3b0'])=>cols.forEach((f,i)=>{const z=k*(1-i*.3);P(`M${x} ${y}C${x-6*z} ${y} ${x-5*z} ${y-6*z} ${x-z} ${y-13*z}C${x} ${y-9*z} ${x+6*z} ${y-7*z} ${x+4.5*z} ${y-2*z}Q${x+3*z} ${y} ${x} ${y}Z`,f)});
 /* цилиндр: пень, тумба */
 const drum=(x,y,r,h,side,dark,top,ring)=>{
  const q=r*.46;P(`M${x-r} ${y-h}Q${x-r*.92} ${y-h*.4} ${x-r*1.1} ${y}Q${x} ${y+q*1.5} ${x+r*1.1} ${y}Q${x+r*.92} ${y-h*.4} ${x+r} ${y-h}Z`,side);
  P(`M${x+r*.25} ${y-h}V${y+q*.7}Q${x+r*.8} ${y+q*.5} ${x+r*1.1} ${y}Q${x+r*.92} ${y-h*.4} ${x+r} ${y-h}Z`,dark);E(x,y-h,r,q,top);if(ring){E(x,y-h,r*.66,q*.62,ring);E(x,y-h,r*.52,q*.48,top);E(x,y-h,r*.2,q*.2,ring)}
 };
 const amber=(x,y,r,i=0)=>{P(`M${x-r} ${y}L${x-r*.8} ${y-r}L${x-r*.1} ${y-r*1.5}L${x+r*.8} ${y-r*.9}L${x+r} ${y}Q${x} ${y+r*.5} ${x-r} ${y}Z`,i?'#d9772c':'#f09a30');P(`M${x-r*.8} ${y-r}L${x-r*.1} ${y-r*1.5}L${x+r*.1} ${y-r*.5}L${x-r*.5} ${y-r*.1}Z`,'#ffdf7a')};
 const bowl=(x,y,r,f,inn)=>{P(`M${x-r} ${y}Q${x-r*.8} ${y+r*1.1} ${x} ${y+r*1.1}Q${x+r*.8} ${y+r*1.1} ${x+r} ${y}Z`,f);E(x,y,r,r*.38,D6);E(x,y,r*.76,r*.25,inn)};

 /* Стены */
 function rmTrunk(sp,s,old){
  return mk(`T${sp}${s}${+!!old}`,56,72,12,36,()=>{
   const [a,d]=WOOD[sp],w=old?17:12,y=27,lite={oak:'#b5835a',birch:'#fbf6ea',apple:'#c08a72'}[sp];
   SH(19,y+1,w*1.15,4.5);
   /* сучья уходят в крону */
   for(const[q,h,l]of[[-1,14,11],[1,11,12],[-.3,20,3]])P(`M${16+q*w*.15} ${y-34}Q${16+q*4} ${y-38} ${16+q*l} ${y-32-h}`,0,q>0?d:a,old?4.5:3.4);
   for(const q of [-1,1])P(`M${16+q*w*.3} ${y-4}Q${16+q*w*.8} ${y-2} ${16+q*w*1.05} ${y+2}`,0,q>0?d:a,4);
   trunk(c,16,y,w,40,a,d);P(`M${16-w*.28} ${y-5}Q${16-w*.22} ${y-20} ${16-w*.16} ${y-36}`,0,lite,1.8);
   if(sp==='birch')for(const[x,h,l]of[[-4,7,4],[1,12,4],[-4,18,3],[0,24,4],[-3,31,3],[1,35,2]])P(`M${16+x*w/12} ${y-h}h${l}`,0,'#4b4148',1.7);
   else{P(`M17 ${y-3}Q15.5 ${y-14} 17 ${y-22}M18.5 ${y-26}V${y-35}`,0,d,1.3);E(15,y-25,2.4,3,d);E(15,y-25,1.2,1.7,D0)}
   if(old){P(`M${16-w*.5} ${y-8}Q16 ${y-18} ${16+w*.4} ${y-14}M${16-w*.4} ${y-24}Q16 ${y-20} ${16+w*.36} ${y-28}`,0,s===3?SN:L1,2.2);for(const[x,h,r]of[[-7,9,2.4],[1,16,-.4],[6,13,.5],[-4,23,2.6],[5,28,-.3]])if(s!==3)leaf(16+x,y-h,r,.75,x>0)}
   if(s===3){snow(16-w*.7,y+1.5,5,2.2);snow(16+w*.8,y+2,4,1.8)}else{E(16-w*.7,y+1,4.5,2.2,L1);E(16-w*.78,y+.4,2.6,1.2,L2);E(16+w*.75,y+2,3.4,1.7,L0)}
  });
 }
 function rmCrown(sp,s){
  return mk(`C${sp}${s}`,80,68,24,58,()=>{
   const p=xLeaves(sp,s),[a,d]=WOOD[sp],y=-23,R=rng(sp.length*9+4);
   if(s===3){for(let i=0;i<13;i++){const q=i/13*6.283;P(`M16 ${y+8}Q${16+cos(q)*14} ${y+4+sin(q)*8} ${16+cos(q)*31} ${y+sin(q)*20}`,0,i%2?d:a,2.2)}crown(c,16,y,25,p,17,.58);for(let i=0;i<7;i++){const x=-4+i*6.5+R()*3,Y=y+2+R()*11;P(`M${x} ${Y}q3-2 6-6m-3 4l4 0`,0,a,1.5)}return}
   crown(c,16,y,30,p,{oak:17,birch:33,apple:52}[sp],.52);
   for(let i=0;i<9;i++){const q=i*.7+.2;E(16+cos(q)*26,y+1+sin(q)*17,3.4,2.4,p[i%2],q)}
   if(sp==='apple'&&s)for(let i=0;i<8;i++){const x=-5+i*6,Y=y-9+R()*22;E(x,Y,2.6,2.6,'#e8433f');E(x-.8,Y-.9,.8,.7,'#ffc4b0')}
   if(sp==='apple'&&!s)for(let i=0;i<9;i++)FL(-6+i*5.5,y-10+R()*22,2.3,'#fff6f8');
  });
 }

 const wave=(x0,x1,y,amp,ph,col,lw,f=.3927)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();for(let x=x0;x<=x1;x++)c[x>x0?'lineTo':'moveTo'](x,y+amp*sin(x*f+ph));c.stroke()};
 function rmBraid(sp,mask,s){
  if(!(mask&15))mask=10;
  return mk(`B${sp}${mask}${s}`,68,92,18,40,()=>{
   const p=xLeaves(sp,s),n=mask&1,e=mask&2,so=mask&4,w=mask&8,F=28,H=26,[bark,bd]=WOOD[sp],bush=(x,y,r)=>s===3?snow(x,y,r,r*.6):PU(x,y,r,p);
   const twig=(x,y,r,z)=>s===3?snow(x,y,3*z,1.7*z):XL(x,y,9*z,5.5*z,r,p[1],p[2]);
   /* верх плетня вдоль оси север-юг: коса из ветвей, по бокам листва */
   const run=(y0,y1)=>{
    clip(-2,y0,36,y1-y0);c.fillStyle=D1;c.fillRect(8.5,y0,15,y1-y0);
    c.translate(32,0);c.rotate(PI/2);
    for(const[ph,a,b]of[[0,D3,D5],[2.094,D2,D4],[4.189,D3,D6]]){wave(-48,48,16,4.6,ph,D1,5.2);wave(-48,48,16,4.6,ph,a,3.8);wave(-48,48,15.3,4.6,ph,b,1.3)}
    c.restore();clip(-2,y0,36,y1-y0+2);
    for(let y=-48;y<=48;y+=16){twig(7.5,y+3,2.5,1);twig(25,y+11,.6,1);twig(24.5,y+2,-.5,.8);if(s===3)snow(15,y+6,4,2);else E(8,y+11,2.5,2,p[0])}c.restore();
   };
   /* лицо плетня: колья и лоза, период ровно в клетку */
   const face=(x0,x1,y0,y1)=>{
    clip(x0,y0-9,x1-x0,y1-y0+12);c.fillStyle=D0;c.fillRect(x0,y0+2,x1-x0,y1-y0-3);
    for(let x=-12;x<=44;x+=8){P(`M${x} ${y1}V${y0-1}`,0,bd,3.4);P(`M${x-.7} ${y1}V${y0-1}`,0,bark,1.8)}
    for(let i=0,y=y1-3;y>y0+1;y -= 4.6,i++){const ph=i%2*PI;wave(x0-2,x1+2,y+.8,1.5,ph,D1,4.2);wave(x0-2,x1+2,y,1.5,ph,[D3,D4,D2][i%3],3.2);wave(x0-2,x1+2,y-.8,1.5,ph,[D5,D6,D4][i%3],1.1)}
    c.restore();
   };
   c.fillStyle='rgba(24,26,52,.24)';if(e||w)c.fillRect(w?-10:6,F-4,(e?42:26)-(w?-10:6),8);if(n||so)c.fillRect(22,n?-4:F-14,6,(so?36:F)-(n?-4:F-14));
   if(n)run(-32,F-H+1);
   if(e||w){
    const x0=w?-11:8,x1=e?43:24,X=[-8,0,8,16,24,32,40].filter(x=>x>=x0&&x<=x1);face(x0,x1,F-H,F);
    for(const x of X){bush(x,F-H-1+(x%16?1:-1),x%16?4:4.8);if(x%16)twig(x+2,F-H-4,-1.1,.8)}
    for(const[x,y,r]of[[3,13,.5],[21,8,2.5],[13,19,-.4],[28,18,.7]])if(x>x0&&x<x1)twig(x,y,r,.85);if(sp==='apple'&&!s)for(const x of [6,23])FL(x,1,2.2,'#fff0f4');else if(sp==='apple'&&s<3)E(20,6,2.3,2.3,'#e8433f');
   } else if(!so)face(9,23,F-H,F);
   if(so){face(9,23,6,42);run(F-H-2,7)}
  });
 }

 /* Вид сверху: стена ровно в своей клетке. k: b плетень, t ствол, c колонна; mask: где стена продолжается (1 север, 2 восток, 4 юг, 8 запад) */
 function rmTop(k,sp,mask,s,old){
  mask&=15;return mk(`W${k}${sp}${mask}${s}${+!!old}`,32,32,0,0,()=>{
   const p=xLeaves(sp,s),[a,d]=WOOD[sp],n=mask&1,e=mask&2,so=mask&4,w=mask&8,ns=(n||so)&&!(e||w);
   if(k!=='c'){
    c.fillStyle=D1;c.fillRect(0,0,32,32);clip(0,0,32,32);if(ns){c.translate(32,0);c.rotate(PI/2)}
    for(let i=0,y=4;y<32;y+=8,i++){const ph=i%2*PI;wave(-2,34,y+1,1.6,ph,DK,7);wave(-2,34,y,1.6,ph,[D3,D2][i%2],5.6);wave(-2,34,y-1.2,1.6,ph,[D5,D4][i%2],1.7)}
    c.restore();
    /* чёткая граница: тёмный край там, где стена кончается, снизу толще */
    c.fillStyle=DK;if(!n)c.fillRect(0,0,32,2.5);if(!w)c.fillRect(0,0,2.5,32);if(!e)c.fillRect(29.5,0,2.5,32);if(!so)c.fillRect(0,27.5,32,4.5);
    if(!n){c.fillStyle='rgba(255,240,200,.45)';c.fillRect(w?0:2.5,2.5,32-(w?0:2.5)-(e?0:2.5),1.6)}
    if(s===3){if(!n)snow(16,4,11,2.6)}else if(k==='b'){XL(6,6,8,5,.5,p[1],p[2]);XL(25,23,8,5,2.6,p[1],p[2])}
   }
   if(k!=='b'){
    /* живой ствол сверху: кора и круг листвы */
    const r=old?14:12.5;E(16.6,17.6,r+.6,r,'rgba(30,18,36,.55)');E(16,16,r,r*.96,d);E(15.4,15.2,r-2,r-2.4,a);
    if(k==='c'){E(16,15.6,r*.52,r*.5,d);E(16,15.6,r*.36,r*.34,a)}
    for(let i=0;i<8;i++){const q=i*.785+.3,R=k==='c'?r-2.2:r-4.6,x=16+cos(q)*R,y=15.6+sin(q)*R;s===3?snow(x,y,3.4,2.4):PU(x,y,k==='c'?3.6:5.2,p)}
    if(k!=='c')s===3?(snow(16,15.6,8.6,7.6),XL(12,19,7,4,2.4,'#2f6b46','#5e9a6a'),XL(21,18,7,4,.6,'#2f6b46','#5e9a6a')):PU(16,15,6.4,p);
   }
  });
 }
 /* дверь: v проём в стене север-юг, open створка отведена, g калитка с запором */
 function rmDoor(v,open,s,g){
  return mk(`D${+!!v}${+!!open}${+!!g}${+(s===3)}`,32,32,0,0,()=>{
   if(v){c.translate(32,0);c.rotate(PI/2)}const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
   box(0,0,32,32,DK);box(0,2.5,32,26,g?'#6b5a66':'#7a5238');box(0,8,32,16,g?'#8d7c88':'#96694a');
   const leaf1=(x,y,w,h)=>{box(x,y,w,h,DK);box(x+1.6,y+1.6,w-3.2,h-3.2,g?'#b9a7b4':'#e8b04e');box(x+1.6,y+1.6,w-3.2,2,g?'#d6c8d2':'#ffdf8c')};
   if(open){leaf1(4,2,7,27)}else{leaf1(4,8,24,16);box(15.2,9,1.6,14,DK);E(12.4,16,1.8,1.8,DK);E(19.6,16,1.8,1.8,DK);if(g)box(9,14.8,14,2.4,'#4b4148')}
   box(0,0,5,32,DK);box(27,0,5,32,DK);box(1.2,2,2.6,27,D5);box(28.2,2,2.6,27,D5);
  });
 }

 /* Пол */
 function rmFloor(kind,v){
  v=(v|0)&3;
  return mk(`F${kind}${v}`,32,32,0,0,()=>{
   const R=rng(v*17+kind.length),box=f=>{c.fillStyle=f;c.fillRect(0,0,32,32)};
   if(kind==='stone'){
    /* швы выходят к краям в одних и тех же точках: слева и справа y=11, сверху и снизу x=20 */
    box('#d2cabd');const[x,y,X,Y]=[[11,9,20,21],[13,13,22,19],[9,12,18,23],[14,10,23,23]][v],J=`M0 11L${x} ${y}L20 0M${x} ${y}L${X} ${Y}L20 32M${X} ${Y}L32 11`;
    E(5,22,5,4,'#dad3c7');E(25,7,4,3,'#dad3c7');E(25,24,3.5,3,'#c8bfb3');c.save();c.translate(.8,1);P(J,0,'#e9e3d8',1.6);c.restore();P(J,0,'#a79c94',1.5);
    if(v===1)P('M3 25l5-2l3 2',0,'#b8aea4',1);if(v===3){E(X,Y,2.6,1.7,'#8fae6a');E(X+2,Y-1.5,1.5,1,'#a9c57e')}
   } else if(kind==='earth'){
    box('#b08a5e');for(let i=0;i<5;i++)E(6+R()*20,5+R()*22,3+R()*2,1.6+R(),i%2?'#b9946a':'#a57f55');for(let i=0;i<6;i++)E(3+R()*26,3+R()*26,.9,.6,i%2?'#8f6b48':'#cfae84');if(v===2)P('M8 20q4-2 8 0',0,'#987149',1);if(v===3){E(23,11,2.2,1.5,'#c9bba8');E(9,24,1.5,1,'#c9bba8')}
   }else{
    box('#8f603e');
    for(const[y,q]of[[0,0],[16,1.6],[32,0]])for(const[ph,a,b]of[[q,'#9b6b47','#a87852'],[q+3.1416,'#a07049','#af7f57']]){wave(-2,34,y+4,4.2,ph,'#85583a',6,.19635);wave(-2,34,y+4,4.2,ph,a,4.8,.19635);wave(-2,34,y+3,4.2,ph,b,1.2,.19635)}
    if(v===1){E(19,14,3,2,'#7c5036');E(19,13.6,1.7,1,'#c0915f')}if(v===2){E(9,13,3,1.7,'#7d9a4e');E(11,12,1.8,1,'#a9c568')}if(v===3)P('M20 28q3-5 0-9',0,'#c0915f',1.8);
   }
  });
 }

 /* Мебель */
 const DED={wood:[D2,'#5f3a30',D4],dead:['#b9aebf',ST,'#ddd4e0'],moon:['#8fa6d0','#6379aa','#dbe8fa'],blood:['#6d3340','#46202f','#9a4a50']};
 /* мелочь на полке: x центр, y низ */
 const GOODS={
  food:[(x,y)=>{for(const q of [-2,2,0])E(x+q,y-(q?5:7),2.4,2.3,q?RED:'#ff8a5c');P(`M${x-5} ${y-5}h10l-1.5 5h-7z`,D4,D2,.8)},(x,y)=>{E(x,y-3,5,3.2,'#d98f45');E(x-.6,y-4,3.8,1.8,'#f3c078');P(`M${x-2} ${y-5}l1 2M${x+1} ${y-5}l1 2`,0,'#a8652f',.9)},(x,y)=>{P(`M${x-1.5} ${y}v-4h3v4z`,'#f5e8d6');P(`M${x-5} ${y-3.5}Q${x} ${y-11} ${x+5} ${y-3.5}Z`,'#a765b8');E(x-1,y-6,1.2,.9,'#fff')}],
  raw:[(x,y)=>{for(const[a,b]of[[-2.7,2.5],[2.7,2.5],[0,6.5]]){E(x+a,y-b,2.7,2.6,D2);E(x+a,y-b,1.9,1.8,D5);E(x+a,y-b,.8,.8,D4)}},(x,y)=>{P(`M${x-5} ${y}l1-5l4-3l4 3l1 5z`,ST);P(`M${x-4} ${y-5}l4-3l4 3l-4 1.5z`,'#c9c0d0')},(x,y)=>{E(x,y-4,4.5,4,'#e9dfd0');P(`M${x-4} ${y-5}q4 3 8 0M${x-4} ${y-2.5}q4 3 8 0`,0,'#b9a58c',1)}],
  gear:[(x,y)=>{E(x,y-4.7,4.6,4.7,D2);E(x,y-4.7,3.4,3.5,L2);E(x,y-4.7,1.3,1.3,YE)},(x,y)=>{P(`M${x-2} ${y-9}Q${x+6} ${y-5} ${x-2} ${y}`,0,D6,2);P(`M${x-2} ${y-9}V${y}`,0,'#fff6e0',.8)},(x,y)=>{P(`M${x} ${y-10}q3 4 1.2 7h-2.4q-1.8-3 1.2-7z`,'#dff3ff','#7f98b8',.7);P(`M${x-3} ${y-3}h6M${x} ${y-3}v2.5`,0,D2,1.7)}],
  wine:[0,1,2].map(i=>(x,y)=>{const f=['#b4604a','#6d4f96','#4f8a86'][i];P(`M${x-1.6} ${y-9.5}h3.2v2.5Q${x+5} ${y-5} ${x+2.5} ${y}h-5Q${x-5} ${y-5} ${x-1.6} ${y-7}Z`,f);P(`M${x-2.5} ${y-5}v3`,0,'rgba(255,240,210,.65)',1.2);E(x,y-9.5,2,1,D6)})
 };
 const GEM=['#d8d2c4','#ff8f7a',GOLD];
 /* материал статуи по качеству: тень, тело, свет, отделка */
 const STAT=[['#6d4a38','#94684a','#b08560','#7d9a4e'],['#857a8f','#aca2b3','#cbc2d0',L2],['#a89fb8','#dcd5e2','#fbf8fc','#7fc7c4'],['#b3a294','#f1e6d6','#fffdf6','#f2b731']];
 const statue=({q,v})=>{
  const [d,m,l,g]=STAT[q],Q=(a,f,w)=>P(a,w?0:f,w?f:0,w);SH(19,28,14,4.5);if(q===3)GL(16,0,28,'255,224,138');
  if(q){drum(16,27,11.5,q>1?9:6,m,d,l);if(q>1){Q('M5 20.5Q16 28 27 20.5',g,1.8);E(16,24.3,1.9,1.9,g)}} else drum(16,27,11,5,D2,D1,D5,D4);
  c.save();c.translate(16,q>1?18:q?21:22);if(!q)c.scale(.9,.88);
  if(v===0){Q('M-7 0Q-3-8-4-17L-3-22H3L4-17Q3-8 7 0Q0 3-7 0Z',m);Q('M1 1Q2-10 1-22H3L4-17Q3-8 7 0Q4 1.5 1 1Z',d);Q('M-3-20Q-10-14-4-11M3-20Q10-24 9-33',m,2.8);Q('M-4-27L-9-30L-3-24ZM4-27L9-30L3-24Z',d);E(0,-26.5,4.2,4.7,m);E(-1.2,-28,2.3,2.3,l);Q('M-3-4Q-1-12-2-19',l,1.3);if(q){E(9,-35,2.8,2.8,g);Q('M-4-30Q0-33 4-30',g,1.5)}}
  else if(v===1){Q('M-7 0V-11M-3.5 1V-11M4 1V-11M7.5 0V-11',d,2.6);E(0,-13,10,5.7,m);E(-1,-15,8,2.8,l);Q('M6-14L9-25',m,5);E(10.5,-26,4.6,3.7,m);E(14,-25,2.5,1.9,d);E(11,-27,.9,.9,d);for(const a of ['M9-29Q2-32 4-40M5-34L0-36','M12-29Q18-32 16-40M16.5-34L20-36'])Q(a,q>1?g:d,1.9)}
  else if(v===2){Q('M-8-2Q-11-20-8-29L-3-26H3L8-29Q11-20 8-2Q0 3-8-2Z',m);Q('M4 0Q9-14 5-26L8-29Q11-20 8-2Q6 0 4 0Z',d);E(0,-9,5,7.5,l);for(const y of [-13,-9,-5])Q(`M-3.5 ${y}q1.7 2.5 3.5 0q1.7 2.5 3.5 0`,d,1);for(const x of [-3.7,3.7]){E(x,-21,3.7,3.8,l);E(x,-21,1.9,2.1,q?g:D1);E(x,-21,.9,1.1,D0)} Q('M-1.3-19h2.6l-1.3 3.5z',q>1?g:d);Q('M-3 0v2M0 1v2M3 0v2',d,1.7)}
  else{Q('M-6 1Q-1-5-2.5-16H2.5Q1-5 6 1Q0 3-6 1Z',m);Q('M1 1.5Q2-8 1-16H2.5Q1-5 6 1Z',d);Q('M0-13Q-6-16-9-21M0-13Q6-16 9-21',m,2.4);for(const[x,y,r]of[[-8,-22,6],[8,-22,6],[0,-29,8],[0,-20,6]]){E(x+.7,y+1,r,r*.85,d);E(x,y,r*.9,r*.75,m);E(x-r*.3,y-r*.3,r*.5,r*.33,l)}if(q)for(const[x,y]of[[-9,-20],[9,-19],[1,-25],[-3,-31],[5,-31]].slice(0,q*2))E(x,y,1.7,1.9,g)}
  c.restore();
  if(!q){Q('M10 25l-3 3M23 26l3 2',D5,1.6);leaf(6,26,2.6,.8)}if(q===1){E(6,28,4,2,L1);E(26,28,3,1.6,L2)}if(q===3){SP(3,-10,3.6);SP(29,2,3);SP(28,-20,2.5)}
 };
 const IT={
  bed(){
   SH(19,28,16,4.5);P('M2-8V-14Q16-26 30-14V-8Z',D2);P('M7-8V-17M13-8V-19M19-8V-19M25-8V-17',0,D4,2.2);P('M2-14Q16-26 30-14',0,D1,4);P('M2-15Q16-27 30-15',0,D4,2);
   P('M1-12H31V26H1Z',D1);P('M3-13H29V21H3Z','#6fa552');for(let i=0;i<8;i++)for(const x of [3.5,28.5])E(x,-11+i*4,2.8,2.5,i%2 ^ x>9?L2:L1);
   P('M8-12H24Q27-12 27-8T24-4H8Q5-4 5-8T8-12Z','#fff6e4');P('M6-6Q16-3 26-6L25-4H7Z','#d9c9b0');
   P('M4-1H28V24H4Z','#df8a48');P('M4-1H28V4Q16 6 4 4Z','#f8c873');P('M4 19H28V24H4Z','#b85a3a');P('M16 5V24M16 11L8 7M16 11L24 7M16 18L8 14M16 18L24 14',0,'#b85a3a',1.2);
   P('M1 27V24H31V27',0,D1,5);P('M1 23.5H31',0,D4,2.6);leaf(3,-17,-2.3);leaf(29,-17,-.7);leaf(16,-21,-1.2,.8);
  },
  seat(){
   E(32,36,29,23,'rgba(24,26,52,.16)');GL(32,30,30,'150,240,220');
   const st=(x,y)=>{SH(x+1.5,y+2,9,3.6);drum(x,y,7.5,7,D2,D1,D5);E(x,y-7.6,6.6,2.9,L1);E(x-1,y-8.4,4.6,1.7,L2)};
   st(32,13);st(11,23);st(53,23);st(11,44);st(53,44);
   SH(33,41,9,3.5);for(const[x,y,k]of[[25,41,.5],[40,42,.42]]){P(`M${x-1.5} ${y}v${-9*k*2}h3v${9*k*2}z`,'#d8f3e4');E(x,y-9,10*k,6*k,'#58b0c4');E(x-1,y-10,5*k,2.5*k,'#cdf6ff')}
   P('M27.5 42Q30 32 28.5 24H35.5Q34 32 36.5 42Q32 44 27.5 42Z','#eafff0');P('M33 43Q32 32 33 24H35.5Q34 32 36.5 42Z','#a9dccd');
   P('M17 27Q17 10 32 10Q47 10 47 27Q32 33 17 27Z','#2f8a96');P('M18 25Q18 11 32 11Q45 11 46 25Q32 29 18 25Z','#58c0c4');E(27,16,7,3.2,'#b8f5ec');for(const[x,y,r]of[[37,17,2.4],[24,22.5,1.9],[32,23.5,2.1],[41,23,1.7]])E(x,y,r,r*.75,'#f4fff0');P('M20 28.5Q32 32.5 44 28.5',0,'#f4ffd0',1.5);
   st(32,57);for(const[x,y]of[[18,8],[47,6],[20,33],[45,34]]){GL(x,y,4,'220,255,190');E(x,y,1.1,1.1,'#f8ffd8')}
  },
  altar({ded}){
   const [m,d,l]=DED[ded];SH(19,28,17,4.5);
   if(ded==='wood'){for(const q of [-1,1])P(`M${16+q*6} 22Q${16+q*14} 23 ${16+q*16} 29`,0,d,4);drum(16,26,12,14,m,d,D5,D4)}else{P('M1 24H31V29H1Z',d);P('M1 22H31V26H1Z',m);P('M5 12H27V23H5Z',m);P('M20 12H27V23H20Z',d);P('M2 7H30V13H2Z',d);P('M3 4H29L31 9H1Z',l)}
   if(ded==='wood'){P('M16 11V-6',0,'#4b7a3a',2.8);for(const[x,y,r,z]of[[10,1,.6,1.5],[22,-1,-.6,1.5],[11,-8,.8,1.3],[21,-10,-.8,1.3],[16,-14,-1.57,1.5]])leaf(x,y,r,z);for(const[x,y]of[[8,10],[24,10],[16,14]]){E(x,y,2.4,2.2,RED);E(x-.7,y-.7,.7,.6,'#fff')}P('M16 19c-4 0-4 5 0 6c4-1 4-6 0-6zM16 17v9',0,'#b4dc7c',1.3);GL(16,-5,17,'200,255,150')}
   if(ded==='dead'){ /* череп оленя, свечи с холодным огнём */ GL(16,-4,20,'160,220,255');P('M12-4Q2-6 4-18M6-10L0-13M20-4Q30-6 28-18M26-10L32-13',0,'#d9c9ae',2.6);P('M10-5Q16-10 22-5L19 5Q16 9 13 5Z','#f7eedb');E(13,-2,1.7,2.1,D0);E(19,-2,1.7,2.1,D0);P('M15 4v2.5M17 4v2.5',0,'#8d7f78',1);for(const x of [5,27]){P(`M${x-2} 7V0h4V7z`,'#fff6e4');flame(x,0,.6,['#5fa8d8','#aee6ff','#fff'])}for(const x of [9,13,17])E(x,17.5,1.2,2,d)}
   if(ded==='moon'){GL(16,-9,21,'200,225,255');P('M16 5V0',0,d,4);P('M21-20A11.5 11.5 0 1 0 26-4A9.5 9.5 0 0 1 21-20Z','#f8fbff','#a9c0ea',1.2);SP(23,-12,3.6,'#fff8d0');bowl(6,3,4,'#c9d6ee','#7fc7e6');bowl(26,3,4,'#c9d6ee','#7fc7e6');P('M10 14.5a3.5 3.5 0 1 0 4 5a3 3 0 0 1-4-5z','#eaf2ff')}
   if(ded==='blood'){GL(16,-5,19,'255,90,70');for(const[x,q]of[[4,1],[28,-1]]){P(`M${x} 8Q${x-q*7}-6 ${x+q*4}-17`,0,DK,3.2);P(`M${x-q*3}-2l${-q*4}-3M${x-q*2}-8l${-q*4}-3`,0,DK,1.8)}P('M7-3Q8 6 16 6Q24 6 25-3Z','#3f1b2a');E(16,-3,9.5,3.6,'#b98a4a');E(16,-3,7.6,2.6,'#d8263a');P('M8-2v6M22 0v9M13 1v13',0,'#d8263a',2);E(16,-13,3,3.6,'#e8364a');P('M13.2-14.5L16-20.5L18.8-14.5Z','#e8364a');E(15,-13,.9,1.2,'#ffc0b0')}
  },
  shelf({kind,fill}){
   SH(19,28,17,4);P('M2-10H30V27H2Z','#5b3440');P('M7-9V26M13-9V26M19-9V26M25-9V26',0,'#6d4148',2.5);
   [27,14.5,2].forEach((y,i)=>{if(i<fill)GOODS[kind].forEach((f,j)=>GOODS[kind][(j+i)%3](7+j*9,y-2));P(`M1 ${y-2}h30v3.5h-30z`,D2);P(`M1 ${y-2}h30v1.5h-30z`,D5)});
   for(const x of [1.5,30.5]){post(x,29,-12,4)}P('M1-11Q16-16 31-11',0,D1,4.4);P('M1-12Q16-17 31-12',0,D4,2.2);leaf(3,-14,-2.2);leaf(28,-15,-.6);leaf(13,-15.5,-.3,.8,1);
  },
  hearth(){
   SH(18,27,17,6);E(16,24,15,7,'#3a2430');GL(16,16,24,'255,160,70');
   for(let i=0;i<6;i++){const q=3.3+i*.55;E(16+cos(q)*14,23+sin(q)*6,3.6,2.9,i%2?ST:'#a79db0')}
   for(const[x,y]of[[7,21],[18,20],[12,24]]){P(`M${x} ${y}h8l1.5 3v3h-9.5z`,'#5a3a2c');P(`M${x} ${y}h8l1.5 3h-9.5z`,'#7d5238')}flame(9,25,.85);flame(23,25,.9);flame(16,26,1);
   P('M3 27L15-14M29 27L17-14',0,D1,3.4);P('M2.5 26L14.5-14',0,D4,1.4);P('M12-11L20-11',0,D5,2.6);P('M16-11V-3M8 3Q16-8 24 3',0,'#4a4452',1.5);
   P('M6 3Q3 17 16 18Q29 17 26 3Z','#4a4452');P('M19 17.5Q29 16 26 3H21Q24 12 19 17.5Z','#322b3c');E(16,3,10.5,3.8,'#6f687c');E(16,3,8.5,2.7,'#e0a04a');E(13,2.6,1.7,.9,L2);E(19,3.5,1.8,.9,RED);E(8.5,9,1.3,3,'#8b8596',.2);
   for(let i=0;i<5;i++){const q=.25+i*.66;E(16+cos(q)*14.5,23+sin(q)*6,3.8,3,i%2?ST:'#b3a9bb')}P('M10-5q-3-4 0-8M22-4q3-5 0-9',0,'rgba(255,255,255,.55)',1.9);
  },
  loom(){
   SH(35,28,31,4.5);for(const x of [6,46]){post(x,28,-16,5);P(`M${x-4} 28h9`,0,D1,3.5)}
   P('M9-11H43V24H9Z','rgba(70,40,52,.45)');for(let x=11;x<43;x+=2.6)P(`M${x}-12V22`,0,CR,1);
   P('M10 6H42V23H10Z','#7a3f8f');P('M10 6H42V9H10ZM10 19H42V21.5H10Z',GOLD);for(const x of [15,26,37]){P(`M${x} 10l4.5 4l-4.5 4l-4.5-4z`,'#e58cab');P(`M${x} 12l2.2 2l-2.2 2l-2.2-2z`,CR)}
   P('M2-14H50M7 24H45',0,D1,5.5);P('M2-15H50M7 23H45',0,D4,2.8);P('M8 1H44',0,D5,2.6);P('M24 3.5q7-4 14 0q-7 3-14 0z',D2,D6,.8);
   P('M50 18H63L61 28H52Z',D3);P('M50 18H63L62.5 21H50.5Z',D5);for(const[x,y,f]of[[53.5,15,'#58b0ad'],[59.5,15,RED],[56.5,11,'#f8d865']]){E(x,y,3.8,3.7,f);P(`M${x-2.5} ${y-1}q2.5 2 5 0M${x-2.5} ${y+1.5}q2.5 2 5 0`,0,'rgba(60,30,50,.4)',.8)}leaf(3,-17,-2.3);leaf(49,-17,-.7);leaf(30,-17,-.4,.8,1);
  },
  carver(){
   SH(19,28,16,5);P('M3 28L1 17L5 7L12 5L22 4L28 9L31 20L28 28Q16 32 3 28Z',ST);P('M3 28L1 17L5 7L12 5L14 15L11 30Q6 30 3 28Z','#b9aebf');P('M22 4L28 9L31 20L28 28L22 30L24 16Z',SD);
   /* эльф выходит из глыбы по пояс */
   P('M8 13Q9-1 13-3H19Q23 0 24 13Q16 17 8 13Z',SL);P('M17-3H19Q23 0 24 13Q21 15 18 15Q20 6 17-3Z','#a89fb8');P('M9 11Q14 4 20 9',0,'#f8f5fa',2.8);P('M12-8L4-13L12-5ZM20-8L28-13L20-5Z','#c4bccd');E(16,-8,5.2,5.9,SL);E(14.5,-10,3,3,'#f8f5fa');P('M10.5-8Q11-16 17-15Q22-14 21.5-8Q18-12 10.5-8Z','#b3a9c0');P('M13-6h1.8M17.5-6h1.8',0,SD,1.1);
   P('M6 14l5 5l-2 5M25 14l-3 6',0,SD,1.1);for(const[x,y]of[[2,29],[8,31],[27,31],[31,28]])P(`M${x-2} ${y}l2-2.5l2.5 2z`,SL);
   P('M20 24L32 10',0,D1,3.6);P('M20 23.5L31.5 10',0,D4,2);c.save();c.translate(32,9);c.rotate(.86);P('M-5.5-3.5H5.5V3.5H-5.5Z',D5,D2,1);c.restore();
  },
  amber(){
   SH(19,28,16,4.5);for(const x of [5,27]){post(x,28,13,5)}P('M8 22Q16 18 24 22',0,D1,3);P('M0 9H32V15H0Z',D2);P('M3-2H29L32 10H0Z',D5);P('M4 2H29M2 6H30',0,D4,1);
   GL(15,-3,21,'255,190,70');amber(9,4,6);amber(19,1,4.5,1);amber(17,8,3.6);amber(26,3,2.6);P('M22 9l7-3',0,D1,2.4);P('M20.5 9.7l2.5-1',0,'#dff3ff',2);
   P('M24 13q-1 8 3 9q4-1 3-9',0,CR,1.1);amber(27,25,2.8);SP(7,-7,3.6);SP(23,-7,2.5);
  },
  book(){
   SH(19,28,17,4);P('M2-14H30V27H2Z','#4a2a3c');const F=['#b34a55','#4f8f7a','#d9a441','#6f5aa8','#c9764a','#5b86b8'];
   for(const[y,z]of[[-2,0],[11.5,2],[25,4]]){let x=4;for(let i=0;x<25.5;i++){const w=2.6+(i*7+z)%3*.7,h=7.6+(i*5+z)%4*.8,f=F[(i*2+z+(i>3?1:0))%6];P(`M${x} ${y}V${y-h}h${w}V${y}Z`,f,'#3a1f2a',.8);P(`M${x+.7} ${y-h+2}h${w-1.4}`,0,'#ffe9b0',.9);x+=w+.35}
    P(`M${x+.4} ${y}l2.2-7 2.2.8-2.2 6.6Z`,F[(z+3)%6],'#3a1f2a',.8);P(`M1 ${y}h30v3.4h-30z`,D2);P(`M1 ${y}h30v1.4h-30z`,D5)}
   for(const x of [1.5,30.5])post(x,29,-15,4);P('M1-14Q16-20 31-14',0,D1,4.4);P('M1-15Q16-21 31-15',0,D4,2.2);leaf(3,-17,-2.2);leaf(29,-17,-.6);leaf(12,-19,-.3,.8,1);
   P('M12-17Q16-21 20-17L20-13Q16-15.5 12-13Z',CR,D0,1);P('M16-18.4V-14.6',0,D0,1);
  },
  rune(){
   SH(16,28,14,4.5);for(const x of [5,23]){post(x,28,12,4.5)}P('M1 11Q3 5 16 4Q29 5 31 11L29 17Q16 21 3 17Z',SD);P('M1 10Q3 4 16 3Q29 4 31 10Q28 15 16 15.5Q4 15 1 10Z',SL);P('M5 8Q10 5 17 5',0,'#f8f5fa',1.4);
   GL(16,9,17,'150,225,255');P('M8 7v5M8 8l3 2M15 6v6M12.5 8.5l5 1.5M21 6.5v5M21 7l3 1.5l-3 1.5',0,'#fff',2.6);P('M8 7v5M8 8l3 2M15 6v6M12.5 8.5l5 1.5M21 6.5v5M21 7l3 1.5l-3 1.5',0,'#58c8ee',1.4);amber(27,6,2.4);SP(6,-5,3);SP(25,-6,2.4);
  },
  stall(){
   SH(35,28,32,5);for(const x of [4,60]){post(x,28,-20,4.6)}P('M5-16H59V10H5Z','rgba(70,40,52,.4)');
   GOODS.food[0](13,9);GOODS.food[2](24,9);GOODS.wine[2](34,9);GOODS.wine[0](42,9);amber(52,7,3.6);
   P('M2 9H62V28H2Z',D2);for(let x=8;x<62;x+=9){P(`M${x} 12V27`,0,D1,1.4);P(`M${x+3.5} 14V26`,0,D3,1.3)}P('M0 7H64V12H0Z',D5);P('M0 11H64V13H0Z',D1);P('M20 12H44V21L38 17L32 23L26 17L20 21Z','#b34a55');P('M20 12H44V14.5H20Z',GOLD);amber(32,19,2.3);
   P('M1-20Q32-30 63-20',0,D1,4);for(let i=0;i<7;i++)XL(2+i*10,-16,22,13,1.35+i*.07,i%2?L0:L1,L2);for(let i=0;i<6;i++)XL(7+i*10,-22,19,13,1.2+i*.15,i%2?L1:'#6fb35f','#c4f0a4');
   P('M32-26V-46',0,D1,2.2);P('M33-46Q40-49 45-44Q50-41 53-43L49-37L52-33Q46-31 42-34Q37-37 33-34Z','#d8504f');E(41,-40,2.5,2.5,YE);
  },
  lamp(){
   SH(14,28,9,3.5);for(const[a,w,o]of[[D1,5,0],[D3,2.8,-.7]]){P(`M${10+o} 28C${6+o} 14 ${8+o}-2 ${11+o}-12Q${15+o}-22 ${23+o}-17`,0,a,w);P(`M${8.5+o} 6Q${3+o} 1 ${2+o}-6M${9+o} 26l-5 3M${10+o} 26l7 3`,0,a,w*.6)}
   leaf(2,-8,-1.8);leaf(7,-14,-2.4);leaf(14,-21,-.8);leaf(5,14,2.7,.8);P('M23-17V-9',0,D6,1.2);GL(23,0,21,'255,205,95');
   P('M23-11C32-7 32 9 23 11C14 9 14-7 23-11Z','#e88a2c');P('M23-9C30-5 30 7 23 9C16 7 16-5 23-9Z',AMB);E(22.5,1,4,5.5,'#fff3b4');P('M17.5-7Q23-14 28.5-7Q23-9 17.5-7Z',D1);
  },
  table(){
   SH(19,28,17,5);for(const[x,q]of[[6,-1],[16,.1],[26,1]])P(`M${x} 21Q${x+q*5} 23 ${x+q*6} 29`,0,D1,4);drum(16,23,14,12,D2,D1,D5,D4);P('M7 16Q8 21 6 26M12 18V27',0,D3,1.4);
   bowl(9,8,4.6,'#5f8f9c','#d8504f');bowl(23,9,4.6,'#b4604a','#f2d06a');bowl(15,13,4,'#7a5a9a',L2);GOODS.wine[0](17,8);leaf(3,24,2.5,.8);
  },
  statue,
  dbed(){
   SH(35,28,33,5);P('M2-8V-15Q32-32 62-15V-8Z',D2);P('M8-8V-18M16-8V-20M24-8V-22M32-8V-23M40-8V-22M48-8V-20M56-8V-18',0,D4,2.2);P('M2-15Q32-32 62-15',0,D1,4.4);P('M2-16Q32-33 62-16',0,D4,2.2);
   P('M1-12H63V26H1Z',D1);P('M3-13H61V21H3Z','#6fa552');for(let i=0;i<8;i++)for(const x of [3.5,60.5])E(x,-11+i*4,2.8,2.5,i%2^x>9?L2:L1);
   for(const x of [7,34])P(`M${x+3}-12h17q3 0 3 4t-3 4h-17q-3 0-3-4t3-4z`,'#fff6e4'),P(`M${x+1}-6q10.5 3 21 0l-1 2h-19z`,'#d9c9b0');
   P('M4-1H60V24H4Z','#6f4f9c');P('M4-1H60V4Q32 8 4 4Z','#c9a4ec');P('M4 19H60V24H4Z','#523874');for(const [x,y]of[[12,12],[22,15],[42,15],[52,12]])FL(x,y,2.4,'#e0c8f6');
   /* два листа, сросшихся сердцем */
   XL(28,11,15,9,.75,L1,L2);XL(36,11,15,9,2.4,L1,L2);P('M1 27V24H63V27',0,D1,5);P('M1 23.5H63',0,D4,2.6);leaf(3,-18,-2.3);leaf(61,-18,-.7);leaf(27,-26,-2.2);leaf(37,-26,-.9);FL(32,-25,3.4,'#ff9db5');
  },
  chest(){
   SH(19,28,15,4.5);P('M3 11H29V27H3Z',D2);P('M22 11H29V27H22Z',D1);P('M4 16H28M4 21.5H28',0,D1,1.2);P('M2 12V7Q3-1 9-2H23Q29-1 30 7V12Z',D3);P('M3 6Q4-1 9-2H23Q28-1 29 6Z',D5);P('M9-1.5Q6 2 6 11M16-2V11M23-1.5Q26 2 26 11',0,D4,1.1);
   for(const x of [7,25])P(`M${x} 1V27`,0,L0,3),P(`M${x-.6} 1V26`,0,L1,1.4);P('M2 12H30',0,D1,2.2);P('M3 27.5H29',0,D1,3);GL(16,13,9,'255,205,95');amber(16,16,3.4);leaf(7,2,-2.4,.8);leaf(25,2,-.6,.8);
  },
  stool(){
   SH(18,28,11,4);for(const q of [-1,1])P(`M${16+q*6} 22Q${16+q*9} 24 ${16+q*11} 28`,0,q>0?D1:D2,3.4);drum(16,26,8.5,10,D2,D1,D5);P('M11 19V26M15 20V28',0,D3,1.2);
   E(16,16,9.4,4.6,L0);E(15.6,14.8,8.8,4.1,L1);E(14,13.6,5.6,2.2,L2);for(const x of [8,12.5,22])P(`M${x} 17v4`,0,L1,2.4);FL(21,14,1.8,'#fff6e0');
  },
  tab2(){
   SH(35,28,33,5);for(const [x,q]of[[9,-1],[55,1]])P(`M${x} 14Q${x-q*3} 21 ${x+q*3} 28M${x} 18L${x-q*8} 27`,0,D1,4.6),P(`M${x-.8} 14Q${x-q*3-.8} 21 ${x+q*3-.8} 27`,0,D3,2);
   P('M3 9Q1 13 3 17H61Q63 13 61 9Z',D2);P('M3 15H61',0,D1,2.4);P('M4-4Q32-7 60-4Q65 3 61 11Q32 14 3 11Q-1 3 4-4Z',D5);P('M6 0Q30-4 57 0M5 8Q30 5 59 8M38 3.5q8-2 14 0',0,D4,1.1);
   P('M24-5.5H40V12.5L36 17L32 13L28 17L24 12.5Z',L1);P('M24-3H40M24 10H40',0,L2,1.3);
   bowl(10,1,4.6,'#5f8f9c',RED);bowl(54,1,4.6,'#7a5a9a',L2);GOODS.food[1](15,11);GOODS.food[0](32,7);GOODS.wine[0](46,9);GOODS.wine[2](20,3);bowl(52,8,2.6,'#b4604a','#f2d06a');
  },
  mush(){
   SH(17,28,12,4);GL(16,8,26,'110,215,255');E(16,26,11,4,L0);E(14,25,8,2.6,L1);
   for(const [x,y,h,r]of[[7,25,12,6],[25,26,16,6.5],[15,27,27,10.5]]){P(`M${x-r*.2} ${y-h}Q${x+r*.1} ${y-h/2} ${x-r*.32} ${y}h${r*.64}Q${x+r*.4} ${y-h/2} ${x+r*.2} ${y-h}Z`,'#dff6ff');P(`M${x+r*.15} ${y-1}Q${x+r*.35} ${y-h/2} ${x+r*.12} ${y-h}`,0,'#96c6e0',1.2);
    P(`M${x-r} ${y-h}Q${x-r*.9} ${y-h-r*1.3} ${x} ${y-h-r*1.3}Q${x+r*.9} ${y-h-r*1.3} ${x+r} ${y-h}Q${x} ${y-h+r*.6} ${x-r} ${y-h}Z`,'#3f8fc8');P(`M${x-r*.9} ${y-h-r*.2}Q${x-r*.8} ${y-h-r*1.25} ${x} ${y-h-r*1.25}Q${x+r*.7} ${y-h-r*1.2} ${x+r*.8} ${y-h-r*.3}Q${x} ${y-h} ${x-r*.9} ${y-h-r*.2}Z`,'#74cdf0');
    E(x-r*.3,y-h-r*.85,r*.35,r*.2,'#d8f8ff');E(x+r*.4,y-h-r*.55,r*.16,r*.13,'#f0fdff');E(x-r*.45,y-h-r*.35,r*.14,r*.11,'#f0fdff');P(`M${x-r*.8} ${y-h+r*.08}Q${x} ${y-h+r*.42} ${x+r*.8} ${y-h+r*.08}`,0,'#e6fcff',1.3)}
   for(const [x,y]of[[3,2],[28,-4],[24,-15]]){GL(x,y,4,'170,235,255');E(x,y,1.1,1.1,'#f0fdff')}
  },
  pot(){
   SH(18,28,12,4);P('M16 14Q14 2 16-8M16 12Q9 6 8 0M16 12Q23 7 24 2',0,L0,2.2);for(const [x,y,r,z]of[[8,8,-2.6,1.5],[24,8,-.5,1.5],[10,3,-2.2,1.2],[22,1,-.9,1.2]])leaf(x,y,r,z);
   FL(7,-2,4,'#c9a4ec');FL(25,0,4,'#fff6e0');FL(16,-11,6.6,'#ff9db5');
   P('M6 13H26L23.5 27Q16 30 8.5 27Z',D2);P('M20 13H26L23.5 27Q21 28.6 18 28.8Z',D1);P('M11 15L12 27M16 15V28',0,D1,1.1);P('M7 18.5Q16 22 25 18.5',0,D5,1.8);E(16,13,10.5,4,D5);E(16,13,8.4,2.8,'#5a3a2c');E(13,12.6,4,1.5,L1);
  },
  drape(){
   P('M4-24H28V0L22 5L16 0L10 5L4 0Z','rgba(24,26,52,.26)');P('M3-26H29V-3L22.5 3L16-3L9.5 3L3-3Z','#7a3550');P('M5-26H27V-4.5L22.5 0L16-6L9.5 0L5-4.5Z','#a8455c');P('M20-26H27V-4.5L22.5 0L20-2.3Z','#8f3a54');
   P('M5-22H27M5-8L9.5-3.5L16-9.5L22.5-3.5L27-8',0,GOLD,1.3);P('M16-10V-17',0,YE,1.5);for(const [x,y,r]of[[12.5,-14,.7],[19.5,-14,-.7],[16,-18,-1.57]])XL(x,y,7,4.5,r,YE);
   P('M0-27H32',0,D1,4);P('M0-27.7H32',0,D4,2);for(const x of [6,16,26])P(`M${x}-29v4`,0,D6,1.8);for(const x of [9.5,22.5])P(`M${x} 2v3`,0,GOLD,2);leaf(1,-29,-2.4,.8);leaf(31,-29,-.7,.8);
  },
  /* гобелен: тот же полог, но синий */
  tape(){IT.drape();c.save();c.globalCompositeOperation='source-atop';c.fillStyle='rgba(52,96,190,.42)';c.fillRect(2,-25,28,29);c.restore()},
  stand({fill}){
   SH(18,28,13,4);P('M16 24L6 28M16 24L26 28M16 24V8',0,D1,4.4);P('M15.3 24L6 27.3M15.3 23V8',0,D3,2.2);P('M6 5Q8 11 16 10Q24 11 26 5',0,D1,3.8);P('M6 4Q8 10 16 9Q24 10 26 4',0,D4,1.8);
   /* венок за мечом */
   for(let i=0;i<14;i++){const q=i*.4488,x=16+cos(q)*10.5,y=-4+sin(q)*10.5;XL(x,y,9,5.5,q+1.9,i%2?L0:L1,L2)}for(const q of [.5,1.6,2.7])FL(16+cos(q)*10.5,-4+sin(q)*10.5,2.6,q>2?'#fff6e0':'#ff9db5');
   if(!fill)return;
   P('M16-31Q22-19 18.5 1H13.5Q10-19 16-31Z','#dff3ff','#5f86a8',1.2);P('M16-29Q21-18 18 0H16Z','#a4c8e0');P('M16-26V0M16-8l3-3M16-14l3-3M16-8l-3-3M16-14l-3-3',0,'#5f86a8',.9);P('M9 2Q16-1 23 2',0,D1,4);P('M9 1.5Q16-1.5 23 1.5',0,GOLD,2.2);P('M16 3V11',0,D2,3.4);E(16,12.5,2.3,2.3,AMB);SP(20,-24,3);
  },
  harp(){
   SH(18,28,14,4.5);P('M5 27Q16 31 27 27',0,D1,5);
   P('M9 7L24 24V-9Q18-3 11-7Z','rgba(255,240,190,.22)');for(let i=0;i<6;i++)P(`M${11+i*2.5} ${10+i*2.5}V${[-9,-7,-6,-7,-10,-13][i]}`,0,'#fff6d8',1);
   for(const [o,a,w]of[[0,D1,5.4],[-.8,D3,3],[-1.6,D5,1]])P(`M${7+o} 6L${25+o} 26`,0,a,w*1.15),P(`M${7+o} 7Q${3+o}-6 ${9+o}-10Q${17+o}-4 ${21+o}-12Q${24+o}-20 ${30+o}-19`,0,a,w),P(`M${25+o} 26Q${31+o} 10 ${26+o}-15`,0,a,w*.9);
   P('M30-19q4 3 0 6q-3-1-2-3',0,D3,2);for(const [x,y,r,z]of[[5,-10,-2.4,1.1],[14,-10,-1.2,.9],[23,-20,-2.1,1.1],[30,-22,-.8,1],[30,4,-.3,.9],[29,14,.5,.8],[4,2,2.8,.8]])leaf(x,y,r,z);FL(8,-13,2.5,'#ff9db5');FL(27,-16,2.3,'#fff6e0');SP(17,3,2.8,YE);
  },
  flowers(){
   const g=c.createLinearGradient(0,-30,0,26);g.addColorStop(0,'rgba(255,244,180,0)');g.addColorStop(1,'rgba(255,244,180,.45)');P('M9-30H23L31 24Q16 32 1 24Z',g);
   E(16,21,15,8.5,'#6b4438');E(16,20,14,7.5,L0);const R=rng(12),F=['#ff9db5','#fff6e0','#c9a4ec',GOLD,'#ff8f6f'];
   for(let i=0;i<13;i++){const y=13+i*.95,x=4+(i*7.3+R()*2)%24,h=6+R()*7;P(`M${x} ${y+3}Q${x-1} ${y-h/2} ${x} ${y-h}`,0,L1,1.5);XL(x+2,y-1,7,4,-.6,L1,L2);FL(x,y-h,3.2,F[i%5],i%5===3?'#e07a3c':GOLD)}
  }
 };
 const BIG={dbed:[88,72,12,38],tab2:[88,72,12,38],seat:[80,84,8,10],loom:[76,60,6,26],stall:[80,88,8,54]};
 function rmItem(k,s,o){
  if(k==='vframe')return MECHART.frame();
  if(k==='cradle'){const q=rmItem('bed',s),z=.62,m=mk('Icradle',q.w*z,q.h*z,0,0,()=>c.drawImage(q,0,0,q.w*z,q.h*z));m.px=q.px*z-5;m.py=q.py*z-9;return m}
  o=o||{};if(k==='gbed'){const m=cropSpr('berry',o.g==null?(o.id?-1:1):o.g,s);m.px=0;m.py=4;return m}if(k==='myc'){const m=cropSpr('shroom',o.g==null?(o.id?-1:1):o.g,s);m.px=0;m.py=4;return m}
  const n=(a,b)=>max(0,min(b,a|0)),O={ded:DED[o.ded]?o.ded:'wood',kind:GOODS[o.kind]?o.kind:'food',fill:n(o.fill,3),q:n(o.q,3),v:n(o.v,3)};
  const [w,h,px,py]=BIG[k]||[56,72,12,38],id={altar:O.ded,shelf:O.kind+O.fill,statue:O.q+'_'+O.v,stand:O.fill}[k]||'';
  return mk(`I${k}${id}`,w,h,px,py,c=>IT[k](O));
 }

 /* Шалаш */
 function rmHut(s){
  return mk(`H${s}`,64,84,16,48,()=>{
   const p=xLeaves('oak',s),Q=s===3?['#7b6a5c','#a08a70','#cbb594']:s===2?['#7c4a2b','#b27434','#dca552']:['#3f6b3c','#6f9448','#a9bd62'];SH(20,28,21,6);
   P('M12-24L18-31M16-24L13-33M17-24L24-31',0,D2,2.6);P('M16-26Q24-8 36 26Q16 33-4 26Q8-8 16-26Z',Q[0]);
   /* листья рядами, снизу вверх */
   for(let r=0;r<6;r++){const y=23-r*8,w=19-r*2.9,n=7-r;for(let i=0;i<n;i++){const q=n>1?i/(n-1)*2-1:0;XL(16+q*w,y+(1-q*q)*2,14,9,1.57+q*-.45,Q[(i+r)%2],Q[2])}}
   P('M16-4Q23 10 25 29Q16 31 7 29Q9 10 16-4Z',DK);P('M9 29Q16 24 23 29Q16 31 9 29Z','#a98a52');P('M12 27l3-3M17 28l4-3',0,'#d8c07a',1.2);
   for(const[x,y,X,Y]of[[5,30,18,-25],[27,30,14,-25],[-5,28,10,-13],[37,28,22,-13]])for(const[o,f,w]of[[0,D1,3.6],[.7,D3,1.8]])P(`M${x-o} ${y}L${X-o} ${Y}`,0,f,w);
   P('M11.5-21l9 3M11.5-17.5l9-3',0,D6,1.7);if(s===3){for(const[x,y]of[[16,-25],[4,4],[28,5],[-2,20],[34,20],[9,-9]])snow(x,y,6,3)}else{XL(1,14,12,7,2,p[1],p[2]);XL(32,11,12,7,1.1,p[1],p[2])}
  });
 }

 /* Собранная комната. plan: строки, T ствол, O вековой ствол, = плетень, . пол, D вход, пробел пусто.
  items: [вид, x, y, опции] или [спрайт, x, y]; alpha: прозрачность крон или функция (x, y). */
 function rmRoom(c,plan,items,sp,s,floor,alpha){
  const at=(x,y)=>(plan[y]||'')[x]||' ',put=(p,x,y)=>c.drawImage(p,x*T-p.px,y*T-p.py,p.w,p.h),W='TO=',each=f=>plan.forEach((r,y)=>[...r].forEach((k,x)=>f(k,x,y)));
  const fl=(x,y)=>'.D'.includes(at(x,y));
  /* пол заходит под стену четвертями клетки с внутренней стороны */
  each((k,x,y)=>{const p=rmFloor(floor||'root',x*3+y*5+x*y);if(fl(x,y))put(p,x,y);else if(W.includes(k))for(const X of [-1,1])for(const Y of [-1,1])if(fl(x+X,y)||fl(x,y+Y)||fl(x+X,y+Y))c.drawImage(p,X>0?32:0,Y>0?32:0,32,32,x*T+(X>0?16:0),y*T+(Y>0?16:0),16,16)});
  plan.forEach((r,y)=>{[...r].forEach((k,x)=>{if(k==='=')put(rmBraid(sp,[[0,-1],[1,0],[0,1],[-1,0]].reduce((m,[a,b],i)=>m|(W.includes(at(x+a,y+b))?1<<i:0),0),s),x,y)});[...r].forEach((k,x)=>{if(k==='T'||k==='O')put(rmTrunk(sp,s,k==='O'),x,y)});for(const i of items)if(Math.floor(i[2])===y)put(typeof i[0]==='string'?rmItem(i[0],s,i[3]):i[0],i[1],i[2])});
  each((k,x,y)=>{if(k==='T'||k==='O'){c.globalAlpha=typeof alpha==='function'?alpha(x,y):alpha??1;put(rmCrown(sp,s),x,y)}});c.globalAlpha=1;
 }

 /* Значки меню */
 const R3=['T=T=T','=...=','=...=','=...=','T=D=T'];
 const ROOMS={
  house:[R3,[['bed',1,1],['lamp',3,1],['table',2,2],['hearth',3,3]],'oak','root'],
  store:[R3,[['shelf',1,1,{kind:'food',fill:3}],['shelf',2,1,{kind:'raw',fill:3}],['shelf',3,1,{kind:'wine',fill:3}],['shelf',1,3,{kind:'gear',fill:3}],['shelf',3,3,{kind:'raw',fill:2}]],'oak','earth'],
  temple:[R3,[['statue',1,1,{q:2,v:1}],['altar',2,1,{ded:'moon'}],['statue',3,1,{q:2,v:2}],['flowers',1,3],['flowers',3,3]],'birch','stone'],
  hall:[['T=T=T=T','=.....=','=.....=','=.....=','=.....=','T==D==T'],[['statue',1,1,{q:2,v:0}],['lamp',5,1],['seat',2.5,2],['flowers',1,4],['statue',5,4,{q:2,v:3}]],'oak','root']
 };
 const ICO={stand:{fill:1},shelf:{kind:'food',fill:2},statue:{q:2,v:0},altar:{ded:'wood'}},icons={};
 function rmIcon(k,o){
  return icons[k+JSON.stringify(o||'')]||=(()=>{
   const cv=document.createElement('canvas'),c=cv.getContext('2d');cv.width=cv.height=144;c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';
   if(ROOMS[k]){const[plan,items,sp,fl]=ROOMS[k],w=plan[0].length*T,h=plan.length*T,z=min(144/(w+30),144/(h+46));c.translate(72-w*z/2,144-(h+3)*z);c.scale(z,z);rmRoom(c,plan,items,sp,1,fl,(x,y)=>y===plan.length-1?0:1);return cv.toDataURL()}
   const p=k==='hut'?rmHut(1):k==='trunk'?rmTrunk('oak',1):k==='braid'?rmBraid('oak',10,1):/^(root|stone|earth)$/.test(k)?rmFloor(k,0):rmItem(k,1,o||ICO[k]);
   /* размер по непрозрачным точкам, чтобы вещь заняла весь значок */
   const D=p.getContext('2d').getImageData(0,0,p.width,p.height).data;let a=p.width,b=p.height,A=0,B=0;for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(D[(y*p.width+x)*4+3]>90){a=min(a,x);A=max(A,x);b=min(b,y);B=max(B,y)}
   const z=min(132/(A-a),132/(B-b));c.drawImage(p,72-(a+A)/2*z,72-(b+B)/2*z,p.width*z,p.height*z);return cv.toDataURL();
  })();
 }
 return {rmTop,rmDoor,rmTrunk,rmCrown,rmBraid,rmFloor,rmItem,rmHut,rmRoom,rmIcon};
})();
