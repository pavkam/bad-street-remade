#!/usr/bin/env python3
"""Validate the preserved originals and describe the DOS load image."""
import hashlib
import json
from pathlib import Path
import re
import struct

ROOT = Path(__file__).resolve().parents[1]
REVISION = "cd4d2f42074f247d6f8e3da1a5148f0faab960d9"
BLOBS = {
    "badst.bat": "1210d4d354f899d52508baed8a4452f0fc929e9b",
    "badst.doc": "dc9dfff5ce5777c46177530f99fd92e9a7a61176",
    "badstr.exe": "505589cccda5c56cc6bfe3c71a3af0cf2f58f6a8",
    "brchr.bin": "132e78caa2cf1649b440efc8d1936db363b9c3c2",
    "brnib.dat": "cee4395192f02474c1503c2a7bf9cd3008598cbb",
    "mindscap.pic": "05394c9411d4d62df335fc5be4c72f338330d8f3",
    "newmat.dat": "d0c87c5d5f22b139b2e84ae4ccda8f92c374b805",
    "title.pic": "c5d17d138e5d2eb24922ed926e3088e611246f10",
}


def inspect():
    files = []
    missing_optional = []
    for name, expected in BLOBS.items():
        path = ROOT / "game" / name
        # The DOS launcher was removed from the live workspace. It is not used
        # by the TypeScript port; retain its expected hash without restoring it.
        if name == "badst.bat" and not path.exists():
            missing_optional.append(name)
            continue
        data = path.read_bytes()
        actual = hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()
        if actual != expected:
            raise ValueError(f"Original file changed: {name}")
        files.append({"name": name, "size": len(data), "git_blob": actual,
                      "sha256": hashlib.sha256(data).hexdigest()})
    data = (ROOT / "game/badstr.exe").read_bytes()
    fields = ["magic", "last_page_bytes", "pages", "relocation_count", "header_paragraphs",
              "minimum_extra_paragraphs", "maximum_extra_paragraphs", "initial_ss",
              "initial_sp", "checksum", "initial_ip", "initial_cs", "relocation_table_offset",
              "overlay_number"]
    header = dict(zip(fields, struct.unpack_from("<14H", data)))
    assert header["magic"] == 0x5A4D
    image_start = header["header_paragraphs"] * 16
    declared_size = ((header["pages"] - 1) * 512 + header["last_page_bytes"]
                     if header["last_page_bytes"] else header["pages"] * 512)
    assert declared_size == len(data)
    relocations = []
    for i in range(header["relocation_count"]):
        offset, segment = struct.unpack_from("<HH", data, header["relocation_table_offset"] + i * 4)
        position = image_start + segment * 16 + offset
        relocations.append({"segment": segment, "offset": offset, "file_offset": position,
                            "original_word": struct.unpack_from("<H", data, position)[0]})
    strings = []
    for match in re.finditer(rb"[\x20-\x7e]{5,}", data[image_start:]):
        strings.append({"module_offset": match.start(), "file_offset": image_start + match.start(),
                        "text": match.group().decode("ascii")})
    return {"upstream_repository": "https://github.com/pavkam/EC1841",
            "upstream_directory": "C/Games/BADSTR", "upstream_revision": REVISION,
            "files": files, "missing_optional_files": missing_optional, "mz_header": header, "file_size": len(data),
            "load_image_file_offset": image_start, "load_image_size": len(data) - image_start,
            "entry_module_offset": header["initial_cs"] * 16 + header["initial_ip"],
            "relocations": relocations, "ascii_strings": strings}


if __name__ == "__main__":
    output = ROOT / "decompiled/executable.json"
    output.parent.mkdir(exist_ok=True)
    result = inspect()
    output.write_text(json.dumps(result, indent=2) + "\n")
    print(f"Verified {len(result['files'])} present upstream files; missing optional launcher: {result['missing_optional_files']}; wrote decompiled/executable.json")
