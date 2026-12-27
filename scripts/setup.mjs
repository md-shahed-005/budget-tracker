import { randomBytes } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
if (!existsSync(".env.local")) {
  const secret = () => randomBytes(32).toString("hex");
  writeFileSync(
    ".env.local",
    "SESSION_SECRET=" + secret() + "\nADMIN_SETUP_CODE=" + secret() + "\n",
    { flag: "wx", mode: 0o600 },
  );
  console.log("Created local secrets in .env.local");
}
