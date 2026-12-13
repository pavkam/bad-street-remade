// Export auditable decompiler output and the underlying analysis database.
// @category BADSTR

import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.*;
import ghidra.framework.Application;
import ghidra.program.model.address.*;
import ghidra.program.model.listing.*;
import ghidra.program.model.mem.*;
import ghidra.program.model.pcode.*;
import ghidra.program.model.symbol.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import com.google.gson.*;

public class ExportBadstr extends GhidraScript {
    private JsonObject address(Address a) {
        JsonObject j = new JsonObject();
        j.addProperty("ghidra", a.toString());
        j.addProperty("space", a.getAddressSpace().getName());
        j.addProperty("linear", a.getOffset());
        if (a instanceof SegmentedAddress && !a.getAddressSpace().isOverlaySpace()) {
            SegmentedAddress s = (SegmentedAddress)a;
            j.addProperty("relative_segment", s.getSegment() - 0x1000);
            j.addProperty("offset", s.getSegmentOffset());
            j.addProperty("module_offset", a.getOffset() - 0x10000);
        }
        return j;
    }

    private String id(Function f) {
        Address a = f.getEntryPoint();
        if (a instanceof SegmentedAddress) {
            SegmentedAddress s = (SegmentedAddress)a;
            return String.format("f_%04x_%04x", s.getSegment() - 0x1000, s.getSegmentOffset());
        }
        return "f_" + a.toString().replace(':', '_');
    }

    private String owner(Address a) {
        Function f = currentProgram.getFunctionManager().getFunctionContaining(a);
        return f == null ? null : id(f);
    }

    @Override public void run() throws Exception {
        Path output = Paths.get(getScriptArgs()[0]);
        Path functionsDir = output.resolve("functions");
        Files.createDirectories(functionsDir);
        JsonObject root = new JsonObject();
        root.addProperty("ghidra_version", Application.getApplicationVersion());
        root.addProperty("language", currentProgram.getLanguageID().toString());
        root.addProperty("compiler_spec", currentProgram.getCompilerSpec().getCompilerSpecID().toString());
        root.addProperty("image_base", currentProgram.getImageBase().toString());
        root.addProperty("executable_sha256", currentProgram.getExecutableSHA256());
        JsonArray blocks = new JsonArray();
        for (MemoryBlock block : currentProgram.getMemory().getBlocks()) {
            JsonObject j = new JsonObject();
            j.addProperty("name", block.getName());
            j.add("start", address(block.getStart()));
            j.add("end", address(block.getEnd()));
            j.addProperty("size", block.getSize());
            j.addProperty("initialized", block.isInitialized());
            j.addProperty("execute", block.isExecute());
            blocks.add(j);
        }
        root.add("memory_blocks", blocks);
        DecompInterface decompiler = new DecompInterface();
        DecompileOptions options = new DecompileOptions();
        options.grabFromProgram(currentProgram);
        decompiler.setOptions(options);
        decompiler.toggleCCode(true);
        decompiler.toggleSyntaxTree(true);
        decompiler.openProgram(currentProgram);
        JsonArray functions = new JsonArray();
        for (Function f : currentProgram.getFunctionManager().getFunctions(true)) {
            monitor.checkCancelled();
            JsonObject j = new JsonObject();
            String fid = id(f);
            j.addProperty("id", fid);
            j.addProperty("ghidra_name", f.getName());
            j.add("entry", address(f.getEntryPoint()));
            j.addProperty("signature", f.getSignature().toString());
            j.addProperty("calling_convention", f.getCallingConventionName());
            j.addProperty("no_return", f.hasNoReturn());
            j.addProperty("thunk", f.isThunk());
            j.addProperty("body_size", f.getBody().getNumAddresses());
            JsonArray ranges = new JsonArray();
            for (AddressRange range : f.getBody()) {
                JsonObject r = new JsonObject();
                r.add("start", address(range.getMinAddress()));
                r.add("end", address(range.getMaxAddress()));
                ranges.add(r);
            }
            j.add("body_ranges", ranges);
            DecompileResults result = decompiler.decompileFunction(f, 45, monitor);
            j.addProperty("decompile_completed", result.decompileCompleted());
            j.addProperty("decompile_message", result.getErrorMessage());
            String c = result.decompileCompleted() ? result.getDecompiledFunction().getC()
                : "/* Decompilation failed: " + result.getErrorMessage() + " */\n";
            Files.writeString(functionsDir.resolve(fid + ".c"), c, StandardCharsets.UTF_8);
            JsonArray locals = new JsonArray();
            if (result.getHighFunction() != null) {
                Iterator<HighSymbol> symbols = result.getHighFunction().getLocalSymbolMap().getSymbols();
                while (symbols.hasNext()) {
                    HighSymbol s = symbols.next();
                    JsonObject l = new JsonObject();
                    l.addProperty("name", s.getName());
                    l.addProperty("type", s.getDataType().getDisplayName());
                    l.addProperty("size", s.getSize());
                    l.addProperty("storage", s.getStorage().toString());
                    l.addProperty("parameter", s.isParameter());
                    locals.add(l);
                }
            }
            j.add("inferred_locals", locals);
            JsonArray globals = new JsonArray();
            if (result.getHighFunction() != null) {
                Iterator<HighSymbol> symbols = result.getHighFunction().getGlobalSymbolMap().getSymbols();
                while (symbols.hasNext()) {
                    HighSymbol s = symbols.next();
                    JsonObject g = new JsonObject();
                    g.addProperty("name", s.getName());
                    g.addProperty("type", s.getDataType().getDisplayName());
                    g.addProperty("size", s.getSize());
                    g.addProperty("storage", s.getStorage().toString());
                    globals.add(g);
                }
            }
            j.add("inferred_globals", globals);
            functions.add(j);
        }
        decompiler.dispose();
        root.add("functions", functions);
        JsonArray instructions = new JsonArray();
        for (Instruction ins : currentProgram.getListing().getInstructions(true)) {
            JsonObject j = new JsonObject();
            j.add("address", address(ins.getAddress()));
            j.addProperty("function", owner(ins.getAddress()));
            j.addProperty("length", ins.getLength());
            j.addProperty("mnemonic", ins.getMnemonicString());
            j.addProperty("text", ins.toString());
            j.addProperty("loaded_bytes", HexFormat.of().formatHex(ins.getBytes()));
            FlowType flow = ins.getFlowType();
            j.addProperty("flow_type", flow.toString());
            j.addProperty("call", flow.isCall());
            j.addProperty("jump", flow.isJump());
            j.addProperty("computed", flow.isComputed());
            j.addProperty("terminal", flow.isTerminal());
            if (ins.getFallThrough() != null) j.add("fallthrough", address(ins.getFallThrough()));
            JsonArray flows = new JsonArray();
            for (Address a : ins.getFlows()) flows.add(address(a));
            j.add("flows", flows);
            JsonArray operands = new JsonArray();
            for (int i = 0; i < ins.getNumOperands(); i++) {
                JsonObject o = new JsonObject();
                o.addProperty("text", ins.getDefaultOperandRepresentation(i));
                o.addProperty("type", ins.getOperandType(i));
                JsonArray objects = new JsonArray();
                for (Object object : ins.getOpObjects(i)) {
                    JsonObject obj = new JsonObject();
                    obj.addProperty("kind", object.getClass().getSimpleName());
                    obj.addProperty("value", object.toString());
                    objects.add(obj);
                }
                o.add("objects", objects);
                operands.add(o);
            }
            j.add("operands", operands);
            JsonArray refs = new JsonArray();
            for (Reference ref : ins.getReferencesFrom()) {
                JsonObject r = new JsonObject();
                r.add("to", address(ref.getToAddress()));
                r.addProperty("type", ref.getReferenceType().toString());
                r.addProperty("operand", ref.getOperandIndex());
                r.addProperty("read", ref.getReferenceType().isRead());
                r.addProperty("write", ref.getReferenceType().isWrite());
                r.addProperty("data", ref.getReferenceType().isData());
                r.addProperty("flow", ref.getReferenceType().isFlow());
                r.addProperty("source", ref.getSource().toString());
                refs.add(r);
            }
            j.add("references", refs);
            JsonArray memoryOps = new JsonArray();
            for (PcodeOp op : ins.getPcode()) {
                if (op.getOpcode() == PcodeOp.LOAD || op.getOpcode() == PcodeOp.STORE) {
                    JsonObject p = new JsonObject();
                    p.addProperty("kind", op.getMnemonic());
                    p.addProperty("width", op.getOpcode() == PcodeOp.LOAD
                        ? op.getOutput().getSize() : op.getInput(2).getSize());
                    p.addProperty("pointer", op.getInput(1).toString());
                    memoryOps.add(p);
                }
            }
            j.add("memory_ops", memoryOps);
            instructions.add(j);
        }
        root.add("instructions", instructions);
        JsonArray dataItems = new JsonArray();
        for (Data d : currentProgram.getListing().getDefinedData(true)) {
            JsonObject j = new JsonObject();
            j.add("address", address(d.getAddress()));
            j.addProperty("type", d.getDataType().getDisplayName());
            j.addProperty("length", d.getLength());
            j.addProperty("representation", d.getDefaultValueRepresentation());
            dataItems.add(j);
        }
        root.add("defined_data", dataItems);
        Gson gson = new GsonBuilder().setPrettyPrinting().serializeNulls().create();
        Files.writeString(output.resolve("program.json"), gson.toJson(root) + "\n", StandardCharsets.UTF_8);
        println("BADSTR export: " + functions.size() + " functions, " + instructions.size() + " instructions");
    }
}
