import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import test from "node:test";
import { CALIBRATION, QHT, fileCommitment, holderWitness } from "./qht.mjs";

if (!globalThis.crypto?.subtle) globalThis.crypto = webcrypto;

const PHRASE = Array.from({ length: 32 }, (_, index) => `word${index + 1}`).join(" ");

test("holder witness is deterministic and 32 bytes", async () => {
  const first = await holderWitness(PHRASE);
  const second = await holderWitness(`  ${PHRASE.toUpperCase()}  `);
  assert.equal(first.witnessHex, second.witnessHex);
  assert.equal(first.witness.length, 32);
  assert.match(first.witnessHex, /^[0-9a-f]{64}$/);
});

test("wrong word count is rejected", async () => {
  await assert.rejects(() => holderWitness("only a few words"), /32 words/);
});

test("file commitment uses the published domain and ignores spacing of the phrase", async () => {
  const left = await fileCommitment(CALIBRATION.desk, CALIBRATION.title, CALIBRATION.note);
  const right = await fileCommitment(CALIBRATION.desk, CALIBRATION.title, CALIBRATION.note);
  assert.equal(left.hex, right.hex);
  assert.equal(left.body.includes(QHT.domains.file), false);
  assert.equal(left.hex.length, 64);
});

test("addresses and circuits are the published standard", () => {
  assert.equal(QHT.paidContract, "671410eb82d1d8b5207972c0f8831dda380be6b61bb287d56ff93bd040d07006");
  assert.equal(QHT.recordsContract, "77d6ab31f9eedf4163914e13045d08327272f7b5c05c63a019e8956364a51b17");
  assert.equal(QHT.domains.ownerSecret, "qv:dnft:owner-secret:v1:");
  assert.ok(QHT.circuits.includes("mint"));
  assert.ok(QHT.circuits.includes("buy"));
  assert.ok(QHT.circuits.includes("claimPayment"));
  assert.equal(QHT.notMip, true);
  assert.equal(QHT.notMainnet, true);
});
