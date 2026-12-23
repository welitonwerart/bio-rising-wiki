// Dados da ficha (índice 8 de cada variante do kit.json) em ícones e na grade de área.
const plural=(n,um,varios)=>n+' '+(n===1?um:varios)
const ui=(nome,alt='')=>'<img class="ui-icon" src="art/ui/'+nome+'.png" width="22" height="22" alt="'+alt+'"'+(alt?' title="'+alt+'"':'')+'>'
const alvos={inimigo:'inimigo',aliado:'aliado',si:'lancador',proprio:'lancador',lancador:'lancador',self:'lancador',caster:'lancador',alvo:'alvo'}
export const targetIcon=alvo=>alvos[alvo]?ui(alvos[alvo]):''
export const areaIcon=()=>ui('area')
export function sheetStats(f){
 if(!f)return ''
 const a=f.alcance,c=f.custo,itens=[]
 const custo=[['pa','PA'],['pm','PM'],['pe','PE']].filter(([k])=>c[k]>0).map(([k,n])=>'<span>'+ui(k)+c[k]+' '+n+'</span>').join('')
 itens.push(['Custo',custo||'<span>Sem custo</span>'])
 const faixa=a.max===0?'No lançador':a.min===a.max?String(a.max):a.min+'–'+a.max
 itens.push(['Alcance','<span>'+faixa+'</span>'+(a.max>0?'<span class="stat-icons">'+(a.modificavel?ui('alcance-variavel','Alcance modificável'):ui('alcance','Alcance fixo'))+(a.linha_de_visao?ui('linha-visao','Exige linha de visão'):ui('sem-linha-visao','Não exige linha de visão'))+(a.em_linha?ui('linha','Lançamento em linha'):'')+'</span>':'')])
 if(f.recarga>0)itens.push(['Recarga','<span>'+ui('recarga')+plural(f.recarga,'turno','turnos')+'</span>'])
 const usos=[f.usos_por_turno>0?f.usos_por_turno+' por turno':'',f.usos_por_alvo>0?f.usos_por_alvo+' por alvo':''].filter(Boolean)
 if(usos.length)itens.push(['Usos','<span>'+usos.join(' · ')+'</span>'])
 return '<dl class="sheet-stats">'+itens.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
}
const semDirecao=['circulo','cruz','quadrado']
export function areaMarkup(area,esc,{titulo='Área de efeito',noLancador=false}={}){
 if(!area)return ''
 const cel=area.celulas,xs=cel.map(p=>p[0]),ys=cel.map(p=>p[1])
 const seta=!semDirecao.includes(area.forma)
 const x0=Math.min(...xs)-(seta?2:1),x1=Math.max(...xs)+1,y0=Math.min(...ys)-1,y1=Math.max(...ys)+1
 const tem=new Set(cel.map(String)),t=16,w=(x1-x0+1)*t,h=(y1-y0+1)*t
 let q=''
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const centro=x===0&&y===0,cheia=tem.has(x+','+y)&&!(centro&&area.centro_afetado===false)
  q+='<rect class="'+(cheia?'on':'off')+(centro?' aim':'')+'" x="'+((x-x0)*t+1.5)+'" y="'+((y-y0)*t+1.5)+'" width="'+(t-3)+'" height="'+(t-3)+'" rx="2"/>'
 }
 if(seta){const cy=-y0*t+t/2;q+='<path class="dir" d="M4 '+cy+'h'+(t*1.5-8)+'m-5-5l5 5l-5 5"/>'}
 const notas=[noLancador?'O contorno marca o lançador.':'O contorno marca a célula visada.',area.centro_afetado===false?'Ela não é afetada.':'',seta?'A seta mostra a direção do lançamento.':''].filter(Boolean).join(' ')
 return '<figure class="area-box"><svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true">'+q+'</svg><figcaption><strong>'+ui('area')+esc(titulo)+'</strong><span>'+esc(area.nome)+'</span><small>'+notas+'</small></figcaption></figure>'
}
