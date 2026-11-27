(() => {
  const canvas = document.getElementById("logoCanvas");
  let ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  let elements = [];
  let selectedId = null;
  let activeTool = "select";
  let nextId = 1;
  let history = [];
  let transparent = false;
  let dragging = false;
  let dragOffset = { x: 0, y: 0 };

  const clone = (value) => JSON.parse(JSON.stringify(value));
  function saveHistory() {
    history.push(clone(elements));
    if (history.length > 60) history.shift();
    $("undoBtn").disabled = history.length === 0;
  }
  function selected() { return elements.find(e => e.id === selectedId) || null; }
  function setTool(tool) {
    activeTool = tool;
    document.querySelectorAll(".tool").forEach(b => b.classList.toggle("active", b.dataset.tool === tool));
    canvas.style.cursor = tool === "select" ? "grab" : "crosshair";
  }
  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width,
             y: (event.clientY - rect.top) * canvas.height / rect.height };
  }
  function drawElement(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = e.color;
    if (e.type === "circle") {
      ctx.beginPath(); ctx.arc(0, 0, e.size / 2, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === "square") {
      ctx.fillRect(-e.size / 2, -e.size / 2, e.size, e.size);
    } else if (e.type === "triangle") {
      ctx.beginPath(); ctx.moveTo(0, -e.size / 2); ctx.lineTo(e.size / 2, e.size / 2); ctx.lineTo(-e.size / 2, e.size / 2); ctx.closePath(); ctx.fill();
    } else if (e.type === "star") {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? e.size * .22 : e.size * .5;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    } else if (e.type === "text") {
      ctx.font = `${e.size}px ${e.font || "Arial, sans-serif"}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(e.text, 0, 0);
    }
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!transparent) {
      ctx.fillStyle = $("bgColor").value;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    elements.forEach(drawElement);
    const e = selected();
    if (e) {
      const b = bounds(e);
      ctx.save(); ctx.strokeStyle = "#6c5ce7"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12);
      ctx.setLineDash([]); ctx.fillStyle = "#6c5ce7";
      ctx.beginPath(); ctx.arc(b.x + b.w + 6, b.y - 6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      $("selectionLabel").textContent = `${e.type[0].toUpperCase()}${e.type.slice(1)} selected`;
    } else $("selectionLabel").textContent = "No element selected";
  }
  function bounds(e) {
    if (e.type === "text") {
      ctx.save(); ctx.font = `${e.size}px ${e.font || "Arial, sans-serif"}`;
      const w = ctx.measureText(e.text).width; ctx.restore();
      return { x: e.x - w / 2, y: e.y - e.size / 2, w, h: e.size };
    }
    return { x: e.x - e.size / 2, y: e.y - e.size / 2, w: e.size, h: e.size };
  }
  function hitTest(p) {
    for (let i = elements.length - 1; i >= 0; i--) {
      const e = elements[i], b = bounds(e);
      if (p.x >= b.x - 5 && p.x <= b.x + b.w + 5 && p.y >= b.y - 5 && p.y <= b.y + b.h + 5) return e;
    }
    return null;
  }
  function addElement(type, p = {x:300,y:300}, text = "") {
    saveHistory();
    const e = { id: nextId++, type, x: p.x, y: p.y, size: Number($("sizeRange").value), color: $("fillColor").value };
    if (type === "text") { e.text = text || $("textInput").value.trim() || "Your brand"; e.font = $("fontSelect").value; }
    elements.push(e); selectedId = e.id; setTool("select"); syncControls(); draw();
  }
  function syncControls() {
    const e = selected();
    if (!e) return;
    $("fillColor").value = e.color;
    $("sizeRange").value = Math.max(20, Math.min(220, e.size));
    if (e.type === "text") { $("textInput").value = e.text; $("fontSelect").value = e.font; }
  }
  canvas.addEventListener("pointerdown", (event) => {
    const p = pointerPos(event);
    if (activeTool === "select") {
      const hit = hitTest(p);
      selectedId = hit ? hit.id : null;
      if (hit) {
        dragging = true; dragOffset = { x: p.x - hit.x, y: p.y - hit.y };
        canvas.setPointerCapture(event.pointerId); canvas.style.cursor = "grabbing";
      }
      draw(); syncControls();
    } else if (activeTool === "text") {
      const value = $("textInput").value.trim();
      addElement("text", p, value || "Your brand");
    } else addElement(activeTool, p);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const e = selected(); if (!e) return;
    const p = pointerPos(event); e.x = p.x - dragOffset.x; e.y = p.y - dragOffset.y; draw();
  });
  function endDrag() {
    if (dragging) { dragging = false; canvas.style.cursor = "grab"; }
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  document.querySelectorAll(".tool").forEach(button => button.addEventListener("click", () => setTool(button.dataset.tool)));
  $("addTextBtn").addEventListener("click", () => addElement("text"));
  $("fillColor").addEventListener("input", () => { const e = selected(); if (e) { e.color = $("fillColor").value; draw(); } });
  $("sizeRange").addEventListener("input", () => { const e = selected(); if (e) { e.size = Number($("sizeRange").value); draw(); } });
  $("bgColor").addEventListener("input", () => { transparent = false; draw(); });
  $("transparentBtn").addEventListener("click", () => { transparent = !transparent; draw(); $("transparentBtn").textContent = transparent ? "Use canvas background" : "Transparent background"; });
  $("undoBtn").addEventListener("click", () => {
    if (!history.length) return;
    elements = history.pop(); selectedId = null; $("undoBtn").disabled = history.length === 0; draw();
  });
  $("clearBtn").addEventListener("click", () => {
    if (!elements.length) return;
    saveHistory(); elements = []; selectedId = null; draw();
  });
  document.addEventListener("keydown", (event) => {
    if ((event.key === "Delete" || event.key === "Backspace") && selectedId !== null && !["INPUT","SELECT"].includes(document.activeElement.tagName)) {
      saveHistory(); elements = elements.filter(e => e.id !== selectedId); selectedId = null; draw();
    }
  });

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $("pngBtn").addEventListener("click", () => {
    const exportCanvas = document.createElement("canvas"); exportCanvas.width = canvas.width; exportCanvas.height = canvas.height;
    const ex = exportCanvas.getContext("2d");
    if (!transparent) { ex.fillStyle = $("bgColor").value; ex.fillRect(0,0,600,600); }
    elements.forEach(e => {
      // Render each object with the same drawing logic on the export context.
      const old = ctx; ctx = ex; drawElement(e); ctx = old;
    });
    exportCanvas.toBlob(blob => { if (blob) download(blob, "pixelforge-logo.png"); });
  });
  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;" }[c]));
  }
  function elementSvg(e) {
    const x=e.x, y=e.y, s=e.size, c=e.color;
    if (e.type === "circle") return `<circle cx="${x}" cy="${y}" r="${s/2}" fill="${c}"/>`;
    if (e.type === "square") return `<rect x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" fill="${c}"/>`;
    if (e.type === "triangle") return `<polygon points="${x},${y-s/2} ${x+s/2},${y+s/2} ${x-s/2},${y+s/2}" fill="${c}"/>`;
    if (e.type === "star") {
      const pts=[]; for(let i=0;i<10;i++){const r=i%2?s*.22:s*.5,a=-Math.PI/2+i*Math.PI/5;pts.push(`${x+Math.cos(a)*r},${y+Math.sin(a)*r}`);}
      return `<polygon points="${pts.join(" ")}" fill="${c}"/>`;
    }
    if (e.type === "text") return `<text x="${x}" y="${y}" fill="${c}" font-family="${escapeXml(e.font)}" font-size="${s}" text-anchor="middle" dominant-baseline="middle">${escapeXml(e.text)}</text>`;
    return "";
  }
  $("svgBtn").addEventListener("click", () => {
    const background = transparent ? "" : `<rect width="600" height="600" fill="${$("bgColor").value}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">${background}${elements.map(elementSvg).join("")}</svg>`;
    download(new Blob([svg], {type:"image/svg+xml;charset=utf-8"}), "pixelforge-logo.svg");
  });

  // Seed the workspace with a friendly editable sample mark.
  elements = [
    {id:nextId++,type:"circle",x:300,y:285,size:190,color:"#6c5ce7"},
    {id:nextId++,type:"star",x:300,y:285,size:100,color:"#ffffff"},
    {id:nextId++,type:"text",x:300,y:435,size:48,color:"#27263b",text:"PIXELFORGE",font:"Impact, sans-serif"}
  ];
  selectedId = null;
  $("undoBtn").disabled = true;
  draw();
})();