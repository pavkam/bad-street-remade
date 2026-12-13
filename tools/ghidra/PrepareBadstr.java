// Set verified control-flow exceptions before automatic disassembly follows them.
// @category BADSTR
import ghidra.app.script.GhidraScript;
import ghidra.app.cmd.disassemble.DisassembleCommand;
import ghidra.program.model.address.*;
import ghidra.program.model.listing.*;
import java.nio.file.*;
import com.google.gson.*;

public class PrepareBadstr extends GhidraScript {
    private Address at(int n) { return toAddr(String.format("1000:%04x", n)); }
    private Instruction decode(int n, int length) {
        Address a = at(n);
        new DisassembleCommand(a, new AddressSet(a, a.add(length - 1)), false)
            .applyTo(currentProgram, monitor);
        return getInstructionAt(a);
    }
    @Override public void run() throws Exception {
        // Custom return-address manipulation confuses this heuristic into marking
        // the inline-argument thunk as non-returning. Its RET is statically present.
        setAnalysisOption(currentProgram, "Non-Returning Functions - Discovered", "false");
        for (int n : new int[]{0x8364, 0x8f2f}) {
            decode(n, 2).setFlowOverride(FlowOverride.RETURN);
            setEOLComment(at(n), "DOS AH=4Ch process exit: no normal fallthrough");
        }
        // If JNS at 2A40 was not taken, JS at 2A42 must be taken: identical flags.
        decode(0x2a42, 2).setFallThrough(at(0x2a35));
        setEOLComment(at(0x2a42), "Both analysis edges point to 2A35: JS follows untaken JNS on the same flags");
        JsonObject config = JsonParser.parseString(Files.readString(Paths.get(getScriptArgs()[0]))).getAsJsonObject();
        for (JsonElement item : config.getAsJsonArray("call_sites")) {
            int n = item.getAsInt();
            decode(n, 3).setFallThrough(at(n + 7));
            setEOLComment(at(n), "Four inline data bytes follow CALL; 8264 consumes them and advances return address");
        }
        println("BADSTR: prepared verified DOS exits and four-byte inline argument boundaries");
    }
}
