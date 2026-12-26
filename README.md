# Bit Trail

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Flip bit 7 of lo and watch the output change. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

[中文指南](README.zh-CN.md)

![bit-trail in the browser](docs/preview.jpg)

Follow an input bit through fixed-width unsigned expressions, or click a derived bit to trace it backward. Use it to review byte order, driver register masks and packet unpacking. A highlighted zero is still a dependency: changing that source bit changes the result.

## Use

Open `index.html` locally. The Chinese UI initially selects bit 7 of the second byte. **高字节** swaps the concatenation order and the mask removes the selected bit. **复制与交换** shows fan-out. Select a source and bit, click a cell, or change display direction. Numbers within a byte always retain their actual LSB-based index. **逐行计算** applies the editor. Invalid drafts leave the previous visualization visible.

Import or save plain UTF-8 `.bits` files, [for example](examples/flag.bits):

```text
uint8_t hi = 0x12;
uint8_t lo = 0x80;
word = concat(hi, lo);
flag = word & 0x00FF;
out = flag >> 7;
```

One unique assignment per line. Optional semicolons and // comments. Typed unsigned inputs of 8, 16, 32 or 64 bits accept decimal, binary and hexadecimal literals. Derived values accept a single operation: `concat(high, low)`, `bswap(x)`, or a variable followed by `& | ^ << >>` and a constant. Widths are preserved except for concatenation. Output type annotations must agree with the inferred width. Split longer expressions into intermediates.

## Connect other tools

- In Node 20+, run `node cli.js examples/flag.bits lo:7` for per-line JSON or `node cli.js examples/flag.bits --c` for a C99 verifier. Browser buttons save source, a JSON trace including the selection, or a self-contained verifier. C output uses uint64_t intermediates, explicit width masks and safe shift counts.
- To use VS Code, open this folder and merge [the task sample](examples/vscode-tasks.json) into your workspace's .vscode/tasks.json. With a saved .bits file active, run **Tasks → Run Task → Trace input bit**, then enter the source and bit. The process task passes file names as distinct arguments. The CLI can be used from other editors too.
- To compare with a compiler, save **生成 C99** as verify.c, compile with a C99-compatible toolchain and compare hexadecimal lines with the browser. The example ends at 0x0001. The [swapped input](examples/swapped.bits) ends at 0x0000.

## Implementation, verification and limits

`core.js` parses a restricted language without eval, carries a BigInt value alongside an LSB-first provenance vector and emits C. Forced constants have no origin. A loss marker appears when a direct operand contains the selected origin and the result does not. `app.js` renders byte groups and `ui.js` handles file exchange.

Run `node --test`. Tests toggle every bit of a duplicated byte through byte swaps, shifts and masks, compare changed bits against the provenance vector, verify 64-bit precision and reject invalid operators.

Limits: 64 assignments, 64 bits per result, 12,000 source characters, 50,000 file bytes in the browser. No integer promotion, signed arithmetic, variable shifts, carries, macro expansion or control flow. The verifier checks the modeled semantics. Future work could add an editor selection adapter, register field labels and a source-to-result wiring view.
