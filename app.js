(function(){
  "use strict";

  var TREE = null;

  var ICONS = {
    "Korkuluk":"🚧","Bordür":"🧱","Yan Parapetler":"🛑","Aşınma Tabakası":"🛣️",
    "Tecrit":"💧","Genleşme Derzi":"🔗","Garguy":"🚰","Döşeme":"🪵",
    "Taşıyıcı Sistem (Kiriş)":"🏗️","Kemer":"🌉","Mafsal":"⚙️","Betonarme Plak":"⬛",
    "Pandül":"🔩","Mesnet":"🛏️","Betonarme Mesnet Takozu":"🧊","Deprem Takozu":"⚡",
    "Kenar Ayak":"🏛️","Orta Ayak":"🏛️","Yaklaşım Elemanları":"🛤️","Tahkimat":"🪨"
  };
  var DEGREE_LABELS = ["HASAR YOK / AZ HASAR","HAFİF HASAR","ORTA HASAR","AĞIR HASAR"];

  var mainEl = document.getElementById('main');
  var crumbEl = document.getElementById('breadcrumb');
  var searchInput = document.getElementById('searchInput');
  var searchClear = document.getElementById('searchClear');

  // navigation state: array of {type, value}
  // type: 'root' | 'group' | 'type'
  var stack = [{type:'root'}];

  function esc(s){
    return (s||'').replace(/[&<>]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; });
  }

  function highlight(text, q){
    if(!q) return esc(text);
    var idx = text.toLowerCase().indexOf(q.toLowerCase());
    if(idx === -1) return esc(text);
    return esc(text.slice(0,idx)) + '<mark>' + esc(text.slice(idx, idx+q.length)) + '</mark>' + esc(text.slice(idx+q.length));
  }

  function render(){
    var q = searchInput.value.trim();
    searchClear.classList.toggle('show', q.length > 0);
    if(q.length > 0){
      crumbEl.classList.add('hidden');
      renderSearch(q);
      return;
    }
    crumbEl.classList.remove('hidden');
    renderCrumb();
    var top = stack[stack.length-1];
    if(top.type === 'root') renderGroups();
    else if(top.type === 'group') renderTypes(top.value);
    else if(top.type === 'type') renderHasarlar(top.groupValue, top.value);
    else if(top.type === 'hasar') renderHasarDetail(top.groupValue, top.typeValue, top.value);
  }

  function renderCrumb(){
    var parts = [{label:'Tüm Elemanlar', idx:0}];
    for(var i=1;i<stack.length;i++){
      var s = stack[i];
      var label = s.type==='group' ? s.value.grup
                : s.type==='type' ? (s.value.tip + (s.value.not_? ' ('+s.value.not_+')':''))
                : s.type==='hasar' ? s.value.hasar : '';
      parts.push({label:label, idx:i});
    }
    var html = '';
    parts.forEach(function(p, i){
      var isLast = i === parts.length-1;
      html += '<span class="crumb'+(isLast?' current':'')+'" data-idx="'+p.idx+'">'+esc(p.label)+'</span>';
      if(!isLast) html += '<span class="sep">›</span>';
    });
    crumbEl.innerHTML = html;
    crumbEl.querySelectorAll('.crumb').forEach(function(el){
      el.addEventListener('click', function(){
        var idx = parseInt(el.getAttribute('data-idx'),10);
        stack = stack.slice(0, idx+1);
        render();
        mainEl.scrollTop = 0;
      });
    });
  }

  function pushAndRender(entry){
    stack.push(entry);
    render();
    mainEl.scrollTop = 0;
  }

  function renderGroups(){
    var html = '<div class="list">';
    TREE.forEach(function(g){
      var tipCount = g.tipler.length;
      var hasarCount = g.tipler.reduce(function(a,t){return a+t.hasarlar.length;},0);
      html += '<div class="row-card" data-grup="'+esc(g.grup)+'">'
            + '<div class="ic">'+(ICONS[g.grup]||'📋')+'</div>'
            + '<div class="label"><div class="main">'+esc(g.grup)+'</div>'
            + '<div class="meta">'+tipCount+' eleman tipi · '+hasarCount+' hasar tanımı</div></div>'
            + '<div class="chev">›</div></div>';
    });
    html += '</div>';
    mainEl.innerHTML = html;
    mainEl.querySelectorAll('.row-card').forEach(function(el){
      el.addEventListener('click', function(){
        var grup = el.getAttribute('data-grup');
        var g = TREE.find(function(x){return x.grup===grup;});
        pushAndRender({type:'group', value:g});
      });
    });
  }

  function renderTypes(g){
    var html = '<div class="list">';
    g.tipler.forEach(function(t, i){
      html += '<div class="row-card" data-i="'+i+'">'
            + '<div class="ic">📐</div>'
            + '<div class="label"><div class="main">'+esc(t.tip)+(t.not_? ' <span style="color:var(--text-dim);font-weight:400;">('+esc(t.not_)+')</span>':'')+'</div>'
            + '<div class="meta">'+t.hasarlar.length+' hasar tipi</div></div>'
            + '<div class="chev">›</div></div>';
    });
    html += '</div>';
    mainEl.innerHTML = html;
    mainEl.querySelectorAll('.row-card').forEach(function(el){
      el.addEventListener('click', function(){
        var i = parseInt(el.getAttribute('data-i'),10);
        pushAndRender({type:'type', value:g.tipler[i], groupValue:g});
      });
    });
  }

  function photoCount(h){
    var n = (h.fotolar_genel||[]).length;
    (h.fotolar_derece||[]).forEach(function(arr){ n += arr.length; });
    return n;
  }

  function renderHasarlar(g, t){
    var html = '<div class="list">';
    t.hasarlar.forEach(function(h, i){
      var pc = photoCount(h);
      html += '<div class="row-card" data-i="'+i+'">'
            + '<div class="ic">⚠️</div>'
            + '<div class="label"><div class="main">'+esc(h.hasar)+'</div>'
            + '<div class="chip-row"><div class="chip d1"></div><div class="chip d2"></div><div class="chip d3"></div><div class="chip d4"></div>'
            + (pc>0 ? '<span class="photo-badge">📷 '+pc+'</span>' : '')
            + '</div></div>'
            + '<div class="chev">›</div></div>';
    });
    html += '</div>';
    mainEl.innerHTML = html;
    mainEl.querySelectorAll('.row-card').forEach(function(el){
      el.addEventListener('click', function(){
        var i = parseInt(el.getAttribute('data-i'),10);
        pushAndRender({type:'hasar', value:t.hasarlar[i], groupValue:g, typeValue:t});
      });
    });
  }

  var lightboxImages = [];

  function photoStrip(images, prefix){
    if(!images || !images.length) return '';
    var html = '<div class="photo-strip">';
    images.forEach(function(src, i){
      var globalIdx = lightboxImages.length;
      lightboxImages.push(src);
      html += '<div class="photo-thumb" data-lb="'+globalIdx+'"><img src="'+src+'" loading="lazy"></div>';
    });
    html += '</div>';
    return html;
  }

  function renderHasarDetail(g, t, h){
    lightboxImages = [];
    var html = '<div class="hasar-header">'
             + '<div class="hk-tip">'+esc(g.grup)+' › '+esc(t.tip)+'</div>'
             + '<h2>'+esc(h.hasar)+'</h2></div>';

    var genel = h.fotolar_genel || [];
    if(genel.length){
      html += '<div class="photo-section-label">📷 Genel Örnek Fotoğraflar</div>';
      html += photoStrip(genel);
    }

    var dereceFotos = h.fotolar_derece || [[],[],[],[]];
    h.derece.forEach(function(text, i){
      html += '<div class="degree-card d'+(i+1)+'">'
            + '<div class="dk-top"><div class="dk-num">'+(i+1)+'</div><div class="dk-name">'+DEGREE_LABELS[i]+'</div></div>'
            + '<p>'+esc(text)+'</p>';
      var df = dereceFotos[i] || [];
      if(df.length){
        html += photoStrip(df);
      }
      html += '</div>';
    });
    mainEl.innerHTML = html;

    mainEl.querySelectorAll('.photo-thumb').forEach(function(el){
      el.addEventListener('click', function(){
        var idx = parseInt(el.getAttribute('data-lb'),10);
        openLightbox(idx);
      });
    });
  }

  function openLightbox(idx){
    var overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.innerHTML = '<img src="'+lightboxImages[idx]+'"><button class="lb-close">✕</button>';
    document.body.appendChild(overlay);
    function close(){ overlay.remove(); }
    overlay.addEventListener('click', function(e){ close(); });
  }

  function renderSearch(q){
    var ql = q.toLowerCase();
    var groupMatches = [];
    var hasarMatches = [];

    TREE.forEach(function(g){
      var gMatch = g.grup.toLowerCase().indexOf(ql) !== -1;
      g.tipler.forEach(function(t){
        var tMatch = gMatch || t.tip.toLowerCase().indexOf(ql) !== -1 || (t.not_ && t.not_.toLowerCase().indexOf(ql)!==-1);
        if(tMatch){
          groupMatches.push({g:g, t:t});
        }
        t.hasarlar.forEach(function(h){
          if(h.hasar.toLowerCase().indexOf(ql) !== -1){
            hasarMatches.push({g:g, t:t, h:h});
          }
        });
      });
    });

    // de-dup groupMatches that are already fully covered, cap results
    var html = '';
    if(groupMatches.length === 0 && hasarMatches.length === 0){
      html = '<div class="empty-state">"'+esc(q)+'" için sonuç bulunamadı.<br>Eleman adı veya hasar türü deneyin.</div>';
    } else {
      if(groupMatches.length){
        html += '<div class="result-group-title">Eleman Tipleri ('+groupMatches.length+')</div><div class="list">';
        groupMatches.slice(0,30).forEach(function(m, idx){
          html += '<div class="row-card" data-kind="type" data-idx="'+idx+'">'
                + '<div class="ic">📐</div>'
                + '<div class="label"><div class="main">'+highlight(m.t.tip, q)+'</div>'
                + '<div class="meta">'+highlight(m.g.grup, q)+'</div></div>'
                + '<div class="chev">›</div></div>';
        });
        html += '</div>';
      }
      if(hasarMatches.length){
        html += '<div class="result-group-title">Hasar Tipleri ('+hasarMatches.length+')</div><div class="list">';
        hasarMatches.slice(0,40).forEach(function(m, idx){
          html += '<div class="row-card" data-kind="hasar" data-idx="'+idx+'">'
                + '<div class="ic">⚠️</div>'
                + '<div class="label"><div class="main">'+highlight(m.h.hasar, q)+'</div>'
                + '<div class="meta">'+esc(m.g.grup)+' › '+esc(m.t.tip)+'</div></div>'
                + '<div class="chev">›</div></div>';
        });
        html += '</div>';
      }
    }
    mainEl.innerHTML = html;

    mainEl.querySelectorAll('.row-card[data-kind="type"]').forEach(function(el){
      el.addEventListener('click', function(){
        var idx = parseInt(el.getAttribute('data-idx'),10);
        var m = groupMatches[idx];
        searchInput.value = '';
        stack = [{type:'root'}, {type:'group', value:m.g}, {type:'type', value:m.t, groupValue:m.g}];
        render();
        mainEl.scrollTop = 0;
      });
    });
    mainEl.querySelectorAll('.row-card[data-kind="hasar"]').forEach(function(el){
      el.addEventListener('click', function(){
        var idx = parseInt(el.getAttribute('data-idx'),10);
        var m = hasarMatches[idx];
        searchInput.value = '';
        stack = [{type:'root'}, {type:'group', value:m.g}, {type:'type', value:m.t, groupValue:m.g}, {type:'hasar', value:m.h, groupValue:m.g, typeValue:m.t}];
        render();
        mainEl.scrollTop = 0;
      });
    });
  }

  searchInput.addEventListener('input', render);
  searchClear.addEventListener('click', function(){
    searchInput.value = '';
    render();
    searchInput.focus();
  });

  mainEl.innerHTML = '<div class="empty-state">Yükleniyor…</div>';
  fetch('data.json')
    .then(function(r){ return r.json(); })
    .then(function(json){
      TREE = json;
      render();
    })
    .catch(function(err){
      mainEl.innerHTML = '<div class="empty-state">Veri yüklenemedi.<br>data.json dosyasının index.html ile aynı klasörde olduğundan emin olun.<br><br>Hata: '+esc(String(err))+'</div>';
    });
})();
