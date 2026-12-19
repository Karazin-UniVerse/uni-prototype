// Original narrow display capitals. Design grid: cap height 100, y grows downward.
const rect=(x,y,w,h)=>[[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]];
const bar=(x,y,w)=>rect(x,y,w,2.3);
const stem=(x,y=0,end=100,w=7)=>[
 ...rect(x,y,w,end-y),...bar(x-3,y,w+6),...bar(x-3,end-2.3,w+6)
];
const thin=(x,y=0,end=100)=>stem(x,y,end,2.3);
function slash(x,y,u,v,w){
 return [[[x-w/2,y],[x+w/2,y],[u+w/2,v],[u-w/2,v]]];
}
// An elliptical pen varies from a fine hairline to a broad downstroke.
function arc(cx,cy,rx,ry,start=0,end=360,weight=6.9){
 const outer=[],inner=[];
 const count=Math.ceil((end-start)/7.5);
 for(let i=0;i<=count;i++){
  const a=(start+(end-start)*i/count)*Math.PI/180;
  outer.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a)]);
  inner.unshift([cx+(rx-weight)*Math.cos(a),cy+(ry-2.3)*Math.sin(a)]);
 }
 return [outer.concat(inner)];
}
const dot=(x,y,r=3.4)=>[Array.from({length:18},(_,i)=>[x+r*Math.cos(i*Math.PI/9),y+r*Math.sin(i*Math.PI/9)])];
const right=(x,y,h,w)=>[...arc(x,y+h/2,w,h/2,-90,90),...bar(4,y,x-4),...bar(4,y+h-2.3,x-4)];
const slab=(x,y,down=1)=>[[[x,y],[x+5,y],[x+5,y+down*15],[x+4,y+down*15]]];
const top=(w,y=0)=>[...bar(0,y,w),...slab(w-5,y)];
const foot=(w)=>[...bar(0,98.25,w),...slab(w-5,100,-1)];
const cross=[...bar(2,47,16),...rect(17,38,1.6,20)];
const oval=arc(15,50,15,51);
const open=[...arc(15,50,15,51,36,324),...rect(26,0,1.6,23),...rect(26,77,1.6,23)];
const reverse=(paths,w=30)=>paths.map(p=>p.map(([x,y])=>[w-x,y]));
const glyphs={
 A:[...slash(14,0,1,100,1.9),...slash(16,0,29,100,6.8),...bar(5,66,19),...bar(-2,98.25,9),...bar(22,98.25,13)],
 B:[...stem(0),...right(10,0,47,15),...right(10,44.7,55.3,17)],
 C:open,D:[...stem(0),...right(10,0,100,18)],
 E:[...stem(0),...top(25),...cross,...foot(26)],
 F:[...stem(0),...top(25),...cross],
 G:[...open.slice(0,2),...stem(21,57,99),...bar(16,57,13)],
 H:[...stem(0),...bar(4,47,20),...stem(21)],
 I:stem(0),
 J:[...stem(15,0,78),...arc(11,77,11,24,0,180,6.7),...dot(3,77)],
 K:[...stem(0),...slash(25,0,6,58,2),...slash(12,40,26,100,7),...bar(20,0,11),...bar(20,98.25,12)],
 L:[...stem(0),...foot(24)],
 M:[...thin(0),...slash(4,0,17,97,6.6),...slash(32,0,18,97,2),...stem(31)],
 N:[...thin(0),...slash(4,0,24,100,6.6),...thin(26)],
 O:oval,P:[...stem(0),...right(10,0,56,16)],
 Q:[...oval,...slash(14,83,26,109,4)],
 R:[...stem(0),...right(10,0,48,16),...slash(14,47,24,100,7),...bar(21,98.25,10)],
 S:[...arc(13,22,13,23,132,340,4.4),...slash(6,35,20,65,6),...arc(13,78,13,23,-48,160,4.4),...rect(0,80,1.8,20),...rect(24,0,1.7,20)],
 T:[...stem(10),...top(27),...reverse(slab(22,0),27)],
 U:[...stem(0,0,71),...thin(24,0,71),...arc(13,70,13,31,0,180,4)],
 V:[...slash(3,0,16,100,7),...slash(30,0,17,100,2),...bar(-3,0,12),...bar(25,0,10)],
 W:[...slash(3,0,14,100,6.7),...slash(23,0,15,100,2),...slash(24,0,35,100,6.7),...slash(45,0,36,100,2),...bar(-2,0,12),...bar(40,0,10)],
 X:[...slash(3,0,26,100,7),...slash(27,0,2,100,2),...bar(-2,0,11),...bar(20,98.25,12),...bar(-3,98.25,10),...bar(22,0,10)],
 Y:[...slash(3,0,16,55,7),...slash(29,0,16,54,2),...stem(12.5,52),...bar(-2,0,11),...bar(24,0,10)],
 Z:[...top(26),...reverse(slab(21,0),26),...slash(23,0,3,100,6),...foot(26)],
 Б:[...stem(0),...top(25),...right(10,42,58,17)],
 Г:[...stem(0),...top(25)],
 Ґ:[...stem(0),...bar(0,0,25),...rect(22,-10,3,11)],
 Д:[...stem(24),...bar(9,0,19),...slash(10,0,4,100,2),...bar(0,98.25,35),...rect(0,99,3,13),...rect(32,99,3,13)],
 Є:[...open,...bar(5,47,17),...rect(21,38,1.6,20)],
 З:[...right(7,0,47,16),...right(7,44.7,55.3,17),...rect(3,0,2,18),...rect(3,82,2,18)],
 И:[...stem(0),...stem(22),...slash(24,3,5,97,2)],
 Ї:[...stem(0),...dot(-2,-8,2.7),...dot(9,-8,2.7)],
 Л:[...slash(10,0,4,100,2),...bar(9,0,19),...stem(23),...dot(3,97)],
 П:[...stem(0),...stem(21),...bar(4,0,20)],
 У:[...slash(3,0,18,69,7),...slash(30,0,10,100,2),...bar(-3,0,12),...bar(25,0,10),...dot(8,97)],
 Ф:[...stem(16),...arc(19.5,50,19.5,39)],
 Ц:[...stem(0),...stem(21),...bar(3,98.25,29),...rect(29,99,3,13)],
 Ч:[...stem(21),...stem(0,0,39),...arc(13,38,13,20,15,180)],
 Ш:[...stem(0),...stem(17),...stem(34),...bar(3,98.25,34)],
 Ь:[...stem(0),...right(10,42,58,17)],
 Ю:[...stem(0),...bar(5,47,14),...arc(31,50,15,51)],
 Я:[...stem(20),...arc(17,24,17,24,90,270),...bar(17,0,9),...bar(17,46.25,9),...slash(15,47,3,100,7),...bar(-2,98.25,12)],
 "!":[...slash(4,0,4,73,5),...dot(4,96,4)], ".":dot(3,96,4),",":[...dot(4,96,4),...slash(7,96,1,111,2)]
};
glyphs.Ж=[...glyphs.K.map(p=>p.map(([x,y])=>[x+22,y])),...reverse(glyphs.K,29)];
glyphs.Й=[...glyphs.И,...arc(14,-11,9,7,0,180,3)];
glyphs.Щ=[...glyphs.Ш,...rect(41,98,3,14)];
glyphs.Ы=[...glyphs.Ь,...stem(34)];
glyphs.Э=reverse(glyphs.Є);
for(const [a,b] of Object.entries({А:"A",В:"B",Е:"E",І:"I",К:"K",М:"M",Н:"H",О:"O",Р:"P",С:"C",Т:"T",Х:"X"}))glyphs[a]=glyphs[b];
function draw(ch){
 const shapes=glyphs[ch.toUpperCase()];
 const origin=Math.min(...shapes.flat().map(p=>p[0]));
 const contours=shapes.map(shape=>{
  const area=shape.reduce((s,[x,y],i)=>{const [u,v]=shape[(i+1)%shape.length];return s+x*v-y*u},0);
  return (area<0?[...shape].reverse():shape).map(([x,y])=>[Math.round(35+(x-origin)*9.8),Math.round(780-y*7.8)]);
 });
 const points=contours.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const delta=values=>values.map((v,i)=>v-(values[i-1]||0));
 const left=Math.min(...xs);
 let end=-1;
 return {left,width:Math.max(...xs)+35,buf:join(
  u16(contours.length,left,Math.min(...ys),Math.max(...xs),Math.max(...ys)),
  u16(...contours.map(c=>end+=c.length),0),Buffer.alloc(points.length,1),u16(...delta(xs),...delta(ys)))};
}
const join=(...buf)=>Buffer.concat(buf);
const u16=(...a)=>Buffer.from(a.flatMap(v=>[v>>8,v]));
const u32=(...a)=>u16(...a.flatMap(v=>[v>>>16,v]));
const pad=b=>join(b,Buffer.alloc((-b.length)&3));
function sum(b){
 let s=0;
 for(let i=0;i<b.length;i+=4)s=(s+b.readUInt32BE(i))>>>0;
 return s;
}
const alphabet=glyphs;
function makeFont(){
 const chars=[...new Set([...Object.keys(alphabet),...Object.keys(alphabet).map(c=>c.toLowerCase())])].sort();
 const glyphs=[{left:0,width:300,buf:Buffer.alloc(0)},{left:0,width:175,buf:Buffer.alloc(0)},...chars.map(draw)];
 const codes=[32,...chars.map(c=>c.charCodeAt(0)),65535];
 const count=codes.length,pow=2**Math.floor(Math.log2(count));
 const cmap=join(u16(0,1,3,1),u32(12),u16(4,16+count*8,0,2*count,2*pow,Math.log2(pow),2*count-2*pow,...codes,0,...codes,...codes.map((c,i)=>c===65535?1:i+1-c),...codes.map(()=>0)));
 let offsets=[0];
 const glyf=join(...glyphs.map(g=>{const b=pad(g.buf);offsets.push(offsets.at(-1)+b.length);return b}));
 const names=['Canvas Noir','Regular','Canvas Noir 1.0','Canvas Noir','Version 1.0','CanvasNoir'];
 let off=0;
 const records=names.map((s,i)=>{const rec=u16(3,1,1033,i+1,2*s.length,off);off+=2*s.length;return rec});
 const name=join(u16(0,6,78),...records,Buffer.from(names.join(''),'utf16le').swap16());
 const tables={
  'OS/2':join(u16(0,530,400,5,0,650,600,0,75,650,600,0,350,60,260,0),Buffer.alloc(10),u32(513,0,0,0),Buffer.from('UNIV'),u16(64,32,codes.at(-2),910,-190,0,940,200)),
  cmap,glyf,
  head:join(u32(65536,65536,0,0x5f0f3cf5),u16(3,1000),Buffer.alloc(16),u16(-100,-200,980,940,0,8,2,1,0)),
  hhea:join(u32(65536),u16(910,-190,0,800,-100,-200,980,1,0,0,0,0,0,0,0,glyphs.length)),
  hmtx:u16(...glyphs.flatMap(g=>[g.width,g.left])),loca:u32(...offsets),
  maxp:join(u32(65536),u16(glyphs.length,400,40,0,0,1,0,0,0,0,0,0,0,0)),
  name,post:join(u32(0x30000,0),u16(-80,40),Buffer.alloc(20))
 };
 let cursor=172,head;
 const data=[],dir=[];
 for(const [tag,b] of Object.entries(tables)){
   if(tag==='head')head=cursor;
   const block=pad(b);
   dir.push(Buffer.from(tag),u32(sum(block),cursor,b.length));
   data.push(block);
   cursor+=block.length;
 }
 const out=join(u32(65536),u16(10,128,3,32),...dir,...data);
 out.writeUInt32BE((0xb1b0afba-sum(out))>>>0,head+8);
 return out;
}
module.exports=makeFont;
