# Field Cell

A third-party data-token desk on the published **QHT** pattern.

This repository is not the Q-VITRN app and it does not deploy a new token contract. It calls the contracts that are already on Midnight Preview.

| | |
|---|---|
| Paid QHT | `671410eb82d1d8b5207972c0f8831dda380be6b61bb287d56ff93bd040d07006` |
| Records QHT | `77d6ab31f9eedf4163914e13045d08327272f7b5c05c63a019e8956364a51b17` |
| Network | Midnight Preview |
| Status | Not an MIP. Not mainnet. |

## What a developer does

1. Open `index.html`.
2. Pick a desk (lab, bank, newsroom, defense, biotech, government ID, activist archive).
3. Write a title and a note. The note is hashed with `qv:dnft:file:v1:`. It is not uploaded.
4. Generate or paste a **32-word holder phrase**. This is not a Lace seed.
5. Derive the witness: `SHA-256("qv:dnft:owner-secret:v1:" || phrase)`.
6. Press **Ask the Preview indexer** to see that the paid contract is live.

`npm test` checks the witness, the file commitment, and the addresses. No network.

## What this is not

- Not an official Midnight token standard. That path is an MIP.
- Not a post-quantum chain. The client can seal a file with NIST algorithms. The ledger commitment is a hash.
- Not a wallet. A browser cannot prove the mint circuit. The on-chain cell in `evidence.json` was submitted with a proof server against the published `mint` circuit.

Read [GUIDE.md](./GUIDE.md) before building a second desk on the same circuits.
