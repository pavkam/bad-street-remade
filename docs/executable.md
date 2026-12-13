# Executable and address conventions

The preserved executable is an MZ DOS program with a 512-byte header and a 45,017-byte file-backed load image. The entry in the MZ header is `0000:834C`, which corresponds to executable file offset `0x854C`. The initial MZ stack is `0A93:0040`; the entry code replaces it with `SS=CS+1000h`, `SP=912Fh` after the memory check.

The header contains three segment-word relocations at module addresses `0000:8907`, `0000:8D17`, and `0000:8D23`. Each original word is `0A97h`, selecting the secondary segment. The imported file and every asset are inventoried in [executable.json](../decompiled/executable.json).

## Three different address spaces

| Kind                           | Meaning                                                                                        | Entry example |
| ------------------------------ | ---------------------------------------------------------------------------------------------- | ------------- |
| Module-relative segment:offset | The segment before DOS adds the load segment; used in function IDs and the assembly catalogue. | `0000:834C`   |
| Ghidra synthetic load address  | The MZ loader uses load segment `1000h`; raw decompiler symbols and references retain it.      | `1000:834C`   |
| Executable file offset         | Byte offset within the original `.exe`, including its header.                                  | `0x854C`      |

For a file-backed module address `segment:offset`, its module-linear offset is `segment * 16 + offset`; add `0x200` for the executable file offset. A secondary-segment example is `0A97:0014`, whose module-linear offset is `0xA984` and file offset is `0xAB84`.

The same physical location can have several segment:offset representations. Function identity follows the original segment representation exported by Ghidra, while references are also matched by module-linear address. Do not confuse a near offset with a physical address or assume that DS, ES, SS, and CS always refer to the same segment.

Addresses above the file-backed load image can still be valid allocated runtime memory. Resource loading and later writes can replace initial bytes. A candidate's initial bytes are evidence about the file, not necessarily its value during gameplay.

## Loading and display evidence

The entry sets DS to CS and compares the available memory in paragraphs with `1913h`. It requests BIOS video mode `06h`, loads resource 3 through `845D`, and copies `2000h` words into `B800:0000`. Later initialization selects other rendering paths; `90A0` and `9226` contain mode-dependent selection, including checks for `09h` and `0Dh`.

The recovered code is directly present in the original file; this analysis did not require an unpacking derivative. A separate [DOS packing check](packing-check.md) found no known packer and confirmed the detector with positive signature controls. The immutable executable remains the input to every reproduction run.

## Analysis-specific control-flow corrections

The original machine bytes are never patched. Ghidra analysis metadata is adjusted for these verified conventions:

- `INT 21h` with `AH=4Ch` at `8364` and `8F2F` exits the DOS process. The error-message bytes following `8364` are data.
- `JS 2A35` at `2A42` immediately follows the untaken `JNS 2A38` at `2A40`, using the same flags. Its apparent fallthrough into the table at `2A44` is unreachable on that path.
- `8264` pops the return address, copies four inline bytes, and pushes the advanced address. Calls through its thunk `7ADD` resume seven bytes after the CALL's start, not three.
- Four dispatch tables and mode-selected callback assignments are explicitly added to the control-flow map. Recovered entries do not prove that runtime indices remain within their apparent table bounds.
- The installed Ghidra language prints opcode `8E /r` register operands in reverse order. Its SLEIGH assignment direction is correct; catalogue assembly uses independent decoding of original bytes. Exact affected sites are listed in [coverage](coverage.md).

The implementation and evidence are in [PrepareBadstr.java](../tools/ghidra/PrepareBadstr.java), [RecoverBadstr.java](../tools/ghidra/RecoverBadstr.java), and [inline-arguments.json](../analysis/inline-arguments.json).
