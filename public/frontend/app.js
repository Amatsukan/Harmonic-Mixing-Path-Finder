document.getElementById("route-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const start = document.getElementById("start").value.trim().toUpperCase();
    const end = document.getElementById("end").value.trim().toUpperCase();
    const avoid = document.getElementById("avoid").value
      .split(",")
      .map(x => x.trim().toUpperCase())
      .filter(x => x);
    const waypoints = document.getElementById("waypoints").value
      .split(",")
      .map(x => x.trim().toUpperCase())
      .filter(x => x);
  
    const res = await fetch("/api/path", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start, end, avoid, waypoints }),
    });
  
    const data = await res.json();
    if (res.ok) {
      document.getElementById("result").textContent = `Custo: ${data.cost}\nCaminho: ${data.path.join(" → ")}`;
    } else {
      let errorMessage = `Erro: ${data.error}`;
      if (data.details) {
        errorMessage += "\n" + data.details.map(d => `- ${d.message}`).join('\n');
      }
      document.getElementById("result").textContent = errorMessage;
    }
  });
  