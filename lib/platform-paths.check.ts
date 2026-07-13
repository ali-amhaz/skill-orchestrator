import assert from "node:assert";
import path from "path";
import { appSupportFor } from "./platform-paths";

assert.equal(
  appSupportFor("darwin", "/Users/me", undefined, "Claude", "claude_desktop_config.json"),
  path.join("/Users/me", "Library", "Application Support", "Claude", "claude_desktop_config.json")
);
assert.equal(
  appSupportFor("win32", "C:\\Users\\me", "C:\\Users\\me\\AppData\\Roaming", "Claude", "claude_desktop_config.json"),
  path.join("C:\\Users\\me\\AppData\\Roaming", "Claude", "claude_desktop_config.json")
);
assert.equal(
  appSupportFor("linux", "/home/me", undefined, "Claude", "claude_desktop_config.json"),
  path.join("/home/me", ".config", "Claude", "claude_desktop_config.json")
);
console.log("OK platform-paths");
