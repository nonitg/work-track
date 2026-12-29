import { render } from "preact";
import { App } from "./app";
import { CrashScreen } from "./crash-screen";
import { startRouter } from "./router";
import { startSync } from "./store";
import { startUpdates } from "./updates";

startRouter();
render(<CrashScreen><App /></CrashScreen>, document.getElementById("app")!);
startSync();
startUpdates();
