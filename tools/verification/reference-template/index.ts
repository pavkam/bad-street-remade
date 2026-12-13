export { GameContext } from './game/context.js';
export { NativeRuntime, NativeTransfer, NativeYield, NativeExit, type NativePlatform } from './game/native-runtime.js';
export { installNativeRoutines } from './game/native-registry.js';
export { GameState, ByteCell, WordCell, ByteTable } from './game/state.js';
export { VideoMemory, type CanvasVideoBackend } from './platform/video-memory.js';
export { DosBios } from './platform/dos-bios.js';
export { decodeCgaFrame } from './platform/cga-canvas.js';
