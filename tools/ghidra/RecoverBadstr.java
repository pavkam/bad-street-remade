// Evidence-based additions to Ghidra's automatic control-flow discovery.
// All offsets below refer to the original load image, not executable file offsets.
// @category BADSTR

import ghidra.app.script.GhidraScript;
import ghidra.app.cmd.function.CreateFunctionCmd;
import ghidra.program.model.address.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.symbol.*;
import java.util.*;
import java.nio.file.*;
import com.google.gson.*;

public class RecoverBadstr extends GhidraScript {
    private Address at(int offset) { return toAddr(String.format("1000:%04x", offset)); }
    private Address secondary(int offset) { return toAddr(String.format("1a97:%04x", offset)); }

    private void edge(int from, int to, boolean call) throws Exception {
        currentProgram.getReferenceManager().addMemoryReference(at(from), at(to),
            call ? RefType.COMPUTED_CALL : RefType.COMPUTED_JUMP, SourceType.USER_DEFINED, 0);
        disassemble(at(to));
        if (call && getFunctionAt(at(to)) == null) createFunction(at(to), null);
    }

    private void table(int from, int base, int count) throws Exception {
        for (int i = 0; i < count; i++) edge(from, Short.toUnsignedInt(getShort(at(base + i * 2))), false);
        setEOLComment(at(from), String.format(
            "Recovered %d near dispatch targets from original word table at 0000:%04x; see tools/ghidra/RecoverBadstr.java", count, base));
    }

    @Override public void run() throws Exception {
        // Pre-decoded CALLs have a custom continuation and may not cause Ghidra's
        // entry-point analyzer to visit their targets. Seed the actual helper too.
        clearListing(at(0x7add), at(0x7adf));
        clearListing(at(0x8264), at(0x8272));
        disassemble(at(0x7add));
        disassemble(at(0x8264));
        if (getFunctionAt(at(0x8264)) == null) createFunction(at(0x8264), null);
        if (getFunctionAt(at(0x7add)) != null) getFunctionAt(at(0x7add)).setNoReturn(false);
        JsonObject inline = JsonParser.parseString(Files.readString(Paths.get(getScriptArgs()[0]))).getAsJsonObject();
        for (JsonElement item : inline.getAsJsonArray("call_sites")) {
            int site = item.getAsInt();
            getInstructionAt(at(site)).setFallThrough(at(site + 7));
            disassemble(at(site + 7));
        }
        // AH=4Ch is set immediately before these DOS process exits. DOS does not return.
        // This prevents the following error-message bytes being mistaken for instructions.
        for (int exit : new int[]{0x8364, 0x8f2f}) {
            getInstructionAt(at(exit)).setFlowOverride(FlowOverride.RETURN);
            setEOLComment(at(exit), "INT 21h / AH=4Ch: DOS process exit; no normal fallthrough");
        }
        clearListing(at(0x8366), at(0x8386));
        // The error text led automatic analysis into false overlapping instruction streams.
        // Re-decode this small region from the actual entry branch target.
        clearListing(at(0x8387), at(0x83d9));
        disassemble(at(0x8387));

        // Instruction 2A42 follows a JNS on the very same flags, with no flag-changing
        // instruction in between. Its JS is taken on every path that reaches it.
        getInstructionAt(at(0x2a42)).setFallThrough(at(0x2a35));
        clearListing(at(0x2a44), at(0x2a60));
        setEOLComment(at(0x2a42), "JS follows untaken JNS at 2A40 using identical SF; fallthrough is unreachable data");

        table(0x10e7, 0x10eb, 13); // AL is an unsigned command byte F3..FF, subtract F3, multiply by 2.
        table(0x1b19, 0x1c3a, 25); // Table ends at 1C6C; CX is a data-derived index, bounds unverified.
        table(0x45ad, 0x45b1, 31); // Contiguous table ends at 45EF; upper command bound still needs runtime validation.
        table(0x66c0, 0x64b9, 4); // 66AC..66B9 copies a selected table word into 6298/6299.

        // Literal callbacks in embedded action scripts. These CALL targets are
        // data operands consumed by4C6D rather than ordinary machine CALLs.
        JsonArray callbacks = JsonParser.parseString(Files.readString(Paths.get(getScriptArgs()[1]).getParent().resolve("script-callbacks.json"))).getAsJsonArray();
        // Complementary JNE573E/JE5740 share ZF: the latter cannot fall into
        // scratch5742 and the following action-stream data. Predecode this
        // constraint before seeding callbacks so data never overlaps code.
        clearListing(at(0x4f44), at(0x6295));
        for (Function f : currentProgram.getFunctionManager().getFunctions(true))
            if (f.getEntryPoint().compareTo(at(0x4f44)) >= 0 && f.getEntryPoint().compareTo(at(0x6295)) <= 0)
                currentProgram.getFunctionManager().removeFunction(f.getEntryPoint());
        disassemble(at(0x5740));
        getInstructionAt(at(0x5740)).setFallThrough(at(0x571d));
        clearListing(at(0x4f44), at(0x573f));
        clearListing(at(0x5742), at(0x6295));
        setEOLComment(at(0x5740), "JE follows untaken JNE573E with unchanged ZF: always jumps571D;5742 is scratch and subsequent bytes are action data");
        for (JsonElement item : callbacks) edge(0x4c8b, item.getAsJsonObject().get("target").getAsInt(), true);

        // 33BB is assigned these two immediate near addresses at 333F and 334E.
        for (int target : new int[]{0x3213, 0x3294}) edge(0x339b, target, true);

        // Runtime-selected renderer slots: initial words at 909B/909D and assignments
        // at 90EA,90F0,90FA,9100.
        for (int site : new int[]{0x8a94, 0x8c06})
            for (int target : new int[]{0xa486, 0xa8aa, 0x9aaf}) edge(site, target, true);
        for (int target : new int[]{0xa201, 0xa5f2, 0x9782}) edge(0x8bed, target, true);

        // 9226..9243 selects the span drawing routine for the configured video mode.
        for (int site : new int[]{0x939b, 0x941d, 0x949a})
            for (int target : new int[]{0x94c7, 0x9643, 0x9583}) edge(site, target, true);

        // State continuation: initial value at 855B and literal assignments at 0109/052A.
        // This is a partial target set: other writes load dynamic values.
        for (int target : new int[]{0x0252, 0x0523}) edge(0x824b, target, false);

        // DOS AH=25h installs these callback addresses as INT 09h and INT 1Ch.
        // They cannot be found by following ordinary CALL instructions from entry.
        for (int handler : new int[]{0x8f61, 0x8d91}) {
            disassemble(at(handler));
            if (getFunctionAt(at(handler)) == null) createFunction(at(handler), null);
        }
        JsonObject orphans = JsonParser.parseString(Files.readString(Paths.get(getScriptArgs()[1]))).getAsJsonObject();
        for (JsonElement item : orphans.getAsJsonArray("entries")) {
            JsonObject seed = item.getAsJsonObject();
            Address a = toAddr(String.format("%04x:%04x", 0x1000 + seed.get("segment").getAsInt(), seed.get("offset").getAsInt()));
            if (getInstructionAt(a) == null) clearListing(a, a);
            disassemble(a);
            if (getFunctionAt(a) == null) createFunction(a, null);
            setPlateComment(a, "Orphan code candidate, reachability unverified: " + seed.get("evidence").getAsString());
        }
        // The secondary module passes an inline ASCIIZ filename by CALL:
        // 0276 pushes 0279; target0286 POPs it into DX and RETs to 026F's
        // caller. The filename is data and0286 begins inside an earlier false
        // decode. Keep that consumed return-word convention explicit.
        clearListing(secondary(0x0279), secondary(0x02a4));
        getInstructionAt(secondary(0x0276)).setFlowOverride(FlowOverride.CALL_RETURN);
        disassemble(secondary(0x0286));
        if (getFunctionAt(secondary(0x0286)) == null) createFunction(secondary(0x0286), null);
        setEOLComment(secondary(0x0276), "CALL passes inline filename0279..0285;0286 POP DX consumes its return word and returns to the outer caller");
        analyzeChanges(currentProgram);
        if (getFunctionAt(at(0x7add)) != null) getFunctionAt(at(0x7add)).setNoReturn(false);
        for (Function f : currentProgram.getFunctionManager().getFunctions(true)) {
            CreateFunctionCmd.fixupFunctionBody(currentProgram, f, monitor);
        }
        analyzeChanges(currentProgram);
        println("BADSTR: recovered dispatch edges, renderer callbacks, DOS handlers and process-exit boundaries");
        // Remove CALL_RETURN overrides left by Ghidra's earlier no-return heuristic.
        // The helper explicitly pushes an advanced return address and eventually RETs.
        for (int helper : new int[]{0x7add, 0x8264})
            if (getFunctionAt(at(helper)) != null) getFunctionAt(at(helper)).setNoReturn(false);
        for (JsonElement item : inline.getAsJsonArray("call_sites")) {
            int site = item.getAsInt();
            getInstructionAt(at(site)).setFlowOverride(FlowOverride.NONE);
            getInstructionAt(at(site)).setFallThrough(at(site + 7));
        }
        for (Function f : currentProgram.getFunctionManager().getFunctions(true))
            CreateFunctionCmd.fixupFunctionBody(currentProgram, f, monitor);
    }
}
