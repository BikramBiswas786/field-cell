import { CALIBRATION, DESKS, MODES, QHT, fileCommitment, holderWitness, normalizePhrase } from "./qht.mjs";

const deskSelect = document.querySelector("#desk");
const modesBox = document.querySelector("#modes");
const phraseBox = document.querySelector("#phrase");
const status = document.querySelector("#phrase-status");
const witnessOut = document.querySelector("#witness");
const commitOut = document.querySelector("#commit-out");
const chainOut = document.querySelector("#chain");
const evidenceBox = document.querySelector("#evidence");
const list = document.querySelector("#desk-list");

let words = [];
let reveal = false;
let lastWitness = "";

DESKS.forEach((desk) => {
  const option = document.createElement("option");
  option.value = desk.id;
  option.textContent = desk.label;
  deskSelect.append(option);
});

MODES.forEach((mode) => {
  const label = document.createElement("label");
  label.className = "mode";
  label.innerHTML = `<input type="radio" name="mode" value="${mode.id}" ${mode.id === 2 ? "checked" : ""} /><span><strong>${mode.id} ${mode.label}</strong><span>${mode.detail}</span></span>`;
  modesBox.append(label);
});

document.querySelector("#paid").textContent = `Paid QHT  ${QHT.paidContract}`;
document.querySelector("#records").textContent = `Records  ${QHT.recordsContract}`;

function selectedMode() {
  return Number(document.querySelector("input[name=mode]:checked")?.value || 0);
}

function loadCells() {
  try {
    return JSON.parse(localStorage.getItem("field-cell.v1") || "[]");
  } catch {
    return [];
  }
}

function saveCells(cells) {
  localStorage.setItem("field-cell.v1", JSON.stringify(cells.slice(0, 12)));
}

function renderCells() {
  const cells = loadCells();
  list.replaceChildren();
  if (!cells.length) {
    const empty = document.createElement("p");
    empty.textContent = "No cell on this device yet.";
    list.append(empty);
    return;
  }
  cells.forEach((cell) => {
    const item = document.createElement("article");
    item.className = "cell";
    item.innerHTML = `<p class="kicker">${cell.desk} · mode ${cell.mode}</p><p>${cell.title}</p><p class="mono">${cell.commitment}</p>`;
    list.append(item);
  });
}

async function ensureWords() {
  if (words.length === 2048) return words;
  const text = await fetch("./english.txt").then((response) => {
    if (!response.ok) throw new Error("The word list did not load.");
    return response.text();
  });
  words = text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (words.length !== 2048) throw new Error("The word list is not the English list.");
  return words;
}

document.querySelector("#generate").addEventListener("click", async () => {
  status.textContent = "Drawing 32 words…";
  try {
    const list = await ensureWords();
    const entropy = new Uint16Array(32);
    crypto.getRandomValues(entropy);
    phraseBox.value = [...entropy].map((n) => list[n % list.length]).join(" ");
    status.textContent = "32 words. Write them down. They are not stored by this page until you seal a cell, and even then only a check of the witness is kept.";
    witnessOut.hidden = true;
    lastWitness = "";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "The phrase was not generated.";
  }
});

document.querySelector("#derive").addEventListener("click", async () => {
  witnessOut.hidden = true;
  try {
    const derived = await holderWitness(phraseBox.value);
    lastWitness = derived.witnessHex;
    reveal = false;
    paintWitness();
    status.textContent = `${normalizePhrase(phraseBox.value).length} words. Witness is 32 bytes.`;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Nothing was derived.";
  }
});

function paintWitness() {
  if (!lastWitness) return;
  witnessOut.hidden = false;
  const shown = reveal ? lastWitness : `${lastWitness.slice(0, 8)}…${lastWitness.slice(-4)}`;
  witnessOut.replaceChildren(document.createTextNode(`witness ${shown} `));
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = reveal ? "Hide witness" : "Show full witness";
  button.addEventListener("click", () => {
    reveal = !reveal;
    paintWitness();
  });
  witnessOut.append(button);
}

document.querySelector("#seal").addEventListener("click", async () => {
  const title = document.querySelector("#title").value.trim();
  const note = document.querySelector("#note").value.trim();
  if (!title || !note) {
    commitOut.hidden = false;
    commitOut.textContent = "A title and a note are required. Nothing was stored.";
    return;
  }
  let check = "";
  if (normalizePhrase(phraseBox.value).length === 32) {
    try {
      check = (await holderWitness(phraseBox.value)).witnessHex.slice(0, 8);
    } catch {
      check = "";
    }
  }
  const made = await fileCommitment(deskSelect.value, title, note);
  const cell = {
    desk: deskSelect.value,
    title,
    mode: selectedMode(),
    commitment: made.hex,
    witnessCheck: check,
    at: new Date().toISOString(),
  };
  saveCells([cell, ...loadCells()]);
  commitOut.hidden = false;
  commitOut.textContent = `file commitment ${made.hex}`;
  renderCells();
});

document.querySelector("#ask").addEventListener("click", async () => {
  chainOut.textContent = "Asking Preview…";
  const query = `query($a: HexEncoded!) { contract(address: $a) { address state } }`;
  try {
    const response = await fetch(QHT.indexer, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables: { a: QHT.paidContract } }),
    });
    const body = await response.json();
    const contract = body?.data?.contract;
    if (!contract?.address) {
      chainOut.textContent = "The indexer did not return the paid contract.";
      return;
    }
    const bytes = String(contract.state || "").replace(/^0x/, "").length / 2;
    chainOut.textContent = `Indexed. State is ${bytes} bytes. The phrase is not in it.`;
  } catch {
    chainOut.textContent = "The indexer did not answer. Nothing was sent.";
  }
});

async function showEvidence() {
  try {
    const evidence = await fetch("./evidence.json").then((response) => response.json());
    const mint = evidence.mint;
    const card = document.createElement("article");
    card.className = "cell";
    if (!mint) {
      card.innerHTML = `<p class="kicker">On-chain cell</p><p>No third-party mint is recorded in this copy yet.</p>`;
    } else {
      const again = await fileCommitment(CALIBRATION.desk, CALIBRATION.title, CALIBRATION.note);
      const match = again.hex === mint.fileCommit ? "Recomputed commitment matches." : "Recomputed commitment does not match. Do not trust this copy.";
      const colorLine = mint.color?.color ? `<p class="mono">public color ${mint.color.color}</p><p>Color transaction ${mint.color.tx}. Block ${mint.color.block}.</p>` : "";
      card.innerHTML = `<p class="kicker">On-chain cell · mode ${mint.mode}</p><p>Id ${mint.id}. Transaction ${mint.tx}. Block ${mint.block}.</p><p class="mono">${mint.fileCommit}</p><p>${match} ${mint.status || ""}</p>${colorLine}`;
    }
    evidenceBox.replaceChildren(card);
  } catch {
    evidenceBox.textContent = "Evidence file did not load.";
  }
}

renderCells();
showEvidence();
