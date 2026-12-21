/* Looker: uma dimensão e uma medida ou cálculo. Respeita a ordem da consulta. */
looker.plugins.visualizations.add({
  id: 'linha_personalizada',
  label: 'Linha personalizada',
  options: {
    line_color: {type:'string',display:'color',label:'Cor da linha',default:'#22b89a',section:'Cores'},
    show_area: {type:'boolean',label:'Mostrar área abaixo da linha',default:true,section:'Aparência'},
    show_points: {type:'boolean',label:'Mostrar pontos',default:true,section:'Aparência'},
    show_grid: {type:'boolean',label:'Mostrar linhas de referência',default:true,section:'Aparência'},
    show_values: {type:'boolean',label:'Mostrar valor nos pontos',default:false,section:'Aparência'},
    show_axis: {type:'boolean',label:'Mostrar valores dos eixos',default:true,section:'Aparência'},
    start_zero: {type:'boolean',label:'Iniciar eixo vertical em zero',default:true,section:'Eixo vertical'},
    line_width: {type:'number',label:'Espessura da linha (1 a 6)',default:3,section:'Aparência'}
  },
  create: function(element) {element.innerHTML='';},
  updateAsync: function(data, element, config, queryResponse, details, done) {
    try {
      this.clearErrors(); element.innerHTML=''; config=config||{};
      var fields=queryResponse&&queryResponse.fields;
      if (!fields) {this.addError({title:'Consulta indisponível',message:'Execute a consulta.'}); return;}
      var dims=fields.dimension_like||fields.dimensions||[];
      var measures=fields.measure_like||fields.measures||[];
      if(dims.length!==1||measures.length!==1){this.addError({title:'Selecione dois campos',message:'Use uma dimensão de período e uma medida ou cálculo numérico.'});return;}
      if(queryResponse.pivots&&queryResponse.pivots.length){this.addError({title:'Pivô não suportado',message:'Remova o pivô para visualizar o gráfico.'});return;}
      if(!data||!data.length){element.textContent='Nenhum dado encontrado para os filtros selecionados.';return;}
      var items=[];
      for(var i=0;i<data.length;i++){
        var d=data[i][dims[0].name], m=data[i][measures[0].name], v=m&&m.value;
        if(v===null||v===undefined)continue;
        if(typeof v!=='number'||!isFinite(v)){this.addError({title:'Valor inválido',message:'A medida ou cálculo deve ser numérico.'});return;}
        var label=d&&d.rendered!=null?String(d.rendered):d&&d.value!=null?String(d.value):'Sem data';
        items.push({label:label,value:v});
      }
      if(!items.length){element.textContent='Nenhum valor disponível para exibir.';return;}
      var color=typeof config.line_color==='string'&&typeof CSS!=='undefined'&&CSS.supports('color',config.line_color)?config.line_color:'#22b89a';
      var thickness=Number(config.line_width); if(!isFinite(thickness)||thickness<1||thickness>6)thickness=3;
      var W=900,H=300,left=config.show_axis===false?18:72,right=25,top=config.show_values===true?32:20,bottom=config.show_axis===false?18:47;
      var pw=W-left-right,ph=H-top-bottom, vals=items.map(function(x){return x.value;}),min=Math.min.apply(null,vals),max=Math.max.apply(null,vals);
      if(config.start_zero!==false){min=Math.min(min,0);max=Math.max(max,0);}
      if(min===max){var delta=Math.abs(min)*0.1||1;min-=delta;max+=delta;}
      var pad=(max-min)*0.07;max+=pad;if(config.start_zero===false)min-=pad;
      var ns='http://www.w3.org/2000/svg';
      function svg(tag,attrs){var e=document.createElementNS(ns,tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,String(attrs[k]));});return e;}
      function text(x,y,s,attrs){var a={x:x,y:y,fill:'#778894','font-size':12,'font-family':'Arial, sans-serif'};Object.keys(attrs||{}).forEach(function(k){a[k]=attrs[k];});var el=svg('text',a);el.textContent=s;return el;}
      var fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
      function y(v){return top+(max-v)/(max-min)*ph;}
      function x(i){return items.length===1?left+pw/2:left+pw*i/(items.length-1);}
      var wrapper=document.createElement('div');wrapper.style.cssText='width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;';
      var chart=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':(measures[0].label_short||measures[0].label||'Valor')+' por '+(dims[0].label_short||dims[0].label||'período'),preserveAspectRatio:'xMidYMid meet'});
      chart.style.width='100%';chart.style.height='100%';
      for(var t=0;t<=4;t++){
        var gy=top+ph*t/4, gv=max-(max-min)*t/4;
        if(config.show_grid!==false)chart.appendChild(svg('line',{x1:left,y1:gy,x2:W-right,y2:gy,stroke:'#e8efed','stroke-width':1,'stroke-dasharray':'4 5'}));
        if(config.show_axis!==false)chart.appendChild(text(left-10,gy+4,fmt.format(gv),{'text-anchor':'end'}));
      }
      var points=items.map(function(item,j){return {x:x(j),y:y(item.value)};});
      var path=points.map(function(p,j){return (j?'L':'M')+p.x+','+p.y;}).join(' ');
      if(config.show_area!==false && points.length>1){
        var base=y(Math.max(min,Math.min(max,0)));
        chart.appendChild(svg('path',{d:path+' L'+points[points.length-1].x+','+base+' L'+points[0].x+','+base+' Z',fill:color,'fill-opacity':0.10,stroke:'none'}));
      }
      if(points.length>1)chart.appendChild(svg('path',{d:path,fill:'none',stroke:color,'stroke-width':thickness,'stroke-linejoin':'round','stroke-linecap':'round'}));
      var labelEvery=Math.max(1,Math.ceil(items.length/7));
      points.forEach(function(p,j){
        var item=items[j], group=svg('g',{}), tip=svg('title',{});tip.textContent=item.label+': '+fmt.format(item.value);group.appendChild(tip);
        group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:12,fill:'transparent'}));
        if(config.show_points!==false||items.length===1){group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:4.5,fill:'#ffffff',stroke:color,'stroke-width':2.5}));}
        if(config.show_values===true){group.appendChild(text(p.x,p.y-12,fmt.format(item.value),{'text-anchor':'middle',fill:'#274354','font-weight':600,'font-size':12}));}
        chart.appendChild(group);
        if(config.show_axis!==false&&(j%labelEvery===0||j===items.length-1)){
          if(j===items.length-1&&j%labelEvery!==0&&j%labelEvery<labelEvery/2)return;
          chart.appendChild(text(p.x,H-16,item.label,{'text-anchor':'middle'}));
        }
      });
      wrapper.appendChild(chart);element.appendChild(wrapper);
    } catch(error) {this.addError({title:'Erro ao renderizar o gráfico',message:String(error.message||error)});} finally {done();}
  }
});
