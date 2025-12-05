const api = {
  reservas: "/api/reservas",
  mesas: "/api/mesas",
};

const el = (selector) => document.querySelector(selector);
const els = (selector) => Array.from(document.querySelectorAll(selector));

let mesas = [];
let reservas = [];

function showMessage(text, type = "info") {
  const m = el("#message");
  m.textContent = text;
  m.className = type;
  setTimeout(() => {
    if (m.textContent === text) m.textContent = "";
    m.className = "";
  }, 4000);
}

async function fetchJSON(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || "Erro na requisição");
  }
  return res.json().catch(() => null);
}

async function loadData() {
  try {
    [mesas, reservas] = await Promise.all([
      fetchJSON(api.mesas),
      fetchJSON(api.reservas),
    ]);
    renderMap();
    renderReservaList();
    populateMesaOptions();
  } catch (e) {
    showMessage("Erro ao carregar dados: " + e.message, "error");
  }
}

function computeMesaStatus(mesa) {
  const now = new Date();
  const rel = reservas.filter(
    (r) =>
      String(r.numeroMesa) === String(mesa.numero) ||
      String(r.mesaId?._id) === String(mesa._id)
  );
  
  for (const r of rel) {
    if (r.status === "ocupado") return "occupied";
  }
  for (const r of rel) {
    if (r.status === "reservado") return "reserved";
    
    const start = new Date(r.dataHoraReserva);
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + (r.duracaoReserva || 90));
    if (now >= start && now < end) return "occupied";
    if (start > now) return "reserved";
  }
  return "available";
}

function renderMap() {
  const map = el("#map");
  map.innerHTML = "";
  mesas
    .sort((a, b) => a.numero - b.numero)
    .forEach((mesa) => {
      const status = computeMesaStatus(mesa);
      const div = document.createElement("div");
      div.className = "mesa " + status;
      div.dataset.id = mesa._id;
      div.dataset.numero = mesa.numero;
      div.innerHTML = `<div class="num">${mesa.numero}</div>`;
      div.title = `Mesa ${mesa.numero} — capacidade ${mesa.capacidade}`;
      div.addEventListener("click", () => onMesaClick(mesa));
      map.appendChild(div);
    });
}

function onMesaClick(mesa) {

  const rel = reservas.filter(
    (r) =>
      String(r.numeroMesa) === String(mesa.numero) ||
      String(r.mesaId?._id) === String(mesa._id)
  );
  if (rel.length === 0) {
    openForm({ mesaId: mesa._id, numeroMesa: mesa.numero });
    return;
  }
  
  const ativo =
    rel.find((r) => r.status === "ocupado") ||
    rel.find((r) => r.status === "reservado") ||
    rel[0];
  const txt = [`Mesa ${mesa.numero}`, ""]
    .concat([
      `Cliente: ${ativo.nomeCliente}`,
      `Contato: ${ativo.contatoCliente}`,
      `Data: ${new Date(ativo.dataHoraReserva).toLocaleString()}`,
      `Pessoas: ${ativo.quantidadePessoas}`,
      `Status: ${ativo.status}`,
    ])
    .join("\n");
  if (confirm(txt + "\n\nDeseja editar essa reserva?")) {
    openForm(ativo);
  }
}

function renderReservaList() {
  const container = el("#reservas-list");
  const fClient = el("#filter-client").value.toLowerCase();
  const fMesa = el("#filter-mesa").value.trim();
  const fStatus = el("#filter-status").value;
  const fDate = el("#filter-date").value;

  let list = reservas.slice();
  if (fClient)
    list = list.filter((r) =>
      (r.nomeCliente || "").toLowerCase().includes(fClient)
    );
  if (fMesa) list = list.filter((r) => String(r.numeroMesa) === fMesa);
  if (fStatus) list = list.filter((r) => r.status === fStatus);
  if (fDate)
    list = list.filter((r) =>
      new Date(r.dataHoraReserva).toISOString().startsWith(fDate)
    );

  if (list.length === 0) {
    container.innerHTML = "<p>Nenhuma reserva encontrada.</p>";
    return;
  }

  const html = list
    .map((r) => {
      const date = new Date(r.dataHoraReserva).toLocaleString();
      return `<div class="reserva">
      <div class="meta">Mesa ${r.numeroMesa} — ${date} — <strong>${r.status}</strong></div>
      <div class="cliente">${r.nomeCliente} (${r.contatoCliente}) — ${r.quantidadePessoas} pessoas</div>
      <div class="actions">
        <button data-id="${r._id}" class="edit">Editar</button>
        <button data-id="${r._id}" class="delete">Cancelar</button>
      </div>
    </div>`;
    })
    .join("");
  container.innerHTML = html;
  els(".edit").forEach((b) =>
    b.addEventListener("click", (e) => {
      const id = e.target.dataset.id;
      const r = reservas.find((x) => x._id === id);
      openForm(r);
    })
  );
  els(".delete").forEach((b) =>
    b.addEventListener("click", (e) => {
      const id = e.target.dataset.id;
      if (confirm("Confirmar cancelamento da reserva?")) deleteReserva(id);
    })
  );
}

function populateMesaOptions() {
  const sel = el("#numeroMesa");
  sel.innerHTML = "";
  mesas
    .sort((a, b) => a.numero - b.numero)
    .forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.numero;
      opt.textContent = `Mesa ${m.numero} (capacidade ${m.capacidade})`;
      opt.dataset.id = m._id;
      sel.appendChild(opt);
    });
  sel.addEventListener("change", () => {
    const chosen = sel.selectedOptions[0];
    el("#mesaId").value = chosen ? chosen.dataset.id : "";
  });
}

function openForm(data) {
  const modal = el("#reservation-modal");
  modal.classList.remove("hidden");
  const form = document.getElementById("reservation-form");
  el("#res-id").value = data && data._id ? data._id : "";
  el("#nomeCliente").value = data && data.nomeCliente ? data.nomeCliente : "";
  el("#contatoCliente").value =
    data && data.contatoCliente ? data.contatoCliente : "";
  el("#numeroMesa").value =
    data && data.numeroMesa
      ? String(data.numeroMesa)
      : data && data.numero
      ? String(data.numero)
      : mesas[0]
      ? String(mesas[0].numero)
      : "";
  const opt = el("#numeroMesa").selectedOptions[0];
  if (opt) el("#mesaId").value = opt.dataset.id || "";
  el("#quantidadePessoas").value =
    data && data.quantidadePessoas ? data.quantidadePessoas : 1;
  if (data && data.dataHoraReserva)
    el("#dataHoraReserva").value = formatDatetimeLocal(data.dataHoraReserva);
  else el("#dataHoraReserva").value = "";
  el("#duracaoReserva").value =
    data && data.duracaoReserva ? data.duracaoReserva : 90;
  el("#observacoes").value = data && data.observacoes ? data.observacoes : "";
  el("#status").value = data && data.status ? data.status : "reservado";
  el("#form-title").textContent =
    data && data._id ? "Editar reserva" : "Nova reserva";
}

function closeForm() {
  el("#reservation-modal").classList.add("hidden");
  document.getElementById("reservation-form").reset();
}

function formatDatetimeLocal(d) {
  const dt = new Date(d);
  const pad = (n) => String(n).padStart(2, "0");
  const y = dt.getFullYear();
  const mo = pad(dt.getMonth() + 1);
  const day = pad(dt.getDate());
  const h = pad(dt.getHours());
  const min = pad(dt.getMinutes());
  return `${y}-${mo}-${day}T${h}:${min}`;
}

async function saveReserva(e) {
  e.preventDefault();
  const id = el("#res-id").value;
  const payload = {
    nomeCliente: el("#nomeCliente").value,
    contatoCliente: el("#contatoCliente").value,
    mesaId: el("#mesaId").value || getMesaIdByNumber(el("#numeroMesa").value),
    numeroMesa: Number(el("#numeroMesa").value),
    quantidadePessoas: Number(el("#quantidadePessoas").value),
    dataHoraReserva: new Date(el("#dataHoraReserva").value).toISOString(),
    duracaoReserva: Number(el("#duracaoReserva").value),
    observacoes: el("#observacoes").value,
    status: el("#status").value,
  };
  try {
    if (id) {
      await fetchJSON(`${api.reservas}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      showMessage("Reserva atualizada com sucesso", "success");
    } else {
        console.log(payload);
        console.log(api.reservas);
      await fetchJSON(api.reservas, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      showMessage("Reserva criada com sucesso", "success");
    }
    closeForm();
    await loadData();
  } catch (err) {
    showMessage("Erro: " + err.message, "error");
  }
}

function getMesaIdByNumber(num) {
  const m = mesas.find((x) => String(x.numero) === String(num));
  return m ? m._id : "";
}

async function deleteReserva(id) {
  try {
    await fetchJSON(`${api.reservas}/${id}`, { method: "DELETE" });
    showMessage("Reserva cancelada", "success");
    await loadData();
  } catch (e) {
    showMessage("Erro ao cancelar: " + e.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  el("#btn-refresh").addEventListener("click", loadData);
  el("#btn-new").addEventListener("click", () => openForm({}));
  el("#cancel").addEventListener("click", closeForm);
  el("#reservation-form").addEventListener("submit", saveReserva);
  ["#filter-client", "#filter-mesa", "#filter-status", "#filter-date"].forEach(
    (s) => el(s).addEventListener("input", renderReservaList)
  );
  loadData();
});
