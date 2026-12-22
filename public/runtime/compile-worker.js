// The Java compiler in a worker (messages: see compile-core.js).
import { createService } from "./compile-core.js";

const service = createService((m) => postMessage(m));
onmessage = (ev) => service.handle(ev.data);
