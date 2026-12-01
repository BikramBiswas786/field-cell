/**
 * QHT calling convention, copied for a third-party desk.
 * Do not rename the domain strings. Preview only. Not an MIP.
 * The phrase and the file stay off the ledger.
 */

export const QHT = {
  name: "QHT",
  version: "1",
  network: "preview",
  notMip: true,
  notMainnet: true,
  paidContract: "671410eb82d1d8b5207972c0f8831dda380be6b61bb287d56ff93bd040d07006",
  recordsContract: "77d6ab31f9eedf4163914e13045d08327272f7b5c05c63a019e8956364a51b17",
  deployTx: "e68fca3db5da473045cea34c6354556bac3f9288fd3d799f87b705e3138377ee",
  indexer: "https://indexer.preview.midnight.network/api/v4/graphql",
  domains: {
    ownerTag: "qv:dnft:owner:v1",
    ownerSecret: "qv:dnft:owner-secret:v1:",
    file: "qv:dnft:file:v1:",
    color: "qv:dnft:color:v1",
    shield: "qv:dnft:shield:v1",
  },
  circuits: [
    "mint",
    "mintPublicColor",
    "mintShieldedColor",
    "listForSale",
    "delist",
    "buy",
    "claimPayment",
    "transfer",
  ],
};

export const DESKS = [
  { id: "lab", label: "Research lab" },
  { id: "bank", label: "Bank" },
  { id: "newsroom", label: "Newsroom" },
  { id: "defense", label: "Defense program" },
  { id: "biotech", label: "Biotech" },
  { id: "government", label: "Government ID" },
  { id: "activist", label: "Activist archive" },
];

export const MODES = [
  { id: 0, label: "Seal", detail: "Commitment only. No wallet color." },
  { id: 1, label: "Hybrid", detail: "Commitment plus a chunk root. The file stays off the ledger." },
  { id: 2, label: "Public color", detail: "A later mintPublicColor puts one unshielded unit in an address." },
  { id: 3, label: "Shielded color", detail: "A later mintShieldedColor puts one shielded unit on a coin key." },
];

export function normalizePhrase(phrase) {
  return String(phrase || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

/** 32-byte holder witness. Same bytes the Compact circuit checks. */
export async function holderWitness(phrase) {
  const words = normalizePhrase(phrase);
  if (words.length !== 32) {
    throw new Error("The holder phrase is 32 words. Nothing was derived.");
  }
  const bytes = new TextEncoder().encode(`${QHT.domains.ownerSecret}${words.join(" ")}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const witness = new Uint8Array(digest);
  return { witness, witnessHex: toHex(witness) };
}

/** File commitment the mint circuit stores. The note itself is not an argument. */
export async function fileCommitment(desk, title, note) {
  const body = JSON.stringify({
    desk: String(desk || ""),
    title: String(title || "").trim(),
    note: String(note || "").trim(),
  });
  const bytes = new TextEncoder().encode(`${QHT.domains.file}${body}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return { hex: toHex(new Uint8Array(digest)), body };
}

/** Published calibration note, so anyone can recompute the on-chain commitment. */
export const CALIBRATION = {
  desk: "lab",
  title: "Calibration",
  note: "Northline Assay Field Cell. Calibration note. No specimen and no name.",
};

export function toHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
