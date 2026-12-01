# Building on QHT

Field Cell is one desk. The standard is the contract it calls.

## What a token standard is

A token standard is the agreement other programs rely on:

- the circuit names (`mint`, `mintPublicColor`, `mintShieldedColor`, `listForSale`, `delist`, `buy`, `claimPayment`, `transfer`)
- the domain separators (`qv:dnft:owner-secret:v1:`, `qv:dnft:file:v1:`, `qv:dnft:owner:v1`, `qv:dnft:color:v1`, `qv:dnft:shield:v1`)
- the holder witness: 32 bytes, `SHA-256` of the domain plus a 32-word phrase
- the live address other apps call, instead of each app deploying a private copy

If two desks change those strings, they cannot see each other’s cells. If they keep them, a lab and a bank can mint on the same contract and a third program can list or buy.

## Onboarding a new desk

1. Copy `qht.mjs`. Do not rename the domains.
2. Decide the desk id (`lab`, `bank`, `newsroom`, `defense`, `biotech`, `government`, `activist`, or your own short id).
3. Build the file commitment with `fileCommitment(desk, title, note)`.
4. Keep the 32-word phrase on paper. Put only the 32-byte witness in the `ownerSecret` witness when you prove a call.
5. Call `mint(fileCommit, mode, chunks, root, seller)` on `671410eb82d1d8b5207972c0f8831dda380be6b61bb287d56ff93bd040d07006`.
6. Mode `2` then `mintPublicColor` if the cell should show as one unshielded unit. Mode `3` then `mintShieldedColor` for a shielded unit.
7. `buy` on this address calls `receiveUnshielded(nativeToken(), price * 1_000_000)`. The ask is 1, 2, or 3. `claimPayment` pays the seller recorded at mint.
8. Read the contract back from `https://indexer.preview.midnight.network/api/v4/graphql`.

## Why a lab, a bank, or a newsroom would use it

The thing being tokenized is a **commitment to a record**, not the record. A calibration note, a collateral file, a story draft, a specimen log, or an identity hash can share one id space. The holder rotates by replacing the witness (`transfer` or a paid `buy`). The file never has to sit on the ledger.

That is the part that is reusable. The official Midnight standard, when it exists, can replace the address. The desk code stays a caller.

## Evidence

`evidence.json` is the third-party mint against the paid contract, when one has landed. Recompute it:

```js
import { CALIBRATION, fileCommitment } from "./qht.mjs";
console.log(await fileCommitment(CALIBRATION.desk, CALIBRATION.title, CALIBRATION.note));
```

The holder phrase for that cell is not in this repository. Publishing it would publish the holder.

## Honest limits

- Preview only. Dust and tNIGHT are testnet.
- Not an MIP. Not mainnet.
- Proving a call needs the Compact artifacts and a proof server. This static desk does not bundle them.
- A color in Lace appears only after `mintPublicColor` or `mintShieldedColor`, not after `mint` alone.
- NIST ML-KEM, ML-DSA, and SLH-DSA belong in the client seal around the file. They are not opcodes on Midnight.
