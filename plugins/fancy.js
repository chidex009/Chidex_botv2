const U="ABCDEFGHIJKLMNOPQRSTUVWXYZ",L="abcdefghijklmnopqrstuvwxyz",D="0123456789";
const tr=(s,u,l,d)=>[...s].map(c=>{let i=U.indexOf(c);if(i>=0)return[...u][i]||c;i=L.indexOf(c);if(i>=0)return[...l][i]||c;i=D.indexOf(c);if(i>=0&&d)return[...d][i]||c;return c}).join("");
const off=(s,u,l,d)=>[...s].map(c=>{let i=U.indexOf(c);if(i>=0)return String.fromCodePoint(u+i);i=L.indexOf(c);if(i>=0)return String.fromCodePoint(l+i);i=D.indexOf(c);if(i>=0&&d)return String.fromCodePoint(d+i);return c}).join("");
const comb=(s,x)=>[...s].map(c=>c===" "?c:c+x).join("");
const rev=s=>[...s].reverse().join("");
const styles=[
s=>tr(s,"ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ","ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"),
s=>rev(tr(s,"∀ᙠƆᗡƎℲ⅁HIſʞ˥WNOԀΌᴚS⊥∩ΛMX⅄Z","ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz")),
s=>[...s].map(c=>c===" "?"  ":c+"\u20e3   ").join("").trim(),
s=>[...s].map(c=>c===" "?"  ":c+"\u20e0   ").join("").trim(),
s=>rev(s),
s=>comb(s,"\u0337\u030d\u033f"),
s=>tr(s,"ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ","ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ","⓪①②③④⑤⑥⑦⑧⑨"),
s=>comb(s,"\u0336"),
s=>comb(s,"\u0335"),
s=>comb(s,"\u0337"),
s=>comb(s,"\u0332"),
s=>comb(s,"\u0333"),
s=>[...s].join("♥"),
s=>comb(s,"\u034e"),
s=>comb(s,"\u033d\u0353"),
s=>off(s,0xff21,0xff41,0xff10),
s=>tr(s,"ҜΩЯᗞƐҒƓHƖJҜLᗰNΩᑭQЯƧƬUᐯW᙭YƵ","ҜΩяᗞƐƒƓнƖנҜlᗰnΩᑭqяƨƬuᐯw᙭yƵ"),
s=>off(s,0x1d400,0x1d41a,0x1d7ce),
s=>off(s,0x1d468,0x1d482),
s=>off(s,0x1d434,0x1d44e),
s=>off(s,0x1d670,0x1d68a,0x1d7f6),
s=>off(s,0x1d5a0,0x1d5ba,0x1d7e2),
s=>off(s,0x1d5d4,0x1d5ee,0x1d7ec),
s=>off(s,0x1d608,0x1d622),
s=>off(s,0x1d63c,0x1d656),
s=>tr(s,"ᏦᎧᏒᎴᎬᎦᏀᎻᎥᏠᏦᏝᎷᏁᎧᎮᎤᏒᏕᏖᏬᏉᏇᏉᎩᏃ","ᏦᎧᏒᎴᎬᎦᏀᎻᎥᏠᏦᏝᎷᏁᎧᎮᎤᏒᏕᏖᏬᏉᏇᏉᎩᏃ"),
s=>tr(s,"₭ØⱤĐɆ₣₲ⱧłJ₭Ⱡ₥₦Ø₱QⱤ₴₮ɄV₩ӾɎⱫ","₭øⱤđɇƒ₲ⱨłj₭ⱡ₥₦ø₱qⱤ₴₮ʉv₩ӿɏⱫ"),
s=>tr(s,"ₐbcdₑfgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓy₂","ₐbcdₑfgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓy₂"),
s=>tr(s,"ᴬᴮᶜᴰᴱᶠᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᵠᴿˢᵀᵁⱽᵂˣʸᶻ","ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖᵠʳˢᵗᵘᵛʷˣʸᶻ"),
s=>tr(s,"𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ","𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫","𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡"),
s=>tr(s,"𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅","𝖆𝖇𝖈𝖉𝖊𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟"),
s=>tr(s,"🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉","🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉"),
s=>tr(s,"𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩","𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃"),
s=>tr(s,"𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ","𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷"),
s=>off(s,0xff21,0xff41,0xff10),
s=>tr(s,"кσя∂єƒgнιנкℓмησρqяѕтυνωχуz","кσя∂єƒgнιנкℓмησρqяѕтυνωχуz"),
s=>tr(s,"ΛBCDΣFGΉIJKᄂMПӨPQЯƧƬUVШXYZ","ΛBCDΣFGΉIJKᄂMПӨPQЯƧƬUVШXYZ")
];
module.exports=(chidex,helpers)=>{
chidex({cmd:"fancy",type:"plugin"},async(m)=>{
const a=String(m.args||"").trim();
if(!a)return m.send("*Fancy text generator*\n\n_*Example: .fancy 18 Chidex*_\n\n"+styles.map((f,i)=>(i+1)+" "+f("Chidex")).join("\n"));
const p=a.split(/\s+/),n=parseInt(p[0]);
if(n>=1&&n<=styles.length&&p.length>1)return m.send(styles[n-1](p.slice(1).join(" ")));
return m.send(styles.map((f,i)=>(i+1)+" "+f(a)).join("\n"));
});
};
