/* Looker: uma dimensão e uma medida ou cálculo. Respeita a ordem da consulta. */
looker.plugins.visualizations.add({
  id: 'linha_personalizada',
  label: 'Linha personalizada',
  options: {
    chart_title: {type:'string',label:'Título do gráfico',default:'',section:'Título'},
    chart_subtitle: {type:'string',label:'Subtítulo do gráfico',default:'',section:'Título'},
    line_color: {type:'string',display:'color',label:'Cor da linha',default:'#22b89a',section:'Cores'},
    show_area: {type:'boolean',label:'Mostrar área abaixo da linha',default:true,section:'Aparência'},
    show_points: {type:'boolean',label:'Mostrar pontos',default:true,section:'Aparência'},
    show_grid: {type:'boolean',label:'Mostrar linhas de referência',default:true,section:'Aparência'},
    show_tooltip: {type:'boolean',label:'Mostrar tooltip',default:true,section:'Interação'},
    show_values: {type:'boolean',label:'Mostrar valor nos pontos',default:false,section:'Aparência'},
    avoid_overlap: {type:'boolean',label:'Ajustar rótulos automaticamente',default:true,section:'Valores'},
    show_axis: {type:'boolean',label:'Mostrar valores dos eixos',default:true,section:'Aparência'},
    start_zero: {type:'boolean',label:'Iniciar eixo vertical em zero',default:true,section:'Eixo vertical'},
    line_width: {type:'number',label:'Espessura da linha (1 a 6)',default:3,section:'Aparência'},
    dashed_line: {type:'boolean',label:'Linha tracejada',default:false,section:'Linha e pontos'},
    point_size: {type:'number',label:'Tamanho dos pontos (2 a 10)',default:4.5,section:'Linha e pontos'},
    filled_points: {type:'boolean',label:'Preencher pontos com a cor da linha',default:false,section:'Linha e pontos'},
    area_opacity: {type:'number',label:'Opacidade da área (0 a 100%)',default:10,section:'Área'},
    area_color: {type:'string',display:'color',label:'Cor da área',default:'#22b89a',section:'Área'},
    grid_color: {type:'string',display:'color',label:'Cor da grade',default:'#e8efed',section:'Grade'},
    grid_solid: {type:'boolean',label:'Linhas de grade contínuas',default:false,section:'Grade'},
    grid_steps: {type:'number',label:'Intervalos da grade (2 a 8)',default:4,section:'Grade'},
    axis_color: {type:'string',display:'color',label:'Cor dos textos dos eixos',default:'#778894',section:'Eixos'},
    axis_font_size: {type:'number',label:'Tamanho dos textos (8 a 22)',default:12,section:'Eixos'},
    show_x_axis: {type:'boolean',label:'Mostrar valores do eixo horizontal',default:true,section:'Eixo horizontal'},
    x_title: {type:'string',label:'Título do eixo horizontal',default:'',section:'Eixo horizontal'},
    x_labels: {type:'number',label:'Máximo de rótulos horizontais (2 a 20)',default:7,section:'Eixo horizontal'},
    show_y_axis: {type:'boolean',label:'Mostrar valores do eixo vertical',default:true,section:'Eixo vertical'},
    y_title: {type:'string',label:'Título do eixo vertical',default:'',section:'Eixo vertical'},
    decimals: {type:'number',label:'Casas decimais (0 a 4)',default:2,section:'Valores'},
    value_color: {type:'string',display:'color',label:'Cor dos valores nos pontos',default:'#274354',section:'Valores'}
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
        // Formata somente datas ISO completas, sem alterar a ordem dos dados.
        var dateMatch=label.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if(dateMatch) label=dateMatch[3]+'/'+dateMatch[2]+'/'+dateMatch[1];
        items.push({label:label,value:v});
      }
      if(!items.length){element.textContent='Nenhum valor disponível para exibir.';return;}
      var color=typeof config.line_color==='string'&&typeof CSS!=='undefined'&&CSS.supports('color',config.line_color)?config.line_color:'#22b89a';
      function safeColor(v, fallback){return typeof v==='string'&&typeof CSS!=='undefined'&&CSS.supports('color',v)?v:fallback;}
      function number(v,fallback,low,high){var n=Number(v);return v!==undefined&&v!==''&&isFinite(n)&&n>=low&&n<=high?n:fallback;}
      var axisColor=safeColor(config.axis_color,'#778894'),gridColor=safeColor(config.grid_color,'#e8efed'),areaColor=safeColor(config.area_color,color),valueColor=safeColor(config.value_color,'#274354');
      var pointSize=number(config.point_size,4.5,2,10),fontSize=number(config.axis_font_size,12,8,22),steps=Math.round(number(config.grid_steps,4,2,8)),opacity=number(config.area_opacity,10,0,100)/100,decimals=Math.round(number(config.decimals,2,0,4));
      var showX=config.show_axis!==false&&config.show_x_axis!==false,showY=config.show_axis!==false&&config.show_y_axis!==false;
      var thickness=Number(config.line_width); if(!isFinite(thickness)||thickness<1||thickness>6)thickness=3;
      var titleText=String(config.chart_title||'').trim(), subtitleText=String(config.chart_subtitle||'').trim();
      var headerHeight=titleText||subtitleText?56:0;
      var W=Math.max(150,element.clientWidth||900), H=Math.max(120,(element.clientHeight||300)-headerHeight);
      var left=showY?72:20,right=25,top=config.show_values===true?32:20,bottom=showX?47:18; if(config.y_title)left+=20;if(config.x_title)bottom+=20;
      var pw=W-left-right,ph=H-top-bottom, vals=items.map(function(x){return x.value;}),min=Math.min.apply(null,vals),max=Math.max.apply(null,vals);
      if(config.start_zero!==false){min=Math.min(min,0);max=Math.max(max,0);}
      if(min===max){var delta=Math.abs(min)*0.1||1;min-=delta;max+=delta;}
      var pad=(max-min)*0.07;max+=pad;if(config.start_zero===false)min-=pad;
      var ns='http://www.w3.org/2000/svg';
      function svg(tag,attrs){var e=document.createElementNS(ns,tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,String(attrs[k]));});return e;}
      function text(x,y,s,attrs){var a={x:x,y:y,fill:axisColor,'font-size':fontSize,'font-family':'Arial, sans-serif'};Object.keys(attrs||{}).forEach(function(k){a[k]=attrs[k];});var el=svg('text',a);el.textContent=s;return el;}
      var fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:decimals});
      function y(v){return top+(max-v)/(max-min)*ph;}
      function x(i){return items.length===1?left+pw/2:left+pw*i/(items.length-1);}
      var wrapper=document.createElement('div');wrapper.style.cssText='position:relative;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;';
      if(headerHeight){
        var header=document.createElement('div');
        header.style.cssText='height:'+headerHeight+'px;flex-shrink:0;box-sizing:border-box;padding:12px 16px 0;font-family:Arial,sans-serif;overflow:hidden;';
        if(titleText){var title=document.createElement('div');title.style.cssText='font-size:14px;font-weight:600;color:#263238;line-height:18px;';title.textContent=titleText;header.appendChild(title);}
        if(subtitleText){var subtitle=document.createElement('div');subtitle.style.cssText='font-size:12px;color:#778894;line-height:16px;margin-top:3px;';subtitle.textContent=subtitleText;header.appendChild(subtitle);}
        wrapper.appendChild(header);
      }
      var chart=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':(measures[0].label_short||measures[0].label||'Valor')+' por '+(dims[0].label_short||dims[0].label||'período'),preserveAspectRatio:'xMidYMid meet'});
      chart.style.width='100%';chart.style.height='calc(100% - '+headerHeight+'px)';chart.style.minHeight='0';chart.style.display='block';chart.style.flexShrink='0';
      for(var t=0;t<=steps;t++){
        var gy=top+ph*t/steps, gv=max-(max-min)*t/steps;
        if(config.show_grid!==false)chart.appendChild(svg('line',{x1:left,y1:gy,x2:W-right,y2:gy,stroke:gridColor,'stroke-width':1,'stroke-dasharray':config.grid_solid===true?'none':'4 5'}));
        if(showY)chart.appendChild(text(left-10,gy+4,fmt.format(gv),{'text-anchor':'end'}));
      }
      var points=items.map(function(item,j){return {x:x(j),y:y(item.value)};});
      var path=points.map(function(p,j){return (j?'L':'M')+p.x+','+p.y;}).join(' ');
      if(config.show_area!==false && points.length>1){
        var base=y(Math.max(min,Math.min(max,0)));
        chart.appendChild(svg('path',{d:path+' L'+points[points.length-1].x+','+base+' L'+points[0].x+','+base+' Z',fill:areaColor,'fill-opacity':opacity,stroke:'none'}));
      }
      if(points.length>1)chart.appendChild(svg('path',{d:path,fill:'none',stroke:color,'stroke-width':thickness,'stroke-dasharray':config.dashed_line===true?'8 6':'none','stroke-linejoin':'round','stroke-linecap':'round'}));
      if(config.x_title)chart.appendChild(text(left+pw/2,H-3,String(config.x_title),{'text-anchor':'middle'}));
      if(config.y_title){var yt=text(15,top+ph/2,String(config.y_title),{'text-anchor':'middle',transform:'rotate(-90 15 '+(top+ph/2)+')'});chart.appendChild(yt);}
      // Reserva espaço para os rótulos dos valores sem alterar os dados da série.
      // Primeiro e último têm prioridade; os demais são exibidos apenas se couberem.
      var valueVisible = {}, valueX = {}, occupied = [];
      function boxOverlaps(a,b){return a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;}
      function includeValue(j){
        var p=points[j], label=fmt.format(items[j].value), width=Math.max(20,label.length*7.5+10);
        var cx=Math.max(width/2+2,Math.min(W-width/2-2,p.x));
        var box={left:cx-width/2,right:cx+width/2,top:p.y-27,bottom:p.y-7};
        if(config.avoid_overlap!==false && occupied.some(function(other){return boxOverlaps(box,other);}))return;
        occupied.push(box);valueVisible[j]=true;valueX[j]=cx;
      }
      if(config.show_values===true){
        includeValue(0);
        if(points.length>1)includeValue(points.length-1);
        for(var j=1;j<points.length-1;j++)includeValue(j);
      }
      // Seleciona datas respeitando a largura estimada e mantém as extremidades.
      var maxLabels=Math.round(number(config.x_labels,7,2,20)), axisVisible={}, axisBoxes=[];
      function includeAxis(j){
        var label=items[j].label, width=Math.max(20,label.length*fontSize*0.62+10);
        var cx=Math.max(width/2+2,Math.min(W-width/2-2,points[j].x));
        var box={left:cx-width/2,right:cx+width/2,top:0,bottom:1};
        if(axisBoxes.some(function(other){return boxOverlaps(box,other);}))return;
        axisBoxes.push(box);axisVisible[j]=cx;
      }
      if(showX){
        includeAxis(0);
        if(points.length>1)includeAxis(points.length-1);
        for(var k=1;k<maxLabels-1;k++){
          var idx=Math.round(k*(points.length-1)/(maxLabels-1));
          if(idx>0 && idx<points.length-1)includeAxis(idx);
        }
      }
      points.forEach(function(p,j){
        var item=items[j], group=svg('g',{});
        group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:12,fill:'transparent'}));
        if(config.show_points!==false||items.length===1){group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:pointSize,fill:config.filled_points===true?color:'#ffffff',stroke:color,'stroke-width':2.5}));}
        if(valueVisible[j]){group.appendChild(text(valueX[j],p.y-12,fmt.format(item.value),{'text-anchor':'middle',fill:valueColor,'font-weight':600,'font-size':12}));}
        chart.appendChild(group);
        if(Object.prototype.hasOwnProperty.call(axisVisible,j)){
          chart.appendChild(text(axisVisible[j],H-(config.x_title?30:16),item.label,{'text-anchor':'middle'}));
        }
      });
      wrapper.appendChild(chart);element.appendChild(wrapper);
      if(config.show_tooltip!==false){
        var tooltip=document.createElement('div');
        tooltip.style.cssText='position:absolute;display:none;pointer-events:none;z-index:10;background:#fff;color:#172b3a;border:1px solid #dce8e5;border-radius:8px;padding:9px 12px;font:12px Arial,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.15);white-space:nowrap;';
        tooltip.setAttribute('role','tooltip');
        var tipDate=document.createElement('div'), tipValue=document.createElement('div');
        tipDate.style.cssText='color:#637780;margin-bottom:4px;';
        tipValue.style.cssText='font-weight:600;';
        tooltip.appendChild(tipDate);tooltip.appendChild(tipValue);wrapper.appendChild(tooltip);
        var guide=svg('line',{y1:top,y2:top+ph,stroke:color,'stroke-width':1,'stroke-dasharray':'4 4',opacity:0.45,'pointer-events':'none'});
        var marker=svg('circle',{r:5,fill:'#fff',stroke:color,'stroke-width':2.5,'pointer-events':'none'});
        guide.style.display='none';marker.style.display='none';chart.appendChild(guide);chart.appendChild(marker);
        var overlay=svg('rect',{x:left,y:top,width:pw,height:ph,fill:'transparent','pointer-events':'all'});chart.appendChild(overlay);
        function hideTip(){tooltip.style.display='none';guide.style.display='none';marker.style.display='none';}
        function showTip(event){
          var matrix=chart.getScreenCTM(); if(!matrix)return;
          var cursor=chart.createSVGPoint();cursor.x=event.clientX;cursor.y=event.clientY;
          var local=cursor.matrixTransform(matrix.inverse());
          var idx=items.length===1?0:Math.round((local.x-left)/pw*(items.length-1));
          idx=Math.max(0,Math.min(items.length-1,idx));
          var p=points[idx], item=items[idx];
          tipDate.textContent=item.label;
          tipValue.textContent=(measures[0].label_short||measures[0].label||'Valor')+': '+fmt.format(item.value);
          guide.setAttribute('x1',p.x);guide.setAttribute('x2',p.x);guide.style.display='';
          marker.setAttribute('cx',p.x);marker.setAttribute('cy',p.y);marker.style.display='';
          tooltip.style.display='block';
          var b=wrapper.getBoundingClientRect(), screen=chart.createSVGPoint();screen.x=p.x;screen.y=p.y;screen=screen.matrixTransform(matrix);
          var tx=screen.x-b.left+12,ty=screen.y-b.top-tooltip.offsetHeight-10;
          if(tx+tooltip.offsetWidth>b.width-4)tx=screen.x-b.left-tooltip.offsetWidth-12;
          tx=Math.max(4,Math.min(tx,b.width-tooltip.offsetWidth-4));
          if(ty<4)ty=screen.y-b.top+12;
          ty=Math.max(4,Math.min(ty,b.height-tooltip.offsetHeight-4));
          tooltip.style.left=tx+'px';tooltip.style.top=ty+'px';
        }
        overlay.addEventListener('pointermove',showTip);
        overlay.addEventListener('pointerleave',hideTip);
        overlay.addEventListener('pointercancel',hideTip);
      }
    } catch(error) {this.addError({title:'Erro ao renderizar o gráfico',message:String(error.message||error)});} finally {done();}
  }
});
